"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Button } from "@/components/Button";
import { postJSON } from "@/lib/client";
import { saveSession } from "@/lib/storage";
import { useLang } from "@/i18n/LangProvider";

type CreateRes = { code: string; hostToken: string; playerId: string; playerToken: string };

export default function CreatePage() {
  const { t } = useLang();
  const router = useRouter();
  const [tableName, setTableName] = useState("");
  const [hostName, setHostName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await postJSON<CreateRes>("/api/rooms", {
        tableName: tableName.trim() || t.create.tablePlaceholder,
        hostName,
      });
      saveSession(res.code, { playerId: res.playerId, playerToken: res.playerToken, hostToken: res.hostToken });
      track("room_created");
      router.push(`/t/${res.code}`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link href="/" className="mb-6 text-sm font-semibold text-pine/60">
        {t.common.back}
      </Link>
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
        {error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-cranberry">{error}</p> : null}
        <Button type="submit" disabled={busy || !hostName.trim()}>
          {busy ? t.create.busy : t.create.submit}
        </Button>
      </form>
    </main>
  );
}
