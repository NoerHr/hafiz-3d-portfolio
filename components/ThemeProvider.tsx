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
 * Day/night theme (SPEC.md §9). Warm paper is the brand default because the portfolio is an
 * editorial dossier; dark is the ink version of the same system. The
 * choice persists in localStorage. The theme lives on <html data-theme="…"> and the CSS variables
 * in globals.css do the actual switching — this provider only owns the
 * state + the toggle. The portrait and game keep their own pine stage in both themes.
 */
export type Theme = "dark" | "light";

export const THEME_KEY = "hafiz-theme";

type ThemeCtx = {
  theme: Theme;
  toggleTheme: () => void;
};

const Ctx = createContext<ThemeCtx>({
  theme: "light",
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("light");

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
      meta.setAttribute("content", t === "light" ? "#f3efe4" : "#111713");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    /* One 450ms color crossfade on toggle only. The class is removed
       after, so normal hover/state transitions stay snappy and the
       initial paint never animates. Reduced motion: CSS kills it. */
    const root = document.documentElement;
    root.classList.add("theme-animating");
    window.setTimeout(() => root.classList.remove("theme-animating"), 480);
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
 * flashes the wrong theme. Reads the saved choice and otherwise uses the paper theme.
 */
export function ThemeInitScript() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t='light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`,
      }}
    />
  );
}
