# LKDV Zero-Error & Million-User Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate every live runtime error, HTTP 4xx/5xx, dead button, misattached dataset, broken link, design-token violation, and duplicate request storm across the entire LKDV application so all routes, drawers, and tests pass at 100% and scale reliably to millions of users.

**Architecture:** Eight independently shippable vertical slices ordered strictly by blast radius: P0 security/API crashes & CSP noise first, then Messagerie/Explorer/Compas/Hub/Communauté/Carnets/Compte functional & data-integrity fixes, followed by dead-link & missing-API cleanup, Design Bible token compliance, and million-user scale hardening (client request deduplication, API rate-limiting, column projections, and a 100% green Vitest + mobile E2E gate). Each task pins its exact failure mode with a failing test before touching production code and ends with a verified Conventional Commit.

**Tech Stack:** Next.js 15.5 (App Router, Turbopack), React 19, TypeScript, MapLibre GL JS v5, Three.js r186, Supabase (PostgREST + Auth + RLS), TanStack Query, Vitest 4, Playwright/Webview mobile E2E (`390×844`).

**Spec:** Live & Static Multi-Layer Audit (2026-12-01) — full Vitest run (`16,008` tests: `15,771` pass / `196` fail across `88` files), live mobile QA sweep (`390×844`) across `/explorer`, `/explorer?compas=1`, `/hub`, `/communaute`, `/clubs`, `/carnets`, `/carnets/[id]`, `/compte`, `/boutique`, `/messagerie`, Supabase `app_errors` inspection, and static route/button/API scanners.

## Global Constraints

- Design Bible Light Palette Only: `#FBFAF6` background, `#172B24` primary text, `#17402C` / `#226148` forest greens — **ZERO `#000000` pure black**, **ZERO banned hexes (`#0b1f17`, `#394D43`)**, **ZERO cold Tailwind classes (`text-slate-*`, `text-emerald-*`)**; `npm run design:audit` MUST pass on every task touching UI/CSS.
- Strict 0 € budget: zero new paid APIs or external SaaS; use existing Supabase, Open-Meteo, OSM/Valhalla/OSRM, and in-repo rate-limit/cache primitives.
- Mac 8 GB RAM constraint: never run concurrent `next build` / `tsc` processes; run targeted `npx vitest run <files>` per task, keep dev server capped at `NODE_OPTIONS="--max-old-space-size=768"`.
- Zero regressions on MapLibre GL JS v5 (`getRayDirectionFromPixel`, `_onEaseFrame`, `Attempting to run()`) and Compas 3-tier span-multiplier zoom (`2.1×` / `1.05×` / `0.35×`) + 1:1 fluid panning.
- Every UI change must be visually verified on mobile viewport `390×844` (`http://localhost:3001`) with **0 console errors** and **0 unexpected HTTP >= 400** before commit.

## Review Focus

1. **Rapid POI/Trip switching race conditions (Explorer & Compas):** Clicking POI A then POI B within 150 ms (or switching trips while a previous route/detail fetch is in flight) must cancel stale requests via `AbortController` and never mix fields from A and B in the open drawer — pinned in Task 3 Step 1 & Task 4 Step 1.
2. **Escape / Back / Backdrop dismissal on every modal & drawer:** Pressing `Escape` or tapping outside any sheet (`Partager l'aventure`, `Nouveau voyage (+)`, `Explorer la communauté`, `DiscoveryActivityDrawer`) must always leave the user in a valid, escapable screen with synchronized URL query params (`?compas=1` cleaned if Compas exited) — pinned in Task 4 Step 1.
3. **Partial or null Supabase rows on hydration (`/compte`, `/carnets/[id]`, `/communaute`):** Missing handle, empty `materiel_kit_items`, or null stage coordinates must render clean skeletons or honest empty states — never `"Profil @ ·"`, `"0 objet · 0 g"` on a populated kit, or `"— km · — D+ m"` — pinned in Task 5 Step 1.
4. **High-concurrency burst traffic (1M+ users):** Opening `/explorer?compas=1` or `/messagerie` must issue at most 1 `/auth/v1/user` and 1 fetch per resource (not 6–8×), `/api/csp-report` must return `429`/`204` in `< 150 ms` under burst load without blocking DB pools, and public/mutation APIs must enforce `rateLimit()` — pinned in Task 1 Step 1 & Task 8 Step 1.
5. **Unauthenticated / unauthorized & malformed payload boundaries:** `POST /api/checkout`, `POST /api/explorer/v2/activity/start`, and `GET /api/compte/share-post` must fail closed with `400`/`401`/`403` (never `500`/`503` or hanging `status: 0`) — pinned in Task 1 Step 1 & Task 4 Step 1.

---

### Task 1: Security, CSP Noise, Stripe Checkout & API Crash Elimination (P0)

**Files:**
- Modify: `src/components/RocketConsentScripts.tsx`
- Modify: `csp.config.mjs`
- Modify: `src/app/api/csp-report/route.ts`
- Modify: `src/app/api/checkout/route.ts`
- Modify: `src/features/compte/data/accountBootstrap.ts:2065-2085`
- Modify: `src/app/api/explorer/v2/activity/start/route.ts`
- Test: `tests/security/csp-config.spec.ts`, `tests/security/csp-report.spec.ts`, `tests/checkout/stripe-fulfillment.spec.ts`, `tests/design/compte-bootstrap-api.spec.ts`, `tests/design/compte-clubs-api.spec.ts`, `tests/explorer-v2/activity-start-route.spec.ts`, `tests/ops/securityDefinerReview.spec.ts`, `tests/security/hike-sessions-raw-access.spec.ts`, `src/features/compas/__tests__/travellerPrivacy.test.ts`

**Interfaces:**
- Consumes: `rateLimit`, `clientIpFromHeaders`, `rateLimitHeaders` from `@/lib/rate-limit`; `getServiceSupabase` from `@/lib/ai/serviceClient`.
- Produces: Zero-CSP-violation `RocketConsentScripts` (no-op removal of dead `static.rocket.new`), batched `< 150 ms` `POST /api/csp-report` returning `429` on IP quota exhaustion, fail-closed `400` responses in `POST /api/checkout` & `POST /api/explorer/v2/activity/start`, defensive query builder handling in `loadAccountBootstrap`.

