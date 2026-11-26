import type { Metadata } from "next";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { THEME } from "@/config/theme";
import TableClient from "./TableClient";

export async function generateMetadata({ params }: PageProps<"/t/[code]">): Promise<Metadata> {
  const code = normalizeCode((await params).code);
  const og = `/api/og${code ? `?code=${code}` : ""}`;
  let title = `${THEME.appName} — ${THEME.holiday} Edition ${THEME.emoji}`;
  let description: string = THEME.heroSub;
  if (code) {
    try {
      const room = await getRoomView(code);
      if (room.status === "revealed") {
        const { done, total } = summarize(room.players);
        title = `${room.tableName} pulled off ${done}/${total} secret missions ${THEME.emoji}`;
        description = "See who pulled off their secret mission — and who got caught. Play free at your table.";
      } else {
        title = `Join ${room.tableName} — ${THEME.appName} ${THEME.emoji}`;
        description = "You've been invited to a secret mission at the table. Tap to get yours.";
      }
    } catch {
      // Unknown / expired table: keep defaults.
    }
  }
  return {
    title,
    description,
    openGraph: { title, description, images: [{ url: og, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title, description, images: [og] },
  };
}

export default async function TablePage({ params }: PageProps<"/t/[code]">) {
  const { code } = await params;
  return <TableClient code={normalizeCode(code) ?? code.toUpperCase()} />;
}
