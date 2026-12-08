"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Mounts its children only when the placeholder comes within `margin` of the viewport, then keeps them.
 * Paired with next/dynamic, the section's code is not even downloaded before that, so the long page loads in
 * pieces. The placeholder holds roughly the section's height (`estimate`) so anchors further down stay close
 * to where they will end up; in-page jumps correct the last few pixels once the content is in.
 */
export function LazyMount({
  children,
  estimate,
  margin = "1200px 0px",
}: {
  children: ReactNode;
  /** A CSS length, e.g. "900px" or "clamp(900px, 120vw, 1600px)". */
  estimate: string;
  margin?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || mounted) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMounted(true);
          observer.disconnect();
        }
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [margin, mounted]);

  if (mounted) return <>{children}</>;

  return <div aria-hidden="true" className="lazy-placeholder" data-lazy-placeholder="" ref={ref} style={{ minHeight: estimate }} />;
}

/** What a lazy section shows between mounting and its code arriving: the same footprint, quietly. */
export function LoadingFootprint({ estimate }: { estimate: string }) {
  return <div aria-busy="true" aria-label="Loading section" className="lazy-placeholder" role="status" style={{ minHeight: estimate }} />;
}
