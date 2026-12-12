"use client";

import { createContext, useContext } from "react";
import { DEFAULT_LANG, getDict, type Dict, type Lang } from "./index";

type LangState = { lang: Lang; t: Dict };

const LangContext = createContext<LangState>({ lang: DEFAULT_LANG, t: getDict(DEFAULT_LANG) });

/**
 * Provides the UI language to client components.
 * For now the language is fixed per page; per-device switching (SPEC_V2 §5) plugs in here.
 */
export function LangProvider({ lang = DEFAULT_LANG, children }: { lang?: Lang; children: React.ReactNode }) {
  return <LangContext.Provider value={{ lang, t: getDict(lang) }}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  return useContext(LangContext);
}
