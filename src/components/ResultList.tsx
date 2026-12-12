"use client";

import type { PlayerStatus, PublicPlayer } from "@/lib/types";
import { useLang } from "@/i18n/LangProvider";
import { LevelBadge } from "./MissionCard";

const STATUS_CLS: Record<PlayerStatus, string> = {
  done: "bg-green-100 text-green-800",
  caught: "bg-rose-100 text-cranberry",
  pending: "bg-stone-100 text-stone-600",
};

export function ResultList({ players, mvpId, meId }: { players: PublicPlayer[]; mvpId?: string; meId?: string }) {
  const { t } = useLang();
  return (
    <ul className="flex flex-col gap-3">
      {players.map((p, i) => {
        const status = p.status ?? "pending";
        const isMvp = p.id === mvpId;
        return (
          <li
            key={p.id}
            className={`paper fade-up rounded-2xl p-4 ${isMvp ? "ring-4 ring-holly" : ""}`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-display text-xl font-semibold">
                {isMvp ? "🏆 " : ""}
                {p.name}
                {p.id === meId ? <span className="text-sm font-normal text-pine/60">{t.common.you}</span> : null}
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_CLS[status]}`}>
                {t.results.status[status]}
              </span>
            </div>
            {p.mission ? (
              <>
                <p className="mb-2 text-[17px] leading-snug">{p.mission.text}</p>
                <span className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={p.mission.level} />
                  {p.mission.custom ? <span className="text-xs font-semibold text-holly">{t.card.hostMission}</span> : null}
                </span>
              </>
            ) : null}
            {isMvp ? <p className="mt-2 text-sm font-bold text-holly">{t.results.mvpBadge}</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
