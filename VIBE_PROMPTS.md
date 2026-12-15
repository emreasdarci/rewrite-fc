# Rewrite FC — Vibe Coding Sıralı Başlangıç Prompt'ları

Bu paketi `rewrite-fc/` klasörüne açtıktan sonra:
1. `apps/server/.env.example` dosyasını `apps/server/.env` olarak kopyala ve Supabase/Upstash bilgilerini (veya lokal Docker bilgilerini) doldur.
2. `apps/mobile/.env.example` dosyasını `apps/mobile/.env` olarak kopyala.
3. Aşağıdaki prompt'ları sırayla kodlama ajanına (Antigravity / Cursor / Codex) ver. Her adım bitip testler yeşil yanmadan sonrakine geçme.

---

## PROMPT 1 — Faz 0 / E0.1: Monorepo, .env/Docker ve 10 Sezonluk Kural Motoru
```text
Read AGENTS.md and MASTER_PLAN_v1.2.md first.
TASK: E0.1 — Initialize Rewrite FC (`rewrite-fc`) monorepo and 10-season rules/fixture engine.
Scope: Root config, docker-compose.yml (PostgreSQL 16 + Redis 7 for local dev), packages/engine (@rewrite-fc/engine), apps/server (@rewrite-fc/server: Fastify + Prisma skeleton supporting DATABASE_URL + DIRECT_URL for Supabase and REDIS_URL for Upstash), apps/mobile (@rewrite-fc/mobile: Expo TypeScript skeleton with bundle id `com.rewritefc.app`).
Requirements:
1. Set up pnpm workspaces, TypeScript strict, ESLint, and Vitest.
2. In @rewrite-fc/engine, load and type-validate `data/rules/all_seasons_rules.json` and `data/seasons/*.json` using Zod.
3. Implement `validateSquadRules()` supporting ALL 10 seasons: 3, 3+1, 6, 6+2, 6+2+2, 14/11, 2020-21 mid-season 14->16 switch, and 2023-24 8+3 (min 3 domestic on pitch).
4. Implement `generateFixtures()` supporting 16, 18, 20 teams AND 21 teams with BYE weeks (2020-21: 42 rounds, 40 matches/team), plus `generateSuperFinalPlayoff()` for 2011-12 (halved points rounded up + 6-round championship & Europe groups).
5. Implement `computeStandings()` supporting era tie-breakers (1990s goalDiff first vs 2005-06+ headToHead first).
6. Write comprehensive Vitest unit tests covering all 10 seasons, 2020-21 BYE weeks, 2011-12 Süper Final, and foreign rule edge cases.
Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`. Report exact results.
```

---

## PROMPT 2 — Faz 0 / E0.2: Mobil 3D Performans Spike + Renk Armaları
```text
Read AGENTS.md first.
TASK: E0.2 — Rewrite FC Mobile 3D Pitch & Character Spike + Color-Only Club Shields.
Scope: apps/mobile (@rewrite-fc/mobile) only.
Requirements:
1. Build a reusable `<ClubShield primaryColor secondaryColor pattern />` SVG component supporting `solid`, `stripes`, `halves`, `hoops`, `sash` (no trademarked logos).
2. Set up Three.js / React Three Fiber with `expo-gl` in an isolated Match3DSpike screen.
3. Render a stylized low-poly stadium pitch, 1 ball, 22 low-poly player meshes (jersey colors driven dynamically by club palette), 1 referee, and 2 touchline manager meshes with idle/celebration/protest animation loops.
4. Add an on-screen FPS overlay and a toggle button between "Full 3D Pitch" and "2D Tactical Pitch + 3D Cinematic Cutscene Mode".
5. Use dark sports-analytics UI palette (#101827 background, #1D293A cards, #67D5A1 positive, #F2B86A amber).
Do not add backend calls. Run lint and typecheck.
```

---

## PROMPT 3 — Faz 1 / E1.1: Deterministik Hibrit Maç Motoru (Zone/Possession)
```text
Read AGENTS.md first.
TASK: E1.1 — Pure Deterministic Zone/Possession Hybrid Match Engine.
Scope: packages/engine/src/match only + unit tests.
Requirements:
1. Pure TypeScript, fixed-point integer math (scale 10000), seeded `mulberry32` PRNG. Zero Math.random, Date.now, Math.pow, Math.sin, Math.cos.
2. Zone/Possession event-driven match simulation (~180-240 decision steps per 90 mins) outputting structured MatchEvents (PASS, CHANCE, SHOT, SAVE, GOAL, FOUL, YELLOW, RED, VAR_REVIEW, SUB, TACTIC_CHANGE, MANAGER_REACTION) with integer pitch coordinates for 2D/3D choreography.
3. Integrate tactics (press, tempo, width, defensiveLine, mentality), player stamina drain, referee archetype error/card model from `data/referees/referee_archetypes.json`, and era VAR toggle (OFF pre-2018-19, ON 2018-19+; second yellow NEVER triggers standalone VAR).
4. Produce canonical SHA-256 hash chain over seed + commands + events.
5. Write Vitest tests: (a) 100-run determinism check (0 hash diff), (b) VAR off vs VAR on, (c) second yellow red card prevents re-sub, (d) 1,000-match calibration check verifying realistic goal average (2.4–3.1 goals/match).
Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
```

---

## PROMPT 4 — Faz 1 / E1.2: Veritabanı (Prisma), Squad Auto-Fill ve Fastify API
```text
Read AGENTS.md first.
TASK: E1.2 — Prisma Schema (Supabase Ready), Historical Season Seeder & Core Fastify API.
Scope: apps/server (@rewrite-fc/server) only.
Requirements:
1. Create Prisma schema configured with `url = env("DATABASE_URL")` and `directUrl = env("DIRECT_URL")` for: app_user, universe, club, player, contract, fixture, lineup, match_event, transfer_offer, reservation, ledger_tx, ledger_entry, club_cash. Use BigInt for all minor-unit money fields.
2. Build a deterministic Season Seeder that loads any season from `data/seasons/<seasonKey>.json` and fills missing squad slots up to 25 players calibrated to `squadGenerationPolicy.calibratedTeamStrength` while respecting the season's foreign quota.
3. Implement Fastify REST endpoints: POST /v1/universes (pick season + club), GET /v1/universes/:id/standings, GET /v1/universes/:id/fixtures, PUT /v1/universes/:id/fixtures/:fid/lineup (validated by @rewrite-fc/engine), POST /v1/universes/:id/fixtures/:fid/simulate.
4. Respect `DISPLAY_NAME_MODE` (`real` | `alias`) from env, enforce `universe_id` membership checks on every route, and never return hidden `potential` to clients.
Run migrations, lint, typecheck, and integration tests.
```

---

## PROMPT 5 — Faz 2: Transfer, Çift Taraflı Muhasebe (Ledger), Antrenman & Scout
```text
Read AGENTS.md first.
TASK: E2.1 & E2.2 — Atomic Transfers, Double-Entry Ledger, Training & Scout System.
Scope: packages/engine + apps/server + apps/mobile.
Requirements:
1. Implement atomic transfer completion in PostgreSQL using `SELECT ... FOR UPDATE` (sorted UUID order), `Idempotency-Key`, budget reservation, and balanced `ledger_tx` + `ledger_entry` (SUM(amount) === 0).
2. Add weekly training schedule (Conditioning, Tactics, Set Pieces, Recovery) affecting form vs injury risk.
3. Add Scout reports returning min-max attribute ranges (e.g., 72–80, confidence 65%) without leaking hidden server potential.
4. Add concurrency test (two simultaneous offers on same player -> only one succeeds, other gets 409) and unbalanced ledger rejection test.
Run `pnpm lint`, `pnpm typecheck`, and `pnpm test`.
```