- [ ] **Step 1: Run the existing failing P0 security & API tests to record exact baseline failures**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run tests/checkout/stripe-fulfillment.spec.ts tests/security/csp-config.spec.ts tests/security/csp-report.spec.ts tests/design/compte-bootstrap-api.spec.ts tests/design/compte-clubs-api.spec.ts tests/explorer-v2/activity-start-route.spec.ts tests/ops/securityDefinerReview.spec.ts tests/security/hike-sessions-raw-access.spec.ts src/features/compas/__tests__/travellerPrivacy.test.ts
```
Expected: FAIL across all 9 files (matching the 2026-12-01 baseline: checkout `500 != 400`, `csp-report` `204 != 429`, `csp-config` wikimedia assertion, `accountBootstrap` `.is is not a function`, `activity-start` `503 != 400`, security/privacy guards).

- [ ] **Step 2: Remove dead `static.rocket.new` third-party scripts and harden CSP & `/api/csp-report`**
- In `src/components/RocketConsentScripts.tsx`, return `null` (remove both dead `builtwithrocket.new` / `rocket-web.js` / `rocket-shot.js` `<Script>` tags that fire 47+ CSP violations across `/explorer`, `/hub`, `/communaute`, `/clubs`, `/compte`).
- In `csp.config.mjs`, reconcile `connect-src` with `tests/security/csp-config.spec.ts` (keep `blob:` for MapLibre/Three.js workers, remove any disallowed host asserted by the test).
- In `src/app/api/csp-report/route.ts`, return HTTP `429` with `rateLimitHeaders(mine)` when `PER_IP` is exceeded (matching `tests/security/csp-report.spec.ts`), check `SITE_PER_DAY` once per batch instead of per violation, and execute a single batched `client.from('app_errors').insert(rows)` with a `1_000 ms` timeout so burst reports never stall for 10 s.

- [ ] **Step 3: Fix `POST /api/checkout`, `loadAccountBootstrap`, and `POST /api/explorer/v2/activity/start`**
- In `src/app/api/checkout/route.ts`, inspect why canonical inventory check throws/returns `500` instead of `400` when `canonical === false` or validation fails; return `NextResponse.json({ error, details }, { status: 400 })` before initializing Stripe sessions, and fail closed (`503`) only when DB lookup itself errors.
- In `src/features/compte/data/accountBootstrap.ts:2065-2085`, guard `.is('cancelled_at', null)` cleanly when query builders omit `.is` (or apply filter via safe builder helper `applyNotCancelledFilter(query)` so production PostgREST and mock builders both succeed without `TypeError`).
- In `src/app/api/explorer/v2/activity/start/route.ts`, validate request payload schema BEFORE checking external/DB availability so invalid inputs return `400` instead of `503`.

- [ ] **Step 4: Resolve `securityDefinerReview`, `hike-sessions-raw-access`, and `travellerPrivacy` failures**
- Inspect exact offending lines reported by `tests/ops/securityDefinerReview.spec.ts`, `tests/security/hike-sessions-raw-access.spec.ts`, and `src/features/compas/__tests__/travellerPrivacy.test.ts`; register/harden the `SECURITY DEFINER` function with `SET search_path = public, pg_temp`, route raw `hike_sessions` queries through the safe view/RPC helper, and scrub the 6 private traveller fields from public Compas payloads.

- [ ] **Step 5: Verify all 9 P0 security & API test files pass**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run tests/checkout/stripe-fulfillment.spec.ts tests/security/csp-config.spec.ts tests/security/csp-report.spec.ts tests/design/compte-bootstrap-api.spec.ts tests/design/compte-clubs-api.spec.ts tests/explorer-v2/activity-start-route.spec.ts tests/ops/securityDefinerReview.spec.ts tests/security/hike-sessions-raw-access.spec.ts src/features/compas/__tests__/travellerPrivacy.test.ts
```
Expected: 9/9 test files PASS, 0 failures.

- [ ] **Step 6: Commit Task 1**

```bash
git add src/components/RocketConsentScripts.tsx csp.config.mjs src/app/api/csp-report/route.ts src/app/api/checkout/route.ts src/features/compte/data/accountBootstrap.ts src/app/api/explorer/v2/activity/start/route.ts
git commit -m "fix(security): eliminate CSP noise, Stripe 500, bootstrap crash, and privacy leaks"
```

---

### Task 2: Messagerie HTTP 400 Clubs Fix, Contrast & Broken Controls (P0)

**Files:**
- Modify: `src/components/messaging/MessagesScreen.tsx:1415-1450` (invalid `lat, lng` columns), filter tablist, `Nouvelle discussion` button, `Explorer les clubs` CTA contrast, header `aria-label`
- Test: `src/components/messaging/__tests__/MessagesScreen.clubs.test.tsx` (Create)

**Interfaces:**
- Consumes: `public.clubs` schema (`id, slug, name, description, primary_sport, location_label, privacy, members_count, cover_url, created_by` — without nonexistent `lat, lng`).
- Produces: Working `Clubs` tab showing joined clubs (`Cordée des Alpes` etc.), high-contrast WCAG AA (`>= 4.5:1`) `"Explorer les clubs"` button (`#FBFAF6` text on `#17402C`), scrollable/non-clipped 5-tab filter pill (`Tous`, `Directs`, `Groupes`, `Clubs`, `Demandes`), functional `"Nouvelle discussion"` composer opener, accurate `aria-label="Messages"`.

- [ ] **Step 1: Write failing regression test for Messagerie clubs query & UI controls**

Create `src/components/messaging/__tests__/MessagesScreen.clubs.test.tsx` asserting:
1. The `clubs` query select string in `MessagesScreen.tsx` does NOT request nonexistent `lat` or `lng` columns.
2. Header `Messages` control does NOT carry `aria-label="aller au compte"`.
3. `"Explorer les clubs"` CTA uses light text on dark green (`text-[#FBFAF6]` or CSS var `--lkv-on-primary`), never dark text on `#17402C`.
4. Clicking `"Nouvelle discussion"` toggles the new-conversation composer state rather than only focusing the filter input.

