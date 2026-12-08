import { layersOf, spriteLayers, type DotInk, type DotLayer } from "../../engine/dots";

/**
 * Dot sprites for the sea creatures, seen from above. Every letter is one round dot; the dot's size carries the
 * shading (big body dots, smaller edges, fins and legs), so a sprite reads rounded rather than flat.
 */

// tone: "body" uses the creature's colour, "ink" is near black; r: radius as a share of the grid step; a: opacity.
const INK: Record<string, DotInk> = {
  H: { tone: "body", r: 0.48, a: 0.4 }, h: { tone: "body", r: 0.32, a: 0.46 }, e: { tone: "ink", r: 0.26, a: 0.75 },
};

// The crab's shell faces up; legs and claws are drawn as moving chains (see crab.ts), not as sprite dots.
const CRAB_SHELL = [
  "...e.e...",
  "..hHHHh..",
  ".HHHHHHH.",
  "hHHHHHHHh",
  "hHHHHHHHh",
  ".hHHHHHh.",
  "...hhh...",
];

export const SHARK_JOINTS = 28; // spine stations, nose first, one dot apart
export const SHARK_FIN_HINGE = { joint: 7, side: 2.4 }; // pectoral fin root: its station, and dots out from the midline

// Half-width of the body at each station from the nose back, in dots: a broad, rounded snout (seen from above a
// shark's head is blunt, not pointed), widest at the eyes and gills, then a long taper to a slim tail stock.
// The last four stations carry no body, only the tail fin.
export const SHARK_WIDTH = [0.95, 1.75, 2.3, 2.82, 2.95, 2.9, 2.72, 2.62, 2.6, 2.55, 2.45, 2.35, 2.22, 2.1, 1.95, 1.8, 1.65, 1.5, 1.32, 1.15, 0.98, 0.8, 0.62, 0.48];

/**
 * Shark dots in body coordinates, 5 numbers each: [station, along, side, radius, fin].
 * A dot rides on its spine station: along is its offset towards the tail and side its offset across the body, both
 * in dots (negative side = left of travel). fin is 0, or ±1 for the left/right pectoral fin, which swings about
 * SHARK_FIN_HINGE. Built from the width profile rather than drawn as a grid, so it bends cleanly with the spine:
 * - body: rows one dot apart across each station; dots shrink from the centre line to the flanks, and the outermost
 *   one shrinks further with how much of its cell the outline covers;
 * - ridge: the centre line is darker, darkest at the two dorsal fins;
 * - eyes on the sides of the head, long swept-back pectoral fins, small pelvic fins;
 * - tail: a crescent of two swept lobes on the last body station, the upper lobe (drawn on the left) the larger.
 */
function sharkDots() {
  const cells: { ink: boolean; a: number; values: number[] }[] = [];
  const put = (a: number, values: number[], ink = false) => cells.push({ ink, a, values });
  SHARK_WIDTH.forEach((w, j) => {
    const dorsal = (j >= 10 && j <= 13) || j === 20;
    put(dorsal ? 0.78 : j >= 1 ? 0.5 : 0.42, [j, 0, 0, dorsal ? (j === 20 ? 0.32 : 0.4) : Math.min(0.5, 0.2 + 0.42 * w), 0]);
    for (let k = 1; k <= 3; k++) {
      const cover = Math.min(1, w - k + 0.5); // share of this cell inside the outline
      if (cover < 0.3) break;
      for (const side of [-k, k]) put(cover < 1 ? 0.42 : 0.34, [j, 0, side, (0.5 - 0.045 * k) * (0.45 + 0.55 * cover), 0]);
    }
  });
  for (const side of [-1, 1]) {
    put(0.75, [2, 0, side * (SHARK_WIDTH[2] + 0.15), 0.26, 0], true); // eye
    // Pectoral fin: a swept triangle, root along the flank, tip well behind and outside it; rows continue the body's.
    for (let row = 3; row <= 7; row++) {
      const out = row - SHARK_FIN_HINGE.side, u = (out - 0.2) / 4.4;
      const lead = -1 + 8.2 * u, trail = 4 + 4.4 * u - 0.5 * Math.sin(Math.PI * u);
      for (let a = Math.ceil(lead - 0.35); a <= trail + 0.35; a++) {
        const rim = a < lead + 0.3 || a > trail - 0.3;
        put(0.5, [SHARK_FIN_HINGE.joint, a, side * row, (0.43 - 0.17 * u) * (rim ? 0.85 : 1), side]);
      }
    }
    put(0.5, [17, 0, side * 2.4, 0.27, 0]); put(0.5, [18, 0, side * 2.6, 0.19, 0]); // pelvic fin
    // Tail lobe: leaves the tail stock sideways and curves back to a point.
    const reach = side < 0 ? 4.6 : 3.3, span = side < 0 ? 3.9 : 2.7, count = side < 0 ? 7 : 5;
    for (let i = 1; i <= count; i++) {
      const t = i / count;
      put(0.5, [SHARK_WIDTH.length - 1, reach * (0.3 * t + 0.7 * t * t), side * span * (1.6 * t - 0.6 * t * t), 0.4 - 0.18 * t, 0]);
    }
  }
  return layersOf(cells);
}

export const SHARK_LAYERS: DotLayer[] = sharkDots();

/** Crab shell dots, 3 numbers each: [x, y, radius] in dots from the shell centre (x right, y towards the back). */
export const CRAB_SHELL_LAYERS: DotLayer[] = spriteLayers(CRAB_SHELL, INK);
