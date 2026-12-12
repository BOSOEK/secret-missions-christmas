"use client";

import type { PublicPlayer } from "@/lib/types";
import { useLang } from "@/i18n/LangProvider";

export function PlayerList({ players, meId }: { players: PublicPlayer[]; meId?: string }) {
  const { t } = useLang();
  return (
    <div>
      <h3 className="mb-2 text-sm font-bold uppercase tracking-widest text-pine/50">{t.table.atTable(players.length)}</h3>
      <ul className="flex flex-wrap gap-2">
        {players.map((p) => (
          <li key={p.id} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium shadow-sm ring-1 ring-pine/10">
            {p.isHost ? "👑 " : ""}
            {p.name}
            {p.id === meId ? t.common.you : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
