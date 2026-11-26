// Usage: node --env-file=.env.local scripts/check-redis.mjs
import { Redis } from "@upstash/redis";
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN,
});
const key = `sm:healthcheck:${Date.now()}`;
await redis.set(key, "ok", { ex: 30 });
const v = await redis.get(key);
await redis.del(key);
console.log(v === "ok" ? "Redis read/write OK" : `Redis check FAILED (got ${v})`);
process.exit(v === "ok" ? 0 : 1);
