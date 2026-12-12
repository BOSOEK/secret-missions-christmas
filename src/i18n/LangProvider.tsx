"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_LANG, getDict, isLang, type Dict, type Lang } from "./index";

const STORAGE_KEY = "sm:lang";

type LangState = {
  lang: Lang;
  t: Dict;
  /** Explicit choice (toggle, landing CTA): remembered on this device. */
  setLang: (lang: Lang) => void;
  /** Room language, used only when the device has no preference of its own. */
  adoptRoomLang: (lang: Lang) => void;
};

const LangContext = createContext<LangState>({
  lang: DEFAULT_LANG,
  t: getDict(DEFAULT_LANG),
  setLang: () => {},
  adoptRoomLang: () => {},
});

/** Landing pages pick their language from the URL so they render server-side in it (SPEC_V2 §5). */
function routeLang(pathname: string | null): Lang | null {
  if (pathname === "/") return "en";
  if (pathname === "/es" || pathname?.startsWith("/es/")) return "es";
  return null;
}

function readStored(): Lang | null {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

/**
 * Everywhere else the language is per device:
 * saved choice → browser language (es*) → room language → English.
 */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [deviceLang, setDeviceLang] = useState<Lang>(DEFAULT_LANG);
  // True once the device has a preference that should win over the room's language.
  const hasPreference = useRef(false);

  useEffect(() => {
    const stored = readStored();
    const browserEs = typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("es");
    const detected: Lang | null = stored ?? (browserEs ? "es" : null);
    if (detected) {
      hasPreference.current = true;
      // localStorage and navigator are client-only, so this has to run after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDeviceLang(detected);
    }
  }, []);

  const lang = routeLang(pathname) ?? deviceLang;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    hasPreference.current = true;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Private mode: the choice still applies to this page view.
    }
    setDeviceLang(next);
  }, []);

  const adoptRoomLang = useCallback((roomLang: Lang) => {
    if (!hasPreference.current) setDeviceLang(roomLang);
  }, []);

  return (
    <LangContext.Provider value={{ lang, t: getDict(lang), setLang, adoptRoomLang }}>{children}</LangContext.Provider>
  );
}

export function useLang(): LangState {
  return useContext(LangContext);
}
