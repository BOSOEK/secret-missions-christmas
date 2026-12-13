# Progress & Handoff — Christmas Edition

Last updated: 2026-12-12. Read this first, then [SPEC.md](./SPEC.md) and [SPEC_V2.md](./SPEC_V2.md).

## TL;DR
- The app is the Thanksgiving MVP from SPEC.md, reskinned for Christmas. It is **live and working**:
  https://secret-missions-christmas.vercel.app (room creation verified in production).
- Every push to `main` on GitHub (`BOSOEK/secret-missions-christmas`) auto-deploys to production.
- On top of the SPEC.md flow, v2 adds Spanish and host-written missions with a shared pool (see "v2 progress").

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

## v2 progress
The to-do checklist in **SPEC_V2.md §11** is the source of truth for what is done and what is left. Tick items there as they land.

**Foundation work (done, deployed)**
- **Mission keys.** Players store `missionKey` (`d:{id}` default, `c:{id}` room-only) instead of numeric `missionId`; decks store keys. Logic lives in `src/lib/missions.ts`.
  - v1 data (numeric `missionId`, numeric deck entries) is upgraded on read in `src/lib/room.ts` (`toPlayer`, `drawMission`); nothing is migrated in Redis.
  - Rooms now store `lang` and `missionSource` (both default to `en` / `default` when absent, i.e. v1 rooms).
  - `room:{code}:custom` is only read when `missionSource !== "default"`.
- **Default decks.** `src/data/decks.ts` maps language → deck (`getDeck`): `en` (`missions.ts`) and `es` (`missions.es.ts`), same ids and levels.
- **API.** `GET /api/rooms/[code]` accepts `?lang=`; mission objects are now `{ key, text, level, custom }`. Server resolves default-deck text in the requested language.
- **i18n.**
  - `src/i18n/index.ts` (`Lang`, `getDict`, `isLang`) and `src/i18n/en.ts`, the shape every language must match (`Dict`).
  - Client components read copy via `useLang()` from `src/i18n/LangProvider.tsx`, mounted in `layout.tsx`.
- **Verified.**
  - tsc, lint and build pass.
  - Isolated checks of key parsing, v1 upgrade and custom/default resolution passed.
  - `/`, `/create`, `/mission` text is identical to production.
  - Production API check after deploy: create → view → reroll works (mission key changed, `rerolled: true`).
  - Still to check in production: a room created before the v2 deploy (SPEC_V2 §12 first item).

**Feature work (done in code; deploy and real-phone check pending, SPEC_V2 §12)**
- **Mission customizer** (`src/components/MissionCustomizer.tsx`, used by `src/app/create/page.tsx`).
  - Collapsible; source `default` / `mixed` / `custom`; write missions (3–120 chars, max 60 per room, level defaults to Sneaky). Enter adds a line.
  - `custom` with fewer than 5 missions disables the create button.
  - "Missions from other hosts" (`PoolBrowser`) loads only when the host taps the button; same language only; picks are dropped if the room language changes.
  - The share checkbox (default on) applies to **written** missions only; picked ones are already in the pool.
- **Room creation** (`createRoom` in `src/lib/room.ts`): validates, dedupes (by normalized text), stores `room:{code}:custom`, builds the deck for the source. `mixed` with nothing added becomes `default`. Pool writes run after the room exists and never fail room creation.
- **Shared pool** (`src/lib/ugc.ts`): `ugc:{lang}:missions` (hash, ugcId → JSON) + `ugc:{lang}:picks` (zset), no TTL. ugcId = first 12 hex chars of sha1(normalized text), so the same sentence shared twice is one entry whose pick count goes up. `GET /api/missions/community?lang=&offset=` returns 20 per page, most picked first, read rate limit 30/min per IP.
- **Error codes** (`src/lib/errors.ts`): the API returns `{ error, code, params }`; the client shows `errorText(t, err)` from the dictionary. `JoinForm` checks `code === "already_revealed"`.
- **Spanish.**
  - `src/i18n/es.ts` (neutral Latin American, "tú") and a 100-mission Spanish deck (adapted, not literal). **Not yet reviewed by a native speaker.**
  - Language per device: `localStorage["sm:lang"]` → `navigator.language` → room language (`adoptRoomLang`). `/` is always English, `/es` always Spanish (server-rendered, `src/components/Landing.tsx`, hreflang alternates).
  - EN/ES toggle (`src/components/LangToggle.tsx`) on landing, create, solo and the table screen.
  - The room stores the creator's language; it drives OG image/metadata and the default for new devices.
  - Root `<html lang>` is static `en`; `LangProvider` sets `document.documentElement.lang` client-side.
