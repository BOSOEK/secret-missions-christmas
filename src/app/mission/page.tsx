"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { MISSIONS, type Mission } from "@/data/missions";
import { Button } from "@/components/Button";
import { MissionCard } from "@/components/MissionCard";
import { TrackedLink } from "@/components/TrackedLink";
import { buttonClass } from "@/components/Button";
import { THEME } from "@/config/theme";

function pick(exclude?: number): Mission {
  const pool = MISSIONS.filter((m) => m.id !== exclude);
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function SoloMission() {
  const [mission, setMission] = useState<Mission | null>(null);
  const [count, setCount] = useState(0);

  // Pick on the client so the server render and hydration agree.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMission(pick());
    track("solo_mission");
  }, []);

  function another() {
    setMission((m) => pick(m?.id));
    setCount((c) => c + 1);
    track("solo_mission");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-8 px-5 py-8">
      <Link href="/" className="text-sm font-semibold text-bark/60">
        ← Back
      </Link>
      <header className="text-center">
        <h1 className="font-display text-4xl font-bold">Your secret mission 🤫</h1>
        <p className="mt-2 text-bark/70">Pull it off at dinner without anyone noticing.</p>
      </header>
      <div className="min-h-[248px]">{mission ? <MissionCard key={`${mission.id}-${count}`} mission={mission} /> : null}</div>
      <div className="flex flex-col gap-3">
        <Button variant="secondary" onClick={another}>
          🔄 Another one
        </Button>
        <div className="mt-4 rounded-3xl bg-white/80 p-5 text-center ring-1 ring-bark/10">
          <p className="font-display mb-1 text-xl font-semibold">Play with your family 🍽️</p>
          <p className="mb-4 text-bark/70">Everyone gets a secret mission. Reveal them all at dessert.</p>
          <TrackedLink href="/create" event="solo_to_create" className={buttonClass("primary")}>
            Create a table {THEME.emoji}
          </TrackedLink>
        </div>
      </div>
    </main>
  );
}
