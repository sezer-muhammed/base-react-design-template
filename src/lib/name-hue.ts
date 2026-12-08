/**
 * A stable hue for a name, so the same person or company always gets the same light (an avatar's dot, the
 * ring of a stacked avatar). FNV-1a over the characters, then a pick from a fixed list of light hues. The
 * hue is only ever light: the letters stay neutral. No red: on a dot, red reads as an error.
 */
export const NAME_HUES = [
  "var(--ds-sky-700)",
  "var(--ds-purple-700)",
  "var(--ds-teal-700)",
  "var(--ds-amber-700)",
  "var(--ds-green-700)",
  "var(--ds-blue-700)",
  "var(--ds-pink-700)",
] as const;

export function nameHash(name: string): number {
  let h = 2166136261;
  for (const ch of name.trim().toLowerCase()) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  // Mix the high bits down (a murmur-style finaliser), so short names that differ in one letter spread out.
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  return h >>> 0;
}

/** The light for `name`; `shift` picks a second, different hue for the same name. */
export function nameHue(name: string, shift = 0): string {
  return NAME_HUES[(nameHash(name) + shift * 3) % NAME_HUES.length];
}

/** One letter for one word ("Acme" → "A"), first and last initials for more ("Bora Sezer" → "BS"). */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : [parts[0]];
  return letters.map((part) => Array.from(part)[0]).join("").toUpperCase();
}
