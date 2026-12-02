# LKDV Cortex & 13 Self-Distilling Agents — Master Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task in isolated worktree `/Users/fr168256/LKDV/worktrees/cortex` (branch `agent/cortex`). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the unified `LKDV Cortex` nervous system (`src/brains/`), its 4-table Supabase + offline IDB persistence layer, the Compounding Economy engine (`System 2 → System 0` compilation + Beta-Binomial natural selection + shared geo cells + nightly sleep), all 13 canonical domain agents, the 1-tap Liquid Glass `CortexProposalPill` on `/hub` & `/explorer`, the `/admin` Cortex Control Tower, and purge verified dead v1 engine duplicates.

**Architecture:** Isomorphic shared `CortexBlackboard` (< 40 ms deterministic multi-pass negotiation, online/offline) fed by a dual-view `< 8 KB` `ExplorerTwinV1` (`localMetrics` vs `aiCleanMetrics` excluding Strava), a strict `brainAiGateway` (`muse-spark-1.3-contributor` strictly on `public`/symbolic data; `glm-5.3-flash` ZDR on free user text with fail-closed fallback to Tier 1), and a 1-tap proactive proposal inbox.

**Tech Stack:** Next.js 15.5.25 App Router, React 19.3.1, TypeScript strict, Cloudflare Workers (`@vinext/cloudflare`), Supabase Postgres 17 + PostGIS, Vitest, Zod, Lucide Icons, `LKDV_GEAR_TAXONOMY`.

**Spec:** `docs/superpowers/specs/2026-12-02-lkdv-cortex-13-agents-design.md` & `docs/01-architecture/CORTEX_AND_13_AGENTS.md`

