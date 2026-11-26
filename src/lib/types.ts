import type { Mission } from "@/data/missions";

export type PlayerStatus = "pending" | "done" | "caught";
export type RoomStatus = "playing" | "revealed";

export type Player = {
  id: string;
  name: string;
  token: string;
  missionId: number;
  rerolled: boolean;
  status: PlayerStatus;
  isHost: boolean;
  joinedAt: number;
};

export type PublicPlayer = {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
  mission?: Mission;
  status?: PlayerStatus;
};

export type RoomView = {
  code: string;
  tableName: string;
  status: RoomStatus;
  playerCount: number;
  players: PublicPlayer[];
  me?: {
    id: string;
    name: string;
    isHost: boolean;
    mission: Mission;
    status: PlayerStatus;
    rerolled: boolean;
  };
};

export type StoredSession = {
  playerId: string;
  playerToken: string;
  hostToken?: string;
};
