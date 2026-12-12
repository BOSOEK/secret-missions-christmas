import { nanoid } from "nanoid";
import { DEFAULT_LANG, isLang, type Lang } from "@/i18n";
import { redis } from "./redis";
import { generateCode } from "./code";
import {
  DEFAULT_KEYS,
  isKnownKey,
  normalizeKey,
  resolveMission,
  type CustomMission,
} from "./missions";
import type {
  MissionSource,
  Player,
  PlayerStatus,
  PublicPlayer,
  RoomStatus,
  RoomView,
  StoredPlayer,
} from "./types";

export const ROOM_TTL = 60 * 60 * 24 * 30; // 30 days
export const MAX_PLAYERS = 30;

const roomKey = (code: string) => `room:${code}`;
const playersKey = (code: string) => `room:${code}:players`;
const deckKey = (code: string) => `room:${code}:deck`;
const customKey = (code: string) => `room:${code}:custom`;

export class RoomError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function cleanName(raw: unknown, max = 20): string {
  if (typeof raw !== "string") throw new RoomError(400, "Please enter a name.");
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1) throw new RoomError(400, "Please enter a name.");
  if (name.length > max) throw new RoomError(400, `Names can be up to ${max} characters.`);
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
  if (!room.tableName) throw new RoomError(404, "This table has been cleared 🍽️");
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

export async function createRoom(tableNameRaw: unknown, hostNameRaw: unknown) {
  const tableName = cleanName(tableNameRaw, 40);
  const hostName = cleanName(hostNameRaw);
  const lang: Lang = DEFAULT_LANG;
  const missionSource: MissionSource = "default";

  // Atomically claim a free code (HSETNX only succeeds on a fresh key).
  let code = "";
  for (let i = 0; i < 8; i++) {
    const candidate = generateCode();
    if ((await redis.hsetnx(roomKey(candidate), "createdAt", String(Date.now()))) === 1) {
      code = candidate;
      break;
    }
  }
  if (!code) throw new RoomError(503, "Couldn't create a table. Please try again.");

  const hostToken = nanoid(24);
  const setup = redis.pipeline();
  setup.hset(roomKey(code), { tableName, hostToken, status: "playing", lang, missionSource });
  setup.sadd(deckKey(code), DEFAULT_KEYS[0], ...DEFAULT_KEYS.slice(1));
  setup.expire(roomKey(code), ROOM_TTL);
  setup.expire(deckKey(code), ROOM_TTL);
  await setup.exec();

  const host = newPlayer(hostName, await drawMission(code, missionSource), true);
  await writePlayer(code, host);
  await redis.expire(playersKey(code), ROOM_TTL);

  return { code, hostToken, playerId: host.id, playerToken: host.token };
}

export async function joinRoom(code: string, nameRaw: unknown) {
  const name = cleanName(nameRaw);
  const room = await readRoom(code);
  if (room.status === "revealed") throw new RoomError(409, "Missions already revealed!");
  if ((await redis.hlen(playersKey(code))) >= MAX_PLAYERS)
    throw new RoomError(409, "This table is full (30 players max).");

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
  if (!ACTIONS.includes(action as PlayerAction)) throw new RoomError(400, "Unknown action.");
  const room = await readRoom(code);
  if (room.status === "revealed") throw new RoomError(409, "Missions already revealed!");
  const player = await readPlayer(code, playerId);
  if (!player || typeof token !== "string" || player.token !== token)
    throw new RoomError(403, "That's not your mission.");

  if (action === "reroll") {
    if (player.rerolled) throw new RoomError(409, "You already swapped your mission.");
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
  if (typeof hostToken !== "string" || hostToken !== room.hostToken)
    throw new RoomError(403, "Only the host can reveal missions.");
  await redis.hset(roomKey(code), { status: "revealed" });
}
