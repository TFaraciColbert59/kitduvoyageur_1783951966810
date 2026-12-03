# Encyclopédie Mondiale des Activités LKDV (« Opération Caméléon ») Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produire par infiltration OSINT éthique, recherche scientifique et audit Open-Data `0 €` l'Encyclopédie Mondiale des 88 Activités Humaines LKDV (12 volumes thématiques + catalogue APIs `0 €` + index maître `< 250 lignes` + validateur automatisé Vitest), prête à alimenter le Chantier 2 d'affichage polymorphe.

**Architecture:** Découpage modulaire anti-explosion de tokens sous `docs/05-modules-produit/` : un contrat JSON strict (`activity-intelligence.schema.json`) et un validateur TDD (`scripts/verify-activity-bible.mjs` + test Vitest croisant les 49 `ActivityProfileSpec` existants) encadrent la rédaction parallèle par escouades spécialisées (`self` subagents armés de `search_web` et du code LKDV) de 12 volumes profonds (`01-*.md` à `12-*.md`), d'un catalogue technique Open-Data `0 €` (`00-open-data-zero-euro-catalog.md`) et d'un index maître compact (`ACTIVITY_INTELLIGENCE_BIBLE.md`).

**Tech Stack:** Node.js ESM (`scripts/verify-activity-bible.mjs`), Vitest (`activityIntelligenceBible.test.ts`), Markdown GFM + KaTeX, JSON Schema, Recherche Web OSINT (`search_web` + MCP `explorer-suite` / `exa`).

**Spec:** `docs/superpowers/specs/2026-12-03-activity-intelligence-infiltration-research-design.md`

## Global Constraints

- Budget d'exploitation strict `0 €` : uniquement sources Open-Data gratuites et légales + calculs locaux TS/WASM/capteurs natifs, avec limites et fallbacks mondiaux documentés.
- OSINT 100 % éthique et légal : forums publics, subreddits spécialisés, docs fédérales, publications scientifiques, avis publics 1★–3★ des apps leaders ; zéro scraping illégal ou contournement de paywall.
- Plafond strict `< 250 lignes` sur `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md` pour préserver le budget de tokens des agents futurs.
- Couverture obligatoire des **88 `slugId` canoniques** répartis en 12 escouades, avec rétrocompatibilité 100 % sur les **49 `ActivityProfileSpec`** existants dans `src/features/explorer-v2/specs/`.
- Chacune des 88 fiches doit contenir ses **10 rubriques numérotées (`1.` à `10.`)**, au moins un archétype physique valide (`LIVE_PHONE_HUD`, `POCKET_VOICE_LOCKSCREEN`, `WATCH_FIRST_NO_PHONE`, `STATIONARY_SPOT_LOGGER`, `UNDERGROUND_NO_GPS`, `ITINERANT_BASECAMP`), les **7 clés de slots polymorphes** (`SpotConditionBadge`, `LiveEyePreview`, `GearOfTheDayPill`, `SessionPrimaryKpis`, `SafetyRedFlagBanner`, `CommunitySpotPulse`, `ShareTrophyCard`), des seuils chiffrés, des tags OSM `clé=valeur`, et zéro `TODO` / `TBD`.
- Zéro modification des composants UI React, CSS ou tables Supabase de production durant ce Chantier 1.

## Review Focus

- Une fiche d'activité résumée superficiellement en 10 lignes par un agent fatigué passerait un simple grep de titre : le validateur doit imposer un plancher minimal strict (`>= 1 800 caractères` par fiche d'activité) et vérifier la présence effective des 10 rubriques et des 7 slots polymorphes à l'intérieur du bloc de chaque `slugId`.
- Les 4 profils existants scindés (`surf_bodyboard`, `kite_wind_wing`, `diving_freediving`) doivent conserver un mapping d'alias rétrocompatible explicite dans `activity-intelligence.schema.json` sinon le test de non-régression contre `listActivityProfiles()` (49 profils) échouera.
- Une API gratuite régionale (ex. Vigicrues en France, SHOM, BERA Météo-France, USGS aux USA) présentée comme « mondiale » créerait un trou noir hors couverture au Chantier 2 : `00-open-data-zero-euro-catalog.md` et les fiches doivent systématiquement associer chaque source nationale d'élite à son fallback mondial `0 €` (ex. Open-Meteo Flood `river_discharge`, Open-Meteo Marine, calcul DEM Terrarium).
- Les activités sans téléphone sur soi (`surf_shortboard_longboard`, `bodyboard_bodysurf`, `swim_pool`, `swim_open_water`, `ice_cold_swimming`, `scuba_diving`, `freediving_snorkeling_spear`) ou souterraines (`speleologie`) ne doivent jamais exiger un HUD GPS téléphone temps réel : le validateur vérifie la cohérence de leur archétype de capture.
- L'index maître `ACTIVITY_INTELLIGENCE_BIBLE.md` pourrait dépasser 250 lignes en listant 88 activités : le test Vitest échoue dès `>= 250` lignes pour forcer une table de routage ultra-dense.

