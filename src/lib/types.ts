import type { Lang } from "@/i18n";
import type { MissionView } from "./missions";

export type PlayerStatus = "pending" | "done" | "caught";
export type RoomStatus = "playing" | "revealed";
export type MissionSource = "default" | "mixed" | "custom";

export type Player = {
  id: string;
  name: string;
  token: string;
  /** `d:{id}` or `c:{id}`, see src/lib/missions.ts. */
  missionKey: string;
  rerolled: boolean;
  status: PlayerStatus;
  isHost: boolean;
  joinedAt: number;
};

/** Shape of a player record written before v2 (numeric `missionId`). */
export type StoredPlayer = Omit<Player, "missionKey"> & { missionKey?: string; missionId?: number };

export type PublicPlayer = {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
  mission?: MissionView;
  status?: PlayerStatus;
};

export type RoomView = {
  code: string;
  tableName: string;
  status: RoomStatus;
  lang: Lang;
  missionSource: MissionSource;
  playerCount: number;
  players: PublicPlayer[];
  me?: {
    id: string;
    name: string;
    isHost: boolean;
    mission: MissionView;
    status: PlayerStatus;
    rerolled: boolean;
  };
};

export type StoredSession = {
  playerId: string;
  playerToken: string;
  hostToken?: string;
};
