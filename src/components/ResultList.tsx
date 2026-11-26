import type { PublicPlayer } from "@/lib/types";
import { LevelBadge } from "./MissionCard";

const STATUS: Record<string, { label: string; cls: string }> = {
  done: { label: "✅ Pulled it off", cls: "bg-green-100 text-green-800" },
  caught: { label: "😅 Caught", cls: "bg-rose-100 text-cranberry" },
  pending: { label: "🤷 Didn't try", cls: "bg-stone-100 text-stone-600" },
};

export function ResultList({ players, mvpId, meId }: { players: PublicPlayer[]; mvpId?: string; meId?: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {players.map((p, i) => {
        const s = STATUS[p.status ?? "pending"];
        const isMvp = p.id === mvpId;
        return (
          <li
            key={p.id}
            className={`paper fade-up rounded-2xl p-4 ${isMvp ? "ring-4 ring-pumpkin" : ""}`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-display text-xl font-semibold">
                {isMvp ? "🏆 " : ""}
                {p.name}
                {p.id === meId ? <span className="text-sm font-normal text-bark/60"> (you)</span> : null}
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${s.cls}`}>{s.label}</span>
            </div>
            {p.mission ? (
              <>
                <p className="mb-2 text-[17px] leading-snug">{p.mission.text}</p>
                <LevelBadge level={p.mission.level} />
              </>
            ) : null}
            {isMvp ? <p className="mt-2 text-sm font-bold text-pumpkin">MVP of the table!</p> : null}
          </li>
        );
      })}
    </ul>
  );
}
