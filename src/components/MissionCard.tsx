"use client";

import { LEVEL_LABEL, type Mission } from "@/data/missions";

const LEVEL_STYLE: Record<Mission["level"], string> = {
  1: "bg-green-100 text-green-800",
  2: "bg-amber-100 text-amber-800",
  3: "bg-rose-100 text-cranberry",
};

export function LevelBadge({ level }: { level: Mission["level"] }) {
  return (
    <span className={`inline-block shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold ${LEVEL_STYLE[level]}`}>
      {LEVEL_LABEL[level]}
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
  mission: Mission;
  hidden?: boolean;
  onToggle?: () => void;
  tilt?: number;
}) {
  const sealed = hidden === true;
  return (
    <div className="paper relative rounded-3xl p-6 pt-8 text-left" style={{ transform: `rotate(${tilt}deg)` }}>
      {/* envelope flap */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-6 rounded-t-3xl bg-gradient-to-b from-orange-200/70 to-transparent"
      />
      {sealed ? (
        <button
          type="button"
          onClick={onToggle}
          className="flex min-h-[200px] w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-bark/20"
        >
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cranberry text-3xl text-white shadow-md">
            🍂
          </span>
          <span className="font-display text-2xl font-semibold">Tap to reveal</span>
          <span className="text-sm text-bark/60">Make sure nobody&apos;s peeking 👀</span>
        </button>
      ) : (
        <div className="fade-up flex min-h-[200px] flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="whitespace-nowrap text-xs font-bold uppercase tracking-wider text-bark/50">Secret mission</span>
            <LevelBadge level={mission.level} />
          </div>
          <p className="font-display text-[26px] font-semibold leading-snug text-bark">{mission.text}</p>
          {onToggle && hidden === false ? (
            <button type="button" onClick={onToggle} className="mt-auto self-start text-sm font-semibold text-bark/60 underline underline-offset-4">
              Hide 🙈
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
