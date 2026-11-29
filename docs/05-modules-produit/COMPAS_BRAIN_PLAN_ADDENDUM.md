# Addendum au plan « Cerveau d'itinéraire Compas »

_Rédigé le 2026-11-29. Sources : le code de `origin/main`, `memory/`, `wiki/`, les en-têtes des moteurs. Je n'ai pas eu accès à nos anciennes conversations, à ton Drive ni à tes anciens projets : tout ce qui suit vient de ce qui est écrit dans le dépôt._

---

## R0 (nouveau). Points à vérifier avant tout le reste

1. **`src/features/compas/v6/` et `src/app/api/compas/generate/route.ts` n'existent pas sur `origin/main`.** On n'y trouve que `compas/v5/`, `compas/engine/` (une centaine de modules purs) et `api/compas/sources`. Soit la V6 n'existe que sur ton Mac et n'a pas été poussée, soit le plan cite des chemins qui n'existent pas encore. **Il faut trancher ça d'abord** : l'exigence « chaque fichier cité est vérifié comme existant » tombe sinon dès la première ligne.
2. **Le dépôt compte au moins 5 générateurs d'itinéraire qui ne se parlent pas.** C'est le silo n°1, et le plan ne le mentionne pas :
   | Brique | Ce qu'elle fait déjà |
   |---|---|
   | `features/compas/engine/itinerary.ts` + `trailRoute.ts` + `activityProfile.ts` + `stageOrder.ts` | Étapes déterministes à partir des lieux OSM réels, formes traversée/boucle/base, GR suivi sur sa relation OSM, remise en ordre des propositions IA |
   | `features/trips/engine/` (`autoGenPipeline`, `buildItinerary`, `allocateDays`, `coherenceSolver`, `paceRules`, `budgetEngine`, `contextualKitEngine`, `llmProvenance`, `tripBriefExtractor`) | Un deuxième pipeline de génération de voyage complet, avec sa propre provenance LLM |
   | `features/adventure-intelligence/domain/` (`multiDayTrek`, `candidatePlans`, `groupIntelligence`, `planGroupTrek`, `reroute`, `recalcTriggers`) | Trek multi-jours avec capacité et récupération nocturne, 3 plans candidats (confort / équilibré / aventure), groupe, reroutage live |
   | `features/routes/loop/loopGenerator.ts` | Générateur de boucles |
   | `crates/lkdv-route-core` (`astar.rs`, `biomechanics.rs`, `gating.rs`) | A* multicritère + routes alternatives ADGW 2013, coûts Minetti / LCDA / Campbell / MOVE, veto avalanche, feu, T4–T6 |
   → **Le livrable doit commencer par une carte de fusion** : qui devient le cœur, qui devient un module du cœur, et ce qu'on supprime (règle anti-dette : la v1 part dans le même commit que la v2).
3. **Une bonne partie de l'« auto-apprentissage » existe déjà** dans `adventure-intelligence` et le plan l'ignore : `performanceProfile.ts` (filtre de Kalman en ligne, rejet MAD, calibrations plat/montée/descente), `conformalCalibration.ts` (quantiles conformes asymétriques par case avec repli hiérarchique), `backtesting.ts` (MAE, couverture P90 ≥ 0,85, étanchéité temporelle, ablations), `shadowMode.ts` (test en ombre + preuve de rollback), `collectiveIntelligence.ts` (difficulté collective normalisée par personne), `paceResolver.ts` (cascade profil → générique → standard = démarrage à froid), `orchestratorGraph.ts` (graphe de dépendances des moteurs). **L'audit doit vérifier ce qui est réellement branché**, pas réinventer ces mécanismes.
4. **Il existe 3 modèles de fatigue concurrents** : `computeFatigue` (Explorer v2), `adventure-intelligence/fatigue.ts` (`a3-v1` / `effort-score-v1`) et la capacité de `multiDayTrek.ts`. Même chose pour l'acclimatation : `compas/engine/acclimatisation.ts` (règle 300–500 m de couchage) contre `computeExplorerReadiness` (21 j). Le cerveau ne doit garder qu'une seule source de vérité par grandeur physiologique.

---

## R6 (nouveau). La doctrine Compas devient une contrainte du cerveau

