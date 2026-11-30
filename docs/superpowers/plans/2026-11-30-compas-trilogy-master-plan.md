# Compas Trilogy Master Implementation Plan (Chantiers 1, 2 & 3)

> **Date** : 2026-11-30 · **Auteur** : BillyBoy · **Mode** : Exécution autonome complète (`/goal`) jusqu'à livraison vérifiée sur `main`
> **Budget strict** : `0 €` (open-data, local/WASM, OpenCode Go ZDR) · **Design Bible** : 100 % Mode Clair Liquid Glass (`#FBFAF6` / `#17402C`), zéro noir pur, zéro bottom bar dans Compas.

---

## Chantier 1 — Unification Anti-Dette + Temps Réel Terrain (`Compas × Hub × Explorer GPS`)

### 1A. Unification Moteur (`unifiedTrailAndConformal.ts`)
- **Fichiers** :
  - Create: `src/features/compas/v6/brain/unifiedTrailAndConformal.ts`
  - Modify: `src/features/compas/v6/brain/types.ts`, `src/features/compas/v6/brain/multiDaySolver.ts`, `src/app/api/compas/generate/route.ts`
  - Test: `src/features/compas/v6/brain/__tests__/unifiedTrailAndConformal.test.ts`
- **Interfaces** :
  - `untangleRegionalStages(stages)` (délègue à `untangleStages` de `stageOrder.ts` pour éliminer les zigzags sur circuits régionaux `<= 14j`, sans altérer les grands itinéraires linéaires ni les tours du monde).
  - `computeConformalEtaWindow(params)` (s'appuie sur la calibration conforme asymétrique P10/P90 de `adventure-intelligence/domain/conformalCalibration.ts` pour produire `etaP10Min`, `etaP90Min`, `turnaroundTimeMin` et `turnaroundStatus`).
  - `resolveNamedTrailCorridor(destination, prompt)` (s'appuie sur `isNamedTrail` + `trailRefPattern`/`trailNamePattern` de `trailRoute.ts` pour reconnaître GR20, TMB, GR10, Kungsleden, Laugavegur et baliser le corridor linéaire).

### 1B. Temps Réel Terrain & Cockpit Live `/hub` (`fieldBriefingEngine.ts` + `CompasFieldCockpitCard.tsx`)
- **Fichiers** :
  - Create: `src/features/compas/v6/brain/fieldBriefingEngine.ts`
  - Create: `src/features/hub/components/live/CompasFieldCockpitCard.tsx`
  - Modify: Hub overview component (branché sur l'aventure active `metadata.compas.v6`)
  - Test: `src/features/compas/v6/brain/__tests__/fieldBriefingEngine.test.ts`
- **Interfaces** :
  - `computePointOfNoReturn(day, currentTimeMin, currentCoord, pack)` → heure limite demi-tour, `[P10, P90]`, statut (`safe | caution | turnaround_now`) + Plan B 1 tap.
  - `evaluateLiveBudgetConsequences(plan, spentEur, currentDay)` → burn rate, dépassement projeté, conséquences concrètes sur la fin du voyage et actions de rééquilibrage (`bivouac 0 €`, allègement activités).
  - `generateEveningBriefing(pack, currentDayIndex, observedRpe, tomorrowWeather)` → replanification offline instantanée du lendemain (départ avancé si orage, réduction charge 25–35 % si RPE élevé, ou bascule Plan B).

---

## Chantier 2 — Boucle Complète d'Inspiration (`« Je veux vivre ça » → Compas → Sortie GPS → Carnet & ADN`)

### 2A. Lanceur Universel « Je veux vivre ça »
- **Fichiers** :
  - Create: `src/features/compas/v6/engine/compasInspirationBridge.ts`
  - Modify: `src/features/explorer-v2/ExplorerV2.tsx`, `src/features/compas/v6/components/ExplorerCompasHud.tsx`
  - Modify: les 5 surfaces canoniques (`StoriesViewer.tsx`, `CarnetScreenV2` / header, Post card/detail, `ClubEventRouteProposal` / Club outing, `PokedexCategoryLenses.tsx`)
  - Test: `src/features/compas/v6/engine/__tests__/compasInspirationBridge.test.ts`
- **Interfaces** :
  - `buildCompasInspirationUrl(input: CompasInspirationInput): string` (`/explorer?compas=1&nouvelle=1&autostart=1&prompt=...&source=...`)
  - `ExplorerCompasHud` supporte `autoStart` pour démarrer la génération en 1 clic sans ressaisie.

### 2B. Fermeture de la Boucle Retour (`outingToCompasFeedback.ts` + `/api/compas/feedback`)
- **Fichiers** :
  - Create: `src/features/compas/v6/engine/outingToCompasFeedback.ts`
  - Modify: `src/app/api/compas/feedback/route.ts`, `src/features/explorer-v2/outingHandoff.ts`
  - Test: `src/features/compas/v6/engine/__tests__/outingToCompasFeedback.test.ts`
- **Interfaces** :
  - `buildOutingFeedbackPayload(handoff, activeTrip)` → calibration Kalman (durée prévue vs observée), mise à jour usure matériel Kit Studio (`km`, `D+`, météo), et pré-remplissage enrichi pour Carnet.
  - `POST /api/compas/feedback` accepte `dayNumber` `1..365`, met à jour `compas_user_learning_state`, `user_performance_profiles` et incrémente les métriques d'usure `product_ownership`.

---

## Chantier 3 — Open-Data Terrain Pro (`0 €`) + Polish Globe Monde & Chrome Mobile

### 3A. Connecteurs Open-Data `0 €` (Transitous/GTFS, `refuges.info`, Bivouac Légal Parcs)
- **Fichiers** :
  - Create: `src/features/compas/v6/server/transitousClient.ts`
  - Create: `src/features/compas/v6/server/refugesInfoClient.ts`
  - Create: `src/features/compas/v6/engine/bivouacRegulations.ts`
  - Modify: `src/app/api/compas/generate/route.ts`
  - Test: `src/features/compas/v6/engine/__tests__/openDataTerrainPro.test.ts`
- **Interfaces** :
  - `fetchTransitousPlan(from, to, dateIso)` → vrais horaires train/bus `api.transitous.org` (`0 €`, timeout `3.5s`, fallback gracieux).
  - `fetchRefugesInfoBbox(bbox)` → refuges & cabanes non gardées réels `www.refuges.info/api/bbox` (capacité, eau, poêle, saison).
  - `evaluateBivouacRegulation(lat, lon, countryCode, destination)` → statut légal (`authorized | regulated_hours | designated_zones_only | prohibited`), horaires (`19h–9h`), règles feu/distance, et bascule abri automatique si interdit.

### 3B. Polish Globe Monde & Chrome Mobile `390×844`
- **Fichiers** :
  - Modify: `src/features/compas/v6/map/compasCameraDirector.ts` (suppression du plancher `Math.max(4.6, ...)` sur `spanKm > 3500` → vrai cadrage Globe Monde `zoom ~1.35..2.2`)
  - Modify: `src/features/compas/v6/components/CompasLivingWorkspace.tsx` (passer `visibleDays` au cadrage carte quand un chapitre est sélectionné pour recadrer exactement sur le chapitre ou sur le globe complet sur `Tous`)
  - Modify: `src/features/explorer-v2/redesign/ExplorerMapChrome.tsx` (masquer le bouton `"Revenir à l'échelle précédente"` en mode `COMPAS` pour zéro chevauchement sous la pilule voyage)
  - Test: `src/features/compas/v6/__tests__/globeFramingCamera.test.ts`

---

## Porte Qualité Finale (`/goal` Exit Criteria)
1. `npm run design:check` PASS.
2. `npx eslint` `0` erreur sur tous les fichiers créés/modifiés.
3. Tous les tests Vitest Compas + Hub + AI 100 % PASS (`0` régression).
4. Vérification live mobile `390×844` via `/browser` (`Model="flash"`) sur `/explorer?compas=1` (Globe Monde sur Tour du monde, zéro chevauchement pilule, Laponie open-data/bivouac légal, lancement `« Je veux vivre ça »`) et `/hub` (Cockpit terrain live : Point de non-retour, Suivi Budget + conséquences, Briefing du soir).
