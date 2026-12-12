"use client";

import { useEffect, useState } from "react";
import { getDeck } from "@/data/decks";
import { useLang } from "@/i18n/LangProvider";
import { MissionCard } from "./MissionCard";

// One example of each level, all crowd-pleasers. Keep these ids funny in every language's deck.
const EXAMPLE_IDS = [35, 58, 92];
const TILTS = [-2, 1.5, -1];

export function RotatingCards() {
  const { lang } = useLang();
  const deck = getDeck(lang);
  const examples = EXAMPLE_IDS.map((id) => deck.find((m) => m.id === id) ?? deck[0]);
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % EXAMPLE_IDS.length), 3200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative">
      <MissionCard key={i} mission={examples[i]} tilt={TILTS[i]} />
      <div className="mt-5 flex justify-center gap-2" aria-hidden>
        {examples.map((_, n) => (
          <span key={n} className={`h-2 w-2 rounded-full transition ${n === i ? "w-5 bg-holly" : "bg-pine/20"}`} />
        ))}
      </div>
    </div>
  );
}
