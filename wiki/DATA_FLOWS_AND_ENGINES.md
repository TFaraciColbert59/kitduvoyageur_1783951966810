# DATA_FLOWS_AND_ENGINES — Moteurs, Hooks & Utilitaires Déjà Codés

> **Règle d'or** : Avant d'écrire une fonction de calcul, un hook de geste, un upload média ou un appel API, vérifie ici — **il existe probablement déjà dans LKDV**.

---

## 0. Système Nerveux Unifié `LKDV Cortex` & Les 13 Agents Auto-Distillants (`src/brains/`)
- **`src/brains/index.ts`** — Registre canonique **`LKDV_13_AGENTS`** + orchestrateur isomorphe `evaluateCortex()` (`< 40 ms` online/offline, arbitrage lexicographique `Sécurité > Légalité > Contraintes > Préférences`) + pilule 1-tap `CortexProposalPill`.
- **`src/brains/cortex/`** — `buildExplorerTwinV1` (Jumeau Numérique `< 8 Ko` double-vue `localMetrics` / `aiCleanMetrics` hors Strava, zéro Art. 9), `runBlackboardSession`, `routeIntentFrugal` (Système 1/2 ZDR + auto-cristallisation Système 0), `runNightlyCortexSleep` (`0` appel LLM).
- **`src/brains/capsules/` & `src/brains/geo-cells/`** — Sélection naturelle Bêta-Binomiale (`probation → verified → gold_offline → deprecated`), cache spatial mutualisé (`k >= 5`, floutage bivouac `>= 250 m`), et passerelle IA stricte `callBrainAiGateway` (`muse-spark-1.3-contributor` public structuré vs `glm-5.3-flash` ZDR sur texte libre, fail-closed sans NVIDIA).
- **APIs** : `POST /api/cortex/evaluate`, `POST /api/cortex/proposals`, `POST /api/cron/cortex-nightly-sleep` (quotidien déterministe), `POST /api/cron/recompile-deprecated-capsules` (manuel/flaggé).

## 1. Moteurs Télémétrie, Sport & Physiologie (`src/features/explorer-v2/` & `src/lib/`)
- **`summaryAnalysisEngine.ts`** (`src/features/explorer-v2/redesign/summary/`) — Orchestrateur pur TS connectant **20+ moteurs** :
  - `analyzeOutingTelemetry`, `activityMetrics`, `powerCurve` (`cycling-physics-v1` MMP/FTP)
  - `computeSlopeAdjustedPace` (Minetti 2002 GAP), `computeEffortScore` (LCDA + 6 piliers Shapley), `computeFatigue`
  - `analyzeClimbs` (Cat 1–5, VAM), `analyzeDifficulty`, `sortiePerformanceEngine` (IBP / km-Effort / P50–P90)
  - `computeSessionLoadUnits` (sRPE), `computeTrainingLoad` (Banister CTL/ATL/TSB Avant→Après)
  - `computeExplorerReadiness` (EWMA ACWR, dette 96h, DOMS excentriques 18–48h, acclimatation 21j), `scoreOutingFit`
  - `extractCleanRunningBestEffortsFromTrace`, `computeRacePredictions` (Riegel), `findComparableOutings`, `detectOutingHighlights`
  - `computeOfflineDaylight` (NOAA offline), `computeThermalStress`, `estimateHydrationLiters`, `buildRecoveryProgram` (0–48h)
  - `buildAiActivityInsightPayload` (RGPD Art. 9 strictement opt-in)
- **`useSummaryExpertAnalysis.ts`** — Hydratation IndexedDB (`readSessionPoints`), historique offline 2 niveaux, backfill AWS Terrarium DEM 1-tap, seuils `fcMax`/`fcRest`/`ftpW`/`vmaKmh`, détection opt-in `/api/segments/detect`.
- **`outingHandoff.ts`** (`src/features/explorer-v2/outingHandoff.ts`) — Sérialisation complète d'une sortie GPS pour auto-remplir les 6 formulaires Communauté V2.

## 2. Cartographie 3D, Routage & Open-Data (0 €)
- **`crates/lkdv-route-core`** — Crate Rust/WASM pour géométrie et routage haute performance côté client.
- **`/api/explorer/v2/outdoor-routes`** — Proxy Waymarked Trails / OSM (`hiking`, `cycling`, `mtb`, `slopes`, GeoJSON live, `0 €`).
- **AWS Terrarium DEM pur JS** — Décodage altitude PNG compatible Cloudflare Workers (`vinext`).
- **`src/components/clubs/map/clubTrackGeometry.ts`** — `buildOutingTrackGeometry`, `snapPointAlongTrack`.
- **`src/features/compte/map/geometry.ts`** — `boundsOf`.

## 3. Référentiel Matériel, Vêtements, Outils & Nécessités Physiques (Source de Vérité Unique)
- **`LKDV_GEAR_TAXONOMY`** (`src/lib/materiel/taxonomy/index.ts`, doc complète `docs/05-modules-produit/GEAR_TAXONOMY.md`) — Taxonomie canonique à 4 niveaux (**20 catégories → 64 sous-catégories → 39 sous-sous-catégories → 200 types d'objets canoniques** : vêtements multicouches, chaussures, portage, abri, couchage, cuisine, hydratation, nutrition, santé/secours, hygiène/soins menstruels/vision/solaire, survie, outils/réparation, électronique, photo/nav, alpinisme/ski/avalanche, vélo, nautique/plongée/surf, vanlife, documents/nomade, famille/chien) :
  - `resolveCanonicalGearItem(query)` — Matching flou FR/EN/alias vers l'ID canonique.
  - `queryGearItems(filter)` — Filtrage déterministe par activité, climat, nécessité, besoin physique, poids, usure, consommable et règle cabine avion (`cabinAllowed`).
  - `buildAiTaxonomyPromptCompact(filter)` — Catalogue compact prêt à injecter dans tous les prompts IA (Compas, Kit Studio) pour piocher en priorité dans les IDs canoniques.
  - `getGearTree()` & `SHOP_CATEGORIES` — Arbre complet pour filtres Boutique, Admin Produits et Kit Studio.

## 4. Médias, Profils, Partage & Auth
- **`stripImageMetadata`** (`src/lib/media/stripImageMetadata.ts`) — Nettoyage EXIF obligatoire avant upload image.
- **`storyMediaUrl`** / **`replyToStory`** (`src/lib/stories/`) — URLs signées et réponses Stories.
- **`fetchPublicProfilesWith`** (`src/lib/queries/publicProfilesCore.ts`) — Chargement batch optimisé des profils publics (avatars, noms, trust score).
- **`usePostShareTargets`** (`src/features/community/feed/usePostShareTargets.ts`) — Liste des conversations Messagerie + envoi en 1 tap.
- **`useAuth`** (`src/contexts/AuthContext.tsx`) & **`createClient`** (`src/lib/supabase/client.ts`).

## 5. Interactions Tactiles, Haptique & Feedbacks
- **`useDragDismiss`** (`src/hooks/gestures`) — Fermeture verticale fluide sur encoche/drawer.
- **`useHapticFeedback`** (`src/hooks/useHapticFeedback.ts`) — Retour haptique Capacitor aligné sur les crans et validations.
- **`useToast`** (`src/contexts/ToastContext.tsx`) — Feedbacks globaux standardisés (`success` / `error`).
- **`useCarnetDialog`** / **`useClubDialog`** — Pose `body.lkdv-dialog-open` pour masquer `.lkdv-floating-tabbar`.
