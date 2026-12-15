# AGENTS.md — Rewrite FC (v1.2)

You are working on **Rewrite FC** (`rewrite-fc`), a mobile-first (iOS/Android), multiplayer, historical Turkish Süper Lig management simulation covering 10 iconic seasons (1992-93, 1995-96, 2005-06, 2009-10, 2010-11, 2011-12, 2018-19, 2019-20, 2020-21, 2023-24) with 3D match visualization.

## 1. Branding & Package Conventions
- **App Name:** `Rewrite FC`
- **Repo Root:** `rewrite-fc/`
- **Monorepo Scope:** `@rewrite-fc/engine`, `@rewrite-fc/server`, `@rewrite-fc/mobile`
- **Mobile Bundle ID / Package:** `com.rewritefc.app`
- **Hosting Target (Free-Tier First):** Supabase PostgreSQL (Frankfurt), Upstash Redis (Frankfurt), Render/Fly.io free tier for API+Worker, Expo Push Service. Avoid unnecessary background Redis polling to respect Upstash free command limits.

## 2. Architecture Boundaries (Strict)
- **Monorepo (pnpm workspaces):** Only 3 core modules exist:
  1. `packages/engine` (`@rewrite-fc/engine`): Pure TypeScript simulation core (match engine, multi-era rules/playoff/bye engine, economy/transfer math, Zod contracts).
  2. `apps/server` (`@rewrite-fc/server`): Fastify + TypeScript + Prisma (PostgreSQL) + Redis/BullMQ worker + WebSocket gateway.
  3. `apps/mobile` (`@rewrite-fc/mobile`): Expo (React Native) + Expo Router + TanStack Query + Zustand + Three.js (R3F) / 2D Canvas.
- **Zero Leakage Rule:** `packages/engine` MUST remain 100% pure. NEVER import DB drivers, Prisma, Fastify, React, Expo, filesystem, network, `Math.random()`, `Date.now()`, `Math.pow()`, `Math.sin()`, or `Math.cos()`.
- **Brain vs. Eyes Rule:** Match outcomes are computed exclusively on the server via `@rewrite-fc/engine`. The mobile 2D/3D renderer ONLY interpolates and plays choreography/cinematics (including touchline manager reactions) from server events.

## 3. Historical Rules & Determinism Invariants
- Use **fixed-point integer arithmetic** (scale `10000`) and seeded `mulberry32` PRNG inside `@rewrite-fc/engine`.
- Match engine uses a **Zone/Possession Event-Driven Hybrid** model (NOT 100ms continuous 3D collision physics). Default live match pacing is **3–4 minutes** (Key Highlights + Live Interventions).
- Rules engine MUST natively support all 10 seasons in `data/rules/all_seasons_rules.json`:
  - Variable team counts (16, 18, 20, and odd-numbered 21 with BYE weeks for 2020-21).
  - Special formats: 2011-12 Süper Final (halved points + 6-week championship/Europe playoff), 2019-20 no-relegation flag.
  - Era tie-breakers (goal difference for 1990s; head-to-head then goal difference for 2005-06+).
  - Mid-season rule switches (e.g., 2020-21 foreign limit 14 -> 16 in winter window) and exact foreign/domestic quotas (3, 3+1, 6, 6+2, 6+2+2, 14/11, 8+3).
  - Era VAR toggle (OFF pre-2018-19, ON from 2018-19 onward; second yellow never triggers standalone VAR).

## 4. Naming, Visual Assets & Legal Guardrails
- **Real Names with Safe Fallback Layer:** Season data files in `data/seasons/*.json` store real club, player, and manager names (`realName`) alongside `aliasName` fields. Default display mode is `realName`; the `DISPLAY_NAME_MODE=real|alias` env switch allows instant toggle without code changes.
- **No Trademarked Logos:** NEVER include real club crests, player photos, or official TFF/UEFA/FIFA logos.
  - Clubs are rendered strictly via **color + pattern minimalist geometric shields** (`primaryColor`, `secondaryColor`, `pattern`).
  - Governing bodies & competitions (League, Federation, European Cups) use **original, inspired-by minimalist vector emblems** only.
- **Referees:** Use `data/referees/referee_archetypes.json`. Never attach corrupt/biased/defamatory labels to real referee names.

## 5. Data, Money & Security Rules
- **Money:** Always `bigint` minor units (serialized as decimal strings in JSON). Every financial transaction writes a balanced double-entry `ledger_tx` + `ledger_entry` (`SUM(amount) === 0`).
- **Concurrency:** Transfers and club ownership claims MUST use PostgreSQL `SELECT ... FOR UPDATE` (in sorted UUID order) + `Idempotency-Key` + `expectedVersion`.
- **Tenant Isolation:** Every query/mutation MUST verify `universe_id` membership. Never expose hidden `potential` or exact scout truth to clients.
- **Secrets:** Never commit `.env` files. Use `.env.example` templates only.
- **Store UGC Compliance:** Include Block, Report, and Account Deletion flows for all social features.

## 6. Coding & PR Workflow
- TypeScript `strict: true`, no `any` in core or API contracts.
- Write unit/invariant tests FIRST for rules, playoffs, match engine, and ledger logic.
- Run and report actual outputs of `pnpm lint`, `pnpm typecheck`, and `pnpm test` before closing any task.
