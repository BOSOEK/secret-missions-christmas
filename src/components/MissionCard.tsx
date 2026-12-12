"use client";

import type { Level } from "@/data/missions";
import { useLang } from "@/i18n/LangProvider";
import { THEME } from "@/config/theme";

const LEVEL_STYLE: Record<Level, string> = {
  1: "bg-green-100 text-green-800",
  2: "bg-amber-100 text-amber-800",
  3: "bg-rose-100 text-cranberry",
};

export function LevelBadge({ level }: { level: Level }) {
  const { t } = useLang();
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${LEVEL_STYLE[level]}`}>
      {t.levels[level]}
    </span>
  );
}

/**
 * Sealed-envelope card. When `hidden` is set, the mission is covered until tapped.
 * Pass `hidden={undefined}` for an always-open card (landing / solo).
 */
export function MissionCard({
  mission,
  hidden,
  onToggle,
  tilt = -1.5,
}: {
  mission: { text: string; level: Level; custom?: boolean };
  hidden?: boolean;
  onToggle?: () => void;
  tilt?: number;
}) {
  const { t } = useLang();
  const sealed = hidden === true;
  return (
    <div className="paper relative rounded-3xl p-6 pt-8 text-left" style={{ transform: `rotate(${tilt}deg)` }}>
      {/* envelope flap */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-6 rounded-t-3xl bg-gradient-to-b from-red-200/70 to-transparent"
      />
      {sealed ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-pine/20"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cranberry text-3xl text-white shadow-md">
            {THEME.revealEmoji}
          </span>
          <span className="font-display text-2xl font-semibold">{t.card.tapToReveal}</span>
          <span className="text-sm text-pine/60">{t.card.noPeeking}</span>
        </button>
      ) : (
        <div className="fade-up flex min-h-[200px] flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wider text-pine/50">{t.card.label}</span>
            <LevelBadge level={mission.level} />
          </div>
          {mission.custom ? <span className="-mt-2 text-sm font-semibold text-holly">{t.card.hostMission}</span> : null}
          <p className="font-display text-[26px] font-semibold leading-snug text-pine">{mission.text}</p>
          {onToggle && hidden === false ? (
            <button type="button" onClick={onToggle} className="mt-auto self-start text-sm font-semibold text-pine/60 underline underline-offset-4">
              {t.card.hide}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
