import { handle, parseCode, readBody } from "@/lib/api";
import { updatePlayer } from "@/lib/room";

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/players/[playerId]">) {
  return handle(async () => {
    const { code: rawCode, playerId } = await ctx.params;
    const code = parseCode(rawCode);
    const body = await readBody(req);
    await updatePlayer(code, playerId, body.token, body.action);
    return { ok: true };
  });
}
