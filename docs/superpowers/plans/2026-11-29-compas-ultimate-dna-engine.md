# Compas Ultimate DNA & Multi-Scale Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite and unify the Compas V6 preparation engine so every trip (`1` to `365` days, from `"4 jours en Laponie"` to `"Tour du monde"`) is hyper-personalized from the user's full LKDV footprint (**ADN Voyageur**), richly populated along the 3D trace with in-app Posts, Stories, friend Pokédex observations, activities, and bivouac/hotel options, and 100% uncapped in `Résas` and `Budget`.

**Architecture:** A hybrid **Strategic AI Dispatcher** (`compas-strategic-dispatcher` on OpenCode Go ZDR `glm-5.3-flash`, backed by a DNA-divergent parametric world/regional graph so offline or key-less runs never emit `"Secteur 2"`) feeds our deterministic physics/fatigue solver (`solveMultiDayItinerary` + `lkdv-route-core`), a multi-scale **Chapter & Prolongation Engine** (`1..365` days), a **Corridor Social & Pokédex Enricher**, and an **Uncapped Stage-by-Stage Booking & Micro-Logistics Assembler**.

**Tech Stack:** Next.js 15.5 App Router, React 19, TypeScript, Supabase Postgres 17 + PostGIS, OpenCode Go ZDR API, MapLibre GL + Three.js r186, Rust/WASM (`lkdv-route-core`), Vitest.

**Spec:** `docs/superpowers/specs/2026-11-29-compas-ultimate-dna-engine-design.md` (and `GLOSSARY.md`, `docs/adr/0001-compas-hybrid-dna-chapters-engine.md`)

## Global Constraints

- **Budget strict `0 €`** pour les données carto/météo/terrain (PostGIS, Overpass/OSM, MET Norway, NASA POWER, AWS Terrarium, Frankfurter, OurAirports) ; IA routée en priorité sur OpenCode Go (`glm-5.3-flash` ZDR dès que des signaux personnels/santé sont présents).
- **Zéro secret exposé** : jamais de clé API ou token écrit dans le code, les tests, les logs ou les commits Git. Arrondi GPS `0.01°` et nettoyage PII obligatoire avant tout appel HTTP externe.
- **Plafond durée** : `1` à `365` jours (`1 an`), regroupement automatique en **Chapitres de Voyage** dès `durationDays > 14` ou `>= 2` pays/régions, et carte **Prolongation d'Aventure** proposée en fin d'itinéraire.
- **Zéro restriction dans `Résas`** : suppression du filtrage caché `selectEssentialBookings` dans `CompasLivingWorkspace` ; chaque nuitée possède un ticket dédié avec 3 alternatives basculables (*Spot Bivouac / Cabane 0 €*, *Calibré budget*, *Pépite confort*), plus tous les transports, activités et **Attentions de Parcours**.
- **Règle UI LKDV** : zéro tooltip flottant sur la carte ; Story = `StoriesViewer` plein écran sur place ; Post / Pokédex / Sortie Club / Activité = fiche riche au bon endroit dans le drawer Compas du bas (`IdentityPill`, `FreedomCommentsDrawer`), 100 % Mode Clair Liquid Glass (`#FBFAF6` / `#17402C`), zéro noir pur, bottom bar masquée.
- **Garde-fou Mac 8 Go RAM** : jamais deux `next build` ou `tsc` simultanés ; tests Vitest ciblés à chaque tâche.

## Review Focus

