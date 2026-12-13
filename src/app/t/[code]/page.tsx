import type { Metadata } from "next";
import { normalizeCode } from "@/lib/code";
import { getRoomView } from "@/lib/room";
import { summarize } from "@/lib/results";
import { getDict, type Lang } from "@/i18n";
import { pageMetadata } from "@/lib/seo";
import TableClient from "./TableClient";

export async function generateMetadata({ params }: PageProps<"/t/[code]">): Promise<Metadata> {
  const raw = (await params).code;
  const code = normalizeCode(raw);
  let lang: Lang = "en";
  let t = getDict(lang);
  let title = t.meta.shareTitle;
  let description = t.meta.shareDescription;
  if (code) {
    try {
      const room = await getRoomView(code);
      lang = room.lang;
      t = getDict(lang);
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
  // Rooms are private: rich link previews, but kept out of search results.
  return pageMetadata({
    lang,
    title,
    description,
    path: `/t/${code ?? raw}`,
    image: `/api/og${code ? `?code=${code}` : ""}`,
    noindex: true,
  });
}

export default async function TablePage({ params }: PageProps<"/t/[code]">) {
  const { code } = await params;
  return <TableClient code={normalizeCode(code) ?? code.toUpperCase()} />;
}
