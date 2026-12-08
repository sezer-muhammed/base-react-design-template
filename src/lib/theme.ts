/**
 * Light or dark. With no choice made the page follows the OS (prefers-color-scheme, in CSS). ThemeToggle
 * makes a choice, which sits on <html data-theme> and in localStorage. THEME_SCRIPT runs inline in <head>
 * and puts a stored choice back before the first paint, so a reload never flashes the other theme.
 */

export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

/** Inline in <head> (app/layout.tsx). Storage can throw (private mode, strict settings): then the OS decides. */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

/** The theme the page shows now: the reader's choice, or the OS's. Browser only. */
export function currentTheme(): Theme {
  const chosen = document.documentElement.dataset.theme;
  if (chosen === "light" || chosen === "dark") return chosen;
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage blocked: the choice holds for this page only.
  }
}

/** Calls back whenever the shown theme may have changed: a choice made here, in another tab, or by the OS. */
export function subscribeTheme(callback: () => void): () => void {
  const query = window.matchMedia(DARK_QUERY);
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    if (event.newValue === "light" || event.newValue === "dark") document.documentElement.dataset.theme = event.newValue;
    else delete document.documentElement.dataset.theme;
  };
  query.addEventListener("change", callback);
  window.addEventListener("storage", onStorage);
  return () => {
    observer.disconnect();
    query.removeEventListener("change", callback);
    window.removeEventListener("storage", onStorage);
  };
}
