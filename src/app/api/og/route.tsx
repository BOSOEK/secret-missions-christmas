import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { THEME } from "@/config/theme";
import { DEFAULT_LANG, getDict, isLang } from "@/i18n";

const { cream, holly, pine, cranberry } = THEME.colors;

const fontsPromise = Promise.all([
  readFile(join(process.cwd(), "assets/Fredoka-SemiBold.ttf")),
  readFile(join(process.cwd(), "assets/Fredoka-Bold.ttf")),
]);

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const code = normalizeCode(q.get("code") ?? "");
  const langParam = q.get("lang");
  let t = getDict(isLang(langParam) ? langParam : DEFAULT_LANG);
  let headline = t.landing.heroTitle;
  let sub = t.common.shortPitch;
  let mvpLine = "";

  if (code) {
    try {
      const room = await getRoomView(code);
      if (!isLang(langParam)) t = getDict(room.lang);
      sub = t.common.shortPitch;
      if (room.status === "revealed") {
        const { done, total, mvp } = summarize(room.players);
        headline = t.common.resultsHeadline(room.tableName, done, total);
        sub = t.og.resultsSub;
        if (mvp) mvpLine = t.og.mvp(mvp.name);
      } else {
        headline = t.common.joinInvite(room.tableName);
      }
    } catch {
      // Fall back to the generic card.
    }
  }

  const [semi, bold] = await fontsPromise;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: cream,
          padding: 72,
          fontFamily: "Fredoka",
          borderTop: `24px solid ${holly}`,
        }}
      >
        <div style={{ display: "flex", fontSize: 34, color: holly, fontWeight: 600 }}>
          {t.og.edition}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1, color: pine, fontWeight: 700 }}>
            {headline}
          </div>
          {mvpLine ? (
            <div style={{ display: "flex", fontSize: 40, color: cranberry, fontWeight: 700 }}>{mvpLine}</div>
          ) : null}
        </div>
        <div style={{ display: "flex", fontSize: 32, color: pine, opacity: 0.8, fontWeight: 600 }}>{sub}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Fredoka", data: semi, weight: 600, style: "normal" },
        { name: "Fredoka", data: bold, weight: 700, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=60" },
    },
  );
}
