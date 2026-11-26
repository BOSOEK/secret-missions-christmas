"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { track } from "@vercel/analytics";
import { Button, buttonClass } from "@/components/Button";
import { MissionCard } from "@/components/MissionCard";
import { PlayerList } from "@/components/PlayerList";
import { ShareBox } from "@/components/ShareBox";
import { ResultList } from "@/components/ResultList";
import { ApiError, postJSON, shareOrCopy } from "@/lib/client";
import { loadSession, saveSession } from "@/lib/storage";
import { summarize } from "@/lib/results";
import type { RoomView, StoredSession } from "@/lib/types";
import { THEME } from "@/config/theme";

const POLL_MS = 5000;

type Load =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | { kind: "ready"; view: RoomView };

export default function TableClient({ code }: { code: string }) {
  const [session, setSession] = useState<StoredSession | null>(null);
  const [sessionLoaded, setSessionLoaded] = useState(false);
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  const sessionRef = useRef<StoredSession | null>(null);

  const refresh = useCallback(async () => {
    const s = sessionRef.current;
    const qs = s ? `?playerId=${encodeURIComponent(s.playerId)}&token=${encodeURIComponent(s.playerToken)}` : "";
    try {
      const res = await fetch(`/api/rooms/${code}${qs}`, { cache: "no-store" });
      if (res.status === 404) return setLoad({ kind: "missing" });
      if (!res.ok) throw new Error("Couldn't reach the table. Retrying…");
      setLoad({ kind: "ready", view: (await res.json()) as RoomView });
    } catch (e) {
      // Keep showing the last good view on transient errors.
      setLoad((prev) => (prev.kind === "ready" ? prev : { kind: "error", message: (e as Error).message }));
    }
  }, [code]);

  // Restore this device's seat at the table.
  useEffect(() => {
    const s = loadSession(code);
    sessionRef.current = s;
    setSession(s);
    setSessionLoaded(true);
  }, [code]);

  // Poll every 5s while the tab is visible.
  useEffect(() => {
    if (!sessionLoaded) return;
    refresh();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_MS);
    const onVis = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [sessionLoaded, refresh]);

  const onJoined = (s: StoredSession) => {
    saveSession(code, s);
    sessionRef.current = s;
    setSession(s);
    refresh();
  };

  if (load.kind === "loading") return <Centered>🦃 Setting the table…</Centered>;
  if (load.kind === "missing") return <MissingTable />;
  if (load.kind === "error") return <Centered>{load.message}</Centered>;

  const { view } = load;
  if (view.status === "revealed") return <Results view={view} joined={!!view.me} />;
  if (!view.me) return <JoinForm view={view} onJoined={onJoined} onRevealed={refresh} />;
  return <MyMission view={view} session={session!} onChange={refresh} />;
}

/* ───────────────────────── screens ───────────────────────── */

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 py-6">{children}</main>;
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center p-8 text-center font-display text-xl text-bark/70">
      {children}
    </main>
  );
}

function MissingTable() {
  return (
    <Shell>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <div className="text-6xl">🍽️</div>
        <h1 className="font-display text-3xl font-bold">This table has been cleared</h1>
        <p className="text-bark/70">The link may be mistyped, or the game ended more than 3 days ago.</p>
        <Link href="/create" className={buttonClass("primary", "mt-4")}>
          Start a new table {THEME.emoji}
        </Link>
      </div>
    </Shell>
  );
}

function TableHeader({ view }: { view: RoomView }) {
  return (
    <header className="text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-pumpkin">Secret Missions {THEME.emoji}</p>
      <h1 className="font-display text-3xl font-bold">{view.tableName}</h1>
      <p className="text-sm text-bark/60">
        {view.playerCount} {view.playerCount === 1 ? "person" : "people"} at the table
      </p>
    </header>
  );
}

function JoinForm({
  view,
  onJoined,
  onRevealed,
}: {
  view: RoomView;
  onJoined: (s: StoredSession) => void;
  onRevealed: () => void;
}) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await postJSON<{ playerId: string; playerToken: string }>(`/api/rooms/${view.code}/join`, { name });
      track("player_joined");
      onJoined(res);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409 && /revealed/i.test(err.message)) return onRevealed();
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <Shell>
      <TableHeader view={view} />
      <div className="paper rounded-3xl p-6" style={{ transform: "rotate(-1deg)" }}>
        <p className="font-display mb-1 text-2xl font-semibold">You&apos;re invited! 🍂</p>
        <p className="mb-5 text-bark/70">Enter your name to get your secret mission. Don&apos;t let anyone see it.</p>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            maxLength={20}
            required
            autoFocus
            autoComplete="given-name"
            className="min-h-[56px] rounded-2xl border-2 border-bark/15 bg-white px-4 text-lg outline-none focus:border-pumpkin"
          />
          {error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-cranberry">{error}</p> : null}
          <Button type="submit" disabled={busy || !name.trim()}>
            {busy ? "Sealing your envelope…" : "Get my mission 🤫"}
          </Button>
        </form>
      </div>
      <PlayerList players={view.players} />
    </Shell>
  );
}

