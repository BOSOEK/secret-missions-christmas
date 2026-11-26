"use client";

import { useEffect, useState } from "react";
import { MISSIONS } from "@/data/missions";
import { MissionCard } from "./MissionCard";

// One example of each level, all crowd-pleasers.
const EXAMPLES = [35, 58, 92].map((id) => MISSIONS.find((m) => m.id === id)!);
const TILTS = [-2, 1.5, -1];

export function RotatingCards() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % EXAMPLES.length), 3200);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="relative">
      <MissionCard key={i} mission={EXAMPLES[i]} tilt={TILTS[i]} />
      <div className="mt-5 flex justify-center gap-2" aria-hidden>
        {EXAMPLES.map((_, n) => (
          <span key={n} className={`h-2 w-2 rounded-full transition ${n === i ? "w-5 bg-pumpkin" : "bg-bark/20"}`} />
        ))}
      </div>
    </div>
  );
}