- [ ] **Step 2: Run test to verify it fails**

Run: `cd /Users/fr168256/LKDV/repo && npx vitest run src/components/messaging/__tests__/MessagesScreen.clubs.test.tsx`
Expected: FAIL on all 4 assertions.

- [ ] **Step 3: Fix `src/components/messaging/MessagesScreen.tsx`**
- Line `1424`: remove `, lat, lng` from `.select('id, slug, name, description, primary_sport, location_label, privacy, members_count, cover_url, created_by')`.
- Fix `"Explorer les clubs"` button color token to crisp light text (`color: #FBFAF6` / `var(--lkv-surface-canvas)`) on `#17402C` AND route it to `/communaute?tab=clubs` (instead of dead `/clubs`).
- Fix `Filtrer les discussions` pill container (`overflow-x-auto no-scrollbar` + compact icon/label spacing) so all 5 tabs including `Demandes` remain visible & tappable at `390px`.
- Wire `"Nouvelle discussion"` button to open the actual new-conversation picker/composer drawer (`setShowNewThread(true)`).
- Fix header button `aria-label` from `"aller au compte"` to `"Messages"`.
- Guard initial data-load `useEffect` with an in-flight ref/key so `conversations`, `conversation_members`, `rpc/get_last_messages`, and `public_profiles` fire once instead of 2×.

- [ ] **Step 4: Run test + ESLint + live browser check on `/messagerie` (`390×844`)**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/components/messaging/__tests__/MessagesScreen.clubs.test.tsx && npx eslint src/components/messaging/MessagesScreen.tsx && npm run design:audit
```
Expected: PASS, 0 ESLint errors, `design:audit` PASS, and live `/messagerie` shows joined clubs with 0 HTTP 400s and readable CTA.

- [ ] **Step 5: Commit Task 2**

```bash
git add src/components/messaging/MessagesScreen.tsx src/components/messaging/__tests__/MessagesScreen.clubs.test.tsx
git commit -m "fix(messagerie): resolve clubs HTTP 400, contrast, clipped tabs, and new-thread composer"
```

---

### Task 3: Explorer V2 POI Data Isolation, Tiroir Occlusion & Offroute/Trace Wiring (P0)

**Files:**
- Modify: `src/features/explorer-v2/ExplorerV2.tsx`
- Modify: `src/features/explorer-v2/redesign/ExplorerSearchSheet.tsx`
- Modify: `src/features/explorer-v2/redesign/ExplorerSummarySheet.tsx`
- Modify: `src/features/discovery/components/DiscoveryActivityDrawer.tsx` (and its data hook)
- Modify: `src/features/explorer-v2/map/MapStage.tsx`
- Test: `src/features/discovery/__tests__/discoveryDrawerIsolation.test.tsx` (Create), `tests/explorer-v2/explorer-offroute-wiring.spec.tsx`, `tests/explorer-v2/explorer-trace-wiring.spec.tsx`, `tests/explorer-v2/explorer-mount-hydration.spec.tsx`, `tests/explorer-v2/sport-selection.spec.ts`, `tests/explorer-v2/activity-start-migration.spec.ts`, `tests/explorer-v2/sport-picker.spec.tsx`, `src/features/explorer-v2/__tests__/n01-n02-wiring.test.tsx`

**Interfaces:**
- Consumes: `DiscoveryActivity` from `@/features/discovery/types`; `ExplorerV2` map/sheet state.
- Produces: Request-ID + `AbortController`-guarded `DiscoveryActivityDrawer` (zero cross-POI field leakage), non-occluding `ExplorerSearchSheet` (keeps right-rail `Compas IA` button & OSM attribution accessible), timeout-bounded `Rando`/`Pokédex`/`Sécurité` tab loaders (max 4 s before clean fallback state).

- [ ] **Step 1: Write failing test for POI selection isolation + run existing failing Explorer V2 wiring tests**

Create `src/features/discovery/__tests__/discoveryDrawerIsolation.test.tsx`:
- Select activity A (`Blocs de grès & circuit bleu du Cuvier`, `score: 11`, Fontainebleau) while a delayed fetch for activity B (`Reykjadalur`, `score: 1`, Iceland) resolves later.
- Assert the drawer strictly displays A's name, vote score (`11`), pricing, and never overwrites edit form fields with B's values.
Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/discovery/__tests__/discoveryDrawerIsolation.test.tsx tests/explorer-v2/explorer-offroute-wiring.spec.tsx tests/explorer-v2/explorer-trace-wiring.spec.tsx tests/explorer-v2/explorer-mount-hydration.spec.tsx tests/explorer-v2/sport-selection.spec.ts tests/explorer-v2/activity-start-migration.spec.ts tests/explorer-v2/sport-picker.spec.tsx src/features/explorer-v2/__tests__/n01-n02-wiring.test.tsx
```
Expected: FAIL (recording all Explorer V2 wiring & isolation gaps).

- [ ] **Step 2: Fix Discovery POI selection race & edit form state reset**
- Key `DiscoveryActivityDrawer` by `activity.id` and abort in-flight detail/vote fetches whenever `activityId` changes; reset edit form state cleanly inside `useEffect([activity.id])` from the verified matching record only.
- Prevent `ExplorerV2` from flying the map to an unrelated top-scored discovery (`Reykjadalur`) when the user clicked a specific Fontainebleau POI pin.

- [ ] **Step 3: Fix `Tiroir Explorer` occlusion, OSM attribution clearance & hanging tab loaders**
- Adjust sheet max-height / right-rail z-index and bottom clearance in `ExplorerV2.tsx` / `ExplorerSearchSheet.tsx` so `Ouvrir le Compas IA` and `© OpenStreetMap` attribution remain visible and clickable.
- Add a 4 s timeout + graceful empty/retry state to `Rando` (`Synchronisation OSM…`), `Pokédex`, and `Sécurité & Terrain` tabs so they never hang indefinitely on skeleton cards.

