"use client";

import { useRef, useState } from "react";
import { track } from "@vercel/analytics";
import type { Level } from "@/data/missions";
import { formatError, type Lang } from "@/i18n";
import { useLang } from "@/i18n/LangProvider";
import { getJSON } from "@/lib/client";
import {
  DEFAULT_CUSTOM_LEVEL,
  MAX_ROOM_MISSIONS,
  MIN_CUSTOM_ONLY,
  MISSION_TEXT_MAX,
  MISSION_TEXT_MIN,
  cleanMissionText,
  type MissionSource,
} from "@/lib/missions";
import { LevelBadge } from "./MissionCard";

export type DraftMission = { id: string; text: string; level: Level };
export type PickedMission = { id: string; text: string; level: Level };
type PoolItem = PickedMission & { picks: number };

const SOURCES: MissionSource[] = ["default", "mixed", "custom"];
const LEVELS: Level[] = [1, 2, 3];
const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** "Customize missions" section of /create (SPEC_V2 §4). State lives in the page. */
export function MissionCustomizer({
  source,
  onSource,
  written,
  onWritten,
  picked,
  onPicked,
  share,
  onShare,
}: {
  source: MissionSource;
  onSource: (s: MissionSource) => void;
  written: DraftMission[];
  onWritten: (m: DraftMission[]) => void;
  picked: PickedMission[];
  onPicked: (m: PickedMission[]) => void;
  share: boolean;
  onShare: (v: boolean) => void;
}) {
  const { lang, t } = useLang();
  const [text, setText] = useState("");
  const [level, setLevel] = useState<Level>(DEFAULT_CUSTOM_LEVEL);
  const [error, setError] = useState("");
  const nextId = useRef(0);

  const total = written.length + picked.length;
  const full = total >= MAX_ROOM_MISSIONS;

  function add() {
    const clean = cleanMissionText(text);
    if (clean.length < MISSION_TEXT_MIN || clean.length > MISSION_TEXT_MAX) {
      setError(formatError(t, "mission_length", { min: MISSION_TEXT_MIN, max: MISSION_TEXT_MAX }));
      return;
    }
    if (full) {
      setError(formatError(t, "too_many_missions", { max: MAX_ROOM_MISSIONS }));
      return;
    }
    setError("");
    setText("");
    // Same text twice is pointless: the server dedupes too, so just skip it here.
    if ([...written, ...picked].some((m) => sameText(m.text, clean))) return;
    onWritten([...written, { id: `w${nextId.current++}`, text: clean, level }]);
  }

  return (
    <div className="flex flex-col gap-5 rounded-3xl bg-white/80 p-4 ring-1 ring-pine/10">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-semibold">{t.customize.sourceTitle}</legend>
        {SOURCES.map((s) => (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={source === s}
            onClick={() => onSource(s)}
            className={`rounded-2xl border-2 px-4 py-3 text-left transition ${
              source === s ? "border-holly bg-green-50" : "border-pine/10 bg-white"
            }`}
          >
            <span className="block font-semibold">{t.customize.sources[s].title}</span>
            <span className="block text-sm text-pine/60">{t.customize.sources[s].text}</span>
          </button>
        ))}
      </fieldset>

      {source !== "default" ? (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="mission-text" className="font-semibold">
              {t.customize.addLabel}
            </label>
            <textarea
              id="mission-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                // Enter adds the mission instead of submitting the whole form.
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder={t.customize.addPlaceholder}
              maxLength={MISSION_TEXT_MAX}
              rows={2}
              className="rounded-2xl border-2 border-pine/15 bg-white px-4 py-3 text-lg outline-none focus:border-holly"
            />
            <div className="flex items-center justify-between gap-2">
              <div role="radiogroup" aria-label={t.customize.levelLabel} className="flex flex-wrap gap-1">
                {LEVELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="radio"
                    aria-checked={level === l}
                    onClick={() => setLevel(l)}
                    className={`min-h-[40px] rounded-full px-3 text-sm font-semibold ring-1 transition ${
                      level === l ? "bg-pine text-white ring-pine" : "bg-white text-pine/70 ring-pine/15"
                    }`}
                  >
                    {t.levels[l]}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={add}
                disabled={!text.trim() || full}
                className="min-h-[44px] shrink-0 rounded-xl bg-holly px-4 font-semibold text-white disabled:opacity-40"
              >
                {t.customize.add}
              </button>
            </div>
            {error ? <p className="text-sm text-cranberry">{error}</p> : null}
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold text-pine/70">{t.customize.count(total, MAX_ROOM_MISSIONS)}</p>
            {total === 0 ? <p className="text-sm text-pine/50">{t.customize.empty}</p> : null}
            <ul className="flex flex-col gap-2">
              {written.map((m) => (
                <MissionRow
                  key={m.id}
                  text={m.text}
                  level={m.level}
                  removeLabel={t.customize.remove}
                  onRemove={() => onWritten(written.filter((x) => x.id !== m.id))}
                />
              ))}
              {picked.map((m) => (
                <MissionRow
                  key={m.id}
                  text={m.text}
                  level={m.level}
                  note={t.customize.fromOthers}
                  removeLabel={t.customize.remove}
                  onRemove={() => onPicked(picked.filter((x) => x.id !== m.id))}
                />
              ))}
            </ul>
            {source === "custom" && total < MIN_CUSTOM_ONLY ? (
              <p className="text-sm font-semibold text-cranberry">{t.customize.needMore(total, MIN_CUSTOM_ONLY)}</p>
            ) : null}
          </div>

          <label className="flex items-start gap-3 rounded-2xl bg-cream p-3">
            <input
              type="checkbox"
              checked={share}
              onChange={(e) => onShare(e.target.checked)}
              className="mt-1 h-5 w-5 accent-[var(--color-holly)]"
            />
            <span>
              <span className="block font-semibold">{t.customize.shareLabel}</span>
              <span className="block text-sm text-pine/60">{t.customize.shareHint}</span>
            </span>
          </label>

          {/* Remounts per language: the pool is per language. */}
          <PoolBrowser
            key={lang}
            lang={lang}
            pickedIds={new Set(picked.map((m) => m.id))}
            full={full}
            onAdd={(m) => {
              if ([...written, ...picked].some((x) => sameText(x.text, m.text))) return;
              onPicked([...picked, m]);
              track("community_mission_picked");
            }}
          />
        </>
      ) : null}
    </div>
  );
}

function MissionRow({
  text,
  level,
  note,
  removeLabel,
  onRemove,
}: {
  text: string;
  level: Level;
  note?: string;
  removeLabel: string;
  onRemove: () => void;
}) {
  return (
    <li className="flex items-start justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-pine/10">
      <div className="flex flex-col gap-1">
        <span className="leading-snug">{text}</span>
        <span className="flex flex-wrap items-center gap-2">
          <LevelBadge level={level} />
          {note ? <span className="text-xs text-pine/50">{note}</span> : null}
        </span>
      </div>
      <button
        type="button"
        onClick={onRemove}
        aria-label={removeLabel}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg text-pine/50 ring-1 ring-pine/15"
      >
        ×
      </button>
    </li>
  );
}

/** Shared missions in the room's language, loaded on demand (most-picked first). */
function PoolBrowser({
  lang,
  pickedIds,
  full,
  onAdd,
}: {
  lang: Lang;
  pickedIds: Set<string>;
  full: boolean;
  onAdd: (m: PickedMission) => void;
}) {
  const { t } = useLang();
  const [items, setItems] = useState<PoolItem[] | null>(null);
  const [nextOffset, setNextOffset] = useState<number | null>(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function load() {
    if (nextOffset == null || loading) return;
    setLoading(true);
    setFailed(false);
    try {
      const res = await getJSON<{ items: PoolItem[]; nextOffset: number | null }>(
        `/api/missions/community?lang=${lang}&offset=${nextOffset}`,
      );
      setItems((prev) => [...(prev ?? []), ...res.items]);
      setNextOffset(res.nextOffset);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  if (items == null) {
    return (
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="min-h-[48px] rounded-2xl bg-white font-semibold text-pine ring-1 ring-pine/15 disabled:opacity-60"
        >
          {loading ? t.customize.poolLoading : t.customize.poolOpen}
        </button>
        {failed ? <p className="text-center text-sm text-cranberry">{t.customize.poolError}</p> : null}
      </div>
    );
  }

  if (items.length === 0) {
    return <p className="rounded-2xl bg-cream p-3 text-center text-sm font-semibold text-pine/70">{t.customize.poolEmpty}</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <p className="font-semibold">{t.customize.poolTitle}</p>
      <ul className="flex flex-col gap-2">
        {items.map((m) => {
          const added = pickedIds.has(m.id);
          return (
            <li key={m.id} className="flex items-start justify-between gap-3 rounded-2xl bg-white p-3 ring-1 ring-pine/10">
              <div className="flex flex-col gap-1">
                <span className="leading-snug">{m.text}</span>
                <span className="flex flex-wrap items-center gap-2">
                  <LevelBadge level={m.level} />
                  <span className="text-xs text-pine/50">{t.customize.poolPicks(m.picks)}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAdd({ id: m.id, text: m.text, level: m.level })}
                disabled={added || full}
                className="min-h-[40px] shrink-0 rounded-xl px-3 text-sm font-semibold text-holly ring-1 ring-holly/40 disabled:text-pine/40 disabled:ring-pine/10"
              >
                {added ? t.customize.poolAdded : t.customize.poolAdd}
              </button>
            </li>
          );
        })}
      </ul>
      {nextOffset != null ? (
        <button type="button" onClick={load} disabled={loading} className="min-h-[44px] text-sm font-semibold text-pine/70 underline">
          {loading ? t.customize.poolLoading : t.customize.poolMore}
        </button>
      ) : null}
      {failed ? <p className="text-center text-sm text-cranberry">{t.customize.poolError}</p> : null}
    </div>
  );
}
