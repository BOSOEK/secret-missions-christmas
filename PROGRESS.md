# Progress & Handoff — Christmas Edition

Last updated: 2026-12-12 (v2 day 1 done locally). Read this first, then [SPEC.md](./SPEC.md) and [SPEC_V2.md](./SPEC_V2.md).

## TL;DR
- The app is the Thanksgiving MVP from SPEC.md, reskinned for Christmas. It is **live and working**:
  https://secret-missions-christmas.vercel.app (room creation verified in production).
- Every push to `main` on GitHub (`BOSOEK/secret-missions-christmas`) auto-deploys to production.
- The product flow, API and data model are unchanged from SPEC.md. Only theme, copy, deck, TTL and deploy setup changed.

## What changed vs SPEC.md
| Area | SPEC.md (Thanksgiving) | Now (Christmas) | Where |
|---|---|---|---|
| Theme copy / emoji | 🦃 🥧 🍂, "Reveal at dessert" | 🎄 🎁 ❄️, "Unwrap at dessert" (reveal = "unwrap") | `src/config/theme.ts` |
| Palette | cream / pumpkin / brown / cranberry | cream `#FFFAF3`, holly green `#15803D` (primary), pine `#1F3A2B` (text), cranberry `#C62828` (danger/accent) | `src/app/globals.css` `@theme`, `THEME.colors` |
| Tailwind tokens | `pumpkin`, `bark` | renamed to `holly`, `pine` (`cream`, `cranberry`, `paper` kept) | all of `src/` |
| Mission deck | 100 Thanksgiving missions | 100 Christmas missions, same ids and level split (Easy 1–34, Sneaky 35–82, Legendary 83–100) | `src/data/missions.ts` |
| Room TTL | 72h | **30 days** (`ROOM_TTL`), "game ended more than 30 days ago" copy | `src/lib/room.ts`, `TableClient.tsx` |
| UI copy | hardcoded in pages | all user-facing copy in the `en` dictionary (`src/i18n/en.ts`); `THEME` keeps only emoji + colors | `src/i18n/`, `src/config/theme.ts` |
| Package name | `secret-missions-thanksgiving` | `secret-missions-christmas` | `package.json` |
| Host reveal button | fixed to the bottom of the screen | in the page flow at the very bottom, under a "Host only" caption. On phones the fixed bar covered Done / Got caught / Swap, so hosts thought Swap was missing | `TableClient.tsx` `MyMission` |

`RotatingCards` on the landing page shows mission ids 35, 58, 92: keep those ids crowd-pleasers if the deck is edited.