- **Clé OpenCode Go absente en CI / tests ou token expiré** : ne doit jamais faire planter `/api/compas/generate` ni retomber sur `"Destination — Secteur 2"` — bascule transparente sur `worldDispatchFallback.ts` piloté par l'**ADN Voyageur** (vérifié en Task 1 & Task 3).
- **Destination polaire ou régionale écrasée par son pays (`"4 jours en Laponie"` → `"Suède"` Stockholm)** : doit préserver `"Laponie"` (arc Rovaniemi / Inari / Abisko) et activer la chasse aux aurores boréales si l'envie figure dans un post/commentaire communauté même à petit budget (vérifié en Task 2 & Task 3).
- **Deux profils opposés demandant `"Tour du monde"` (`180` ou `365` jours)** : ne doivent jamais recevoir les mêmes chapitres, le même kilométrage quotidien ni les mêmes hébergements, et le routage ne doit pas lancer 180 appels `routeAttempt` séquentiels bloquants (vérifié en Task 3 & Task 6).
- **Actualisation live `/api/compas/offers` écrasant les autres nuits** : quand les offres partenaires reviennent pour une étape, elles enrichissent l'étape correspondante sans jamais supprimer les nuitées des autres étapes ni les activités (vérifié en Task 4).
- **Confidentialité des spots sauvages & Stories privées sur le tracé** : floutage éthique `250 m` sur les spots de bivouac sauvages et respect strict de `audience = 'public'` hors cercle d'abonnés/clubs (vérifié en Task 5).

---

### Task 1: OpenCode Go ZDR Adapter Repair & Strategic Dispatcher Feature

**Files:**
- Create: `src/lib/ai/providers/opencodeDevBridge.ts`
- Modify: `src/lib/ai/providers/opencodeGo.ts`
- Create: `src/lib/ai/features/compasDispatcher.ts`
- Modify: `src/lib/ai/features/registry.ts`
- Test: `src/lib/ai/__tests__/opencodeGoDispatcher.test.ts`

**Interfaces:**
- Produces:
  - `resolveOpenCodeGoApiKey(): string | null` (`opencodeDevBridge.ts` — reads `process.env.OPENCODE_GO_API_KEY` first; in non-production dev only, falls back safely to `~/.local/share/opencode/opencode.db` active `opencode` credential if unopened/unexpired, never logging the value)
  - `COMPAS_STRATEGIC_DISPATCHER_SPEC`, `buildStrategicDispatcherSystem(locale?: 'fr' | 'en'): string`, `buildStrategicDispatcherPrompt(input: StrategicDispatcherPromptInput): string`, `parseStrategicDispatcherOutput(raw: string): StrategicDispatchBlueprint | null`

- [ ] **Step 1: Write the failing test in `src/lib/ai/__tests__/opencodeGoDispatcher.test.ts`**
  - Assert `opencodeGoProvider.complete` sends `x-opencode-session` (`^ses_`), `x-opencode-request` (`^req_`), allows `max_tokens` up to `4096` (not clamped to `900`), scrubs exact 5+ decimal GPS coords and emails, and routes `dataClass: 'personal'` to `glm-5.3-flash`.
  - Assert `parseStrategicDispatcherOutput` parses chapters, stage activities, 3-tier night options, `dnaSourceTag`, and `transitPleasures` from fenced or raw JSON and returns `null` on malformed JSON without throwing.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/lib/ai/__tests__/opencodeGoDispatcher.test.ts`
  - Expected: FAIL (`compasDispatcher` missing, `opencodeGo` missing session headers & clamping `max_tokens` to 900).

- [ ] **Step 3: Implement `opencodeDevBridge.ts`, update `opencodeGo.ts`, and register `compas-strategic-dispatcher` in `compasDispatcher.ts` + `registry.ts`**
  - In `opencodeGo.ts`: add `x-opencode-session` + `x-opencode-request`, raise `max_tokens` cap to `Math.min(4096, Math.max(64, req.maxTokens))`, use `resolveOpenCodeGoApiKey()`, and keep strict `selectOpenCodeGoModel(dataClass)`.
  - Register `'compas-strategic-dispatcher'` in `src/lib/ai/features/registry.ts` (`tier: 'heavy'`, `maxPerUserPerDay: 60`, `cacheTtlSeconds: 1800`, graceful JSON fallback).

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/lib/ai/__tests__/opencodeGoDispatcher.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-ai): repair OpenCode Go session headers and add strategic dispatcher feature"`

