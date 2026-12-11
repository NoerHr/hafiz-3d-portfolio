"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { dict, type Dict, type Lang } from "@/content/i18n";

type LangCtx = {
  lang: Lang;
  t: Dict;
  setLang: (l: Lang) => void;
};

const Ctx = createContext<LangCtx>({ lang: "en", t: dict.en, setLang: () => {} });

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("hafiz-lang");
      if (saved === "en" || saved === "id") {
        setLangState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      /* storage unavailable — stay on EN */
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    document.documentElement.lang = l === "id" ? "id" : "en";
    /* Language change replays a short content fade so the swap reads
       as a transition, not a hard cut. Reduced motion shortens it to
       near zero through the global rule. */
    const root = document.documentElement;
    root.classList.remove("lang-switching");
    void root.offsetWidth;
    root.classList.add("lang-switching");
    window.setTimeout(() => root.classList.remove("lang-switching"), 380);
    try {
      window.localStorage.setItem("hafiz-lang", l);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(() => ({ lang, t: dict[lang], setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang() {
  return useContext(Ctx);
}
