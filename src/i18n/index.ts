import { en, type Dict } from "./en";

export type Lang = "en" | "es";
export const LANGS: readonly Lang[] = ["en", "es"];
export const DEFAULT_LANG: Lang = "en";

// Languages without a dictionary yet fall back to English.
const DICTS: Partial<Record<Lang, Dict>> = { en };

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

export function getDict(lang: Lang): Dict {
  return DICTS[lang] ?? en;
}

export type { Dict };