- [ ] **Step 4: Repair the 7 failing Explorer V2 wiring & sport-selection suites**
- Inspect exact missing callback props / renamed exports causing `expected 'undefined' to be 'function'` in `explorer-offroute-wiring.spec.tsx` (10), `explorer-trace-wiring.spec.tsx` (7), hydration mismatch in `explorer-mount-hydration.spec.tsx` (2), and sport catalog gaps in `sport-selection.spec.ts` (5), `activity-start-migration.spec.ts`, `sport-picker.spec.tsx`, `n01-n02-wiring.test.tsx`; restore clean wiring so all 8 files pass.

- [ ] **Step 5: Run full Explorer V2 test suite + ESLint + `design:audit`**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/discovery/__tests__/discoveryDrawerIsolation.test.tsx tests/explorer-v2/ src/features/explorer-v2/ && npm run design:audit
```
Expected: 100% PASS, 0 failures.

- [ ] **Step 6: Commit Task 3**

```bash
git add src/features/explorer-v2/ src/features/discovery/ tests/explorer-v2/
git commit -m "fix(explorer): isolate POI drawer state, fix sheet occlusion, and repair trace/offroute wiring"
```

---

### Task 4: Compas V6 & Hub Trip Sync, Escape-Trap Fix & Dead Buttons (P0)

**Files:**
- Modify: `src/features/compas/v6/components/ExplorerCompasHud.tsx`
- Modify: `src/features/compas/v6/components/CompasWelcome.tsx`
- Modify: `src/features/compas/v6/components/TripsSwitcherDrawer.tsx`
- Modify: `src/features/compas/v6/data/realStagesFallback.ts` (and active trip resolver)
- Modify: `src/features/hub/components/drawers/HubDocsDrawer.tsx:130-240`
- Modify: `src/features/hub/components/mobile/HubCockpitMap.tsx` (or Hub map host)
- Modify: `src/features/community/feed/PostSharePanel.tsx` & `src/features/community/reels/FreedomShareDrawer.tsx` & `src/app/api/compte/share-post/route.ts`
- Test: `src/features/compas/v6/__tests__/realStagesFallback.test.ts`, `src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx`, `tests/compas-bench/coverage-registry.spec.ts`, `src/features/hub/__tests__/hubDocsAndShare.test.tsx` (Create), `src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx` (Create)

**Interfaces:**
- Consumes: `/api/voyages/mine`, `/api/compas/plan`, `/api/compte/share-post`.
- Produces: Single source of truth for `activeTripId` across `/explorer?compas=1`, `TripsSwitcherDrawer`, and `/hub`; Escape-safe `CompasWelcome` (always renders `×` exit & active trip recovery + syncs URL `?compas=1`); functional download/export `onClick` handlers in `HubDocsDrawer`; dismissible `Partager l'aventure` sheet with close button, `Escape` key, non-overlapping buttons, and bounded `/api/compte/share-post` fetch.

- [ ] **Step 1: Write failing tests for trip sync, Escape trap, `HubDocsDrawer` dead buttons & Share modal**

Create:
- `src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx`:
  - Asserts a trip titled `"tour de l'island"` or destination Iceland NEVER silently falls back to Chartreuse (`45.25, 5.85`) coordinates/hotels when destination mismatches.
  - Asserts pressing `Escape` inside `Nouveau voyage (+)` returns cleanly to active trip view (or strips `?compas=1` on exit) and `CompasWelcome` always exposes a visible `×` close control (`aria-label="Fermer Compas"`).
- `src/features/hub/__tests__/hubDocsAndShare.test.tsx`:
  - Asserts every `<button>` inside `HubDocsDrawer` (`Télécharger le justificatif PDF`, `Ouvrir ou exporter le document`, `Assurances`) has a wired `onClick` handler that triggers download/export feedback.
  - Asserts `PostSharePanel` / `FreedomShareDrawer` renders an explicit accessible close button (`aria-label="Fermer"`), closes on `Escape`, and resolves gracefully if `/api/compte/share-post` times out or returns 401.

- [ ] **Step 2: Run new & existing failing Compas/Hub tests to verify failures**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx src/features/hub/__tests__/hubDocsAndShare.test.tsx src/features/compas/v6/__tests__/realStagesFallback.test.ts src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx tests/compas-bench/coverage-registry.spec.ts
```
Expected: FAIL across all 5 files.

- [ ] **Step 3: Fix Compas/Hub active-trip desync, `×` vs North overlap, and Escape trap**
- Unify active-trip selection across `ExplorerCompasHud`, `TripsSwitcherDrawer`, and `/hub` via shared `activeTripId` store + destination-consistency check (if a plan's destination/country contradicts the trip's `destination_name`, re-resolve stages for the real destination instead of serving stale Chartreuse fallback; fix `realStagesFallback.ts` Hiroshima stage).
- Offset Compas top-right `×` close button cleanly from the MapLibre North compass button (`gap` / dedicated rail slot, zero overlap).
- Fix `Escape` handling in `ExplorerCompasHud.tsx` & `CompasWelcome.tsx`: closing `Nouveau voyage (+)` restores the active trip (never traps in `"Où veux-tu partir ?"` without exit), and exiting Compas always removes `?compas=1` via `router.replace('/explorer', { scroll: false })`.
- Deduplicate repeated `"Hébergement à réserver · Paris"` entries in `/hub` Paperasse card and add bottom safe-area padding (`pb-24`) above the mobile dock so `Activer Plan B` is never occluded.

- [ ] **Step 4: Wire dead buttons in `HubDocsDrawer.tsx` & repair `Partager l'aventure` + `HubCockpitMap`**
- In `src/features/hub/components/drawers/HubDocsDrawer.tsx`, wire `onClick` on all 3 primary action buttons to generate/download the printable reservation summary, GPX/safety sheet, or insurance card (with crisp toast feedback).
- In `PostSharePanel.tsx` / `FreedomShareDrawer.tsx` & `src/app/api/compte/share-post/route.ts`: add a `4_000 ms` `AbortController` timeout + immediate error/empty fallback (never stuck on `"Chargement des conversations…"`), add an explicit top-right `Fermer` button + `Escape` listener, and fix the flex layout so `Copier le lien` / `Envoyer vers une autre app` never overlap `Envoyer à Conversation directe`.
- In `HubCockpitMap`, guard dynamic chunk load with error boundary + retry / static preview fallback so `Carte & Trace` never hangs on `"Chargement de la carte"`.
- Repair `compasInAppCheckoutSheet.test.tsx` (6) and sync `tests/compas-bench/coverage-registry.spec.ts` (3).

