import type { NextRequest } from "next/server";
import { handle, rateLimit } from "@/lib/api";
import { listPool } from "@/lib/ugc";
import { DEFAULT_LANG, isLang } from "@/i18n";

/** Shared missions for one language, most-picked first, 20 per page (SPEC_V2 §7). */
export async function GET(req: NextRequest) {
  return handle(async () => {
    await rateLimit(req, "community", "read");
    const q = req.nextUrl.searchParams;
    const lang = q.get("lang");
    const offset = Math.max(0, Math.min(10_000, Number.parseInt(q.get("offset") ?? "0", 10) || 0));
    return listPool(isLang(lang) ? lang : DEFAULT_LANG, offset);
  });
}
