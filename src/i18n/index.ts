import { en, type Dict, type ErrorCode } from "./en";
import { es } from "./es";

export type Lang = "en" | "es";
export const LANGS: readonly Lang[] = ["en", "es"];
export const DEFAULT_LANG: Lang = "en";

const DICTS: Record<Lang, Dict> = { en, es };

export function isLang(value: unknown): value is Lang {
  return typeof value === "string" && (LANGS as readonly string[]).includes(value);
}

export function getDict(lang: Lang): Dict {
  return DICTS[lang] ?? en;
}

export type ErrorParams = { min?: number; max?: number };

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && value in en.errors;
}

/** Fills `{min}` / `{max}` placeholders in an error string. */
export function formatError(t: Dict, code: ErrorCode, params: ErrorParams = {}): string {
  return t.errors[code].replace(/\{(min|max)\}/g, (_, k: "min" | "max") => String(params[k] ?? ""));
}

export type { Dict, ErrorCode };
