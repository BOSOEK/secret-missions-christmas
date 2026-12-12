import type { Lang } from "@/i18n";
import { MISSIONS, type Mission } from "./missions";
import { MISSIONS_ES } from "./missions.es";

// Default decks per language. Every deck uses the same ids and levels so a room can show
// each device its own language.
const DECKS: Record<Lang, Mission[]> = { en: MISSIONS, es: MISSIONS_ES };

export const DEFAULT_IDS: readonly number[] = MISSIONS.map((m) => m.id);

export function getDeck(lang: Lang): Mission[] {
  return DECKS[lang] ?? MISSIONS;
}
