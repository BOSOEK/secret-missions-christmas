import type { NextRequest } from "next/server";
import { handle, parseCode } from "@/lib/api";
import { getRoomView } from "@/lib/room";
import { isLang } from "@/i18n";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/rooms/[code]">) {
  return handle(async () => {
    const code = parseCode((await ctx.params).code);
    const q = req.nextUrl.searchParams;
    const lang = q.get("lang");
    return getRoomView(code, q.get("playerId"), q.get("token"), isLang(lang) ? lang : undefined);
  });
}
