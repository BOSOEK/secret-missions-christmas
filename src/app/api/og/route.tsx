import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { NextRequest } from "next/server";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { THEME } from "@/config/theme";

const { cream, holly, pine, cranberry } = THEME.colors;

const fontsPromise = Promise.all([
  readFile(join(process.cwd(), "assets/Fredoka-SemiBold.ttf")),
  readFile(join(process.cwd(), "assets/Fredoka-Bold.ttf")),
]);

export async function GET(req: NextRequest) {
  const code = normalizeCode(req.nextUrl.searchParams.get("code") ?? "");
  let headline: string = THEME.heroTitle;
  let sub: string = THEME.shortPitch;
  let mvpLine = "";

  if (code) {
    try {
      const room = await getRoomView(code);
      if (room.status === "revealed") {
        const { done, total, mvp } = summarize(room.players);
        headline = `${room.tableName} pulled off ${done}/${total} secret missions ${THEME.emoji}`;
        sub = "Get your own table's secret missions — free, no sign-up.";
        if (mvp) mvpLine = `🏆 MVP: ${mvp.name}`;
      } else {
        headline = `Join ${room.tableName} for secret missions ${THEME.emoji}`;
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
          {THEME.accentEmoji} {THEME.appName} · {THEME.holiday} Edition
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