Ces règles sont déjà écrites dans les en-têtes du code. Le plan doit en faire des invariants testés :
- **Rien d'inventé** (`itinerary.ts`, `stayProposal.ts`, constat O-03) : on ne propose que des lieux réels. Une nuit sans lieu trouvé s'affiche « nuit à trouver », jamais un nom fabriqué.
- **Pas de score magique** (`danger.ts`) : chaque signal porte sa source et sa date. Un axe sans donnée est « non évalué », jamais « sans danger ». Seules les alertes officielles rouges et les seuils de sécurité bloquent.
- **Le moteur décide, l'IA reformule** (`verdictExplain.ts`) : un texte IA est refusé s'il cite un nombre absent des faits, parle de score ou rassure au-delà des faits. Ces garde-fous s'appliquent tels quels au copilote OpenCode Go.
- **Mention IA, AI Act art. 50** (`aiNotice.ts`, `withAiProposed`) : chaque étape proposée par l'IA est marquée comme telle.
- **Autonomie bornée** (`autonomy.ts`) : paiement, annulation, changement de sécurité, partage de position et changement de groupe restent toujours confirmés par l'utilisateur, même en ré-optimisation temps réel.
- **Provenance** (`provenance.ts` ↔ `trips/schemas/autoGen.schema.ts`, test `TEST-A1-PROV-01`) : toute décision du cerveau porte une provenance de cette taxonomie.
- **Reroutage sur géométrie réelle uniquement** (`reroute.ts`, prédicat `phase3_route_navigable`).
- **RGPD art. 9** : les données santé ne vont à l'IA que sur opt-in (`buildAiActivityInsightPayload`).
- **Tes réflexes produit** (`memory/USER_PROFILE.md`) : zéro double saisie (le générateur se pré-remplit avec Explorer, le sac, le club et les carnets), drawers ouverts sur place, sobriété (pas d'interconnexion ajoutée par automatisme), Bible Design Carnets/Clubs.

---

## R7 (nouveau). Ce qu'il faut chercher : recherche scientifique et technique

### 7.1 Optimisation multi-jours (le cœur qui manque au crate Rust)
- **Découpage en étapes par programmation dynamique** : choisir les nuits parmi les lieux valides (refuge, camping, bivouac autorisé, hébergement MoR) en minimisant la variance de l'effort journalier sous contrainte de fatigue cumulée.
- **Plus court chemin sous contraintes de ressources (RCSPP, label-setting)** pour l'eau, la nourriture, la batterie et la distance entre points de ravitaillement.
- **Orienteering Problem with Time Windows / Team OP** pour intégrer les POI, les activités Viator/Klook et les horaires d'ouverture.
- **Optimisation robuste / stochastique face à la météo** (ensembles Open-Meteo) et **front de Pareto** pour générer des alternatives qui diffèrent vraiment, en prolongement d'ADGW.
- **Plans de repli** : pré-calculer les échappatoires par jour (arrêt GTFS le plus proche, descente en vallée, refuge) pour qu'ils restent disponibles hors-ligne.

### 7.2 Physiologie longue durée
- Fatigue cumulée sur plusieurs jours : Banister impulsion-réponse appliqué au multi-jours, études de dépense énergétique chez les thru-hikers (Appalachian Trail, PCT), récupération selon le sommeil.
- Dépense énergétique avec charge : Pandolf, LCDA (déjà dans le crate) → besoin en kcal et en eau par jour → masse de nourriture à porter → ravitaillement.
- Altitude : score Lake Louise, recommandations de la Wilderness Medical Society (cohérence avec `acclimatisation.ts`).
- Stress thermique : WBGT, froid nocturne.

### 7.3 Apprentissage
- **Démarrage à froid hiérarchique bayésien** (population → activité → utilisateur), à articuler avec la cascade `paceResolver`.
- **Bandits contextuels / Thompson sampling** sur les 3 variantes de `candidatePlans` (chaque variante est un bras naturel).
- **Optimisation inverse / IRL** : apprendre les `ObjectiveWeights` du crate à partir des étapes modifiées ou abandonnées.
- **Évaluation hors politique (IPS / doubly robust)** avant de déployer un nouveau poids, branchée sur `shadowMode`.
- **Détection de dérive** et recalibration conforme (étendre `conformalCalibration`).
- **Usure constatée** : `gear_mileage_alerts` → modèle de fiabilité de l'équipement (Weibull simple).

### 7.4 Données open-data à 0 € à valider une par une (licence, quota, couverture)
- Overpass : `amenity=drinking_water`, `natural=spring`, `amenity=shelter`, `tourism=alpine_hut|wilderness_hut|camp_site`, commerces avec `opening_hours`.
- **Règles de bivouac par pays, parc national et réserve** : aucune source structurée trouvée dans le dépôt. **Trou critique pour le bivouac.**
- refuges.info (API libre), gardiennage et réservation des refuges.
- Bulletins avalanche (BERA Météo-France, EAWS), neige Copernicus, feux NASA FIRMS, Meteoalarm (déjà utilisé).
- GTFS (transport.data.gouv.fr, flux européens) pour l'approche sans voiture et les replis (`carFree.ts` existe déjà).
- **Geoapify et LocationIQ sont déjà utilisés** (`GEOAPIFY_API_KEY`) : ce sont des offres gratuites à quota. Il faut documenter le comportement quand le quota est dépassé, sinon le « 0 € strict » est faux.

### 7.5 Matériel
- Température de confort du sac de couchage (ISO 23537) et valeur R du matelas comparées à la température nocturne prévue à l'altitude de couchage.
- Ratio poids du sac / poids du corps, capacité d'eau comparée au plus long trou sans point d'eau (`water.ts` existe), budget énergie (batterie, lampe).
- Faire le pont avec Kit Studio, `user_gear`, `club_gear_atomic_loans` et `hub_retention_and_shared_gear` : le matériel prêté par le club entre dans le plan.

---

## R8 (nouveau). OpenCode Go : à vérifier avant de concevoir

- **Lire les CGU d'OpenCode Go** : c'est un abonnement pensé pour des agents de code. Est-ce qu'on a le droit de l'utiliser pour faire tourner une app grand public en production ? Si c'est interdit, la couche copilote doit passer par un autre fournisseur. **C'est le risque n°1 de R4.**
- **Vérifier que `muse spark 1.3` existe vraiment** sur OpenCode Go, puis relever son prix, ses limites de débit, sa compatibilité d'API (OpenAI-compatible ?), sa latence et la gestion des sorties structurées et des appels d'outils. Je ne connais pas ce modèle et je ne peux pas confirmer son existence.
- **S'intégrer à l'abstraction existante** au lieu d'ouvrir un nouveau silo : `ai-assistant/providers/` (`external.ts` gère déjà Claude et Gemini avec l'état `provider_unconfigured` quand la clé manque, `nvidia.ts`), plus OpenRouter, les connecteurs `chatgpt.ts` et `mcp.ts`, et `trips/engine/llmProvenance.ts`. `OPENCODE_GO_API_KEY` n'apparaît nulle part dans le dépôt aujourd'hui.
- **Où vit l'appel** : Worker Cloudflare côté serveur uniquement, avec cache (`compas/server/sharedCache.ts`), quotas (`generationLimits.ts`, `requestLimiter.ts`) et suivi en arrière-plan (`outcomePoll.ts`).
- **Personnalité du copilote** : un nom et une voix distincts de BillyBoy, en restant soumis aux garde-fous de `verdictExplain`.