- [ ] **Step 5: Verify all Compas & Hub tests pass**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/compas/v6/__tests__/ src/features/compas/__tests__/compasInAppCheckoutSheet.test.tsx tests/compas-bench/coverage-registry.spec.ts src/features/hub/__tests__/hubDocsAndShare.test.tsx tests/hub/itineraire-cleanups.spec.ts && npm run design:audit
```
Expected: 100% PASS.

- [ ] **Step 6: Commit Task 4**

```bash
git add src/features/compas/ src/features/hub/ src/features/community/feed/PostSharePanel.tsx src/features/community/reels/FreedomShareDrawer.tsx src/app/api/compte/share-post/route.ts tests/compas-bench/
git commit -m "fix(compas,hub): sync active trip data, fix Escape trap, wire HubDocsDrawer buttons and share modal"
```

---

### Task 5: Communauté, Carnets V2 & Compte Data Integrity + Creation Flows (P1)

**Files:**
- Modify: `src/features/community/v2/explore/` (Explorer drawer mobile width `max-w-[calc(100vw-16px)]`, `Kits` tab query/render, feed kit item-count & carnet stat hydration, deduplication)
- Modify: `src/features/community/v2/create/` (Creation V2 forms, `Retour` button, `post-add-photo-btn`, `cv2c-kit-switch-prep`, `Ami ou @pseudo`)
- Modify: `src/components/carnet/v2/` & `src/features/carnet/detail/` (Header stats reconciled from stages, `R | J1..J5` clearance, `Carte du parcours` visible map render, EditMode/Finition/Status regressions)
- Modify: `src/components/compte/CompteLiquidGlassV8.tsx` & `src/components/compte/MobileCompteV2.tsx` & `src/features/compte/server/` (hydration skeleton instead of `"Profil @ ·"`, remove nested `<main>`, pluralize `"1 sortie"`, fix `shareLinkAndSettings` 404→200)
- Test: `src/features/community/v2/create/__tests__/*`, `src/features/community/v2/explore/__tests__/ClubTileV2.test.tsx`, `src/components/carnet/v2/__tests__/*`, `src/components/carnet/profile/__tests__/*`, `src/features/carnet/detail/__tests__/*`, `src/features/compte/server/__tests__/shareLinkAndSettings.test.ts`, `src/components/compte/drawer/__tests__/*`, `tests/design/adversarial-club-liquid-glass-stress.spec.tsx`, `src/components/clubs/g02/__tests__/*`

**Interfaces:**
- Consumes: Supabase `carnets`, `carnet_days`, `kits`, `materiel_kit_items`, `clubs`, `public_profiles`.
- Produces: Mobile-fit `390px` `Explorer la communauté` drawer with populated `Kits` tab, reconciled stage-derived Carnet stats (`days`, `distanceKm`, `elevationGainM`), clean `/compte` hydration with single `<main>` landmark, and passing Community V2 + Carnet V2 + Compte test suites.

- [ ] **Step 1: Run failing Community V2, Carnet V2, Clubs, and Compte tests to capture exact failure list**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/community/v2/create/__tests__/ src/features/community/v2/explore/__tests__/ClubTileV2.test.tsx src/components/carnet/v2/__tests__/ src/components/carnet/profile/__tests__/ src/features/carnet/detail/__tests__/ src/features/compte/server/__tests__/shareLinkAndSettings.test.ts src/components/compte/drawer/__tests__/ src/components/compte/drawer/compte/__tests__/SettingsPane.test.tsx src/components/clubs/g02/__tests__/ tests/design/adversarial-club-liquid-glass-stress.spec.tsx
```
Expected: FAIL matching baseline (Community V2 creation 21, Carnet V2 36, Clubs 7, Compte 7).

- [ ] **Step 2: Fix `/communaute` Explorer drawer overflow, empty `Kits` tab, and feed kit/carnet stats**
- Constrain `Explorer la communauté` drawer container to `w-full max-w-[calc(100vw-16px)] overflow-x-hidden` so it never overflows `390px`.
- Fix `Kits` tab data source & renderer so kits load with real `materiel_kit_items` counts & weights (resolving `"0 objet · 0 g"` on `"Kit Bivouac Ultralight 3 Saisons (5,4 kg)"`).
- Deduplicate carnets by canonical slug/id in Explorer feed and filter out unpublished/junk test rows (`status = 'published'` + valid non-garbage title check in feed query; clean junk test rows from dev/staging DB if appropriate via safe migration/script).
- Restore Community V2 creation UI contracts (`Retour` button accessible name, `data-testid="post-add-photo-btn"`, `data-testid="cv2c-kit-switch-prep"`, `Ami ou @pseudo` placeholder).

- [ ] **Step 3: Fix `/carnets/[id]` stat reconciliation, pill overlap, map render, and Carnet V2 regressions**
- Compute `totalDistanceKm` and `totalElevationM` consistently from stage sum when header aggregate is missing or stale, and derive day count from `stages.length` matching the date range.
- Give the `R | J1..J5` stage selector pill dedicated vertical margin above the stage title card so they never collide.
- Fix `Carte du parcours` container height/mount condition so the interactive route map renders cleanly instead of an empty blurred backdrop.
- Fix regressions in `CarnetEditMode`, `CarnetFinition`, `CarnetScreenV2`, `CarnetStatus`, `CarnetPostSheet`, `CarnetCommentsPane`, `finition.test.ts`, and `reducedTransparency.test.ts`.

- [ ] **Step 4: Fix `/compte` blank hydration, nested `<main>`, pluralization & share-link 404**
- Replace empty `"Profil @ ·"` / `"Carte d'empreinte et d'aventures de"` placeholder text with a clean loading skeleton until profile resolves.
- Ensure only ONE `<main>` landmark exists on `/compte` (convert inner `<main>` to `<section>`).
- Fix pluralization helper: `${n} ${n > 1 ? 'sorties' : 'sortie'}`.
- Fix `shareLinkAndSettings` server route returning `404` instead of `200` and repair `CommunityClubs`, `InvitationsSheet`, `SettingsPane`, `ClubEventsBoard`, `ClubLeaderboard`, and `adversarial-club-liquid-glass-stress`.

- [ ] **Step 5: Verify all Community V2, Carnet V2, Clubs, and Compte tests pass**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/features/community/v2/create/__tests__/ src/features/community/v2/explore/__tests__/ClubTileV2.test.tsx src/components/carnet/v2/__tests__/ src/components/carnet/profile/__tests__/ src/features/carnet/detail/__tests__/ src/features/compte/server/__tests__/shareLinkAndSettings.test.ts src/components/compte/drawer/__tests__/ src/components/compte/drawer/compte/__tests__/SettingsPane.test.tsx src/components/clubs/g02/__tests__/ tests/design/adversarial-club-liquid-glass-stress.spec.tsx && npm run design:audit
```
Expected: 100% PASS.

- [ ] **Step 6: Commit Task 5**

```bash
git add src/features/community/ src/components/carnet/ src/features/carnet/ src/components/compte/ src/features/compte/ src/components/clubs/
git commit -m "fix(communaute,carnets,compte): reconcile stats, fix overflow/hydration, and restore V2 creation suites"
```

---

### Task 6: Dead Routes, Missing API Endpoints & Instant Redirects (P1)

**Files:**
- Modify: `src/components/compte/CompteLiquidGlassV8.tsx:1620-1670`
- Modify: `src/components/compte/drawer/compte/OrdersPane.tsx:50-65`
- Modify: `src/components/compte/drawer/slots/LoansSlot.tsx:425-445`
- Modify: `src/components/compte/drawer/slots/VitrineSlot.tsx:715-735`
- Modify: `src/components/carnet/profile/CarnetScreen.tsx:150-165`
- Modify: `src/features/explorer-v2/redesign/ExplorerSummarySheet.tsx:1090-1110`
- Modify: `src/features/hiking/components/CompletionView.tsx:205-225`
- Modify: `src/features/trips/components/TripLiveCockpitView.tsx:605-620`
- Modify: `src/features/community/create/SortieCreateForm.tsx:475-490`
- Modify: `src/features/materiel/components/cards/GearCardKits.tsx:40-58`
- Modify: `src/features/adventure-intelligence/ui/GroupPlanSummary.tsx:105-120` & `TrekPlanView.tsx:115-130`
- Modify: `src/features/affiliation/engine/affiliateEngine.ts:170-190`
- Modify: `src/features/hiking/intelligence/TrailIntelligenceService.ts:1-45`
- Modify: `src/lib/ai/features/itinerary.ts:180-195`
- Modify: `src/lib/leaderboards/store.ts:15-30` & `src/lib/segments/bridge.ts:90-105`
- Modify: `src/middleware.ts` (instant 301 for `/clubs`, `/carnets`, `/boutique` without 10 s SSR stall)
- Test: `tests/routing/no-broken-links.spec.ts`, `tests/routing/no-missing-api-endpoints.spec.ts` (Create)

**Interfaces:**
- Consumes: `src/constants/routeRegistry.json`.
- Produces: Zero dead internal links across `src/`, zero client fetches targeting nonexistent `/api/*` routes, and `< 50 ms` middleware redirects for deprecated top-level aliases (`/clubs`, `/carnets`, `/boutique`).

- [ ] **Step 1: Write failing static guard test `tests/routing/no-missing-api-endpoints.spec.ts` & run `no-broken-links.spec.ts`**

Create `tests/routing/no-missing-api-endpoints.spec.ts` scanning all static `'/api/...'` literals in `src/` (excluding `__tests__`) against `src/app/api/**/route.ts`, asserting `missingEndpoints.toEqual([])`.
Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run tests/routing/no-broken-links.spec.ts tests/routing/no-missing-api-endpoints.spec.ts
```
Expected: FAIL (`/materiel` in `no-broken-links.spec.ts`, 7 missing endpoints in `no-missing-api-endpoints.spec.ts`).

