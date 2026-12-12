import { createHash } from "node:crypto";
import type { Lang } from "@/i18n";
import type { Level } from "@/data/missions";
import { redis } from "./redis";
import type { CustomMission } from "./missions";

/**
 * Shared mission pool per language (SPEC_V2 §4.3–4.4, §6). No TTL, no moderation (owner decision):
 * missions only reach a room when a host picks them, and the list is ordered by pick count.
 */
const missionsKey = (lang: Lang) => `ugc:${lang}:missions`;
const picksKey = (lang: Lang) => `ugc:${lang}:picks`;

export const POOL_PAGE = 20;
export const UGC_ID = /^[a-f0-9]{12}$/;

export type PoolMission = { id: string; text: string; level: Level; picks: number };
type StoredUgc = { text: string; level: Level; createdAt: number };

/** Lowercase, strip punctuation (any script), collapse spaces: so near-duplicates share an id. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export const ugcId = (text: string) => createHash("sha1").update(normalizeText(text)).digest("hex").slice(0, 12);

function parseStored(raw: unknown): StoredUgc | null {
  if (typeof raw !== "string") return null;
  try {
    const v = JSON.parse(raw) as StoredUgc;
    return typeof v.text === "string" && [1, 2, 3].includes(v.level) ? v : null;
  } catch {
    return null;
  }
}

/** Looks up pool missions by id; unknown ids are dropped. */
export async function getPoolMissions(lang: Lang, ids: string[]): Promise<{ id: string; text: string; level: Level }[]> {
  if (ids.length === 0) return [];
  // automaticDeserialization is off, so HMGET returns the raw array of values.
  const raw = (await redis.hmget(missionsKey(lang), ...ids)) as unknown;
  const values: unknown[] = Array.isArray(raw) ? raw : ids.map((id) => (raw as Record<string, unknown> | null)?.[id]);
  return ids.flatMap((id, i) => {
    const m = parseStored(values[i]);
    return m ? [{ id, text: m.text, level: m.level }] : [];
  });
}

/**
 * Adds host-written missions to the pool (or bumps their count if the same text is already there)
 * and counts one pick for every mission taken from the pool.
 */
export async function recordPoolUse(lang: Lang, shared: CustomMission[], pickedIds: string[]) {
  if (shared.length === 0 && pickedIds.length === 0) return;
  const p = redis.pipeline();
  const now = Date.now();
  for (const m of shared) {
    const id = ugcId(m.text);
    p.hsetnx(missionsKey(lang), id, JSON.stringify({ text: m.text, level: m.level, createdAt: now } satisfies StoredUgc));
    p.zincrby(picksKey(lang), 1, id);
  }
  for (const id of pickedIds) p.zincrby(picksKey(lang), 1, id);
  await p.exec();
}

/** One page of the pool, most-picked first. */
export async function listPool(lang: Lang, offset: number): Promise<{ items: PoolMission[]; nextOffset: number | null }> {
  // Raw reply: [member, score, member, score, ...]
  const flat = (await redis.zrange(picksKey(lang), offset, offset + POOL_PAGE - 1, {
    rev: true,
    withScores: true,
  })) as unknown as (string | number)[];
  const ranked: { id: string; picks: number }[] = [];
  for (let i = 0; i + 1 < flat.length; i += 2) ranked.push({ id: String(flat[i]), picks: Number(flat[i + 1]) });

  const found = await getPoolMissions(lang, ranked.map((r) => r.id));
  const byId = new Map(found.map((m) => [m.id, m]));
  const items = ranked.flatMap((r) => {
    const m = byId.get(r.id);
    return m ? [{ ...m, picks: r.picks }] : [];
  });
  return { items, nextOffset: ranked.length === POOL_PAGE ? offset + POOL_PAGE : null };
}
