import type { Metadata } from "next";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { getDict } from "@/i18n";
import TableClient from "./TableClient";

export async function generateMetadata({ params }: PageProps<"/t/[code]">): Promise<Metadata> {
  const code = normalizeCode((await params).code);
  const og = `/api/og${code ? `?code=${code}` : ""}`;
  let t = getDict("en");
  let title = t.meta.title;
  let description = t.meta.description;
  if (code) {
    try {
      const room = await getRoomView(code);
      t = getDict(room.lang);
      if (room.status === "revealed") {
        const { done, total } = summarize(room.players);
        title = t.common.resultsHeadline(room.tableName, done, total);
        description = t.meta.resultsDescription;
      } else {
        title = t.meta.joinTitle(room.tableName);
        description = t.meta.joinDescription;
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