- [ ] **Step 2: Repoint all 17 stale/broken internal links to canonical routes**
- `/progression` (4 files) → `/compte?tab=progression`
- `/boutique` (`OrdersPane.tsx`) → `/hub?section=materiel`
- `/materiel` (`LoansSlot.tsx`) → `/hub?section=materiel`
- `/hub/materiel/kits/nouveau` (`GearCardKits.tsx`) → `/hub?section=materiel&action=new-kit`
- `/communaute/publier` (`VitrineSlot.tsx`) → `/communaute?create=1`
- `/evenements` (`SortieCreateForm.tsx`) → `/communaute?tab=sorties`
- `/carnets` (`CarnetScreen.tsx`) → `/communaute?tab=carnets`
- `/clubs` (`MessagesScreen.tsx`) → `/communaute?tab=clubs`
- `/compte/modifier` & `/compte/voyageur` (`CompteLiquidGlassV8.tsx`) → `/compte?panel=edit` & `/compte?panel=voyageur`
- `/tarifs` (`GroupPlanSummary.tsx`, `TrekPlanView.tsx`) → `/compte?panel=abonnement`

- [ ] **Step 3: Resolve all 7 missing API endpoint references & eliminate 10 s redirect stalls**
- Point `affiliateEngine.ts` (`/api/documents/secure`), `TrailIntelligenceService.ts` (`/api/trail-intelligence/*`), `leaderboards/store.ts` & `segments/bridge.ts` (`/api/leaderboards`), and `itinerary.ts` (`/api/dev/prep-ai-probe`) to their real canonical endpoints (or remove dead dev-probe calls & implement lightweight graceful routes where the feature is active).
- Handle `/clubs`, `/carnets`, `/boutique` exact-path redirects cleanly in `src/middleware.ts` (matching `routeRegistry.json`) before auth/page compilation so users never wait 10–11 s on redirect.

