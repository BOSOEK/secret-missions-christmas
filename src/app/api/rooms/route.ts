import { handle, rateLimit, readBody } from "@/lib/api";
import { createRoom } from "@/lib/room";

export async function POST(req: Request) {
  return handle(async () => {
    await rateLimit(req, "create");
    return createRoom(await readBody(req));
  });
}
