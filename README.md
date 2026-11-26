# Secret Missions — Thanksgiving Edition 🦃

Everyone gets a secret mission on their phone. Pull it off without getting caught. Reveal at dessert.

Live: https://secret-missions-thanksgiving.vercel.app

See [SPEC.md](./SPEC.md) for the full product spec.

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

## Tests
```bash
./scripts/smoke.sh                     # API flow against http://localhost:3000
BASE=https://secret-missions-thanksgiving.vercel.app ./scripts/smoke.sh
```

## Reskinning (e.g. Christmas)
Swap `src/config/theme.ts` (copy, colors, emoji) and `src/data/missions.ts` (deck), then redeploy.
