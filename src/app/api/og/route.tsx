import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { loadLogoDataUri } from "@/lib/logo";
import { SITE_HOST } from "@/lib/site";
import { THEME } from "@/config/theme";
import { getDeck } from "@/data/decks";
import { DEFAULT_LANG, getDict, isLang, type Lang } from "@/i18n";

const { cream, holly, pine, cranberry } = THEME.colors;
const GOLD = "#FBBF24";
// Same crowd-pleaser the landing page leads with (RotatingCards).
const SAMPLE_MISSION_ID = 35;

const assetsPromise = Promise.all([
  readFile(join(process.cwd(), "assets/Fredoka-SemiBold.ttf")),
  readFile(join(process.cwd(), "assets/Fredoka-Bold.ttf")),
  loadLogoDataUri(),
]);

type Card =
  | { kind: "sample"; text: string }
  | { kind: "join" }
  | { kind: "results"; done: number; total: number };

/**
 * 1200×630 link-preview card. Generic: `/api/og?lang=en|es`. Room: `?code=XXXXX`
 * (invite before the reveal, score + MVP after it).
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const code = normalizeCode(q.get("code") ?? "");
  const langParam = q.get("lang");
  let lang: Lang = isLang(langParam) ? langParam : DEFAULT_LANG;
  let t = getDict(lang);
  let headline = t.meta.shareTitle;
  let sub = t.common.shortPitch;
  let mvpLine = "";
  let card: Card | null = null;
  let isRoom = false;

  if (code) {
    try {
      const room = await getRoomView(code);
      isRoom = true;
      if (!isLang(langParam)) lang = room.lang;
      t = getDict(lang);
      sub = t.common.shortPitch;
      if (room.status === "revealed") {
        const { done, total, mvp } = summarize(room.players);
        headline = t.common.resultsHeadline(room.tableName, done, total);
        sub = t.og.resultsSub;
        if (mvp) mvpLine = t.og.mvp(mvp.name);
        card = { kind: "results", done, total };
      } else {
        headline = t.common.joinInvite(room.tableName);
        card = { kind: "join" };
      }
    } catch {
      // Fall back to the generic card.
    }
  }
  if (!card) {
    const deck = getDeck(lang);
    card = { kind: "sample", text: (deck.find((m) => m.id === SAMPLE_MISSION_ID) ?? deck[0]).text };
  }

  const [semi, bold, logo] = await assetsPromise;
  const headlineSize = headline.length > 70 ? 50 : headline.length > 38 ? 58 : 66;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: `radial-gradient(circle at 85% 15%, #FFF1C1 0%, ${cream} 45%)`,
          fontFamily: "Fredoka",
          color: pine,
          position: "relative",
        }}
      >
        {/* Light string along the top edge */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 14, display: "flex", background: holly }} />
        <div style={{ position: "absolute", top: 6, left: 0, right: 0, display: "flex", justifyContent: "space-around" }}>
          {Array.from({ length: 16 }, (_, i) => (
            <div
              key={i}
              style={{
                width: 18,
                height: 24,
                borderRadius: 12,
                background: ["#ef4444", GOLD, "#22c55e", "#fff1c1"][i % 4],
                display: "flex",
              }}
            />
          ))}
        </div>

        {/* Left: brand, headline, pitch */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 730,
            padding: "70px 0 56px 68px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse needs a plain <img> */}
            <img src={logo} width={76} height={76} alt="" />
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 36, fontWeight: 700, lineHeight: 1.1 }}>{t.common.appName}</div>
              <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: holly }}>{t.og.edition}</div>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", fontSize: headlineSize, lineHeight: 1.08, fontWeight: 700 }}>{headline}</div>
            {mvpLine ? (
              <div style={{ display: "flex", fontSize: 38, color: cranberry, fontWeight: 700 }}>{mvpLine}</div>
            ) : (
              <div style={{ display: "flex", fontSize: 30, lineHeight: 1.25, fontWeight: 600, opacity: 0.75 }}>{sub}</div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                background: holly,
                color: cream,
                fontSize: 24,
                fontWeight: 700,
                padding: "10px 22px",
                borderRadius: 999,
              }}
            >
              {t.og.badge}
            </div>
            <div style={{ display: "flex", fontSize: 24, fontWeight: 600, opacity: 0.6 }}>{SITE_HOST}</div>
          </div>
        </div>

        {/* Right: the wrapped mission card */}
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", paddingRight: 40 }}>
          <MissionGift card={card} t={t} />
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Fredoka", data: semi, weight: 600, style: "normal" },
        { name: "Fredoka", data: bold, weight: 700, style: "normal" },
      ],
      // Room cards change when the host reveals; the generic card can be cached longer.
      headers: { "Cache-Control": isRoom ? "public, max-age=60" : "public, max-age=3600, s-maxage=86400" },
    },
  );
}

const INNER = 368; // card width minus its border

function MissionGift({ card, t }: { card: Card; t: ReturnType<typeof getDict> }) {
  const ribbon = { position: "absolute" as const, background: GOLD, display: "flex" };
  return (
    <div
      style={{
        display: "flex",
        position: "relative",
        width: 380,
        height: 430,
        borderRadius: 32,
        background: card.kind === "sample" ? "#ffffff" : cranberry,
        border: `6px solid ${card.kind === "sample" ? holly : cranberry}`,
        boxShadow: "0 24px 48px rgba(31,58,43,0.22)",
        transform: "rotate(3deg)",
        overflow: "hidden",
      }}
    >
      {card.kind === "sample" ? (
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 22, padding: 38, width: "100%" }}>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 700, color: holly }}>{t.og.cardLabel}</div>
          <div style={{ display: "flex", fontSize: card.text.length > 70 ? 34 : 38, lineHeight: 1.2, fontWeight: 700, color: pine }}>
            {card.text}
          </div>
          <div style={{ display: "flex", fontSize: 26, fontWeight: 600, color: pine, opacity: 0.6 }}>{t.levels[2]}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", width: INNER }}>
          {/* Ribbon cross + bow, like the in-app wrapped card */}
          <div style={{ display: "flex", position: "relative", width: INNER, height: 200 }}>
            <div style={{ ...ribbon, left: INNER / 2 - 22, top: 0, width: 44, height: 200 }} />
            <div style={{ ...ribbon, left: 0, top: 110, width: INNER, height: 40 }} />
            <div style={{ position: "absolute", left: 0, top: 70, width: INNER, display: "flex", justifyContent: "center", fontSize: 92 }}>
              🎀
            </div>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: INNER,
              height: 418 - 200,
              padding: "0 30px",
              gap: 10,
              color: cream,
              textAlign: "center",
            }}
          >
            {(card.kind === "results"
              ? [
                  { text: `${card.done}/${card.total}`, size: 96, color: cream },
                  { text: t.og.resultsCard, size: 32, color: cream },
                ]
              : [
                  { text: t.og.joinCard, size: 30, color: cream },
                  { text: t.og.joinCta, size: 34, color: GOLD },
                ]
            ).map((line) => (
              <div
                key={line.text}
                style={{
                  display: "flex",
                  justifyContent: "center",
                  width: INNER - 60,
                  fontSize: line.size,
                  lineHeight: line.size > 60 ? 1 : 1.2,
                  fontWeight: 700,
                  color: line.color,
                }}
              >
                {line.text}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