---

### Task 2: Deep Traveler DNA Miner & Full LKDV Footprint Loader

**Files:**
- Modify: `src/features/compas/v6/types.ts`
- Create: `src/features/compas/v6/engine/travelerDnaEngine.ts`
- Modify: `src/features/compas/v6/server/loadUserFusionContext.ts`
- Test: `src/features/compas/v6/engine/__tests__/travelerDnaEngine.test.ts`

**Interfaces:**
- Produces:
  - Types in `src/features/compas/v6/types.ts`: `TravelerDnaProfile`, `TravelerImplicitWish`, `CompasTripChapter`, `CompasProlongationProposal`, `CompasBookingAlternative` (and extended `CompasV6BookingOffer`, `CompasV6Plan`, `UserFusionContext.dna`)
  - `extractImplicitWishesFromTexts(entries: Array<{ text: string; source: TravelerImplicitWish['source'] }>): TravelerImplicitWish[]`
  - `synthesizeTravelerDna(input: TravelerDnaSynthesisInput): TravelerDnaProfile`
  - Enriched `loadUserFusionContext(supabase, userId)` querying in parallel (with graceful fallback if a table is empty/unavailable): `community_posts` (authored + `post_saves`), `post_comments`, `pokedex_observations`, `carnets` (`title, destination, tags/summary`), `places`, and `user_performance_profiles` (Kalman pace).

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/engine/__tests__/travelerDnaEngine.test.ts`**
  - Assert `extractImplicitWishesFromTexts` detects `"J'ai toujours rêvé de voir des aurores boréales et des grands paysages sauvages"` -> `aurores_boreales` + `grands_paysages` with `source: 'community_post'` and clean excerpt.
  - Assert `synthesizeTravelerDna` produces two distinct `archetype`, `dnaSignatureHash`, `practicedSports`, and `kalmanPace` targets for Profile A (trail/bivouac/aurora/wildlife) vs Profile B (city/gastronomy/museum/slow comfort).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/travelerDnaEngine.test.ts`
  - Expected: FAIL (`travelerDnaEngine` module not found).

- [ ] **Step 3: Extend `types.ts`, implement `travelerDnaEngine.ts`, and wire `loadUserFusionContext.ts`**
  - Ensure `loadUserFusionContext.ts` populates `fusion.dna`, merges Kalman `user_performance_profiles` into `physiology` / `learningState` when available, and keeps latency bounded via `Promise.all` with `.limit(40)`.

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/travelerDnaEngine.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-dna): mine community wishes, Pokedex affinities, carnets and Kalman telemetry"`

---

### Task 3: Multi-Scale Intent (1..365 Days), Geographic Chapters, Prolongation & DNA-Divergent World Graph

**Files:**
- Modify: `src/features/compas/v6/engine/deductionEngine.ts`
- Create: `src/features/compas/v6/engine/chapterEngine.ts`
- Create: `src/features/compas/v6/engine/worldDispatchFallback.ts`
- Modify: `src/features/compas/v6/components/HardSettingsDrawer.tsx`
- Test: `src/features/compas/v6/engine/__tests__/chapterAndWorldDivergence.test.ts`