function MyMission({ view, session, onChange }: { view: RoomView; session: StoredSession; onChange: () => void }) {
  const me = view.me!;
  const [hidden, setHidden] = useState(true);
  const [seen, setSeen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  // Only rendered after the client fetch, so window is always available here.
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/t/${view.code}`;

  function toggle() {
    if (hidden && !seen) {
      track("mission_revealed");
      setSeen(true);
    }
    setHidden((h) => !h);
  }

  async function act(action: "done" | "caught" | "pending" | "reroll") {
    setBusy(true);
    setError("");
    try {
      await postJSON(`/api/rooms/${view.code}/players/${me.id}`, { token: session.playerToken, action });
      if (action === "reroll") track("mission_rerolled");
      if (action === "done") track("status_done");
      if (action === "caught") track("status_caught");
      onChange();
    } catch (err) {
      setError((err as Error).message);
      onChange();
    } finally {
      setBusy(false);
    }
  }

  async function reveal() {
    setBusy(true);
    try {
      await postJSON(`/api/rooms/${view.code}/reveal`, { hostToken: session.hostToken });
      track("reveal_clicked");
      onChange();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
      setConfirming(false);
    }
  }

  const isHost = me.isHost && !!session.hostToken;

  return (
    <Shell>
      <TableHeader view={view} />
      {isHost && url ? <ShareBox url={url} tableName={view.tableName} /> : null}

      <section className="flex flex-col gap-4">
        <p className="text-center text-sm font-semibold text-bark/70">Hi {me.name}! Here&apos;s your secret mission:</p>
        <MissionCard key={me.mission.id} mission={me.mission} hidden={hidden} onToggle={toggle} />
        <p className="text-center text-sm text-bark/60">📱 Keep your phone face down. Act natural.</p>
      </section>

      <section className="flex flex-col gap-3">
        {me.status === "pending" ? (
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={() => act("done")} disabled={busy}>
              Done ✓
            </Button>
            <Button variant="danger" onClick={() => act("caught")} disabled={busy}>
              Got caught 😅
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-bark/10">
            <span className="font-display text-lg font-semibold">
              {me.status === "done" ? "✅ Pulled it off!" : "😅 Got caught!"}
            </span>
            <button
              type="button"
              onClick={() => act("pending")}
              disabled={busy}
              className="min-h-[44px] rounded-xl px-4 text-sm font-semibold text-bark/70 ring-1 ring-bark/15"
            >
              Undo
            </button>
          </div>
        )}
        <Button variant="secondary" onClick={() => act("reroll")} disabled={busy || me.rerolled || me.status !== "pending"}>
          {me.rerolled ? "Mission swapped (0 left)" : "🔄 Swap mission (1 left)"}
        </Button>
        {error ? <p className="rounded-xl bg-rose-50 px-4 py-3 text-center text-cranberry">{error}</p> : null}
      </section>

      <PlayerList players={view.players} meId={me.id} />

      {isHost ? (
        <>
          <div className="h-24" />
          <div className="fixed inset-x-0 bottom-0 z-10 bg-gradient-to-t from-cream via-cream to-transparent px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-6">
            <div className="mx-auto max-w-md">
              <Button onClick={() => setConfirming(true)} disabled={busy}>
                {THEME.revealButton}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <p className="text-center text-sm text-bark/50">The host will reveal everyone&apos;s missions at dessert 🥧</p>
      )}

      {confirming ? (
        <div className="fixed inset-0 z-20 flex items-end justify-center bg-bark/40 p-4 sm:items-center" onClick={() => setConfirming(false)}>
          <div className="fade-up w-full max-w-md rounded-3xl bg-cream p-6 text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 text-5xl">🥧</div>
            <p className="font-display mb-6 text-2xl font-semibold">{THEME.revealConfirm}</p>
            <div className="flex flex-col gap-3">
              <Button onClick={reveal} disabled={busy}>
                {busy ? "Revealing…" : "Reveal now!"}
              </Button>
              <Button variant="secondary" onClick={() => setConfirming(false)} disabled={busy}>
                Not yet
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </Shell>
  );
}

function Results({ view, joined }: { view: RoomView; joined: boolean }) {
  const { sorted, mvp, done, total } = summarize(view.players);
  const [note, setNote] = useState("");

  async function share() {
    const url = `${window.location.origin}/t/${view.code}`;
    const r = await shareOrCopy(url, `${view.tableName} pulled off ${done}/${total} secret missions ${THEME.emoji}`);
    if (r !== "failed") track("results_shared");
    if (r === "copied") setNote("Link copied! 📋");
  }

  return (
    <Shell>
      {!joined ? (
        <p className="rounded-2xl bg-amber-100 px-4 py-3 text-center font-semibold text-amber-900">
          Missions already revealed! Here&apos;s how {view.tableName} did 👇
        </p>
      ) : null}
      <header className="text-center">
        <h1 className="font-display text-4xl font-bold">{THEME.resultsHeader}</h1>
        <p className="mt-1 text-bark/70">{view.tableName}</p>
        <p className="font-display mt-4 text-5xl font-bold text-pumpkin">
          {done}/{total}
        </p>
        <p className="font-semibold">missions pulled off</p>
      </header>
      {mvp ? (
        <div className="rounded-3xl bg-pumpkin p-5 text-center text-white shadow-lg">
          <p className="text-sm font-bold uppercase tracking-widest opacity-80">🏆 Table MVP</p>
          <p className="font-display text-3xl font-bold">{mvp.name}</p>
        </div>
      ) : null}
      <ResultList players={sorted} mvpId={mvp?.id} meId={view.me?.id} />
      <div className="flex flex-col gap-3 pb-4">
        <Button onClick={share}>Share results 📣</Button>
        {note ? <p className="text-center text-sm font-semibold text-green-700">{note}</p> : null}
        <Link href="/" className={buttonClass("secondary")}>
          {THEME.playAgain}
        </Link>
      </div>
    </Shell>
  );
}
