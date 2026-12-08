/**
 * In-page navigation for long single pages: the section nav, the command palette and anchor links all jump
 * through `jumpTo`, so they share one scroll offset, one reduced-motion rule and one way to reach content that
 * mounts lazily.
 *
 * - Short hops (under ~2 screens) scroll smoothly unless the reader prefers reduced motion; long jumps are
 *   instant, so a jump does not drag every lazy section in between into the page on its way.
 * - When the target is inside a section that has not mounted yet, the page first jumps to `fallbackId` (the
 *   section, always in the server HTML), waits for the target to appear, then lands on it.
 * - After landing, it checks again for a moment and corrects the position if content above it grew.
 */

export const navigateEvent = "in-page:navigate";

export type NavigateDetail = { id: string };

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The element's scroll-margin-top (set from --showroom-scroll-mt), so a jump clears the sticky bar. */
function offsetFor(element: HTMLElement) {
  const margin = Number.parseFloat(getComputedStyle(element).scrollMarginTop);
  return Number.isFinite(margin) && margin > 0 ? margin : 16;
}

function targetTop(element: HTMLElement) {
  return Math.max(element.getBoundingClientRect().top + window.scrollY - offsetFor(element), 0);
}

function scrollToElement(element: HTMLElement, smooth: boolean) {
  window.scrollTo({ top: targetTop(element), behavior: smooth ? "smooth" : "instant" });
}

function waitForElement(id: string, timeoutMs: number) {
  return new Promise<HTMLElement | null>((resolve) => {
    const found = document.getElementById(id);
    if (found) return resolve(found);
    const observer = new MutationObserver(() => {
      const element = document.getElementById(id);
      if (element) {
        observer.disconnect();
        window.clearTimeout(timer);
        resolve(element);
      }
    });
    const timer = window.setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeoutMs);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

/** Re-check the landing spot a few times while lazy content around it mounts and settles. */
function settle(element: HTMLElement) {
  for (const delay of [250, 600, 1200]) {
    window.setTimeout(() => {
      if (!element.isConnected) return;
      const drift = element.getBoundingClientRect().top - offsetFor(element);
      if (Math.abs(drift) > 4) window.scrollTo({ top: targetTop(element), behavior: "instant" });
    }, delay);
  }
}

let jumpToken = 0;

/**
 * Scroll to the element with `id`. Returns the element it landed on, or null.
 * `history: "push"` adds an entry (nav clicks), "replace" swaps the hash, "none" leaves the URL alone.
 */
export async function jumpTo(
  id: string,
  { fallbackId, history = "push" }: { fallbackId?: string; history?: "push" | "replace" | "none" } = {},
) {
  const token = ++jumpToken;
  let element = document.getElementById(id);

  if (history !== "none") {
    const url = `${window.location.pathname}${window.location.search}#${id}`;
    if (history === "push") window.history.pushState(null, "", url);
    else window.history.replaceState(null, "", url);
  }
  window.dispatchEvent(new CustomEvent<NavigateDetail>(navigateEvent, { detail: { id } }));

  if (!element && fallbackId) {
    const section = document.getElementById(fallbackId);
    if (section) scrollToElement(section, false);
    element = await waitForElement(id, 3000);
    if (token !== jumpToken) return null;
    element ??= section;
  }
  if (!element) return null;

  const distance = Math.abs(element.getBoundingClientRect().top - offsetFor(element));
  const smooth = !prefersReducedMotion() && distance < window.innerHeight * 2;
  scrollToElement(element, smooth);
  settle(element);
  return element;
}

/** A soft ring that says "this is what you asked for" for a moment. */
export function pulse(element: HTMLElement) {
  const previous = { boxShadow: element.style.boxShadow, outline: element.style.outline, outlineOffset: element.style.outlineOffset, transition: element.style.transition };
  element.style.transition = "box-shadow 180ms ease, outline-color 180ms ease";
  element.style.boxShadow = "0 0 0 3px color-mix(in srgb, var(--ds-blue-700) 28%, transparent), 0 22px 50px -34px rgb(0 0 0 / 0.65)";
  element.style.outline = "1px solid var(--ds-blue-700)";
  element.style.outlineOffset = "2px";
  window.setTimeout(() => Object.assign(element.style, previous), 1800);
}