**Interfaces:**
- Consumes: `TravelerDnaProfile`, `UserFusionContext`, `CompasTripChapter`, `CompasProlongationProposal` from Task 2.
- Produces:
  - Updated `resolveIntentWithDeductions` supporting `1..365` days (`"tour du monde"` defaults to `90`–`180` days if unspecified, `"1 an"` -> `365`, `"Laponie"` -> `"Laponie"` instead of `"Suède"`, implicit DNA wishes injected into `intent.wishes` with provenance).
  - `buildChaptersAndProlongation(params: { intent: ResolvedTripIntent; days: CompasV6Day[]; fusion: UserFusionContext; remainingBudgetEur?: number | null }): { chapters: CompasTripChapter[]; prolongation: CompasProlongationProposal }`
  - `buildDnaParameterizedStages(params: { intent: ResolvedTripIntent; fusion: UserFusionContext; destLat: number; destLon: number; countryCode: string | null }): DispatchedStageSeed[]` (guarantees zero `"Secteur 2"`, aurora dark-sky routing in Lapland when wished even on low budget, and completely distinct World Tour / regional stages for contrasting DNA profiles).

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/engine/__tests__/chapterAndWorldDivergence.test.ts`**
  - Test 1 (`"4 jours en Laponie"` + community wish `aurores_boreales` + tight budget `450 €`): preserves destination `"Laponie"`, schedules an aurora borealis dark-sky viewpoint + free wilderness cabin / eco shelter (`0 €` excursion cost), and tags provenance `"D'après ton post communauté"`.
  - Test 2 (`"Tour du monde"` for Athlete Bivouac vs Cultural Epicurean, `120` days): generates `chapters.length >= 4`, `0` stage titles matching `/Secteur \d+/`, `< 20%` destination overlap between the two users, different daily km/D+, and a valid `prolongation` starting from the final stage's coordinates and next season!
  - Test 3 (`"Voyage d'un an autour du monde"` -> `durationDays === 365`, clamped cleanly at `365` with automatic `prolongation` proposal for Year 2).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/chapterAndWorldDivergence.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Update `deductionEngine.ts` + `HardSettingsDrawer.tsx`, and implement `chapterEngine.ts` + `worldDispatchFallback.ts`**
  - Update `HardSettingsDrawer.tsx` duration input max from `21` to `365` with quick presets (`4j`, `7j`, `14j`, `30j`, `90j`, `365j`).
  - Ensure `buildChaptersAndProlongation` activates chapters whenever `days.length > 14` or distinct regions/countries `>= 2`.

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/chapterAndWorldDivergence.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-scale): support 1-365d chapters, auto-prolongation and DNA-divergent world stages"`

---

### Task 4: Exhaustive Stage-by-Stage Bookings (3 Switchable Night/Bivouac Tiers), Multi-Stage Live Offers & Micro-Logistics Budget

**Files:**
- Modify: `src/features/compas/v6/engine/realPlanAssembler.ts`
- Modify: `src/app/api/compas/offers/route.ts`
- Test: `src/features/compas/v6/engine/__tests__/exhaustiveBookingsAndMicroBudget.test.ts`

**Interfaces:**
- Consumes: `CompasBookingAlternative`, extended `CompasV6BookingOffer`, `CompasTripChapter` from Tasks 2–3.
- Produces:
  - Updated `assembleRealWorldEconomicsAndSafety` generating:
    1. **1 booking ticket per night (`J1..J(n-1)`)** (never collapsed into 2–3 hubs), each carrying `dayNumber`, `chapterId`, and `alternatives` (`eco_bivouac` 0 € legal bivouac/hut spot, `calibrated` budget-matched refuge/hotel, `comfort_gem` scenic hotel/lodge), with `vertical: 'bivouac'` or `'hotel'` matching the active tier.
    2. **All transport legs**: approach flight/train/car + inter-chapter flights/ferries/trains when multi-chapter + local car/van rental when needed.
    3. **Detailed road & transit micro-budget lines**: explicit fuel (`km × conso × prix/L`) + tolls/vignettes when driving, AND **Attentions de Parcours (« Petits plaisirs & confort »)** during long transits (`> 3h`), cold conditions (`<= 2 °C`), or recovery days (e.g. Nordic sauna, warm lounge/fika during layover, local tasting).
  - Updated `POST /api/compas/offers` & `mergeStageLiveOffers(existingBookings, liveOffers)` accepting optional `stages: Array<{ day: number; destination: string; date: string }>` and enriching matching stage tickets without deleting other nights or activities.

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/engine/__tests__/exhaustiveBookingsAndMicroBudget.test.ts`**
  - Assert a 6-day (`5` nights) road-trip or Lapland trek produces **5 distinct night tickets** (each with `alternatives.length === 3` including a `0 €` bivouac/hut tier, a calibrated tier, and a comfort tier), explicit fuel + toll breakdown when driving, at least 1 « Petit plaisir » comfort line on long approach/cold trip, and `mergeStageLiveOffers` preserves all 5 nights + all activity tickets when live offers arrive for Stage 1.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/exhaustiveBookingsAndMicroBudget.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement stage-by-stage uncapped bookings, micro-logistics & `mergeStageLiveOffers` in `realPlanAssembler.ts` and `src/app/api/compas/offers/route.ts`**

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/engine/__tests__/exhaustiveBookingsAndMicroBudget.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-bookings): uncapped per-night 3-tier bookings, fuel/tolls and comfort micro-budget"`

