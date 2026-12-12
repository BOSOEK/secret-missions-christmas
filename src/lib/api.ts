import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";
import { normalizeCode } from "./code";
import { RoomError } from "./errors";

const limiters = {
  // Room creation and joining.
  write: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(10, "1 m"), prefix: "sm:rl" }),
  // Browsing the shared mission pool.
  read: new Ratelimit({ redis, limiter: Ratelimit.slidingWindow(30, "1 m"), prefix: "sm:rl:read" }),
};

function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** Per-IP limit per bucket: 10/min for writes (create / join), 30/min for reads (community pool). */
export async function rateLimit(req: Request, bucket: string, kind: keyof typeof limiters = "write") {
  const { success } = await limiters[kind].limit(`${bucket}:${clientIp(req)}`);
  if (!success) throw new RoomError(429, "slow_down");
}

export function parseCode(raw: string): string {
  const code = normalizeCode(raw);
  if (!code) throw new RoomError(404, "table_cleared");
  return code;
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? body : {};
  } catch {
    return {};
  }
}

export async function handle(fn: () => Promise<unknown>): Promise<Response> {
  try {
    return Response.json(await fn(), { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof RoomError)
      return Response.json({ error: err.message, code: err.code, params: err.params }, { status: err.status });
    console.error(err);
    return Response.json({ error: "Something went wrong. Please try again.", code: "generic" }, { status: 500 });
  }
}
