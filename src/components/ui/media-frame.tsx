"use client";

import Image from "next/image";
import { useCallback, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { colorName, medianCutPalette, rgbCss, salientColors, type PaletteColor } from "@/lib/image-palette";
import styles from "./media-frame.module.css";

/**
 * A picture framed by its own light. A blurred copy of the picture glows behind the frame and the caption,
 * and the caption names the picture and shows the colours a person would name in it (read from the pixels,
 * vivid ones favoured over shades of the same grey) as dots of light whose
 * size follows how much of the picture each colour covers. Nothing is written on the picture itself, so it
 * needs no frost. A soft lens of light follows the pointer over the picture (pointer devices only, never
 * under reduced motion).
 */
export function MediaFrame({
  alt,
  aspectRatio = "16 / 10",
  className,
  colors = 5,
  details,
  imageClassName,
  paletteLabel = "Colours in this photo",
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
  /** How many colours to read from the picture; 0 hides the palette. */
  colors?: number;
  /** One quiet line under the title: what, when, which version. */
  details?: ReactNode;
  imageClassName?: string;
  paletteLabel?: string;
  priority?: boolean;
  sizes?: string;
  src: string;
  title: ReactNode;
  "data-component-id"?: string;
  id?: string;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [ambient, setAmbient] = useState<string | null>(null);
  const [palette, setPalette] = useState<PaletteColor[]>([]);

  const onLoad = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      const img = event.currentTarget;
      setAmbient(img.currentSrc || img.src);
      if (colors < 1) return;
      try {
        const w = 64;
        const h = Math.max(1, Math.round((w * img.naturalHeight) / Math.max(1, img.naturalWidth)));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);
        setPalette(salientColors(medianCutPalette(ctx.getImageData(0, 0, w, h).data, 16), colors));
      } catch {
        // A cross-origin picture without CORS cannot be read; the frame simply shows no palette.
      }
    },
    [colors],
  );

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const frame = frameRef.current;
    if (!frame) return;
    const r = frame.getBoundingClientRect();
    frame.style.setProperty("--lens-x", `${event.clientX - r.left}px`);
    frame.style.setProperty("--lens-y", `${event.clientY - r.top}px`);
  };

  const maxShare = palette[0]?.share ?? 1;

  return (
    <figure className={cn(styles.root, className)} data-ready={ambient ? "true" : "false"} {...rest}>
      <div className={styles.stage}>
        <div aria-hidden="true" className={styles.ambient}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the already-loaded picture, reused as light */}
          {ambient ? <img alt="" src={ambient} /> : null}
        </div>
        <div className={styles.frame} onPointerMove={onPointerMove} ref={frameRef} style={{ aspectRatio }}>
          <Image alt={alt} className={imageClassName} fill onLoad={onLoad} priority={priority} sizes={sizes} src={src} />
          <div aria-hidden="true" className={styles.lens} />
        </div>
      </div>
      <figcaption className={styles.caption}>
        <div>
          <p className={styles.title}>{title}</p>
          {details ? <p className={styles.details}>{details}</p> : null}
        </div>
        {palette.length > 0 ? (
          <div className={styles.palette}>
            <ul aria-label={paletteLabel} className={styles.swatches}>
              {palette.map((color, i) => {
                const name = colorName(color.rgb);
                const pct = Math.round(color.share * 100);
                const size = 9 + 9 * Math.sqrt(color.share / maxShare);
                return (
                  <li key={`${rgbCss(color.rgb)}-${i}`}>
                    <span
                      aria-label={`${name}, about ${pct}%`}
                      className={styles.swatch}
                      role="img"
                      style={{ "--c": rgbCss(color.rgb), "--i": i, "--size": `${size.toFixed(1)}px` } as CSSProperties}
                      title={`${name}, about ${pct}%`}
                    />
                  </li>
                );
              })}
            </ul>
            <span aria-hidden="true" className={styles.paletteLabel}>
              {paletteLabel}
            </span>
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}
