import { useCallback, useEffect, useState } from "react";

import {
  applyDocumentTheme,
  parseTheme,
  THEME_MEDIA_QUERY,
  THEME_STORAGE_KEY,
  resolveTheme,
  type Theme,
} from "@/lib/theme";

function readStoredTheme(): Theme | null {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** System by default; a manual choice is personal to this device, not the share URL. */
export function useTheme() {
  // Null on SSR and the first client render keeps hydration identical.
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const media = window.matchMedia(THEME_MEDIA_QUERY);
    const sync = () => {
      const next = resolveTheme(readStoredTheme(), media.matches);
      applyDocumentTheme(next);
      setTheme(next);
    };
    const onSystemChange = () => {
      if (readStoredTheme() === null) sync();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) sync();
    };

    sync();
    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    const current =
      theme ?? (document.documentElement.classList.contains("dark") ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable in private contexts; the current page still switches.
    }
    applyDocumentTheme(next);
    setTheme(next);
  }, [theme]);

  return { theme, toggleTheme };
}
