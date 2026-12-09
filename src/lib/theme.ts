export const THEME_STORAGE_KEY = "yt-clip-theme";
export const THEME_MEDIA_QUERY = "(prefers-color-scheme: dark)";

export type Theme = "light" | "dark";

export function parseTheme(value: unknown): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/** A valid manual choice wins; otherwise the operating system decides. */
export function resolveTheme(stored: unknown, systemDark: boolean): Theme {
  return parseTheme(stored) ?? (systemDark ? "dark" : "light");
}

/** Called only after hydration or from a button event, never during SSR render. */
export function applyDocumentTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

// Runs before the first paint so a system-dark visitor never sees a white flash.
// The storage value is allow-listed before it can affect the document.
export const THEME_INIT_SCRIPT = `(()=>{try{const s=localStorage.getItem("${THEME_STORAGE_KEY}");const d=s==="dark"||s==="light"?s==="dark":matchMedia("${THEME_MEDIA_QUERY}").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}catch{const d=matchMedia("${THEME_MEDIA_QUERY}").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.style.colorScheme=d?"dark":"light";}})();`;
