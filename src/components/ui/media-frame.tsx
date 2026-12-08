"use client";

import Image from "next/image";
import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { edgeAura, rgbCss, type AuraLight } from "@/lib/image-palette";
import styles from "./media-frame.module.css";

/**
 * A picture with a faint aura of its own colours. Each corner and side of the frame glows softly in the
 * colour the picture has there (read from its pixels once it loads), like a screen's ambient light, and the
 * frame's shadow takes the same tint. The aura stays quiet: it frames the picture and never competes with it.
 * Nothing is written on the picture, so it needs no frost. A soft lens of light follows the pointer over the
 * picture (pointer devices only, never under reduced motion).
 */
export function MediaFrame({
  alt,
  aspectRatio = "16 / 10",
  className,
  details,
  imageClassName,
  priority = false,
  sizes = "(min-width: 1280px) 640px, 100vw",
  src,
  title,
  ...rest
}: {
  alt: string;
  /** CSS aspect ratio of the frame, e.g. "16 / 10" or "4 / 5". */
  aspectRatio?: string;
  className?: string;
  /** One quiet line under the title: what, when, which version. */
  details?: ReactNode;
  imageClassName?: string;
  priority?: boolean;
  sizes?: string;
  src: string;
  title: ReactNode;
  "data-component-id"?: string;
  id?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [aura, setAura] = useState<AuraLight[]>([]);

  const onLoad = useCallback((event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    try {
      const w = 48;
      const h = Math.max(1, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth)));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      setAura(edgeAura(ctx.getImageData(0, 0, w, h).data, w, h));
    } catch {
      // A cross-origin picture without CORS cannot be read; the frame keeps its neutral shadow.
    }
  }, []);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    frame.style.setProperty("--lens-x", `${event.clientX - r.left}px`);
    frame.style.setProperty("--lens-y", `${event.clientY - r.top}px`);
  };

  // The aura's lights, one soft radial glow per corner and side, and the frame's shadow tinted by the bottom edge.
  const auraImage = aura.map((l) => `radial-gradient(42% 46% at ${l.x}% ${l.y}%, ${rgbCss(l.rgb)}, transparent)`).join(", ");
  const shadowLight = aura.find((l) => l.x === 50 && l.y === 100) ?? aura[0];

  return (
    <figure className={cn(styles.root, className)} data-ready={aura.length > 0 ? "true" : "false"} {...rest}>
      <div
        className={styles.stage}
        style={shadowLight ? ({ "--aura-shadow": rgbCss(shadowLight.rgb) } as CSSProperties) : undefined}
      >
        <div aria-hidden="true" className={styles.aura} style={auraImage ? { backgroundImage: auraImage } : undefined} />
        <div className={styles.frame} onPointerMove={onPointerMove} ref={frameRef} style={{ aspectRatio }}>
          <Image alt={alt} className={imageClassName} fill onLoad={onLoad} priority={priority} sizes={sizes} src={src} />
          <div aria-hidden="true" className={styles.lens} />
        </div>
      </div>
      <figcaption className={styles.caption}>
        <p className={styles.title}>{title}</p>
        {details ? <p className={styles.details}>{details}</p> : null}
      </figcaption>
    </figure>
  );
}
