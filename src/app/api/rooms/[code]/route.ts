import type { NextRequest } from "next/server";
import { handle, parseCode } from "@/lib/api";
import { getRoomView } from "@/lib/room";

export async function GET(req: NextRequest, ctx: RouteContext<"/api/rooms/[code]">) {
  return handle(async () => {
    const code = parseCode((await ctx.params).code);
    const q = req.nextUrl.searchParams;
    return getRoomView(code, q.get("playerId"), q.get("token"));
  });
}