## Global Constraints
- Zero Node-only native binaries (Cloudflare Workers `vinext` compatible).
- Strict `0 €` deterministic core; graceful degradation when `OPENCODE_GO_API_KEY` is absent.
- Zero pure black (`#000`, `#101010`, `#121815`) in consumer UI; Liquid Glass green palette (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`); `/admin` scoped under `.lkdv-admin-root`.
- Strict RGPD Art. 9 AIPD A14 lock: zero health/rehab data in `cortex_explorer_twins` or external LLM calls; Strava (`source_origin = 'strava_api'`) strictly excluded from `aiCleanMetrics`, capsules, and geo cells.
- Zero `DROP TABLE ... CASCADE` in DDL; `ON DELETE CASCADE` on user-owned `cortex_*` tables for RGPD Art. 17 (`gdprDelete.ts` + `gdprExport.ts` `a14-v4`).
- Anti-debt: delete verified 0-caller legacy v1 duplicates in the same commit as their replacing agent.
- Mac 8 GB RAM: never run concurrent builds or `tsc`; use `FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build && rm -rf .next/cache/webpack`.

## Review Focus
- Free-text user input containing implicit PII/health keywords ("j'ai mal au genou, je suis Marc") must NEVER route to `muse-spark-1.3-contributor` (`training: true`); must route to `glm-5.3-flash` ZDR or fail-closed to Tier 1.
- A multi-source user with both Strava and native LKDV sessions must keep Strava in `localMetrics` while `aiCleanMetrics` computes strictly from non-Strava sessions.
- Deleting a user account (`gdprDelete.ts`) must purge `cortex_*` and `compas_*` rows cleanly without FK `RESTRICT` errors.
- Natural selection on `cortex_system0_capsules` must cap per-user votes (anti-poisoning HMAC dedup) and auto-deprecate capsules whose 90% lower credible bound drops below `0.40`.
- Anti-spam cap on `cortex_proactive_proposals`: max 2 pending non-safety proposals per target entity; safety proposals bypass the cap.

---

### Task 1 (Chantier 1A): Supabase Migration & RGPD Art. 17/20 Alignment
**Files:**
- Create: `supabase/migrations/20261202204500_lkdv_cortex_foundations.sql`
- Modify: `src/server/gdprExport.ts` (`GDPR_EXPORT_SCHEMA_VERSION = 'a14-v4'`, add `cortex_explorer_twins`, `cortex_proactive_proposals`, `compas_user_learning_state`, `compas_feedback_events`, `compas_plan_snapshots` to `GDPR_USER_TABLES` + `GDPR_OPTIONAL_TABLES`)
- Modify: `src/server/gdprDelete.ts` (explicitly purge `RESTRICT` `compas_*` tables before `deleteUser`)
- Test: `src/brains/__tests__/gdprAndMigration.test.ts` + existing `tests/security/a14-gdpr-account.spec.ts`

- [ ] Write failing test verifying migration SQL invariants (4 tables, RLS enabled, `(select auth.uid())`, zero `DROP ... CASCADE`, `ON DELETE CASCADE` on user tables) and `GDPR_USER_TABLES` coverage.
- [ ] Create migration `20261202204500_lkdv_cortex_foundations.sql` + update `gdprExport.ts` & `gdprDelete.ts`.
- [ ] Run Vitest on new & existing GDPR tests → PASS.
- [ ] Commit `feat(cortex): add 4 cortex tables migration and align RGPD A14-v4 export/delete`.

---

### Task 2 (Chantier 1B): Core Cortex Types, ExplorerTwinV1, Blackboard & Lexicographic Arbiter
**Files:**
- Create: `src/brains/cortex/types.ts`
- Create: `src/brains/cortex/twinBuilder.ts`
- Create: `src/brains/cortex/lexicographicArbiter.ts`
- Create: `src/brains/cortex/blackboard.ts`
- Test: `src/brains/__tests__/cortexCore.test.ts`

- [ ] Write failing tests covering: `< 8 KB` twin budget, `localMetrics` vs `aiCleanMetrics` Strava isolation, zero Art. 9 health fields in twin, 3-pass Blackboard convergence `< 25 ms` with 4 agents, strict lexicographic veto priority (`safety > legality > hard_constraint > preference`).
- [ ] Implement `types.ts`, `twinBuilder.ts`, `lexicographicArbiter.ts`, `blackboard.ts`.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(cortex): implement ExplorerTwinV1, Blackboard multi-pass engine and lexicographic arbiter`.

---

### Task 3 (Chantier 1C): Compounding Economy Engine (Capsules, Natural Selection, Geo Cells, Ambiguity Router & AI Gateway)
**Files:**
- Create: `src/brains/capsules/naturalSelection.ts`
- Create: `src/brains/capsules/capsuleStore.ts`
- Create: `src/brains/geo-cells/geoCellCache.ts`
- Create: `src/brains/cortex/ambiguityRouter.ts`
- Create: `src/brains/gateway/brainAiGateway.ts`
- Create: `src/brains/cortex/nightlySleep.ts`
- Test: `src/brains/__tests__/compoundingEconomy.test.ts`

- [ ] Write failing tests covering: Beta-Binomial 90% lower bound promotions (`probation → verified → gold_offline`) & auto-deprecation `< 0.40`, anti-poisoning dedup, geo-cell cache hit (`0` external fetch on 2nd call) + `k >= 5` collective threshold + `250 m` bivouac blur, System 2 ZDR routing on free user text vs `Muse Spark 1.3` on structured `public` requests, zero NVIDIA fallback on `personal`, 2nd identical fuzzy request hits System 0 (`0` LLM call).
- [ ] Implement all 6 modules.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(cortex): add System 2->0 capsules, Beta-Binomial natural selection, geo-cell cache and strict AI gateway`.

---

### Task 4 (Chantier 1D): Proactive Proposals Engine, APIs, Nightly Cron & Liquid Glass UI (`CortexProposalPill`)
**Files:**
- Create: `src/brains/proposals/proposalEngine.ts`
- Create: `src/brains/proposals/CortexProposalPill.tsx`
- Create: `src/app/api/cortex/evaluate/route.ts`
- Create: `src/app/api/cortex/proposals/route.ts`
- Create: `src/app/api/cron/cortex-nightly-sleep/route.ts`
- Create: `src/app/api/cron/recompile-deprecated-capsules/route.ts`
- Modify: `src/lib/cron/dailyTasks.ts` (register `cortex-nightly-sleep` in `DAILY_CRON_TASKS` & `recompile-deprecated-capsules` in `MANUAL_ONLY_CRON_ROUTES`)
- Modify: `src/features/hub/components/live/CompasFieldCockpitCard.tsx` (mount `CortexProposalPill`)
- Modify: `src/features/compas/v6/components/CompasBrainPanel.tsx` (mount `CortexProposalPill`)
- Test: `src/brains/__tests__/proposalsAndCron.test.ts` + `src/lib/cron/__tests__/dailyRegistry.test.ts`

- [ ] Write failing tests for proposal anti-spam cap (`<= 2` non-safety, safety bypass), 1-tap apply/ignore feedback into Beta-Binomial selection, and cron registry invariants.
- [ ] Implement `proposalEngine.ts`, `CortexProposalPill.tsx` (100% Liquid Glass green palette, zero pure black), API routes, cron routes, and mount on `/hub` & `/explorer` Compas.
- [ ] Run Vitest + `npm run design:check && npm run design:audit` → PASS.
- [ ] Commit `feat(cortex): add 1-tap proactive proposals, API endpoints, nightly deterministic cron and Liquid Glass UI`.

---

### Task 5 (Chantier 2): Escouade Aventure — Agents 01, 02, 03, 04 + Anti-Debt Purge
**Files:**
- Create: `src/brains/agents/01-geographer-traces/index.ts`
- Create: `src/brains/agents/02-weather-hazards/index.ts`
- Create: `src/brains/agents/03-discovery-pokedex/index.ts`
- Create: `src/brains/agents/04-budget-bookings/index.ts`
- Delete (0-caller verified duplicates): `src/features/navigation/rerouteEngine.ts`, `src/features/explorer-v2/routing/tsFallbackEngine.ts`, `src/app/api/planning/weather/route.ts` (if 0 callers verified)
- Test: `src/brains/__tests__/squadAdventure.test.ts`

- [ ] Write failing tests for all 4 Adventure agents (multimodal routing/daylight continuity, ridge wind/adiabatic lapse/slope>30°/storm proposal, LinUCB+MMR diversity+Pokédex phenology, 3-tier budget allocation `0 €`/`Calibré`/`Confort` + club loan vs rent vs buy arbitrage) and multi-agent Blackboard negotiation.
- [ ] Implement Agents 01–04 and delete verified 0-caller legacy v1 files.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(brains): implement Adventure squad agents 01-04 and purge legacy dead duplicates`.

---

### Task 6 (Chantier 3): Escouade Terrain, Corps & Sac — Agents 05, 06, 07, 08 + Anti-Debt Purge
**Files:**
- Create: `src/brains/agents/05-regulations-bivouac-water/index.ts`
- Create: `src/brains/agents/06-body-biomechanics/index.ts`
- Create: `src/brains/agents/07-gear-kit-lifecycle/index.ts`
- Create: `src/brains/agents/08-safety-sos-live/index.ts`
- Delete (0-caller verified duplicates): `src/features/gear/services/shakedownEngine.ts`, `src/features/hiking/intelligence/HikerProfileEngine.ts`, `src/features/hiking/engine/HikeAlertEngine.ts`
- Test: `src/brains/__tests__/squadTerrainBodyGear.test.ts`

- [ ] Write failing tests for Agents 05–08 (bivouac legality + water gap invariant + IATA `cabinAllowed`, Minetti/Banister+DOMS 2-compartment fatigue + Kalman 1D + UIAA acclimatation + group weakest-link, `LKDV_GEAR_TAXONOMY` thermal layering + dynamic pack mass + Weibull wear survival + shared group kit, Point of No Return + vehicle forgot-stop detector `> 35 km/h` + survival mode `< 15%` + offline DD/DMS/MGRS SOS).
- [ ] Implement Agents 05–08 and delete verified 0-caller duplicates.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(brains): implement Terrain, Body, Gear (LKDV_GEAR_TAXONOMY) & Safety agents 05-08 and purge dead v1 engines`.

---

### Task 7 (Chantier 4): Escouade Social, Création, Confiance & XP — Agents 09, 10, 11, 12
**Files:**
- Create: `src/brains/agents/09-social-feed-matching/index.ts`
- Create: `src/brains/agents/10-storytelling-carnets-media/index.ts`
- Create: `src/brains/agents/11-trust-moderation-privacy/index.ts`
- Create: `src/brains/agents/12-progression-xp-shop/index.ts`
- Test: `src/brains/__tests__/squadSocialTrustXp.test.ts`

- [ ] Write failing tests for Agents 09–12 (healthy feed affinity + Kalman pace buddy matching, GPS+photo highlight storytelling + implicit wish extraction, multi-sport anti-cheat + `250 m` bivouac blur + `epzEngine` + Strava/Art. 9 exit gate, Flow-Zone XP challenge calibration + verified-need-only shop recommendation).
- [ ] Implement Agents 09–12.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(brains): implement Social, Storytelling, Trust/Privacy & Progression agents 09-12`.

---

### Task 8 (Chantier 5): Agent 13 Ops, Unified Registry (`src/brains/index.ts`) & `/admin` Control Tower
**Files:**
- Create: `src/brains/agents/13-admin-ops/index.ts`
- Create: `src/brains/index.ts` (unified Cortex runner + registry of all 13 Agents)
- Modify: `src/features/admin/types.ts` (add `cortex` metrics block to `AdminSnapshot`)
- Modify: `src/app/api/admin/snapshot/route.ts` (query real `cortex_*` counts + 13-agent registry health)
- Modify: `src/features/admin/hubs/EconomyOpsHub.tsx` (add `Cortex & 13 Agents` tab in `.lkdv-admin-root` Bento Glass)
- Test: `src/brains/__tests__/registryAndAdminOps.test.ts` + `src/features/admin/__tests__/adminRedesign.test.tsx`

- [ ] Write failing tests for unified 13-agent Blackboard orchestration (`< 40 ms` full multi-agent pass), Agent 13 ops anomaly/drift & capsule efficiency diagnostics, and Admin snapshot contract.
- [ ] Implement Agent 13, `src/brains/index.ts`, and wire the `/admin` Control Tower tab.
- [ ] Run Vitest → PASS.
- [ ] Commit `feat(cortex): add Agent 13 Ops, unified 13-agent registry and /admin Control Tower`.

---

### Task 9: Final Full Verification Gate & Documentation Sync
- [ ] Run all Cortex & impacted Vitest suites (`npx vitest run src/brains src/lib/cron/__tests__/dailyRegistry.test.ts src/lib/ai/__tests__/opencodeGoDispatcher.test.ts src/features/admin/__tests__/adminRedesign.test.tsx tests/security/a14-gdpr-account.spec.ts`).
- [ ] Run ESLint on all modified/created files (`npx eslint ...`).
- [ ] Run `npm run design:check && npm run design:audit` (0 violation).
- [ ] Run production build (`FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build && rm -rf .next/cache/webpack`).
- [ ] Start prod server on port `3015` and verify HTTP 200 & zero error on `/hub`, `/explorer`, `/admin` and `/api/cortex/evaluate`.
- [ ] Update `memory/STATE.md` and `wiki/DATA_FLOWS_AND_ENGINES.md`, run `npm run agent:hygiene`, commit clean final state on `agent/cortex`.