---

## R9 (nouveau). Signaux à ajouter à la matrice d'entrée et de rétroaction

| Signal | Source réelle dans le dépôt |
|---|---|
| Exécution réelle des étapes | migration `trip_step_execution` |
| Difficulté collective des segments | `collectiveIntelligence.ts`, table `segment_condition_buckets` (contient des données mais n'a aucun appelant dans `src/`, cf. `STATE.md`) |
| Métriques du catalogue d'activités | `activity_catalog_metrics` (même situation) |
| Signalements terrain | `terrainLive.ts`, `terrainReportFlow.ts` |
| Routes de club et conflits de révision | `publish_club_event_route`, `decide_club_event_route`, `club_route_revision_conflicts` |
| Profils sport | `seed_v1/v2_v3_activity_profiles`, `g01_sport_profile_prefs` |
| Usure du matériel | `gear_mileage_alerts`, `WearBar` |
| Disponibilités MoR | `booking/server/routeStackBookingProvider.ts` (Nuitée), `discovery/providers/viator`, **Klook** (`discovery/providers/klook`, absent du plan) |
| Hors-ligne | `adventure-intelligence/offline/` (`pack`, `syncWorker`, `clubRouteCopies`), `compas/offline/` (`snapshot`, `tilePlan`), `syncMerge.ts` |
| Formalités, alertes, change | `entryRequirements`, `worldAlerts`, `officialAlerts`, `rates`, `fuelPrices` |

---

## R10 (nouveau). Validation : golden routes à construire

- **Randonnée** : GR20 en 8 j (trace OSM via `trailRoute.ts`), TMB en 10 j, GR10 en tronçon. Profils : débutant, confirmé, groupe hétérogène (club).
- **Bivouac** : 3 j en autonomie complète dans un parc où le bivouac est réglementé (oblige à traiter la question de la légalité et des points d'eau).
- **Voyage** : 14 j sans voiture (`carFree`) avec hébergements MoR, plus un road trip avec budget serré.
- **Altitude** : trek au-dessus de 3 000 m (déclenche `checkSleepingProfile`).
- **Temps réel** : alerte orage le jour 3 → reroutage hors-ligne, batterie à 20 %, sortie de trace.
- **Démarrage à froid** : nouvel utilisateur sans historique, puis le même après 5 et 20 sorties (cases de `conformalCalibration`).
- **Sans clé** : `OPENCODE_GO_API_KEY` absente → même itinéraire, sans texte copilote, sans erreur.
- **Grille du juge** : chaque critère est binaire et vérifiable (aucun lieu inventé, chaque signal sourcé et daté, acclimatation respectée, eau suffisante, repli présent chaque jour, aucune confirmation sautée, P90 couvert), à réutiliser dans `backtesting.ts`.

---

## Critères d'acceptation à ajouter
- La carte de fusion des 5 générateurs est produite, avec une liste explicite de ce qui sera supprimé.
- Une seule source de vérité est désignée pour la fatigue, l'acclimatation et l'allure.
- Chaque mécanisme proposé se positionne par rapport au moteur existant qu'il étend (Kalman, conforme, shadow mode, recalcTriggers), ou explique pourquoi il le remplace.
- La conformité aux CGU d'OpenCode Go et l'existence du modèle sont prouvées, ou un fournisseur de repli est désigné.
- Chaque source open-data a sa licence, son quota et son comportement en cas de dépassement documentés.
