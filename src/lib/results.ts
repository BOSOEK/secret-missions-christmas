import type { PublicPlayer } from "./types";

/** Result ordering + MVP, shared by the results screen and the OG image. */
export function summarize(players: PublicPlayer[]) {
  const byJoin = [...players].sort((a, b) => a.joinedAt - b.joinedAt);
  const done = byJoin.filter((p) => p.status === "done");
  const score = (p: PublicPlayer) =>
    p.status === "done" ? 10 + (p.mission?.level ?? 0) : p.status === "caught" ? 1 : 0;
  // Stable sort keeps join order for ties.
  const sorted = [...byJoin].sort((a, b) => score(b) - score(a));
  const mvp =
    done.length === 0
      ? null
      : done.reduce((best, p) => ((p.mission?.level ?? 0) > (best.mission?.level ?? 0) ? p : best));
  return { sorted, mvp, done: done.length, total: players.length };
}
