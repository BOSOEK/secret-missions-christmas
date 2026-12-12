"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { DEFAULT_IDS, getDeck } from "@/data/decks";
import { Button } from "@/components/Button";
import { MissionCard } from "@/components/MissionCard";
import { TrackedLink } from "@/components/TrackedLink";
import { buttonClass } from "@/components/Button";
import { useLang } from "@/i18n/LangProvider";
import { LangToggle } from "@/components/LangToggle";

function pick(exclude?: number): number {
  const pool = DEFAULT_IDS.filter((id) => id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function SoloMission() {
  const { lang, t } = useLang();
  // Keep the id, not the text, so the card follows the current language.
  const [missionId, setMissionId] = useState<number | null>(null);
  const [count, setCount] = useState(0);
  const mission = missionId == null ? null : getDeck(lang).find((m) => m.id === missionId) ?? null;

  // Pick on the client so the server render and hydration agree.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMissionId(pick());
    track("solo_mission");
  }, []);

  function another() {
    setMissionId((id) => pick(id ?? undefined));
    setCount((c) => c + 1);
    track("solo_mission");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 py-6">
      <div className="flex items-center justify-between">
        <Link href={lang === "es" ? "/es" : "/"} className="text-sm font-semibold text-pine/60">
          {t.common.back}
        </Link>
        <LangToggle />
      </div>
      <header className="text-center">
        <h1 className="font-display text-4xl font-bold">{t.solo.title}</h1>
        <p className="mt-2 text-pine/70">{t.solo.sub}</p>
      </header>
      <div className="min-h-[248px]">{mission ? <MissionCard key={`${mission.id}-${count}`} mission={mission} /> : null}</div>
      <div className="flex flex-col gap-3">
        <Button variant="secondary" onClick={another}>
          {t.solo.another}
        </Button>
        <div className="mt-4 rounded-3xl bg-white/80 p-5 text-center ring-1 ring-pine/10">
          <p className="font-display mb-1 text-xl font-semibold">{t.solo.playTitle}</p>
          <p className="mb-4 text-pine/70">{t.common.shortPitch}</p>
          <TrackedLink href="/create" event="solo_to_create" className={buttonClass("primary")}>
            {t.common.createTable}
          </TrackedLink>
        </div>
      </div>
    </main>
  );
}
