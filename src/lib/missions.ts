import type { Lang } from "@/i18n";
import { DEFAULT_IDS, getDeck } from "@/data/decks";
import type { Level } from "@/data/missions";

/**
 * Mission keys (SPEC_V2 §6):
 * - `d:{id}`  default deck mission, rendered in the viewer's language
 * - `c:{id}`  room-only mission written or picked by the host, stored in `room:{code}:custom`
 * v1 rooms stored bare numeric ids; `normalizeKey` maps those to `d:{id}`.
 */
export type MissionView = { key: string; text: string; level: Level; custom: boolean };
export type CustomMission = { text: string; level: Level };
export type MissionSource = "default" | "mixed" | "custom";

// Limits for host-written missions (SPEC_V2 §4.2), shared by the create form and the API.
export const MISSION_TEXT_MIN = 3;
export const MISSION_TEXT_MAX = 120;
export const MAX_ROOM_MISSIONS = 60;
export const MIN_CUSTOM_ONLY = 5;
export const DEFAULT_CUSTOM_LEVEL: Level = 2;

export const cleanMissionText = (raw: string) => raw.trim().replace(/\s+/g, " ");

export const defaultKey = (id: number) => `d:${id}`;
export const DEFAULT_KEYS: readonly string[] = DEFAULT_IDS.map(defaultKey);
const DEFAULT_ID_SET = new Set(DEFAULT_IDS);

export function normalizeKey(raw: unknown): string | null {
  if (typeof raw === "number" && Number.isInteger(raw)) return defaultKey(raw);
  if (typeof raw !== "string") return null;
  if (/^\d+$/.test(raw)) return defaultKey(Number(raw));
  if (/^[dc]:.+$/.test(raw)) return raw;
  return null;
}

export function isKnownKey(key: string, custom: Record<string, CustomMission>): boolean {
  return key.startsWith("d:") ? DEFAULT_ID_SET.has(Number(key.slice(2))) : key in custom;
}

export function resolveMission(key: string, lang: Lang, custom: Record<string, CustomMission> = {}): MissionView {
  if (key.startsWith("c:") && custom[key]) {
    return { key, text: custom[key].text, level: custom[key].level, custom: true };
  }
  const deck = getDeck(lang);
  const id = key.startsWith("d:") ? Number(key.slice(2)) : NaN;
  const m = deck.find((x) => x.id === id) ?? deck[0];
  return { key: defaultKey(m.id), text: m.text, level: m.level, custom: false };
}