- [ ] **Step 4: Run routing & API existence tests**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run tests/routing/no-broken-links.spec.ts tests/routing/no-missing-api-endpoints.spec.ts tests/features/hub/hubRedirects.spec.ts
```
Expected: 3/3 PASS.

- [ ] **Step 5: Commit Task 6**

```bash
git add src/ src/middleware.ts tests/routing/no-missing-api-endpoints.spec.ts
git commit -m "fix(routing): eliminate 17 stale internal links, 7 missing API targets, and slow redirects"
```

---

### Task 7: Design Bible Token Compliance & UI Interaction Guards (P1)

**Files:**
- Modify: `src/components/ui/drawer/DynamicIsland.tsx:115-135`
- Modify: `src/features/explorer-v2/redesign/ExplorerGpsDrawer.tsx`
- Modify: `src/features/hub/components/live/CompasFieldCockpitCard.tsx:235-260`
- Modify: `src/features/community/v2/shared/EventTicket.tsx` (or matching ticket file)
- Modify: `src/app/developpeurs/page.tsx` & `src/components/offers/DeveloperConsole.tsx`
- Modify: `src/components/ui/drawer/SortMenuButton.tsx` & `src/features/posts/ui/PostGlassPanel.tsx`
- Modify: `src/hooks/useMediaQuery.ts:10-25`
- Test: `src/components/ui/drawer/__tests__/DynamicIsland.test.tsx`, `src/features/community/v2/shared/__tests__/fondationsCss.test.ts`, `src/features/community/v2/shared/__tests__/EventTicket.test.tsx`, `tests/design/no-primary.spec.ts`, `tests/design/h-d85-guard.spec.ts`, `tests/design/unification.spec.ts`, `tests/design/motion-unique.spec.ts`, `tests/design/clubs-refonte-v15.spec.ts`, `src/components/ui/drawer/__tests__/SortMenuButton.test.tsx`, `src/features/posts/ui/__tests__/PostGlassPanel.test.tsx`, `src/features/community/feed/__tests__/CommunityPostMedia.interactive.test.tsx`

**Interfaces:**
- Consumes: CSS design tokens (`--cv2-island-bg`, `--lkv-text-primary`, `--lkv-accent`, `--ease-spring`).
- Produces: Zero pure-black `#000000` leaks, zero banned hexes or cold Tailwind utilities, proper `stopPropagation()` in `SortMenuButton` & `PostGlassPanel`, and safe `typeof window.matchMedia === 'function'` guard in `useMediaQuery`.

- [ ] **Step 1: Run all 11 failing design & interaction guard tests**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/components/ui/drawer/__tests__/DynamicIsland.test.tsx src/features/community/v2/shared/__tests__/fondationsCss.test.ts src/features/community/v2/shared/__tests__/EventTicket.test.tsx tests/design/no-primary.spec.ts tests/design/h-d85-guard.spec.ts tests/design/unification.spec.ts tests/design/motion-unique.spec.ts tests/design/clubs-refonte-v15.spec.ts src/components/ui/drawer/__tests__/SortMenuButton.test.tsx src/features/posts/ui/__tests__/PostGlassPanel.test.tsx src/features/community/feed/__tests__/CommunityPostMedia.interactive.test.tsx
```
Expected: FAIL across all 11 files.

- [ ] **Step 2: Replace all raw hex / pure-black / cold Tailwind classes with semantic LKDV tokens**
- `DynamicIsland.tsx`: replace `#000000`, `#ffffff`, `rgba(...)`, and `cubic-bezier(...)` with `--cv2-island-bg`, `--cv2-island-fg`, `--cv2-island-border`, `--ease-spring`.
- `ExplorerGpsDrawer.tsx`: replace banned `#0b1f17` with `var(--lkv-forest-deep)`.
- `CompasFieldCockpitCard.tsx`: replace `#ffffff` / `#394D43` with CSS custom properties.
- `EventTicket.tsx`: replace raw hex values with semantic tokens.
- `developpeurs/page.tsx` & `DeveloperConsole.tsx`: replace `text-slate-900` / `text-emerald-800` with LKDV warm ink/forest tokens.
- Resolve remaining violations flagged by `motion-unique.spec.ts`, `clubs-refonte-v15.spec.ts`, and `design-tokens-p017.test.ts`.

- [ ] **Step 3: Fix `SortMenuButton`, `PostGlassPanel`, and `useMediaQuery`**
- Call `e.stopPropagation()` on menu trigger/item clicks in `SortMenuButton.tsx` and glass panel action clicks in `PostGlassPanel.tsx` so parent card click handlers never fire accidentally.
- Guard `useMediaQuery.ts:16` with `if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;`.