- **Host's mission badge** on cards and results when `mission.custom`.
- **Analytics** (`@vercel/analytics` `track`): `room_created` {source, lang, customCount, pickedCount, share}, `customize_opened`, `community_mission_picked`, `lang_switched` {to}.
- **Verified so far**: tsc, lint, build. Server logic run against an in-memory fake Redis: default/custom/mixed creation, `not_enough_missions` / `mission_length` errors, joining and reroll in a custom room, dedupe + pick counts in the pool, pool isolated per language, `mixed` with nothing → `default`, and a hand-made v1 room (numeric `missionId`/deck) viewing and rerolling.

## Search & link previews (2026-12-13)
- **Logo**: `src/app/icon.svg` (tree on holly green) is the tab/search favicon. `src/app/apple-icon.tsx` renders it as a 180px PNG; `/favicon.ico` is rewritten to that PNG in `next.config.ts`. The old `favicon.ico` was removed.
- **Metadata**: one helper, `pageMetadata()` in `src/lib/seo.ts`, used by `/`, `/es`, `/create`, `/mission` (via their `layout.tsx`) and `/t/[code]`. Search copy is `meta.title` / `meta.description`; preview copy is `meta.shareTitle` / `meta.shareDescription` (both in `src/i18n/*.ts`).
- Room pages are `noindex` but stay crawlable so previews work. `robots.ts` blocks `/api/` except `/api/og` (X fetches card images only if robots.txt allows them).
- `sitemap.ts` (with en/es hreflang), `manifest.ts`, and WebApplication JSON-LD on the landing pages.
- **OG image** (`/api/og`): logo + headline on the left, a card on the right: a sample mission (id 35) for the generic card, a wrapped gift for invites, the score for results. It reads `src/app/icon.svg` at runtime, which is why it is in `outputFileTracingIncludes`.
- **Google Search Console** (URL-prefix property `https://secret-missions-christmas.vercel.app`):
  - Verified with the HTML file `public/google13c1d5a92172607f.html`. Keep it, or verification is lost.
  - 2026-12-13: indexing requested for `/` and `/es`. Both still showed "URL is not on Google" right after, which is expected; indexing takes days to ~2 weeks.
  - Sitemap: submit `sitemap.xml` under Sitemaps if not done yet (it is generated by `src/app/sitemap.ts`).
  - [ ] Around 2026-12-16, re-run URL inspection for `/` and `/es` and check they show "URL is on Google".
- Preview check: opengraph.xyz or the Facebook Sharing Debugger. Apps cache previews, so an old card can show for a while.

## Infrastructure
| Piece | Setup |
|---|---|
| Vercel project | `secret-missions-christmas` (separate from the still-live `secret-missions-thanksgiving` project; **never link or deploy this folder to that one**) |
| Framework preset | Pinned to Next.js in `vercel.json`. The project was created via CLI with preset "Other", which served a 404 for every route until this was added. Do not remove it. |
| Git integration | Vercel ↔ GitHub `BOSOEK/secret-missions-christmas`, production branch `main` |
| Redis | Upstash database created directly on upstash.com (not via the Vercel Marketplace; the Vercel-managed Upstash account's free slot is used by the Thanksgiving DB). Region us-east-1 to match Vercel functions (`iad1`). |
| Env vars (Vercel) | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, **Production only**. Preview deployments have no Redis until Preview is ticked for both. `src/lib/redis.ts` also accepts `KV_REST_API_URL` / `KV_REST_API_TOKEN`. |
| Redis keys | `room:{code}`, `room:{code}:players`, `room:{code}:deck`, `room:{code}:custom` (30-day TTL); shared pool `ugc:{lang}:missions`, `ugc:{lang}:picks` (no TTL); rate limits `sm:rl:*`, `sm:rl:read:*`. Own DB, so no prefix needed. |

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

## v2 scope
[SPEC_V2.md](./SPEC_V2.md) is the agreed plan: English + Spanish, and host-written
missions with an opt-in shared pool per language (no moderation, by owner decision). Secret Santa was considered and
deliberately deferred to next season (reasons in SPEC_V2 §15). The code for all of it is in; what is left is the §12 real-phone test.

## Open items / ideas
- [ ] Full multi-device playtest on production.
- [ ] Tick Preview for the two Upstash env vars if preview deployments will be used.
- [ ] SPEC.md launch checklist (demo video, social posts) has not been redone for Christmas.
- [ ] `scripts/smoke.sh` is bash; run it from Git Bash with `BASE=https://secret-missions-christmas.vercel.app`.