---

### Task 1: Contrat JSON, Validateur Automatique & Test Vitest (TDD Red)

**Files:**
- Create: `docs/05-modules-produit/activities/activity-intelligence.schema.json`
- Create: `scripts/verify-activity-bible.mjs`
- Create: `src/features/explorer-v2/specs/__tests__/activityIntelligenceBible.test.ts`

**Interfaces:**
- Consumes: `listActivityProfiles()` from `src/features/explorer-v2/specs/resolveActivityProfile.ts`
- Produces: `validateActivityBible(repoRoot: string): { ok: boolean; errors: string[]; stats: { totalActivities: number; bonusActivities: number; indexLines: number } }` exported from `scripts/verify-activity-bible.mjs`

- [ ] **Step 1: Create `docs/05-modules-produit/activities/activity-intelligence.schema.json`** defining the 12 squads (`01`..`12`), their target filenames, the 88 canonical `slugId`s, `legacyProfileMappings` (`surf_bodyboard -> surf_shortboard_longboard`, `kite_wind_wing -> kitesurf`, `diving_freediving -> scuba_diving`), the 6 capture archetypes, the 7 polymorphic slot keys, and `noPhoneInWaterSlugs`.
- [ ] **Step 2: Create `scripts/verify-activity-bible.mjs` and `src/features/explorer-v2/specs/__tests__/activityIntelligenceBible.test.ts`** asserting:
  1. Every one of the 49 `listActivityProfiles()` slugs exists in the 88 canonical slugs or `legacyProfileMappings`.
  2. `00-open-data-zero-euro-catalog.md`, `ACTIVITY_INTELLIGENCE_BIBLE.md` (`< 250` lines), and all 12 squad files exist.
  3. All 88 `### \`<slugId>\`` sections exist in their assigned squad file, each `>= 1800` chars, containing rubrics `1.`..`10.`, a valid capture archetype (enforcing `WATCH_FIRST_NO_PHONE` or `UNDERGROUND_NO_GPS` where physically mandated), all 7 polymorphic slots, at least one `key=value` OSM tag, and zero `TODO`/`TBD`.
- [ ] **Step 3: Run Vitest to confirm RED state (missing markdown files, while 49-slug mapping check passes)**
  Run: `npx vitest run src/features/explorer-v2/specs/__tests__/activityIntelligenceBible.test.ts`
  Expected: Schema 49-profile coverage PASS, Bible validation FAIL (missing files).

---

### Task 2: Audit Technique Approfondi des Sources Open-Data `0 €` Transversales

**Files:**
- Create: `docs/05-modules-produit/activities/00-open-data-zero-euro-catalog.md`

**Interfaces:**
- Produces: Référentiel technique vérifié par URL/paramètres des APIs `0 €` (Océan/Houle/Marées, Webcams Live légales `0 €`, Hydrologie/Crues/Barrages/Baignade, Montagne/Avalanches/DEM 3D, Air/Émagrammes/Balises Vent/Espaces Aériens, Ciel Nocturne Bortle/Aurores/Sol/Biodiversité) consommé par les 12 escouades.