**Reskin recipe** (e.g. New Year's): edit `src/config/theme.ts`, the color values in `src/app/globals.css`, the copy in `src/i18n/*.ts`, and the decks in `src/data/`.

## v2 progress (see SPEC_V2.md §12)
| Day | Status | Notes |
|---|---|---|
| 12/13 mission keys + i18n base | **Done locally, not deployed** | See below |
| 12/14 create-flow mission sources | Not started | |
| 12/15 Spanish + community pool | Not started | |
| 12/16 analytics, QA, deploy | Not started | |

**Day 1 details**
- **Mission keys.** Players store `missionKey` (`d:{id}` default, `c:{id}` room-only) instead of numeric `missionId`; decks store keys. Logic lives in `src/lib/missions.ts`.
  - v1 data (numeric `missionId`, numeric deck entries) is upgraded on read in `src/lib/room.ts` (`toPlayer`, `drawMission`); nothing is migrated in Redis.
  - Rooms now store `lang` and `missionSource` (both default to `en` / `default` when absent, i.e. v1 rooms).
  - `room:{code}:custom` is only read when `missionSource !== "default"`.
- **Default decks.** `src/data/decks.ts` maps language → deck (`getDeck`). Only `en` exists; other languages fall back to it.
- **API.** `GET /api/rooms/[code]` accepts `?lang=`; mission objects are now `{ key, text, level, custom }`. Server resolves default-deck text in the requested language.
- **i18n.**
  - `src/i18n/index.ts` (`Lang`, `getDict`, `isLang`) and `src/i18n/en.ts`, the shape every language must match (`Dict`).
  - Client components read copy via `useLang()` from `src/i18n/LangProvider.tsx`, mounted in `layout.tsx` with a fixed `en` for now.
  - Per-device switching plugs into the provider on day 3.
- **Verified.**
  - tsc, lint and build pass.
  - Isolated checks of key parsing, v1 upgrade and custom/default resolution passed.
  - `/`, `/create`, `/mission` text is identical to production.
  - Not yet run against real Redis: do a v1-room check right after deploying (SPEC_V2 §13 first item).
- **Known follow-ups for day 3.**
  - Server error messages (`RoomError` in `src/lib/room.ts`, `src/lib/api.ts`) are still English-only.
  - `JoinForm` detects "already revealed" by regex on the English message: switch to an error code before translating.

## Infrastructure
| Piece | Setup |
|---|---|
| Vercel project | `secret-missions-christmas` (separate from the still-live `secret-missions-thanksgiving` project; **never link or deploy this folder to that one**) |
| Framework preset | Pinned to Next.js in `vercel.json`. The project was created via CLI with preset "Other", which served a 404 for every route until this was added. Do not remove it. |
| Git integration | Vercel ↔ GitHub `BOSOEK/secret-missions-christmas`, production branch `main` |
| Redis | Upstash database created directly on upstash.com (not via the Vercel Marketplace; the Vercel-managed Upstash account's free slot is used by the Thanksgiving DB). Region us-east-1 to match Vercel functions (`iad1`). |
| Env vars (Vercel) | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, **Production only**. Preview deployments have no Redis until Preview is ticked for both. `src/lib/redis.ts` also accepts `KV_REST_API_URL` / `KV_REST_API_TOKEN`. |
| Redis keys | `room:{code}`, `room:{code}:players`, `room:{code}:deck`, rate limit `sm:rl:*`. Own DB, so no prefix needed. |

## Working environment (important)
The owner works from a **shared PC-bang (internet cafe) Windows machine**:
- Disks may be reset on reboot. Assume local installs, caches and logins can vanish; GitHub is the durable copy.
- Do not leave secrets behind. Avoid `vercel env pull` and keeping `.env.local`; test on the deployed URL instead of locally when Redis is needed.
- Node 22 is a portable zip at `C:\Users\Administrator\Downloads\node-v22.24.0-win-x64` (added to the user PATH; a new terminal may be needed). Git is portable at `C:\Users\Administrator\Downloads\PortableGit\cmd` (not on PATH; prepend it per shell).
- PowerShell blocks `npm.ps1` / `npx.ps1`: use `npm.cmd` / `npx.cmd`.
- The network intermittently breaks TLS: npm `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, Vercel CLI `fetch failed` (just retry), and git `CRYPT_E_NO_REVOCATION_CHECK` (the owner pushes with `git -c http.schannelCheckRevoke=false push`). Never disable TLS verification globally.
- Git has no global identity configured; commits pass `-c user.name=... -c user.email=...` per command, matching the existing history.
- Agent shells cannot answer GitHub login prompts, so **the owner runs `git push` from Git Bash**. Commit locally, then ask them to push.

### End-of-session cleanup checklist (when the owner asks to clean up)
1. `npx.cmd vercel logout`
2. Delete `.vercel/` and `.env.local` in the project folder
3. Delete npm cache `C:\Users\Administrator\AppData\Local\npm-cache`
4. Remove the Node folder from the user PATH
5. Remove the `git:https://github.com` entry from Windows Credential Manager, if present
6. Owner logs out of vercel.com, upstash.com and github.com in the browser

## Verified so far
- `npm run build` and `npm run lint` pass.
- Production: `/`, `/create`, `/mission` return 200; `/api/og` renders the Christmas card; unknown room returns the app's JSON 404; the owner created a room successfully.
- Not yet verified: a full multi-phone game (join → done/caught → unwrap → share results).

## Next: v2 (planned, not started)
[SPEC_V2.md](./SPEC_V2.md) is the agreed plan for the next release (target 2026-12-16): English + Spanish, and host-written
missions with an opt-in shared pool per language (no moderation, by owner decision). Secret Santa was considered and
deliberately deferred to next season (reasons in SPEC_V2 §16). Read it before starting feature work.

## Open items / ideas
- [ ] Full multi-device playtest on production.
- [ ] Tick Preview for the two Upstash env vars if preview deployments will be used.
- [ ] SPEC.md launch checklist (demo video, social posts) has not been redone for Christmas.
- [ ] `scripts/smoke.sh` is bash; run it from Git Bash with `BASE=https://secret-missions-christmas.vercel.app`.
