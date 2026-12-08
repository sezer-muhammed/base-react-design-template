/**
 * Ferrofluid rendering (ported from the reviewed prototype). Beads are splatted into a scalar field per category
 * (WebGL2: instanced quads, additive, float target); a composite pass, drawn only on 32 px tiles that hold fluid,
 * thresholds the field, takes a dome normal from the distance to the edge and shades a near-black glossy body
 * (Schlick Fresnel, sharp "window" glints, soft contact shadow), a lifted graphite / mercury / lit-from-within
 * body in the dark theme, or a tinted body in data mode. Merge, neck, dumbbell and pinch-off come from the
 * topology of the field.
 *
 * Every accent on a page shares ONE WebGL2 context: it renders into a detached canvas and the result is copied
 * into the accent's own 2D canvas. Without WebGL2 (or after a lost context) the same field is drawn on a CPU
 * grid with marching squares (Canvas2D).
 */

import type { FerroSim, LookMode, Theme } from "./sim";

/** Parse a CSS colour (hex, rgb(), hsl(), var(--token) against `el`) to a 0..1 sRGB triplet. Browser only. */
let probe: CanvasRenderingContext2D | null = null;
export function parseColor(css: string, el?: Element): [number, number, number] {
  let c = css.trim();
  const v = /^var\((--[\w-]+)\)$/.exec(c);
  if (v && el) c = getComputedStyle(el).getPropertyValue(v[1]).trim() || "#888";
  if (!probe) probe = document.createElement("canvas").getContext("2d");
  if (!probe) return [0.5, 0.5, 0.5];
  probe.fillStyle = "#000";
  probe.fillStyle = c;
  const s = String(probe.fillStyle);
  if (s[0] === "#") return [parseInt(s.slice(1, 3), 16) / 255, parseInt(s.slice(3, 5), 16) / 255, parseInt(s.slice(5, 7), 16) / 255];
  const m = s.match(/[\d.]+/g) || ["0", "0", "0"];
  return [+m[0] / 255, +m[1] / 255, +m[2] / 255];
}

/* ------------------------------------------------------------------ look */

export type DarkLook = "graphite" | "mercury" | "glow";

export interface LookParams {
  theme: Theme;
  mode: LookMode;
  /** Category colours (CSS), data mode. In ink mode only the dark-theme spectrum is used. */
  palette: string[];
  /** Spectrum used as light in the dark theme (CSS colours). */
  spectrum: string[];
  /** Overall strength of gloss, rim and shadow, 0..1. Calm default. */
  intensity: number;
  /** Field threshold (iso level). */
  threshold: number;
  /** Splat radius in units of bead spacing (sets how readily beads fuse and how wide necks are). */
  splat: number;
  /** Dome radius in px for the normals (how round blobs look). */
  dome: number;
  /** Edge softness in device px (1 = crisp anti-aliasing). */
  softness: number;
  /** Rosensweig crown on held blobs: 0 = off. */
  crown: number;
  /** Contact shadow (light) / glow (dark) strength 0..1. */
  shadow: number;
  /** Ink body colour in the light theme (CSS). */
  ink: string;
  /** Dark-theme look: "graphite" (lifted metallic grey), "mercury" (liquid metal), "glow" (lit from within). */
  darkLook: DarkLook;
}

const SRT_SPECTRUM = ["#e5484d", "#f76b15", "#ffb224", "#46a758", "#12a594", "#0090ff", "#3e63dd", "#8e4ec6"];

export const DEFAULT_LOOK: LookParams = {
  theme: "light",
  mode: "ink",
  palette: ["#171717", "#0090ff", "#46a758", "#f76b15", "#8e4ec6", "#e5484d", "#12a594", "#ffb224"],
  spectrum: SRT_SPECTRUM,
  intensity: 0.7,
  threshold: 0.42,
  splat: 2.0,
  dome: 14,
  softness: 1,
  crown: 0,
  shadow: 0.55,
  ink: "#0b0b0d",
  darkLook: "graphite",
};

/* ------------------------------------------------------------------ WebGL2 renderer */

const SPLAT_VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=1) in vec4 aInst; // x, y, radius (css px), category
uniform vec2 uSize;
out vec2 vQ; flat out int vCat;
void main(){
  vQ = aCorner; vCat = int(aInst.w + 0.5);
  vec2 p = aInst.xy + aCorner * aInst.z;
  vec2 c = p / uSize * 2.0 - 1.0;
  gl_Position = vec4(c.x, -c.y, 0.0, 1.0);
}`;

const SPLAT_FS = `#version 300 es
precision highp float;
in vec2 vQ; flat in int vCat;
uniform float uOut;
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){
  float q = dot(vQ, vQ);
  if (q >= 1.0) discard;
  float k = 1.0 - q; k = k * k * k * uOut;
  o0 = vec4(equal(ivec4(vCat), ivec4(0,1,2,3))) * k;
  o1 = vec4(equal(ivec4(vCat), ivec4(4,5,6,7))) * k;
}`;

// composite only runs on tiles that hold fluid (a run of tiles per instance), so empty page costs nothing
const FULL_VS = `#version 300 es
layout(location=0) in vec2 aCorner;
layout(location=2) in vec4 aRect; // x0, y0, x1, y1 in css px
uniform vec2 uCssV;
void main(){
  vec2 c = aCorner * 0.5 + 0.5;
  vec2 p = mix(aRect.xy, aRect.zw, c) / uCssV * 2.0 - 1.0;
  gl_Position = vec4(p.x, -p.y, 0.0, 1.0);
}`;

function compositeFS(cats8: boolean) {
  return `#version 300 es
