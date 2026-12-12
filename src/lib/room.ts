import { nanoid } from "nanoid";
import { DEFAULT_LANG, isLang, type Lang } from "@/i18n";
import type { Level } from "@/data/missions";
import { redis } from "./redis";
import { generateCode } from "./code";
import { RoomError } from "./errors";
import {
  DEFAULT_CUSTOM_LEVEL,
  DEFAULT_KEYS,
  MAX_ROOM_MISSIONS,
  MIN_CUSTOM_ONLY,
  MISSION_TEXT_MAX,
  MISSION_TEXT_MIN,
  cleanMissionText,
  isKnownKey,
  normalizeKey,
  resolveMission,
  type CustomMission,
  type MissionSource,
} from "./missions";
import { UGC_ID, getPoolMissions, normalizeText, recordPoolUse } from "./ugc";
import type { Player, PlayerStatus, PublicPlayer, RoomStatus, RoomView, StoredPlayer } from "./types";

export { RoomError };

export const ROOM_TTL = 60 * 60 * 24 * 30; // 30 days
export const MAX_PLAYERS = 30;

const roomKey = (code: string) => `room:${code}`;
const playersKey = (code: string) => `room:${code}:players`;
const deckKey = (code: string) => `room:${code}:deck`;
const customKey = (code: string) => `room:${code}:custom`;

export function cleanName(raw: unknown, max = 20): string {
  if (typeof raw !== "string") throw new RoomError(400, "name_required");
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1) throw new RoomError(400, "name_required");
  if (name.length > max) throw new RoomError(400, "name_too_long", { max });
  return name;
}

/** hgetall returns a flat [k, v, k, v] array when automatic deserialization is off. */
async function hgetallObj(key: string): Promise<Record<string, string>> {
  const raw = (await redis.hgetall(key)) as unknown;
  if (!raw) return {};
  if (Array.isArray(raw)) {
    const obj: Record<string, string> = {};
    for (let i = 0; i + 1 < raw.length; i += 2) obj[String(raw[i])] = String(raw[i + 1]);
    return obj;
  }
  return Object.fromEntries(Object.entries(raw as object).map(([k, v]) => [k, typeof v === "string" ? v : JSON.stringify(v)]));
}

type Room = {
  tableName: string;
  hostToken: string;
  status: RoomStatus;
  lang: Lang;
  missionSource: MissionSource;
};

async function readRoom(code: string): Promise<Room> {
  const room = await hgetallObj(roomKey(code));
  if (!room.tableName) throw new RoomError(404, "table_cleared");
  return {
    tableName: String(room.tableName),
    hostToken: String(room.hostToken),
    status: room.status === "revealed" ? "revealed" : "playing",
    // v1 rooms have neither field: they are English rooms on the default deck.
    lang: isLang(room.lang) ? room.lang : DEFAULT_LANG,
    missionSource: room.missionSource === "mixed" || room.missionSource === "custom" ? room.missionSource : "default",
  };
}

/** Room-only missions. Default-deck rooms never have any, so skip the round trip. */
async function readCustom(code: string, source: MissionSource): Promise<Record<string, CustomMission>> {
  if (source === "default") return {};
  const raw = await hgetallObj(customKey(code));
  return Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, JSON.parse(v) as CustomMission]));
}

/** Upgrades v1 records (numeric `missionId`) to `missionKey` on read. */
function toPlayer(raw: string): Player {
  const { missionId, missionKey, ...rest } = JSON.parse(raw) as StoredPlayer;
  return { ...rest, missionKey: normalizeKey(missionKey ?? missionId) ?? DEFAULT_KEYS[0] };
}

async function readPlayers(code: string): Promise<Player[]> {
  const raw = await hgetallObj(playersKey(code));
  return Object.values(raw)
    .map(toPlayer)
    .sort((a, b) => a.joinedAt - b.joinedAt);
}

async function readPlayer(code: string, playerId: string): Promise<Player | null> {
  const raw = await redis.hget<string>(playersKey(code), playerId);
  return raw ? toPlayer(String(raw)) : null;
}

async function writePlayer(code: string, player: Player) {
  await redis.hset(playersKey(code), { [player.id]: JSON.stringify(player) });
}

/** Every mission key the room can hand out, used when the deck runs dry. */
function roomPool(source: MissionSource, custom: Record<string, CustomMission>): string[] {
  const customKeys = Object.keys(custom);
  if (source === "custom" && customKeys.length > 0) return customKeys;
  if (source === "mixed") return [...DEFAULT_KEYS, ...customKeys];
  return [...DEFAULT_KEYS];
}

