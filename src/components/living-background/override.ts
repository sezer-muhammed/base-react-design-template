import type { LivingBackgroundPack } from "./packs";

/**
 * A page may ask for a different pack than the site default (a showroom picker, a 404 that wants the sea), or
 * for none. A tiny store rather than React context, because the background sits in the root layout, beside the
 * page, not above it. `undefined` means "no request: use the default"; `null` means "off".
 */
type Request = LivingBackgroundPack | null | undefined;

let current: Request = undefined;
let latest: object | null = null; // the request that set `current`, so an older one cannot undo a newer one
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export const livingBackgroundOverride = {
  get: (): Request => current,
  /** Ask for a pack (or null for none); returns the function that gives the request back. */
  request(pack: LivingBackgroundPack | null) {
    const mine = {};
    current = pack;
    latest = mine;
    notify();
    return () => {
      if (latest !== mine) return;
      current = undefined; latest = null;
      notify();
    };
  },
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => { listeners.delete(fn); };
  },
};
