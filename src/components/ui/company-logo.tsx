"use client";

import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { initialsOf, nameHue } from "@/lib/name-hue";

/** Best-effort logo avatar with an initials fallback.
 *
 * Vendor-neutral: pass an explicit `src`, or a `resolveSrc(domain)` resolver
 * that maps a domain to an image URL (e.g. a logo CDN). The domain is taken
 * from `domain` when known, otherwise guessed from `name` ("Acme Inc" ->
 * "acme.com"). On any miss (no resolver, wrong guess, network error) it falls
 * back to a frosted initials square with a small dot of light whose hue comes from the name — purely
 * decorative, never breaks a row.
 *
 * Example wiring to a logo CDN:
 *   <CompanyLogo name="Acme" resolveSrc={(d) => `https://img.logo.dev/${d}?token=...`} />
 */
function guessDomain(name: string): string | null {
  const cleaned = (name || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleaned ? `${cleaned}.com` : null;
}

export function CompanyLogo({
  className,
  domain,
  name,
  resolveSrc,
  size = 28,
  src,
}: {
  className?: string;
  /** Pass when known (accurate); otherwise a domain is guessed from `name`. */
  domain?: string;
  name: string;
  /** Maps a resolved domain to an image URL. Ignored when `src` is provided. */
  resolveSrc?: (domain: string) => string;
  size?: number;
  /** Explicit image URL; takes priority over `resolveSrc`. */
  src?: string;
}) {
  const resolvedDomain = domain || guessDomain(name);
  const imageSrc =
    src ?? (resolveSrc && resolvedDomain ? resolveSrc(resolvedDomain) : null);

  const [failed, setFailed] = useState(false);
  // Re-sorted/filtered list rows reuse component positions, so the same slot
  // can re-render for a different entity. Reset the failed flag during render
  // whenever the source changes, otherwise a new entry wrongly shows initials.
  const [prevSrc, setPrevSrc] = useState(imageSrc);
  if (imageSrc !== prevSrc) {
    setPrevSrc(imageSrc);
    setFailed(false);
  }

  const box = { width: size, height: size };
  const radius = Math.round(size * 0.3);

  if (!imageSrc || failed) {
    // A frosted square with the initials in neutral ink; the only colour is a small dot of light in the
    // corner, its hue picked from the name so the same company always gets the same light.
    return (
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-grid shrink-0 place-items-center border border-[var(--ds-gray-alpha-400)] bg-[hsla(var(--ds-background-100-value),0.86)] font-semibold leading-none text-[var(--ds-gray-1000)] shadow-[inset_0_1px_0_var(--rim-light)] backdrop-blur-[10px]",
          className,
        )}
        style={{ ...box, borderRadius: radius, fontSize: Math.max(10, Math.round(size * (initialsOf(name).length > 1 ? 0.36 : 0.42))) }}
      >
        {initialsOf(name || "?")}
        <span
          className="light-dot absolute"
          style={{ "--c": nameHue(name), bottom: -3, height: 8, minHeight: 8, minWidth: 8, right: -3, width: 8 } as CSSProperties}
        />
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      aria-hidden="true"
      className={cn(
        "shrink-0 border border-[var(--ds-gray-alpha-300)] bg-white object-contain",
        className,
      )}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      src={imageSrc}
      style={{ ...box, borderRadius: radius }}
      width={size}
    />
  );
}