---

### Task 5: Rich Corridor Ecosystem Loader (Social Posts, Stories, Friend Pokédex, Bivouac Spots & Multiple Activities)

**Files:**
- Modify: `src/features/compas/v6/brain/types.ts`
- Create: `src/features/compas/v6/server/corridorSocialPokedexLoader.ts`
- Modify: `src/features/compas/v6/brain/corridorEnrichmentEngine.ts`
- Test: `src/features/compas/v6/brain/__tests__/corridorSocialPokedex.test.ts`

**Interfaces:**
- Consumes: `TravelerDnaProfile`, `CompasV6Day` from Tasks 2–3.
- Produces:
  - Extended `RouteDecisionNode` in `src/features/compas/v6/brain/types.ts` supporting `kind`: `'social_post' | 'social_story' | 'pokedex_spotted' | 'bivouac_spot' | 'petit_plaisir'` + `author`, `mediaUrl`, `postId`, `storyUser`, `pokedex`, `provenanceBadge`, `costDeltaEur`.
  - `loadCorridorEcosystemItems(params: { supabase: SupabaseClient; userId: string; days: CompasV6Day[]; circleUserIds: string[]; clubIds: string[] }): Promise<CorridorEcosystemBundle>` querying `community_posts`, `post_stories`, `pokedex_observations`, `club_events`, and `places` within the corridor bounding box, ranking **close circle (`ami` / `club`) first** and **public LKDV gems** second, with 250m ethical coordinate fuzzing on wild bivouac spots.
  - Upgraded `buildCorridorDecisionNodes` placing per-stage activities (calibrated to DNA wishes, e.g. aurora viewpoint, kayak, sauna, local culture), bivouac/camp anchors, resupply, scenic detours, « petits plaisirs », AND all matched social Posts, Stories & friend Pokédex observations along the trace.

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/brain/__tests__/corridorSocialPokedex.test.ts`**
  - Assert that given mocked corridor `community_posts`, `post_stories`, and a friend's `pokedex_observations` (`Renne sauvage`), `buildCorridorDecisionNodes` prioritizes friend/club items over distant public ones, emits `social_post`, `social_story` (with valid `storyUser.slides`), `pokedex_spotted`, `bivouac_spot` (fuzzed by ~250m when wild), `petit_plaisir`, and multiple `activity_gem` nodes across stages (not just 1 for the whole trip).

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/corridorSocialPokedex.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Extend `brain/types.ts`, create `corridorSocialPokedexLoader.ts`, and upgrade `corridorEnrichmentEngine.ts`**

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/corridorSocialPokedex.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-corridor): place social posts, stories, friend Pokedex and rich activities on trace"`

---

### Task 6: Unified SSE Generation Pipeline (`/api/compas/generate`) — Hybrid AI Dispatcher + 1..365d Geodesic/Terrestrial Routing

