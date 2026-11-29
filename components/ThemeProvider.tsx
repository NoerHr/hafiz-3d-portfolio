"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

/**
 * Day/night theme (SPEC.md §9). Dark is the brand default; light is an
 * off-white / navy reading theme. The choice persists in localStorage;
 * with no saved choice the OS `prefers-color-scheme` decides the first
 * visit. The theme lives on <html data-theme="…"> and the CSS variables
 * in globals.css do the actual switching — this provider only owns the
 * state + the toggle. R3F scenes (hero / gallery / game) are wrapped in
 * `.dark-scene` and keep the dark tokens in both themes.
 */
export type Theme = "dark" | "light";

export const THEME_KEY = "hafiz-theme";

type ThemeCtx = {
  theme: Theme;
  toggleTheme: () => void;
};

const Ctx = createContext<ThemeCtx>({
  theme: "dark",
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");

  // The blocking init script (ThemeInitScript, rendered first in <body>)
  // already set data-theme before paint — pick it up so React state
  // matches the rendered page (avoids a flash / hydration mismatch).
  useEffect(() => {
    const current = document.documentElement.getAttribute("data-theme");
    if (current === "light" || current === "dark") setThemeState(current);
  }, []);

  const applyTheme = useCallback((t: Theme) => {
    setThemeState(t);
    document.documentElement.setAttribute("data-theme", t);
    try {
      window.localStorage.setItem(THEME_KEY, t);
    } catch {
      /* storage unavailable — theme just lives for this session */
    }
    // Keep the mobile browser chrome in sync with the theme.
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", t === "light" ? "#f9f7f2" : "#0a1829");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    applyTheme(theme === "dark" ? "light" : "dark");
  }, [theme, applyTheme]);

  const value = useMemo(() => ({ theme, toggleTheme }), [theme, toggleTheme]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTheme() {
  return useContext(Ctx);
}

/**
 * Blocking init script — must run before first paint so the page never
 * flashes the wrong theme. Reads the saved choice, falls back to the OS
 * preference only when nothing is saved.
 */
export function ThemeInitScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
      }}
    />
  );
}
