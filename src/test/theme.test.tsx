import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ThemeToggle } from "@/components/clip/shared";
import { LangContext } from "@/hooks/use-lang";
import { resolveTheme, THEME_MEDIA_QUERY, THEME_STORAGE_KEY } from "@/lib/theme";

const originalMatchMedia = window.matchMedia;
type Listener = (event: MediaQueryListEvent) => void;

function mockSystemTheme(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<Listener>();
  const media = {
    get matches() {
      return dark;
    },
    media: THEME_MEDIA_QUERY,
    onchange: null,
    addListener: (listener: Listener | null) => {
      if (listener) listeners.add(listener);
    },
    removeListener: (listener: Listener | null) => {
      if (listener) listeners.delete(listener);
    },
    addEventListener: (_type: string, listener: Listener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: Listener) => listeners.delete(listener),
    dispatchEvent: () => true,
  } as MediaQueryList;
  window.matchMedia = vi.fn(() => media);
  return {
    setDark(next: boolean) {
      dark = next;
      const event = { matches: next, media: THEME_MEDIA_QUERY } as MediaQueryListEvent;
      for (const listener of listeners) listener(event);
    },
  };
}

function renderToggle() {
  return render(
    <LangContext.Provider value="zh">
      <ThemeToggle />
    </LangContext.Provider>,
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.matchMedia = originalMatchMedia;
  document.documentElement.classList.remove("dark");
  document.documentElement.style.removeProperty("color-scheme");
});

describe("theme preference", () => {
  it("keeps an explicit light choice even when the system is dark", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("follows the system on a first visit", async () => {
    mockSystemTheme(true);
    renderToggle();

    expect(await screen.findByRole("button", { name: "切換淺色模式" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("remembers a manual choice across a remount", async () => {
    mockSystemTheme(false);
    const first = renderToggle();
    fireEvent.click(await screen.findByRole("button", { name: "切換深色模式" }));

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement).toHaveClass("dark");
    first.unmount();
    document.documentElement.classList.remove("dark");

    renderToggle();
    expect(await screen.findByRole("button", { name: "切換淺色模式" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("tracks system changes only while there is no manual choice", async () => {
    const system = mockSystemTheme(false);
    renderToggle();
    await screen.findByRole("button", { name: "切換深色模式" });

    act(() => system.setDark(true));
    expect(screen.getByRole("button", { name: "切換淺色模式" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });

  it("treats an invalid stored value as no manual choice", async () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    mockSystemTheme(true);
    renderToggle();

    expect(await screen.findByRole("button", { name: "切換淺色模式" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
  });
});
