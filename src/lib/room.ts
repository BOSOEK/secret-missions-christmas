import { nanoid } from "nanoid";
import { MISSIONS, type Mission } from "@/data/missions";
import { redis } from "./redis";
import { generateCode } from "./code";
import type { Player, PlayerStatus, PublicPlayer, RoomStatus, RoomView } from "./types";

export const ROOM_TTL = 60 * 60 * 24 * 30; // 30 days
export const MAX_PLAYERS = 30;

const MISSION_BY_ID = new Map(MISSIONS.map((m) => [m.id, m]));
const roomKey = (code: string) => `room:${code}`;
const playersKey = (code: string) => `room:${code}:players`;
const deckKey = (code: string) => `room:${code}:deck`;

export class RoomError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function getMission(id: number): Mission {
  return MISSION_BY_ID.get(id) ?? MISSIONS[0];
}

export function cleanName(raw: unknown, max = 20): string {
  if (typeof raw !== "string") throw new RoomError(400, "Please enter a name.");
  const name = raw.trim().replace(/\s+/g, " ");
  if (name.length < 1) throw new RoomError(400, "Please enter a name.");
  if (name.length > max) throw new RoomError(400, `Names can be up to ${max} characters.`);
  return name;
}

/** Draw a mission from the room deck; if the deck is empty, allow duplicates. */
async function drawMission(code: string, exclude?: number): Promise<number> {
  for (let i = 0; i < 3; i++) {
    const popped = await redis.spop<string>(deckKey(code));
    if (popped == null) break;
    const id = Number(popped);
    if (id !== exclude && MISSION_BY_ID.has(id)) return id;
  }
  const pool = MISSIONS.filter((m) => m.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)].id;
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

async function readRoom(code: string) {
  const room = await hgetallObj(roomKey(code));
  if (!room.tableName) throw new RoomError(404, "This table has been cleared 🍽️");
  return {
    tableName: String(room.tableName),
    hostToken: String(room.hostToken),
    status: (room.status === "revealed" ? "revealed" : "playing") as RoomStatus,
  };
}

async function readPlayers(code: string): Promise<Player[]> {
  const raw = await hgetallObj(playersKey(code));
  return Object.values(raw)
    .map((v) => JSON.parse(v) as Player)
    .sort((a, b) => a.joinedAt - b.joinedAt);
}

async function readPlayer(code: string, playerId: string): Promise<Player | null> {
  const raw = await redis.hget<string>(playersKey(code), playerId);
  return raw ? (JSON.parse(String(raw)) as Player) : null;
}

async function writePlayer(code: string, player: Player) {
  await redis.hset(playersKey(code), { [player.id]: JSON.stringify(player) });
}

function newPlayer(name: string, missionId: number, isHost: boolean): Player {
  return {
    id: nanoid(8),
    name,
    token: nanoid(24),
    missionId,
    rerolled: false,
    status: "pending",
    isHost,
    joinedAt: Date.now(),
  };
}

export async function createRoom(tableNameRaw: unknown, hostNameRaw: unknown) {
  const tableName = cleanName(tableNameRaw, 40);
  const hostName = cleanName(hostNameRaw);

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
  const ids = MISSIONS.map((m) => m.id);
  const setup = redis.pipeline();
  setup.hset(roomKey(code), { tableName, hostToken, status: "playing" });
  setup.sadd(deckKey(code), ids[0], ...ids.slice(1));
  setup.expire(roomKey(code), ROOM_TTL);
  setup.expire(deckKey(code), ROOM_TTL);
  await setup.exec();

  const host = newPlayer(hostName, await drawMission(code), true);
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

  const player = newPlayer(name, await drawMission(code), false);
  await writePlayer(code, player);
  return { playerId: player.id, playerToken: player.token };
}

export async function getRoomView(code: string, playerId?: string | null, token?: string | null): Promise<RoomView> {
  const [room, players] = await Promise.all([readRoom(code), readPlayers(code)]);
  const revealed = room.status === "revealed";

  const publicPlayers: PublicPlayer[] = players.map((p) => ({
    id: p.id,
    name: p.name,
    isHost: p.isHost,
    joinedAt: p.joinedAt,
    ...(revealed ? { mission: getMission(p.missionId), status: p.status } : {}),
  }));

  const view: RoomView = {
    code,
    tableName: room.tableName,
    status: room.status,
    playerCount: players.length,
    players: publicPlayers,
  };

  const me = playerId && token ? players.find((p) => p.id === playerId && p.token === token) : undefined;
  if (me) {
    view.me = {
      id: me.id,
      name: me.name,
      isHost: me.isHost,
      mission: getMission(me.missionId),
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
    player.missionId = await drawMission(code, player.missionId);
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