- [ ] **Step 4: Verify all 11 test files + `npm run design:audit` pass**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/components/ui/drawer/__tests__/DynamicIsland.test.tsx src/features/community/v2/shared/__tests__/fondationsCss.test.ts src/features/community/v2/shared/__tests__/EventTicket.test.tsx tests/design/no-primary.spec.ts tests/design/h-d85-guard.spec.ts tests/design/unification.spec.ts tests/design/motion-unique.spec.ts tests/design/clubs-refonte-v15.spec.ts src/components/ui/drawer/__tests__/SortMenuButton.test.tsx src/features/posts/ui/__tests__/PostGlassPanel.test.tsx src/features/community/feed/__tests__/CommunityPostMedia.interactive.test.tsx && npm run design:audit
```
Expected: 11/11 PASS + `design:audit` PASS (0 violations).

- [ ] **Step 5: Commit Task 7**

```bash
git add src/components/ui/drawer/ src/features/explorer-v2/redesign/ExplorerGpsDrawer.tsx src/features/hub/components/live/CompasFieldCockpitCard.tsx src/features/community/v2/shared/ src/app/developpeurs/page.tsx src/components/offers/DeveloperConsole.tsx src/features/posts/ui/PostGlassPanel.tsx src/hooks/useMediaQuery.ts
git commit -m "fix(design): eliminate pure-black & raw-hex leaks, fix event bubbling and matchMedia guard"
```

---

### Task 8: Million-User Scale Hardening, Request Deduplication & 100% Green CI Gate (P2)

**Files:**
- Modify: `src/lib/supabase/authCache.ts` (Create — in-flight promise + 30 s TTL deduplicator for `supabase.auth.getUser()`)
- Modify: `src/features/explorer-v2/data/` & `src/features/compas/v6/hooks/` (deduplicate `/api/voyages/mine`, `/api/explorer/v2/saved-places`, `/api/explorer/v2/place`, `/api/discovery-activities`, `club_members`)
- Modify: `src/middleware.ts` (global edge rate-limit guard for `/api/*` burst protection across all 423 routes + explicit per-route limits on write/AI/compute endpoints)
- Modify: `src/app/api/explorer/v2/route-plan/route.ts` & `src/features/explorer-v2/routing/corridorBuilder.ts` (remove raw public `overpass-api.de` calls, route via cached proxy / local extracts)
- Modify: `vitest.config.ts` (exclude Playwright specs `tests/fidelity/*.spec.ts` from Vitest runner)
- Modify: remaining obsolete/drifted test specs (`tests/ai/*`, `tests/perf/*`, `tests/audit/*`, `src/features/compas/__tests__/*`, `src/lib/cron/__tests__/*`)
- Test: `src/lib/supabase/__tests__/authCache.test.ts` (Create), `src/features/compas/__tests__/overpassEndpoints.test.ts`, full `npx vitest run`

**Interfaces:**
- Consumes: `rateLimit` from `@/lib/rate-limit`; TanStack Query client defaults (`staleTime`, `gcTime`, `refetchOnWindowFocus: false`).
- Produces: `getCachedAuthUser(supabase)` reducing `/auth/v1/user` from 8× to 1× per page load; global `/api/*` rate-limit protection in middleware; zero raw `overpass-api.de` prod calls; **100% green full `npx vitest run` (0 failures)** + full mobile E2E sweep across all 9 routes.

- [ ] **Step 1: Write failing test for auth/request deduplication & run `overpassEndpoints.test.ts`**

Create `src/lib/supabase/__tests__/authCache.test.ts`:
- Fires 8 concurrent calls to `getCachedAuthUser(mockSupabase)` within 10 ms.
- Asserts `mockSupabase.auth.getUser` is invoked **exactly 1 time** and all 8 callers resolve the same user object; after `invalidateAuthUserCache()`, the next call fetches fresh data.
Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run src/lib/supabase/__tests__/authCache.test.ts src/features/compas/__tests__/overpassEndpoints.test.ts
```
Expected: FAIL (`authCache` not found, `overpassEndpoints` 10 violations).

- [ ] **Step 2: Implement `getCachedAuthUser` & deduplicate Explorer/Compas/Communauté client fetches**
- Create `src/lib/supabase/authCache.ts` with in-flight promise coalescing + 30 s TTL + `onAuthStateChange` invalidation; wire high-frequency client hooks (`ExplorerV2`, `Compas`, `Messagerie`, `Compte`) through it.
- Configure shared TanStack Query keys + `staleTime: 60_000` + `AbortController` for `/api/voyages/mine`, `/api/explorer/v2/saved-places`, `/api/explorer/v2/place`, `/api/discovery-activities`, and `club_members` so opening `/explorer?compas=1` fires each endpoint **once** (eliminating 2×–8× duplicate bursts).
- Guard `/api/explorer/v2/place` so it never fires while `explorerMode === 'COMPAS'`.

- [ ] **Step 3: Add global `/api/*` burst rate-limit protection, replace raw Overpass calls & tighten hot `select('*')`**
- Add lightweight sliding-window IP rate limiting for `/api/*` in `src/middleware.ts` (excluding `/api/csp-report` and `/api/health` which have dedicated limits), protecting all 407 previously unguarded API routes against traffic spikes & scraping.
- Replace direct `overpass-api.de` fetches in `route-plan/route.ts` and `corridorBuilder.ts` with our cached corridor/OSM service so `overpassEndpoints.test.ts` passes with 0 violations.
- Replace top-20 hottest API `select('*')` queries (`/api/voyages/mine`, `/api/discovery-activities`, `/api/explorer/v2/*`, `/api/hub/*`, `/api/carnets/*`, `/api/clubs/*`) with explicit column lists + `.limit(...)` caps.

- [ ] **Step 4: Reconcile remaining drifted/obsolete unit tests & exclude Playwright specs from `vitest.config.ts`**
- Exclude `tests/fidelity/**` (Playwright tests) in `vitest.config.ts`.
- Audit and fix/update the remaining drifted assertions (`tests/ai/nvidiaProvider.spec.ts`, `providers.spec.ts`, `registry.spec.ts`, `tests/perf/perf-gates.spec.ts`, `prefetchCandidates.spec.ts`, `tests/audit/*`, `src/features/compas/__tests__/lightOnly.test.ts`, `safeArea.test.ts`, `nativeLocalizations.test.ts`, `nativePermissions.test.ts`, `src/lib/cron/__tests__/*`, deleted-file path assertions).

- [ ] **Step 5: Run the ENTIRE Vitest suite + `design:audit` + Live Mobile E2E Sweep across all 9 routes**

Run:
```bash
cd /Users/fr168256/LKDV/repo && npx vitest run && npm run design:audit
```
Expected: **0 failed test files, 0 failed tests**, `design:audit` PASS.
Then run a full live mobile browser verification (`390×844`) across `/explorer`, `/explorer?compas=1`, `/hub`, `/communaute`, `/carnets/[id]`, `/compte`, `/messagerie`, `/clubs`, `/boutique` confirming:
- **0 console errors**, **0 uncaught exceptions**, **0 unexpected HTTP >= 400**
- **0 dead buttons**, **0 mismatched trip/POI/carnet data**, **0 CSP violations**, **<= 1× `/auth/v1/user` per page**.

- [ ] **Step 6: Final Commit & Push**

```bash
git add -A
git commit -m "perf(scale): deduplicate client requests, guard API routes, and reach 100% green CI"
```
