import type { Lang } from "@/i18n";
import { MISSIONS, type Mission } from "./missions";

// Default decks per language. Every deck uses the same ids and levels so a room can show
// each device its own language. Languages without a deck yet fall back to English.
const DECKS: Partial<Record<Lang, Mission[]>> = { en: MISSIONS };

export const DEFAULT_IDS: readonly number[] = MISSIONS.map((m) => m.id);

export function getDeck(lang: Lang): Mission[] {
  return DECKS[lang] ?? MISSIONS;
}