/** Draw a mission from the room deck; if the deck is empty, allow duplicates from the room's pool. */
async function drawMission(code: string, source: MissionSource, exclude?: string): Promise<string> {
  const custom = await readCustom(code, source);
  for (let i = 0; i < 3; i++) {
    const popped = await redis.spop<string>(deckKey(code));
    if (popped == null) break;
    // v1 decks hold bare numeric ids.
    const key = normalizeKey(String(popped));
    if (key && key !== exclude && isKnownKey(key, custom)) return key;
  }
  const all = roomPool(source, custom);
  const pool = all.length > 1 ? all.filter((k) => k !== exclude) : all;
  return pool[Math.floor(Math.random() * pool.length)];
}

function newPlayer(name: string, missionKey: string, isHost: boolean): Player {
  return {
    id: nanoid(8),
    name,
    token: nanoid(24),
    missionKey,
    rerolled: false,
    status: "pending",
    isHost,
    joinedAt: Date.now(),
  };
}

/* ─────────────── create-room input (SPEC_V2 §4, §7) ─────────────── */

function parseSource(raw: unknown): MissionSource {
  return raw === "mixed" || raw === "custom" ? raw : "default";
}

function parseLevel(raw: unknown): Level {
  return raw === 1 || raw === 2 || raw === 3 ? raw : DEFAULT_CUSTOM_LEVEL;
}

function parseWrittenMissions(raw: unknown): CustomMission[] {
  if (!Array.isArray(raw)) return [];
  if (raw.length > MAX_ROOM_MISSIONS) throw new RoomError(400, "too_many_missions", { max: MAX_ROOM_MISSIONS });
  return raw.map((item) => {
    const obj = (item ?? {}) as { text?: unknown; level?: unknown };
    const text = typeof obj.text === "string" ? cleanMissionText(obj.text) : "";
    if (text.length < MISSION_TEXT_MIN || text.length > MISSION_TEXT_MAX)
      throw new RoomError(400, "mission_length", { min: MISSION_TEXT_MIN, max: MISSION_TEXT_MAX });
    return { text, level: parseLevel(obj.level) };
  });
}

function parsePickedIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((id): id is string => typeof id === "string" && UGC_ID.test(id)))].slice(0, MAX_ROOM_MISSIONS);
}