- [ ] **Step 1: Search & verify exact Open-Data endpoints, query parameters, rate limits, licenses, and global fallbacks** via `search_web` (Open-Meteo Marine/Flood/Air/Soil/Pressure-Levels, Windy Webcams Free Tier v3 vs Panomax/DOT/OSM `contact:webcam`, Hub'Eau/Vigicrues/USGS, EAWS/BERA, OpenAIP/FFVL/OpenWindMap, NOAA SWPC, EEA Bathing Water, World Atlas Light Pollution).
- [ ] **Step 2: Write `docs/05-modules-produit/activities/00-open-data-zero-euro-catalog.md`** with exact endpoint templates, variables, license constraints, Cloudflare Worker / `geoCellStore` caching TTLs, and offline fallbacks.

---

### Task 3: Vague d'Infiltration 1 — Escouades 01 à 04 (33 Activités : Course, Rando, Vélo, Surf/Océan)

**Files:**
- Create: `docs/05-modules-produit/activities/01-running-trail.md` (8 activités)
- Create: `docs/05-modules-produit/activities/02-hiking-trek-pilgrimage.md` (8 activités)
- Create: `docs/05-modules-produit/activities/03-cycling-gravel-mtb-urban-glide.md` (10 activités)
- Create: `docs/05-modules-produit/activities/04-ocean-surf-wind-foil.md` (7 activités)

- [ ] **Step 1: Dispatch 4 parallel `self` subagents** executing the canonical Master Infiltration Prompt + LKDV gap check against `src/features/explorer-v2/specs/` and `LKDV_GEAR_TAXONOMY` for Squads 01, 02, 03, and 04.
- [ ] **Step 2: Verify Squads 01–04 with `node scripts/verify-activity-bible.mjs --squads=01,02,03,04`** and fix any missing rubric, threshold, or depth gap.

---

### Task 4: Vague d'Infiltration 2 — Escouades 05 à 08 (33 Activités : Eau/Voile/Plongée, Montagne/Grimpe/Canyon, Neige/Ski, Air)

**Files:**
- Create: `docs/05-modules-produit/activities/05-water-paddle-sail-underwater.md` (13 activités)
- Create: `docs/05-modules-produit/activities/06-mountain-alpinism-climbing-canyon-cave.md` (8 activités)
- Create: `docs/05-modules-produit/activities/07-snow-ski-backcountry-polar.md` (8 activités)
- Create: `docs/05-modules-produit/activities/08-air-freeflight-drone.md` (4 activités)

- [ ] **Step 1: Dispatch 4 parallel `self` subagents** executing the canonical Master Infiltration Prompt + LKDV gap check for Squads 05, 06, 07, and 08.
- [ ] **Step 2: Verify Squads 05–08 with `node scripts/verify-activity-bible.mjs --squads=05,06,07,08`** and remediate any gap.

---

### Task 5: Vague d'Infiltration 3 — Escouades 09 à 12 (22 Activités : Vanlife/Cheval/Moto, Nature/Astro/Champignons/Pêche, Force/Multisport, Handisport/Réhab)

**Files:**
- Create: `docs/05-modules-produit/activities/09-equestrian-vanlife-overland-moto.md` (5 activités)
- Create: `docs/05-modules-produit/activities/10-nature-sky-wildlife-foraging-fishing.md` (7 activités)
- Create: `docs/05-modules-produit/activities/11-strength-multisport-indoor.md` (5 activités)
- Create: `docs/05-modules-produit/activities/12-accessibility-handisport-rehab.md` (5 activités)

- [ ] **Step 1: Dispatch 4 parallel `self` subagents** executing the canonical Master Infiltration Prompt + LKDV gap check for Squads 09, 10, 11, and 12.
- [ ] **Step 2: Verify Squads 09–12 with `node scripts/verify-activity-bible.mjs --squads=09,10,11,12`** and remediate any gap.

---

### Task 6: Assemblage de l'Index Maître (`< 250 lignes`), Câblage Wiki/Docs/Mémoire & Validation Finale

**Files:**
- Create: `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md`
- Modify: `docs/README.md`
- Modify: `wiki/INDEX.md`
- Modify: `memory/RESEARCH_LOG.md`
- Modify: `memory/STATE.md`

- [ ] **Step 1: Write `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md` (`< 250 lignes`)** consolidating the routing table of the 88 canonical activities (+ `[BONUS_EXPERT]` discoveries), the 6 physical capture archetypes, the gap synthesis across LKDV's 6 silos (`ActivityProfileSpec`, `LKDV_GEAR_TAXONOMY`, `Compas`, `Hub`, `Discovery`, `Cortex`), and the 7 polymorphic UI slot contracts for Chantier 2.
- [ ] **Step 2: Reference `ACTIVITY_INTELLIGENCE_BIBLE.md` in `docs/README.md`, `wiki/INDEX.md`, `memory/RESEARCH_LOG.md`, and `memory/STATE.md`.**
- [ ] **Step 3: Run full validation suite (`node scripts/verify-activity-bible.mjs`, `npx vitest run src/features/explorer-v2/specs/__tests__/activityIntelligenceBible.test.ts`, `npm run agent:hygiene`)** — must pass 100% with 0 errors.
- [ ] **Step 4: Commit cleanly in Conventional Commits** (`docs(activities): deliver 88-activity global infiltration intelligence bible & validator`).