**Files:**
- Modify: `src/app/api/compas/generate/route.ts`
- Test: `src/features/compas/v6/brain/__tests__/ultimateGeneratePipeline.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5 (`compas-strategic-dispatcher`, `loadUserFusionContext` with `dna`, `buildDnaParameterizedStages`, `buildChaptersAndProlongation`, `assembleRealWorldEconomicsAndSafety`, `buildCorridorDecisionNodes`).
- Produces:
  - Upgraded `POST /api/compas/generate` accepting `durationDays` `1..365`, invoking `compas-strategic-dispatcher` (OpenCode Go ZDR) + `buildDnaParameterizedStages` fallback (eliminating `"Secteur 2"` and global curated override when DNA requires bespoke routing), lifting POI caps (`days.slice(0, 6)` and `mapPois < 32` replaced by distributed multi-stage sampling), building smooth geodesic arcs on air/sea legs (`> 900 km` or `vol`/`bateau`) + terrestrial routing on regional legs, attaching `chapters`, `prolongation`, uncapped `bookings` (every night + transport + activity + petit plaisir), and persisting cleanly.

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/brain/__tests__/ultimateGeneratePipeline.test.ts`**
  - Verify `requestSchema` accepts `durationDays: 180` and `durationDays: 365` (rejects `366`), builds hybrid terrestrial + geodesic `routeGeojson` across multi-continent stages without timing out, includes all stage nights + corridor activities in `plan.bookings`, and populates `plan.chapters` + `plan.prolongation`.

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/ultimateGeneratePipeline.test.ts`
  - Expected: FAIL (`durationDays` max 21).

- [ ] **Step 3: Refactor `src/app/api/compas/generate/route.ts` (extracting pure helper `buildHybridRouteGeometry` if needed for crisp testability)**

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/ultimateGeneratePipeline.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-generate): wire hybrid AI dispatcher, 365d chapters, geodesic routing and uncapped plan"`

---

### Task 7: Map Corridor Pins, In-Place `StoriesViewer` / `FreedomCommentsDrawer`, Chapter Lenses, 3-Tier Booking Switcher & Auto-Prolongation UI

**Files:**
- Modify: `src/features/compas/v6/components/CompasMapView.tsx`
- Modify: `src/features/compas/v6/components/CompasBookingTicket.tsx`
- Modify: `src/features/compas/v6/components/CompasLivingWorkspace.tsx`
- Remove dead usage: remove `selectEssentialBookings` filtering from `CompasLivingWorkspace.tsx` (anti-debt rule)
- Test: `src/features/compas/v6/brain/__tests__/workspaceInteractions.test.ts`

**Interfaces:**
- Consumes: Extended `CompasV6Plan` (`chapters`, `prolongation`, `bookings[].alternatives`, extended `RouteDecisionNode` with `social_post`, `social_story`, `pokedex_spotted`, `bivouac_spot`, `petit_plaisir`) from Tasks 2–6.
- Produces:
  - **`CompasMapView.tsx`**: Visual Liquid Glass circular pins on the trace for `social_story` (mint/gradient story ring + avatar), `social_post` (photo/avatar pill), `pokedex_spotted` (species badge + friend tag), `bivouac_spot` (tent icon), `petit_plaisir` (warm comfort icon), alongside `activity_gem`, `club_outing`, `grocery_resupply`, `scenic_detour`, `plan_b`, with zoom-aware LOD on long/world trips (`> 30` pins clustered cleanly until zoomed) and **zero floating map tooltips**.
  - **`CompasBookingTicket.tsx`**: Renders optional `alternatives` segmented pill selector (`Bivouac/Éco 0 €` · `Calibré` · `Confort`) + `provenanceBadge` (`"D'après ton post communauté"` / `"Calibré GPS"`), calling `onSelectAlternative(offerId, altId)` to update the night/stay, map pin, and total budget live!
  - **`CompasLivingWorkspace.tsx`**:
    1. Displays **100% of `plan.bookings`** (no `selectEssentialBookings` cap!) with `ResaLens` (`Tous`, `Nuits & Bivouac`, `Transports`, `Activités`).
    2. When `plan.chapters.length > 1`, exposes **Chapitres** navigation in `Jours` (`SlotShell` lenses + quick chapter header) that filters the timeline & flies the 3D map camera to the selected chapter!
    3. Clicking a `social_story` pin on the map opens `StoriesViewer` (`dynamic(..., { ssr: false })`) in-place; clicking a `social_post` / `pokedex_spotted` / `club_outing` / `activity_gem` pin opens its rich card in the `Jours` drawer (`IdentityPill`, image preview, Pokédex taxon badge, button to open `FreedomCommentsDrawer` in-place, and 1-tap `« Intégrer à l'étape »` / `↪ Alternative`).
    4. Appends the **« Prolonger l'aventure »** card at the end of `Jours` (and in `Synthèse` when `durationDays >= 365` or on trip completion) calling `onRefinePrompt(plan.prolongation.prompt)` to chain seamlessly!