/** Drops missions whose text matches one already in the list (same normalization as the pool). */
function dedupe(missions: CustomMission[]): CustomMission[] {
  const seen = new Set<string>();
  return missions.filter((m) => {
    const k = normalizeText(m.text);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export async function createRoom(body: Record<string, unknown>) {
  const tableName = cleanName(body.tableName, 40);
  const hostName = cleanName(body.hostName);
  const lang: Lang = isLang(body.lang) ? body.lang : DEFAULT_LANG;
  const requested = parseSource(body.missionSource);

  // Host-written and pool-picked missions are only used for mixed/custom rooms.
  const written = requested === "default" ? [] : dedupe(parseWrittenMissions(body.customMissions));
  const picked = requested === "default" ? [] : await getPoolMissions(lang, parsePickedIds(body.pickedUgcIds));
  const roomMissions = dedupe([...written, ...picked.map(({ text, level }) => ({ text, level }))]);
  if (roomMissions.length > MAX_ROOM_MISSIONS) throw new RoomError(400, "too_many_missions", { max: MAX_ROOM_MISSIONS });
  if (requested === "custom" && roomMissions.length < MIN_CUSTOM_ONLY)
    throw new RoomError(400, "not_enough_missions", { min: MIN_CUSTOM_ONLY });
  // "Ours + yours" with nothing added is just the default deck.
  const missionSource: MissionSource = requested === "mixed" && roomMissions.length === 0 ? "default" : requested;

  // Atomically claim a free code (HSETNX only succeeds on a fresh key).
  let code = "";
  for (let i = 0; i < 8; i++) {
    const candidate = generateCode();
    if ((await redis.hsetnx(roomKey(candidate), "createdAt", String(Date.now()))) === 1) {
      code = candidate;
      break;
    }
  }
  if (!code) throw new RoomError(503, "create_failed");

  const custom = Object.fromEntries(roomMissions.map((m) => [`c:${nanoid(8)}`, JSON.stringify(m)]));
  const customKeys = Object.keys(custom);
  const deck = missionSource === "custom" ? customKeys : missionSource === "mixed" ? [...DEFAULT_KEYS, ...customKeys] : [...DEFAULT_KEYS];

  const hostToken = nanoid(24);
  const setup = redis.pipeline();
  setup.hset(roomKey(code), { tableName, hostToken, status: "playing", lang, missionSource });
  setup.sadd(deckKey(code), deck[0], ...deck.slice(1));
  if (customKeys.length > 0) {
    setup.hset(customKey(code), custom);
    setup.expire(customKey(code), ROOM_TTL);
  }
  setup.expire(roomKey(code), ROOM_TTL);
  setup.expire(deckKey(code), ROOM_TTL);
  await setup.exec();

  const host = newPlayer(hostName, await drawMission(code, missionSource), true);
  await writePlayer(code, host);
  await redis.expire(playersKey(code), ROOM_TTL);

  // The room works without the pool, so a pool write failure must not fail room creation.
  if (missionSource !== "default") {
    await recordPoolUse(lang, body.share === true ? written : [], picked.map((p) => p.id)).catch((err) =>
      console.error("pool write failed", err),
    );
  }

  return {
    code,
    hostToken,
    playerId: host.id,
    playerToken: host.token,
    missionSource,
    customCount: written.length,
    pickedCount: picked.length,
  };
}

export async function joinRoom(code: string, nameRaw: unknown) {
  const name = cleanName(nameRaw);
  const room = await readRoom(code);
  if (room.status === "revealed") throw new RoomError(409, "already_revealed");
  if ((await redis.hlen(playersKey(code))) >= MAX_PLAYERS) throw new RoomError(409, "table_full", { max: MAX_PLAYERS });

  const player = newPlayer(name, await drawMission(code, room.missionSource), false);
  await writePlayer(code, player);
  return { playerId: player.id, playerToken: player.token };
}

/**
 * @param lang language for default-deck mission text; defaults to the room's language.
 *             Host-written missions are always shown as written.
 */
export async function getRoomView(
  code: string,
  playerId?: string | null,
  token?: string | null,
  lang?: Lang,
): Promise<RoomView> {
  const room = await readRoom(code);
  const [players, custom] = await Promise.all([readPlayers(code), readCustom(code, room.missionSource)]);
  const revealed = room.status === "revealed";
  const viewLang = lang ?? room.lang;
  const mission = (p: Player) => resolveMission(p.missionKey, viewLang, custom);

  const publicPlayers: PublicPlayer[] = players.map((p) => ({
    id: p.id,
    name: p.name,
    isHost: p.isHost,
    joinedAt: p.joinedAt,
    ...(revealed ? { mission: mission(p), status: p.status } : {}),
  }));

  const view: RoomView = {
    code,
    tableName: room.tableName,
    status: room.status,
    lang: room.lang,
    missionSource: room.missionSource,
    playerCount: players.length,
    players: publicPlayers,
  };

  const me = playerId && token ? players.find((p) => p.id === playerId && p.token === token) : undefined;
  if (me) {
    view.me = {
      id: me.id,
      name: me.name,
      isHost: me.isHost,
      mission: mission(me),
      status: me.status,
      rerolled: me.rerolled,
    };
  }
  return view;
}

export type PlayerAction = PlayerStatus | "reroll";
const ACTIONS: PlayerAction[] = ["done", "caught", "pending", "reroll"];

export async function updatePlayer(code: string, playerId: string, token: unknown, action: unknown) {
  if (!ACTIONS.includes(action as PlayerAction)) throw new RoomError(400, "unknown_action");
  const room = await readRoom(code);
  if (room.status === "revealed") throw new RoomError(409, "already_revealed");
  const player = await readPlayer(code, playerId);
  if (!player || typeof token !== "string" || player.token !== token) throw new RoomError(403, "not_your_mission");

  if (action === "reroll") {
    if (player.rerolled) throw new RoomError(409, "already_swapped");
    player.missionKey = await drawMission(code, room.missionSource, player.missionKey);
    player.rerolled = true;
    player.status = "pending";
  } else {
    player.status = action as PlayerStatus;
  }
  await writePlayer(code, player);
}

export async function revealRoom(code: string, hostToken: unknown) {
  const room = await readRoom(code);
  if (typeof hostToken !== "string" || hostToken !== room.hostToken) throw new RoomError(403, "host_only");
  await redis.hset(roomKey(code), { status: "revealed" });
}
