import { handle, parseCode, rateLimit, readBody } from "@/lib/api";
import { joinRoom } from "@/lib/room";

export async function POST(req: Request, ctx: RouteContext<"/api/rooms/[code]/join">) {
  return handle(async () => {
    const code = parseCode((await ctx.params).code);
    await rateLimit(req, "join");
    const body = await readBody(req);
    return joinRoom(code, body.name);
  });
}