precision highp float;
${cats8 ? "#define CATS8 1" : ""}
uniform sampler2D uA;
uniform sampler2D uB;
uniform vec2 uCss;       // canvas size, css px
uniform float uDpr;
uniform float uT;        // threshold
uniform float uScale;    // field values multiplier (8-bit fallback)
uniform vec3 uCat[8];
uniform vec3 uSpec[8];
uniform int uData;       // 0 ink, 1 data
uniform int uDark;
uniform int uDarkLook;   // 0 graphite, 1 mercury, 2 lit from within
uniform float uInt, uTime, uDome, uSoft, uCrown, uShadow;
uniform vec3 uInk;
uniform float uFloor;    // reservoir surface y, css px (<0: none)
uniform int uPoolCat;
uniform float uSpk[32];  // spike level across the width
uniform float uMound[32];// mound height (px) across the width
uniform float uSpkL, uSpkH, uRipple;
out vec4 o;

float surfY(float x){
  float f = clamp(x / uCss.x, 0.0, 1.0) * 31.0;
  int i = int(floor(f)); float t = fract(f);
  float a = mix(uSpk[i], uSpk[min(i + 1, 31)], t);
  float p = fract(x / uSpkL + 0.5);
  float tri = 1.0 - abs(p * 2.0 - 1.0);
  float cone = pow(tri, 2.2);
  float lvl = a;
  float rip = uRipple * (sin(x * 0.045 + uTime * 0.9) * 0.6 + sin(x * 0.11 - uTime * 1.3) * 0.4);
  float mf = f - 0.5; int j = int(floor(mf)); float u = fract(mf);
  float mound = mix(uMound[clamp(j, 0, 31)], uMound[clamp(j + 1, 0, 31)], smoothstep(0.0, 1.0, u));
  return uFloor - lvl * uSpkH * cone - rip - mound;
}

// field of every category at a css point; the reservoir is added to its category channel
void fields(vec2 uv, float fr, out vec4 a, out vec4 b, float lod){
  a = textureLod(uA, uv, lod) * uScale;
#ifdef CATS8
  b = textureLod(uB, uv, lod) * uScale;
#else
  b = vec4(0.0);
#endif
  a += vec4(equal(ivec4(uPoolCat), ivec4(0,1,2,3))) * fr;
  b += vec4(equal(ivec4(uPoolCat), ivec4(4,5,6,7))) * fr;
}

float pick(vec4 a, vec4 b, vec4 ma, vec4 mb){ return dot(a, ma) + dot(b, mb); }

vec3 spectrum(float t){
  t = fract(t) * 8.0;
  int i = int(floor(t)); float f = smoothstep(0.0, 1.0, fract(t));
  return mix(uSpec[i], uSpec[(i + 1) & 7], f);
}