- [ ] **Step 1: Write the failing test in `src/features/compas/v6/brain/__tests__/workspaceInteractions.test.ts`**
  - Test pure state reducers/selectors extracted or exported from `CompasLivingWorkspace` / `CompasBookingTicket`:
    - `filterWorkspaceBookings(bookings, lens, chapterId)` returns **all** bookings in `'all'` (never dropping activities or multi-night stays), filters `'hotel'` + `'bivouac'` together under `Nuits & Bivouac`, and filters by `chapterId` when selected.
    - `applyBookingAlternativeSelection(plan, offerId, altId)` updates the ticket's `amountEur` & `title`, updates the corresponding `days[i].stayName` / `stayKind` / `stayPriceEur`, and recalculates `budgetLines` (`b-lodging`), `totalBudgetEur`, and `budgetAlert`!

- [ ] **Step 2: Run test to verify it fails**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/workspaceInteractions.test.ts`
  - Expected: FAIL.

- [ ] **Step 3: Implement `CompasMapView.tsx`, `CompasBookingTicket.tsx`, and `CompasLivingWorkspace.tsx` updates**

- [ ] **Step 4: Run test to verify it passes**
  - Run: `npx vitest run src/features/compas/v6/brain/__tests__/workspaceInteractions.test.ts`
  - Expected: PASS.

- [ ] **Step 5: Commit**
  - `git commit -m "feat(compas-ui): in-place Stories/Posts/Pokedex on trace, chapters, 3-tier bookings and prolongation"`

---

### Task 8: Full Regression Gate & Live Mobile E2E Verification (`390×844`)

**Files:**
- Modify: `memory/STATE.md` (update current focus & findings per `AGENTS.md`)

- [ ] **Step 1: Run Design System check, ESLint on all touched files, and full Compas + AI Vitest suites**
  - Run: `npm run design:check && npx eslint <modified_files> && npx vitest run src/lib/ai/__tests__/opencodeGoDispatcher.test.ts src/features/compas/`
  - Expected: `0` errors, `100%` tests PASS, zero `#000`/`#101010`/`#121815`, zero `.xp20-root` portaled.

- [ ] **Step 2: Live Browser Verification on `http://localhost:3001/explorer` (`390×844` mobile viewport via `browser` subagent `Model="flash"`)**
  - Scenario A (**Short personalized trip**): `"4 jours en Laponie"` -> verify rich Arctic stages (no `"Secteur 2"`), aurora borealis & activities placed on the 3D trace, social/Pokédex pins opening in-place (zero floating map tooltip, bottom bar hidden), all nights & activities visible in `Résas` with 3-tier switcher updating `Budget` live.
  - Scenario B (**Long / World-Tour trip**): `"Tour du monde 60 jours"` -> verify `Chapitres` lenses in bottom-right, geodesic + regional trace on the 3D globe, uncapped bookings, and the **« Prolonger l'aventure »** card at the end of `Jours`.

- [ ] **Step 3: Update `memory/STATE.md` and commit final verification**
  - `git commit -m "chore(compas): update memory state after ultimate DNA engine verification"`
