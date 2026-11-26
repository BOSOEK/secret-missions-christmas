import { handle, parseCode, readBody } from "@/lib/api";
import { revealRoom } from "@/lib/room";

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/reveal">) {
  return handle(async () => {
    const code = parseCode((await ctx.params).code);
    const body = await readBody(req);
    await revealRoom(code, body.hostToken);
    return { ok: true };
  });
}
