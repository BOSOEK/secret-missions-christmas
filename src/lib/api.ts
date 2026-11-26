import { Ratelimit } from "@upstash/ratelimit";
import { redis } from "./redis";
import { normalizeCode } from "./code";
import { RoomError } from "./room";

const limiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "1 m"),
  prefix: "sm:rl",
});

function clientIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown"
  );
}

/** 10 requests per minute per IP, per bucket (create / join). */
export async function rateLimit(req: Request, bucket: string) {
  const { success } = await limiter.limit(`${bucket}:${clientIp(req)}`);
  if (!success) throw new RoomError(429, "Slow down a little and try again in a minute.");
}

export function parseCode(raw: string): string {
  const code = normalizeCode(raw);
  if (!code) throw new RoomError(404, "This table has been cleared 🍽️");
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
    if (err instanceof RoomError) return Response.json({ error: err.message }, { status: err.status });
    console.error(err);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