float box(vec2 r, vec2 c, vec2 hs, float soft){
  vec2 d = abs(r - c) - hs;
  return 1.0 - smoothstep(0.0, soft, max(d.x, d.y));
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uCss.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 uv = vec2(p.x / uCss.x, 1.0 - p.y / uCss.y);
  float frs = 0.0, dpool = -1e4;
  if (uFloor >= 0.0) { dpool = p.y - surfY(p.x); frs = dpool >= 0.0 ? uT * (1.0 + dpool / 5.0) : uT * exp(dpool / 5.0); }
  vec4 a, b; fields(uv, frs, a, b, 0.45);
  // strongest category here
  vec4 ma = vec4(0.0), mb = vec4(0.0);
  float best = a.x; int bc = 0;
  if (a.y > best) { best = a.y; bc = 1; }
  if (a.z > best) { best = a.z; bc = 2; }
  if (a.w > best) { best = a.w; bc = 3; }
#ifdef CATS8
  if (b.x > best) { best = b.x; bc = 4; }
  if (b.y > best) { best = b.y; bc = 5; }
  if (b.z > best) { best = b.z; bc = 6; }
  if (b.w > best) { best = b.w; bc = 7; }
#endif
  ma = vec4(equal(ivec4(bc), ivec4(0,1,2,3)));
  mb = vec4(equal(ivec4(bc), ivec4(4,5,6,7)));
  float F = best;

  // normals from a blurred field (smooth interior, no bead texture); its gradient from screen derivatives
  vec4 a1, b1;
  fields(uv, frs, a1, b1, 1.6); float Fb = pick(a1, b1, ma, mb);
  vec2 g = vec2(dFdx(Fb), -dFdy(Fb)) * uDpr; // per css px, y down
  float gl = length(g) + 1e-5;

  float T = uT;
  vec2 outward = -g / gl;
  if (uCrown > 0.0) {
    // Rosensweig crown: the iso level dips in a ring of sharp cones around held blobs
    float ang = atan(outward.y, outward.x);
    float tri = 1.0 - abs(fract(ang * 34.0 / 6.2831853) * 2.0 - 1.0);
    float rim = smoothstep(T * 2.4, T, F) * (uFloor >= 0.0 ? step(p.y, uFloor - 14.0) : 1.0);
    T *= 1.0 - uCrown * 0.45 * pow(tri, 2.0) * rim;
  }

  // crisp edge: anti-alias over the screen-space footprint of the sharp field
  float alpha = clamp((F - T) / max(fwidth(F), 1e-5) / uSoft + 0.5, 0.0, 1.0);

  // dome normal: a sphere of radius uDome near the (blurred) edge, flat further in
  float dist = (Fb - T) / gl;
  float t = max(clamp(dist / uDome, 0.0, 1.0), smoothstep(T * 2.2, T * 3.5, Fb));
  float sxy = 1.0 - t;
  vec3 n = normalize(vec3(outward * sxy * 0.96, sqrt(max(0.0, 1.0 - sxy * sxy * 0.92))));
  vec3 r = vec3(2.0 * n.z * n.xy, 2.0 * n.z * n.z - 1.0); // view straight on
  float fres = 0.04 + 0.96 * pow(1.0 - n.z, 5.0);
  // two window reflections (the reference shows small vertical ticks near the top of each dome)
  float win = box(r.xy, vec2(0.16, -0.80), vec2(0.03, 0.12), 0.03) + 0.8 * box(r.xy, vec2(0.30, -0.76), vec2(0.024, 0.10), 0.03);
  float broad = pow(max(0.0, dot(n, normalize(vec3(0.35, -0.6, 0.72)))), 18.0);
  if (uFloor >= 0.0 && bc == uPoolCat) {
    // the pool is seen edge-on: no window reflections on its surface
    float pool = smoothstep(0.45, 0.85, frs / max(F, 1e-4));
    win *= 1.0 - pool; broad *= 1.0 - pool;
  }

  vec3 col; vec3 envc;
  if (uData == 1) {
    vec3 base = uCat[bc];
    float lum = dot(base, vec3(0.299, 0.587, 0.114));
    col = base * (0.9 + 0.1 * n.z);
    envc = uDark == 1 ? mix(base, vec3(1.0), 0.35) : mix(base, vec3(1.0), 0.65);
    col = mix(col, envc, fres * 0.55 * uInt);
    col += vec3(1.0) * (win * 0.55 + broad * 0.10) * uInt * (0.6 + 0.4 * (1.0 - lum));
  } else if (uDark == 1) {
    float ang = atan(outward.y, outward.x) / 6.2831853;
    envc = spectrum(ang + uTime * 0.02);
    // the body stays near-black; colour arrives only as light: a spectral rim and white-ish window glints
    float rimW = pow(1.0 - n.z, 1.6);
    if (uFloor >= 0.0 && bc == uPoolCat) {
      // the pool only catches light in a thin line along its surface
      float pool = smoothstep(0.45, 0.85, frs / max(F, 1e-4));
      rimW = mix(rimW, 0.55 * (1.0 - smoothstep(0.0, 2.5, dpool)), pool);
    }
    float up = -r.y; // reflection direction: +1 = toward the "ceiling" light, -1 = toward the floor
    float inner = smoothstep(0.0, 1.0, t); // 0 at the silhouette, 1 well inside
    if (uDarkLook == 0) {
      // graphite: a dark metallic grey clearly above the card, a soft softbox strip across the dome,
      // the spectrum only in the rim and the glints
      vec3 strip = mix(vec3(0.24, 0.25, 0.27), vec3(0.66, 0.67, 0.70), smoothstep(-0.7, 0.85, up));
      col = mix(vec3(0.39, 0.40, 0.43), strip, 0.35 + 0.45 * (1.0 - n.z));
      col += envc * 0.42 * rimW * uInt;
      col += mix(vec3(1.0), envc, 0.2) * (win * 0.75 + broad * 0.10) * uInt;
    } else if (uDarkLook == 1) {
      // mercury: polished liquid metal reflecting a dim gradient room; highlights tinted by the spectrum
      // the room is a vertical gradient; flat tops also see it through screen height, like a lens of metal
      float ry = up * 0.75 + (0.5 - p.y / uCss.y) * 0.6;
      vec3 room = mix(vec3(0.13, 0.14, 0.16), vec3(0.90, 0.91, 0.94), smoothstep(-0.45, 0.85, ry));
      room += vec3(0.10) * exp(-pow((ry - 0.05) / 0.08, 2.0)); // a soft horizon band
      col = mix(room, room * mix(vec3(1.0), envc * 1.6, 0.4), smoothstep(0.35, 1.0, 1.0 - n.z));
      col += mix(vec3(1.0), envc, 0.45) * (win * 0.9 + broad * 0.16) * uInt;
    } else {
      // lit from within: black skin, a soft inner glow (subsurface-like), a brighter spectrum rim, a little bloom
      vec3 gcol = mix(vec3(0.80, 0.82, 0.90), spectrum(p.x / uCss.x * 0.35 + uTime * 0.012), 0.28);
      col = vec3(0.025) + gcol * (0.40 + 0.20 * inner);
      col += envc * 0.8 * rimW * uInt;
      col += mix(vec3(1.0), envc, 0.25) * (win * 0.85 + broad * 0.10) * uInt;
    }
  } else {
    envc = vec3(0.80, 0.81, 0.83);
    col = uInk;
    col = mix(col, envc, fres * 0.75 * uInt);
    col += vec3(1.0) * (win * 0.92 + broad * 0.09) * uInt;
  }
  col = clamp(col, 0.0, 1.0);

  // contact shadow (light) or bounce glow (dark) from a blurred, offset field
  vec2 so = vec2(-0.08, 0.16) * uDome * 1.6;
  vec2 uvs = vec2((p.x - so.x) / uCss.x, 1.0 - (p.y - so.y) / uCss.y);
  vec4 sa = textureLod(uA, uvs, 2.5) * uScale;
  float fs = dot(sa, vec4(1.0));
#ifdef CATS8
  fs += dot(textureLod(uB, uvs, 2.5) * uScale, vec4(1.0));
#endif
  float sh = smoothstep(T * 0.2, T * 1.1, fs) * uShadow * (1.0 - alpha);
  vec4 under;
  if (uDark == 1) {
    vec3 gc = uData == 1 ? uCat[bc] : spectrum(p.x / uCss.x * 0.5 + uTime * 0.02);
    float ga = sh * (uDarkLook == 2 && uData == 0 ? 0.16 : 0.05) * uInt;
    under = vec4(gc * ga, ga);
  } else {
    float ga = sh * (uData == 1 ? 0.07 : 0.11) * uInt;
    under = vec4(0.0, 0.0, 0.0, ga);
  }
  o = vec4(col * alpha, alpha) + under * (1.0 - alpha);
}`;
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("ferro shader: " + gl.getShaderInfoLog(s));
  return s;
}
function program(gl: WebGL2RenderingContext, vs: string, fs: string) {
  const p = gl.createProgram()!;
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("ferro link: " + gl.getProgramInfoLog(p));
  return p;
}

export interface ResolvedColors { cat: Float32Array; spec: Float32Array; ink: [number, number, number]; css: string[] }

export interface Renderer {
  kind: "webgl2" | "canvas2d";
  resize(cssW: number, cssH: number, dpr: number): void;
  draw(sim: FerroSim, look: LookParams, colors: ResolvedColors, time: number): void;
  gpuMs(): number | null;
  /** True when the renderer can no longer draw (a lost shared context): the engine falls back to Canvas2D. */
  lost(): boolean;
  destroy(): void;
}

/* ------------------------------------------------------------------ one WebGL2 context for every accent */

const MAX_BUFFER = 4096;

type TimerExt = { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number };

class SharedGL {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGL2RenderingContext;
  readonly float: boolean;
  readonly splat: WebGLProgram;
  readonly comp4: WebGLProgram;
  private comp8p: WebGLProgram | null = null;
  readonly vao: WebGLVertexArrayObject;
  readonly inst: WebGLBuffer;
  instBytes = 0;
  readonly cvao: WebGLVertexArrayObject;
  readonly tileBuf: WebGLBuffer;
  tileBytes = 0;
  readonly fbo: WebGLFramebuffer;
  timer: TimerExt | null = null;
  users = 0;
  isLost = false;
  private uni = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>();

  constructor() {
    this.canvas = document.createElement("canvas");
    this.canvas.width = 2;
    this.canvas.height = 2;
    const gl = this.canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.isLost = true; if (shared === this) shared = null; });
    this.float = !!gl.getExtension("EXT_color_buffer_float");
    gl.getExtension("OES_texture_float_linear");
    this.splat = program(gl, SPLAT_VS, SPLAT_FS);
    this.comp4 = program(gl, FULL_VS, compositeFS(false));
    const quad = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vao = gl.createVertexArray()!;
    gl.bindVertexArray(this.vao);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.inst = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.inst);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
    gl.bindVertexArray(null);
    this.cvao = gl.createVertexArray()!;
    gl.bindVertexArray(this.cvao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.tileBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.tileBuf);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(2, 1);
    gl.bindVertexArray(null);
    this.fbo = gl.createFramebuffer()!;
  }

  comp8() {
    if (!this.comp8p) this.comp8p = program(this.gl, FULL_VS, compositeFS(true));
    return this.comp8p;
  }

  u(p: WebGLProgram, name: string) {
    let m = this.uni.get(p);
    if (!m) this.uni.set(p, (m = new Map()));
    if (!m.has(name)) m.set(name, this.gl.getUniformLocation(p, name));
    return m.get(name)!;
  }

  /** Grow the shared drawing buffer to hold a w × h device-pixel view (never shrinks, so no reallocation churn). */
  fit(w: number, h: number) {
    const W = Math.min(MAX_BUFFER, Math.max(this.canvas.width, w)), H = Math.min(MAX_BUFFER, Math.max(this.canvas.height, h));
    if (W !== this.canvas.width || H !== this.canvas.height) { this.canvas.width = W; this.canvas.height = H; }
  }

  release() {
    this.users--;
    if (this.users > 0) return;
    // Last accent gone: free the context (a page that mounts accents again makes a fresh one).
    if (shared === this) shared = null;
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

let shared: SharedGL | null = null;
let webgl2Failed = false;

function acquireShared(): SharedGL | null {
  if (webgl2Failed) return null;
  if (shared && !shared.isLost) { shared.users++; return shared; }
  try {
    shared = new SharedGL();
    shared.users = 1;
    return shared;
  } catch (e) {
    webgl2Failed = true;
    if (process.env.NODE_ENV !== "production") console.info("ferro: WebGL2 unavailable, using Canvas2D", e);
    return null;
  }
}

/** The largest device-pixel size one accent may draw at (the shared buffer's cap). */
export const MAX_VIEW_PX = MAX_BUFFER;

class GLRenderer implements Renderer {
  kind = "webgl2" as const;
  private S: SharedGL;
  private out: CanvasRenderingContext2D;
  private texA: WebGLTexture | null = null; private texB: WebGLTexture | null = null;
  private fw = 0; private fh = 0; private cssW = 1; private cssH = 1; private dpr = 1;
  private instData = new Float32Array(4 * 256);
  private queries: WebGLQuery[] = []; private lastGpu: number | null = null; private frameNo = 0;
  private spk = new Float32Array(32); private mnd = new Float32Array(32);
  private tiles = new Float32Array(4 * 64); private mask = new Uint8Array(1);
  private fieldScale: number; private timing: boolean;
  private destroyed = false;
  tileCount = 0;

  constructor(S: SharedGL, out: CanvasRenderingContext2D, fieldScale: number, gpuTiming: boolean) {
    this.S = S; this.out = out; this.fieldScale = fieldScale; this.timing = gpuTiming;
    if (gpuTiming && !S.timer) S.timer = S.gl.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null;
  }

  lost() { return this.S.isLost; }

  resize(cssW: number, cssH: number, dpr: number) {
    const gl = this.S.gl;
    this.cssW = cssW; this.cssH = cssH; this.dpr = dpr;
    const fw = Math.max(1, Math.ceil(cssW * this.fieldScale)), fh = Math.max(1, Math.ceil(cssH * this.fieldScale));
    if (fw === this.fw && fh === this.fh) return;
    this.fw = fw; this.fh = fh;
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);
    this.texA = gl.createTexture()!; this.texB = gl.createTexture()!;
    for (const t of [this.texA, this.texB]) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      const levels = 1 + Math.floor(Math.log2(Math.max(fw, fh)));
      gl.texStorage2D(gl.TEXTURE_2D, Math.min(levels, 4), this.S.float ? gl.RGBA16F : gl.RGBA8, fw, fh);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
  }

  draw(sim: FerroSim, look: LookParams, colors: ResolvedColors, time: number) {
    const S = this.S, gl = S.gl;
    if (S.isLost || this.destroyed || !this.texA || !this.texB) return;
    const W = Math.max(1, Math.round(this.cssW * this.dpr)), H = Math.max(1, Math.round(this.cssH * this.dpr));
    S.fit(W, H);
    const n = sim.n, s = sim.params.spacing, R = s * look.splat;
    if (this.instData.length < n * 4) this.instData = new Float32Array(Math.ceil(n * 1.5) * 4);
    let c = 0, maxCat = 0;
    const d = this.instData;
    for (let i = 0; i < n; i++) {
      if (!sim.alive[i] || sim.delay[i] > 0) continue;
      d[c++] = sim.x[i]; d[c++] = sim.y[i]; d[c++] = R * sim.rad[i]; d[c++] = sim.cat[i];
      if (sim.cat[i] > maxCat) maxCat = sim.cat[i];
    }
    const count = c / 4;
    const res = sim.reservoir;
    if (res && res.cat > maxCat) maxCat = res.cat;
    const cats8 = maxCat >= 4;

    const timer = this.timing ? S.timer : null;
    let q: WebGLQuery | null = null;
    if (timer && this.frameNo++ % 8 === 0) {
      while (this.queries.length) {
        const q0 = this.queries[0];
        if (!gl.getQueryParameter(q0, gl.QUERY_RESULT_AVAILABLE)) break;
        const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
        const ns = gl.getQueryParameter(q0, gl.QUERY_RESULT);
        if (!disjoint) this.lastGpu = ns / 1e6;
        gl.deleteQuery(q0); this.queries.shift();
      }
      if (this.queries.length < 4) { q = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, q!); }
    }

    // 1. splat into the field
    gl.disable(gl.SCISSOR_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, S.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texA, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, cats8 ? this.texB : null, 0);
    gl.drawBuffers(cats8 ? [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1] : [gl.COLOR_ATTACHMENT0, gl.NONE]);
    gl.viewport(0, 0, this.fw, this.fh);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (count) {
      gl.useProgram(S.splat);
      gl.uniform2f(S.u(S.splat, "uSize"), this.cssW, this.cssH);
      gl.uniform1f(S.u(S.splat, "uOut"), S.float ? 1 : 0.125);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendEquation(gl.FUNC_ADD);
      gl.bindVertexArray(S.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, S.inst);
      if (d.byteLength > S.instBytes) { gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW); S.instBytes = d.byteLength; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, d, 0, c);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.texA); gl.generateMipmap(gl.TEXTURE_2D);
    if (cats8) { gl.bindTexture(gl.TEXTURE_2D, this.texB); gl.generateMipmap(gl.TEXTURE_2D); }

    // 2. composite into the bottom-left W × H of the shared buffer, only on the tiles that hold fluid
    if (res) { sim.spikeLevels(this.spk); sim.moundLevels(this.mnd); }
    const nt = this.buildTiles(sim, look, d, count);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (nt) {
      const p = cats8 ? S.comp8() : S.comp4;
      const u = (name: string) => S.u(p, name);
      gl.useProgram(p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.texA);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.texB);
      gl.uniform1i(u("uA"), 0); gl.uniform1i(u("uB"), 1);
      gl.uniform2f(u("uCss"), this.cssW, this.cssH);
      gl.uniform1f(u("uDpr"), this.dpr);
      gl.uniform1f(u("uT"), look.threshold);
      gl.uniform1f(u("uScale"), S.float ? 1 : 8);
      gl.uniform3fv(u("uCat"), colors.cat);
      gl.uniform3fv(u("uSpec"), colors.spec);
      gl.uniform3f(u("uInk"), ...colors.ink);
      gl.uniform1i(u("uData"), look.mode === "data" ? 1 : 0);
      gl.uniform1i(u("uDark"), look.theme === "dark" ? 1 : 0);
      gl.uniform1i(u("uDarkLook"), look.darkLook === "mercury" ? 1 : look.darkLook === "glow" ? 2 : 0);
      gl.uniform1f(u("uInt"), look.intensity);
      gl.uniform1f(u("uTime"), time);
      gl.uniform1f(u("uDome"), look.dome);
      gl.uniform1f(u("uSoft"), look.softness);
      gl.uniform1f(u("uCrown"), look.crown);
      gl.uniform1f(u("uShadow"), look.shadow);
      if (res) {
        gl.uniform1fv(u("uMound"), this.mnd);
        gl.uniform1f(u("uFloor"), res.y);
        gl.uniform1i(u("uPoolCat"), res.cat);
        gl.uniform1fv(u("uSpk"), this.spk);
        gl.uniform1f(u("uSpkL"), res.spikeSpacing);
        gl.uniform1f(u("uSpkH"), res.spikeHeight);
        gl.uniform1f(u("uRipple"), res.ripple);
      } else gl.uniform1f(u("uFloor"), -1);
      gl.uniform2f(u("uCssV"), this.cssW, this.cssH);
      gl.bindVertexArray(S.cvao);
      gl.bindBuffer(gl.ARRAY_BUFFER, S.tileBuf);
      if (this.tiles.byteLength > S.tileBytes) { gl.bufferData(gl.ARRAY_BUFFER, this.tiles.byteLength, gl.DYNAMIC_DRAW); S.tileBytes = this.tiles.byteLength; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.tiles, 0, nt * 4);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nt);
      gl.bindVertexArray(null);
    }
    gl.disable(gl.SCISSOR_TEST);
    if (q && timer) { gl.endQuery(timer.TIME_ELAPSED_EXT); this.queries.push(q); }

    // 3. copy the view into the accent's own canvas (same task, so the drawing buffer is still valid)
    const o = this.out;
    o.setTransform(1, 0, 0, 1, 0, 0);
    o.clearRect(0, 0, o.canvas.width, o.canvas.height);
    if (nt) o.drawImage(S.canvas, 0, S.canvas.height - H, W, H, 0, 0, W, H);
  }

  gpuMs() { return this.lastGpu; }

  /** Mark 32 px tiles under every splat (plus shadow margin) and the pool; merge runs per row. */
  private buildTiles(sim: FerroSim, look: LookParams, inst: Float32Array, count: number) {
    const T = 32, cols = Math.ceil(this.cssW / T), rows = Math.ceil(this.cssH / T);
    if (this.mask.length < cols * rows) this.mask = new Uint8Array(cols * rows);
    const m = this.mask; m.fill(0, 0, cols * rows);
    const margin = look.dome * 0.5 + 10;
    for (let k = 0; k < count; k++) {
      const x = inst[k * 4], y = inst[k * 4 + 1], r = inst[k * 4 + 2] + margin;
      const c0 = Math.max(0, Math.floor((x - r) / T)), c1 = Math.min(cols - 1, Math.floor((x + r) / T));
      const r0 = Math.max(0, Math.floor((y - r) / T)), r1 = Math.min(rows - 1, Math.floor((y + r) / T));
      for (let rr = r0; rr <= r1; rr++) for (let cc = c0; cc <= c1; cc++) m[rr * cols + cc] = 1;
    }
    const R = sim.reservoir;
    if (R) {
      let mound = 0; for (let k = 0; k < 32; k++) mound = Math.max(mound, this.mnd[k]);
      const top = R.y - R.spikeHeight * 1.4 - mound - R.ripple - margin;
      for (let rr = Math.max(0, Math.floor(top / T)); rr < rows; rr++) for (let cc = 0; cc < cols; cc++) m[rr * cols + cc] = 1;
    }
    let n = 0;
    for (let rr = 0; rr < rows; rr++) {
      let cc = 0;
      while (cc < cols) {
        if (!m[rr * cols + cc]) { cc++; continue; }
        const s0 = cc; while (cc < cols && m[rr * cols + cc]) cc++;
        if (this.tiles.length < (n + 1) * 4) { const t = new Float32Array(this.tiles.length * 2); t.set(this.tiles); this.tiles = t; }
        this.tiles[n * 4] = s0 * T; this.tiles[n * 4 + 1] = rr * T; this.tiles[n * 4 + 2] = Math.min(this.cssW, cc * T); this.tiles[n * 4 + 3] = Math.min(this.cssH, (rr + 1) * T);
        n++;
      }
    }
    this.tileCount = n;
    return n;
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    const gl = this.S.gl;
    if (!this.S.isLost) {
      if (this.texA) gl.deleteTexture(this.texA);
      if (this.texB) gl.deleteTexture(this.texB);
      for (const q of this.queries) gl.deleteQuery(q);
    }
    this.S.release();
  }
}

/** A renderer for `out`: the shared WebGL2 context when it can, Canvas2D otherwise. */
export function makeRenderer(out: CanvasRenderingContext2D, want: "auto" | "webgl2" | "canvas2d", fieldScale: number, gpuTiming: boolean): Renderer {
  if (want !== "canvas2d") {
    const S = acquireShared();
    if (S) return new GLRenderer(S, out, fieldScale, gpuTiming);
  }
  return new CanvasRenderer(out);
}

/* ------------------------------------------------------------------ Canvas2D fallback */

class CanvasRenderer implements Renderer {
  kind = "canvas2d" as const;
  private g: CanvasRenderingContext2D;
  private cssW = 1; private cssH = 1; private dpr = 1;
  private cellPx = 3; private gw = 1; private gh = 1; private field = new Float32Array(1);
  private spk = new Float32Array(32); private mnd = new Float32Array(32);
  constructor(g: CanvasRenderingContext2D) { this.g = g; }
  resize(w: number, h: number, dpr: number) {
    this.cssW = w; this.cssH = h; this.dpr = dpr;
    this.gw = Math.ceil(w / this.cellPx) + 1; this.gh = Math.ceil(h / this.cellPx) + 1;
  }
  gpuMs() { return null; }
  lost() { return false; }
  destroy() {}

  draw(sim: FerroSim, look: LookParams, colors: ResolvedColors, time: number) {
    const g = this.g, c = this.cellPx, gw = this.gw, gh = this.gh, T = look.threshold;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.clearRect(0, 0, this.cssW, this.cssH);
    const cats = new Set<number>();
    for (let i = 0; i < sim.n; i++) if (sim.alive[i]) cats.add(sim.cat[i]);
    if (sim.reservoir) { cats.add(sim.reservoir.cat); sim.spikeLevels(this.spk); sim.moundLevels(this.mnd); }
    if (this.field.length < gw * gh) this.field = new Float32Array(gw * gh);
    const R = sim.params.spacing * look.splat;
    for (const k of cats) {
      const f = this.field; f.fill(0, 0, gw * gh);
      for (let i = 0; i < sim.n; i++) {
        if (!sim.alive[i] || sim.cat[i] !== k || sim.delay[i] > 0) continue;
        const r = R * sim.rad[i], x = sim.x[i], y = sim.y[i];
        const x0 = Math.max(0, Math.floor((x - r) / c)), x1 = Math.min(gw - 1, Math.ceil((x + r) / c));
        const y0 = Math.max(0, Math.floor((y - r) / c)), y1 = Math.min(gh - 1, Math.ceil((y + r) / c));
        for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
          const q = ((xx * c - x) ** 2 + (yy * c - y) ** 2) / (r * r);
          if (q < 1) { const a = 1 - q; f[yy * gw + xx] += a * a * a; }
        }
      }
      const res = sim.reservoir;
      if (res && res.cat === k) {
        for (let xx = 0; xx < gw; xx++) {
          const X = xx * c, a = this.spk[Math.min(31, Math.floor(X / this.cssW * 32))];
          const p = ((X / res.spikeSpacing + 0.5) % 1 + 1) % 1, cone = Math.pow(1 - Math.abs(p * 2 - 1), 2.2);
          const lvl = a;
          const sy = res.y - lvl * res.spikeHeight * cone - res.ripple * Math.sin(X * 0.045 + time * 0.9) * 0.6 - this.mnd[Math.min(31, Math.floor(X / this.cssW * 32))];
          for (let yy = 0; yy < gh; yy++) {
            const d = yy * c - sy;
            f[yy * gw + xx] += d >= 0 ? T * (1 + d / 5) : T * Math.exp(d / 5);
          }
        }
      }
      const path = new Path2D();
      const lerp = (a: number, b: number) => (T - a) / (b - a);
      for (let yy = 0; yy < gh - 1; yy++) for (let xx = 0; xx < gw - 1; xx++) {
        const i = yy * gw + xx;
        const v = [f[i], f[i + 1], f[i + 1 + gw], f[i + gw]];
        const inside = (v[0] > T ? 1 : 0) | (v[1] > T ? 2 : 0) | (v[2] > T ? 4 : 0) | (v[3] > T ? 8 : 0);
        if (!inside) continue;
        const X = xx * c, Y = yy * c;
        if (inside === 15) { path.rect(X, Y, c + 0.02, c + 0.02); continue; }
        const P = [[X, Y], [X + c, Y], [X + c, Y + c], [X, Y + c]];
        const pts: number[] = [];
        for (let k2 = 0; k2 < 4; k2++) {
          const a = v[k2], b = v[(k2 + 1) & 3], pa = P[k2], pb = P[(k2 + 1) & 3];
          if (a > T) pts.push(pa[0], pa[1]);
          if ((a > T) !== (b > T)) { const t = lerp(a, b); pts.push(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t); }
        }
        path.moveTo(pts[0], pts[1]);
        for (let q = 2; q < pts.length; q += 2) path.lineTo(pts[q], pts[q + 1]);
        path.closePath();
      }
      const dark = look.theme === "dark";
      if (look.shadow > 0) {
        g.save(); g.translate(-0.08 * look.dome * 1.6, 0.16 * look.dome * 1.6);
        g.filter = "blur(4px)";
        g.fillStyle = dark ? "rgba(120,140,255,0.06)" : "rgba(0,0,0," + (0.10 * look.shadow * look.intensity).toFixed(3) + ")";
        g.fill(path); g.restore(); g.filter = "none";
      }
      const darkFill = look.darkLook === "mercury" ? "#8d9199" : look.darkLook === "glow" ? "#5d6378" : "#5f626a";
      const fill = look.mode === "data" ? colors.css[k] || "#888" : dark ? darkFill : "rgb(" + colors.ink.map((v) => Math.round(v * 255)).join(",") + ")";
      g.fillStyle = fill; g.fill(path);
      // small highlights at field maxima (the reference's window ticks)
      g.fillStyle = "rgba(255,255,255," + (0.75 * look.intensity).toFixed(3) + ")";
      const S = Math.max(2, Math.round(look.dome / c)); // one glint per dome-sized neighbourhood
      if (look.mode !== "data") for (let yy = S; yy < gh - S; yy += 2) for (let xx = S; xx < gw - S; xx += 2) {
        const i = yy * gw + xx, v = f[i];
        if (v < T * 2.2 || (res && res.cat === k && yy * c > res.y - 2)) continue;
        let top = true;
        for (let oy = -S; oy <= S && top; oy += 2) for (let ox = -S; ox <= S; ox += 2) if ((ox || oy) && f[i + oy * gw + ox] > v) { top = false; break; }
        if (top) g.fillRect(xx * c + look.dome * 0.15, yy * c - look.dome * 0.6, 1.2, 2.6);
      }
    }
  }
}
