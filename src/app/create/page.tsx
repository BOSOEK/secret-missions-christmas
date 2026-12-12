"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Button } from "@/components/Button";
import { LangToggle } from "@/components/LangToggle";
import { MissionCustomizer, type DraftMission, type PickedMission } from "@/components/MissionCustomizer";
import { errorText, postJSON } from "@/lib/client";
import { MIN_CUSTOM_ONLY, type MissionSource } from "@/lib/missions";
import { saveSession } from "@/lib/storage";
import type { Lang } from "@/i18n";
import { useLang } from "@/i18n/LangProvider";

type CreateRes = {
  code: string;
  hostToken: string;
  playerId: string;
  playerToken: string;
  missionSource: MissionSource;
  customCount: number;
  pickedCount: number;
};

export default function CreatePage() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [tableName, setTableName] = useState("");
  const [hostName, setHostName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [customizing, setCustomizing] = useState(false);
  const [source, setSource] = useState<MissionSource>("default");
  const [written, setWritten] = useState<DraftMission[]>([]);
  // Pool picks belong to one language's pool; switching language drops them.
  const [picked, setPicked] = useState<{ lang: Lang; items: PickedMission[] }>({ lang, items: [] });
  const [share, setShare] = useState(true);

  const pickedItems = picked.lang === lang ? picked.items : [];
  const total = written.length + pickedItems.length;
  const notEnough = source === "custom" && total < MIN_CUSTOM_ONLY;

  function toggleCustomize() {
    if (!customizing) track("customize_opened");
    setCustomizing((v) => !v);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (notEnough) return;
    setError("");
    setBusy(true);
    try {
      const useOwn = source !== "default";
      const res = await postJSON<CreateRes>("/api/rooms", {
        tableName: tableName.trim() || t.create.tablePlaceholder,
        hostName,
        lang,
        missionSource: source,
        customMissions: useOwn ? written.map(({ text, level }) => ({ text, level })) : [],
        pickedUgcIds: useOwn ? pickedItems.map((m) => m.id) : [],
        share: useOwn && share,
      });
      saveSession(res.code, { playerId: res.playerId, playerToken: res.playerToken, hostToken: res.hostToken });
      track("room_created", {
        source: res.missionSource,
        lang,
        customCount: res.customCount,
        pickedCount: res.pickedCount,
        share: useOwn && share,
      });
      router.push(`/t/${res.code}`);
    } catch (err) {
      setError(errorText(t, err));
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-6">
      <div className="mb-6 flex items-center justify-between">
        <Link href={lang === "es" ? "/es" : "/"} className="text-sm font-semibold text-pine/60">
          {t.common.back}
        </Link>
        <LangToggle />
      </div>
      <h1 className="font-display mb-2 text-4xl font-bold">{t.create.title}</h1>
      <p className="mb-8 text-pine/70">{t.create.sub}</p>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="font-semibold">{t.create.tableLabel}</span>
          <input
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
            placeholder={t.create.tablePlaceholder}
            maxLength={40}
            className="min-h-[56px] rounded-2xl border-2 border-pine/15 bg-white px-4 text-lg outline-none focus:border-holly"
          />
        </label>
        <label className="flex flex-col gap-2">
          <span className="font-semibold">{t.create.nameLabel}</span>
          <input
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            placeholder={t.create.namePlaceholder}
            maxLength={20}
            required
            autoComplete="given-name"
            className="min-h-[56px] rounded-2xl border-2 border-pine/15 bg-white px-4 text-lg outline-none focus:border-holly"
          />
        </label>

        <button
          type="button"
          onClick={toggleCustomize}
          aria-expanded={customizing}
          className="min-h-[48px] self-start text-left font-semibold text-holly underline-offset-4 hover:underline"
        >
          {customizing ? t.customize.close : t.customize.open}
        </button>
        {customizing ? (
          <MissionCustomizer
            source={source}
            onSource={setSource}
            written={written}
            onWritten={setWritten}
            picked={pickedItems}
            onPicked={(items) => setPicked({ lang, items })}
            share={share}
            onShare={setShare}
          />
        ) : null}

        {error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-cranberry">{error}</p> : null}
        <Button type="submit" disabled={busy || !hostName.trim() || notEnough}>
          {busy ? t.create.busy : t.create.submit}
        </Button>
        {notEnough ? (
          <p className="-mt-2 text-center text-sm text-cranberry">{t.customize.needMore(total, MIN_CUSTOM_ONLY)}</p>
        ) : null}
      </form>
    </main>
  );
}
