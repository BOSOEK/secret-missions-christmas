# Secret Missions — Christmas Edition 🎄

Everyone gets a secret mission on their phone. Pull it off without getting caught. Unwrap them all at dessert.

Live: https://secret-missions-christmas.vercel.app

Reskinned from the Thanksgiving edition. [SPEC.md](./SPEC.md) is the original Thanksgiving spec; the product works the same way.
Rooms expire after 30 days (`ROOM_TTL` in `src/lib/room.ts`).
Current status, infra and handoff notes: [PROGRESS.md](./PROGRESS.md).

## Stack
Next.js 16 (App Router) · Tailwind CSS · Upstash Redis · Vercel Analytics · `next/og`

## Local development
```bash
nvm use                                # Node 22 (Next 16 needs >= 20.9)
npm install
npx vercel env pull .env.local         # KV_REST_API_URL / KV_REST_API_TOKEN
node --env-file=.env.local scripts/check-redis.mjs
npm run dev
```

## Deploying
The Vercel project is connected to this GitHub repo: every push to `main` deploys to production,
and every other branch gets a preview URL.

## Tests
```bash
./scripts/smoke.sh                     # API flow against http://localhost:3000
BASE=https://secret-missions-christmas.vercel.app ./scripts/smoke.sh
```

## Reskinning (e.g. New Year's)
Swap `src/config/theme.ts` (copy, colors, emoji), the color tokens in `src/app/globals.css`,
and `src/data/missions.ts` (deck), then redeploy.
