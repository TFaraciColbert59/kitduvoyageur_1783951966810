# Compas Brain V6 : architecture du cerveau d'itinéraire multi-jours

_Version 1, 2026-11-29. Rédigé de zéro à partir du code de `origin/main` (commit `94c3dd2`), de la liste des modèles OpenCode Go lue en direct le 2026-11-29 et d'une recherche bibliographique. Aucun code applicatif n'a été modifié._

## Conventions

- Un chemin, un symbole, une table ou une RPC cité **sans marque** a été vérifié dans le dépôt (`grep` / `ls` sur `origin/main`).
- **[NOUVEAU]** : élément conçu par ce document, qui n'existe pas encore.
- **[ABSENT DE MAIN]** : élément cité ailleurs (plan, autre document) mais introuvable sur `origin/main`.
- **[HYPOTHÈSE]** : paramètre numérique de départ choisi par raisonnement. Il doit être calibré par `backtesting.ts` avant d'être cru. Je n'invente pas de précision que la littérature ne donne pas.
- Secrets : seuls des **noms** de variables d'environnement apparaissent ici (`OPENCODE_GO_API_KEY`, etc.), jamais de valeur.

---

## 0. Résumé en 10 lignes

1. Le dépôt contient déjà la plupart des briques d'un cerveau de classe mondiale, mais réparties dans **5 générateurs qui ne se parlent pas**. Le premier chantier est une fusion, pas une invention.
2. **`adventure-intelligence` est la colonne vertébrale naturelle** : versions de plan, décisions, provenance, confiance, filtre de Kalman, calibration conforme, test en ombre, groupe, temps réel, hors-ligne. Ses tables existent déjà (`adventure_plan_versions`, `performance_observations`, `user_performance_profiles`…).
3. **Compas apporte la connaissance du monde** (lieux OSM réels, GR, formalités, alertes, change, météo) et la surface produit. **Le crate Rust** devient le routeur fin et le calculateur d'effort.
4. Pour un trek linéaire (GR, traversée), le découpage en étapes se résout **exactement et de façon explicable par programmation dynamique**. Pour un voyage ouvert (pays, région), on utilise une métaheuristique de type *Orienteering Problem with Hotel Selection*.
5. La fatigue multi-jours étend `multiDayTrek.ts` avec un compartiment excentrique qui tient compte de l'**effet de répétition** (*repeated bout effect*). Sans lui, un modèle de courbatures surestime la fatigue à partir du 3ᵉ jour.
6. L'apprentissage existe déjà mais **ne tourne probablement plus** : le cron quotidien n'a plus de déclencheur depuis la suppression de Vercel. C'est à vérifier en priorité.
7. **Le « 0 € » est aujourd'hui faux sur deux sources** : l'API gratuite d'Open-Meteo est réservée à un usage non commercial, et les serveurs Overpass publics demandent aux applications commerciales d'aller ailleurs. MET Norway (CC BY 4.0, usage commercial autorisé) et des extraits OSM préchargés en base corrigent ça.
8. **`muse-spark-1.3-contributor` existe bien sur OpenCode Go** (0,10 $ / 0,20 $ par million de jetons). Mais il porte `training: true` et `zdr: false`, et passe par l'API *Responses*. Aucune donnée personnelle ne doit lui être envoyée. Pour le contexte utilisateur, `glm-5.3-flash` (`training: false`, `zdr: true`) est le bon choix.
9. **Les CGU d'OpenCode interdisent de mettre le service ou une clé à disposition d'un tiers sans accord écrit.** Il faut obtenir cet accord avant toute mise en production du copilote.
10. La couche copilote n'est pas à 0 € : elle coûte l'abonnement Go (10 $/mois avec un quota en dollars par modèle). Le cœur, lui, reste à 0 €. Sans clé, tout marche, simplement sans texte copilote.

---

## 1. Audit de l'existant (R1)

### 1.1 Les cinq générateurs d'itinéraire

| # | Brique | Ce qu'elle sait faire (vérifié) | Branchée sur |
|---|---|---|---|
| G1 | `src/features/compas/engine/itinerary.ts` (1 079 l.), `trailRoute.ts`, `activityProfile.ts`, `stageOrder.ts`, `countryBases.ts`, `islands.ts` + `src/features/compas/server/autofillActions.ts` (3 329 l.) | Soirées choisies parmi des **lieux OSM réels** ; formes traversée, boucle ou base ; GR suivi sur sa relation OSM (`planTrailTrek`, lieu à moins de 3 km du tracé) ; à l'échelle d'un pays, l'IA propose des lieux qui sont **vérifiés sur la carte**, et un lieu introuvable est retiré (`dropped`) ; remise en ordre anti-zigzag (`untangleStages`, gain ≥ 20 % et ≥ 15 km) | `/compas` (V5) |
| G2 | `src/features/trips/engine/` : `autoGenPipeline.ts` (6 étages), `buildItinerary`, `allocateDays`, `coherenceSolver.ts` (« Lois 2, 3, 4 », verrous `locked`), `budgetEngine`, `contextualKitEngine`, `climate`, `llmProvenance` | Pipeline voyage avec sélection de *blueprint* k-NN et solveur de cohérence | Planificateur Trips. Compas en importe `climate`, `contextualKitEngine` et `budgetEngine` |
| G3 | `src/features/adventure-intelligence/domain/` : `multiDayTrek.ts`, `candidatePlans.ts`, `planGroupTrek.ts`, `groupIntelligence.ts` (1 399 l.), `reroute.ts`, `recalcTriggers.ts` + `server/generateAdventure.ts` (1 246 l.) | Trek multi-jours avec capacité et récupération nocturne ; 3 variantes réellement comparables (confort / équilibré / aventure, même route, mêmes dates, mêmes hébergements) ; groupe ; reroutage sur géométrie réelle | `/api/adventure/*` (generate, trek, group, select, cockpit, offline-pack, monitoring) |
| G4 | `src/features/routes/loop/loopGenerator.ts` | Boucles | Routes |
| G5 | `crates/lkdv-route-core` (`astar.rs`, `biomechanics.rs`, `gating.rs`, `graph.rs`, `lib.rs`) via `src/features/explorer-v2/routing/wasmBridge.ts` | A* multicritère ; alternatives ADGW 2013 ; coûts Minetti 2002, Looney 2019 / Weyand 2021, Campbell 2022, MOVE 2026, ISSW 2024/2026 ; vetos durs (`is_edge_allowed`) ; ABI binaire `LKDV`/`LDKR`, ≤ 120 000 nœuds / 400 000 arêtes ; miroir TS `planRoutesTs` ; hors-ligne via `offlineGraphStore.ts` (IndexedDB) | **Explorer v2 uniquement** (`/api/explorer/v2/route-plan`) |

**Ce que Compas utilise d'`adventure-intelligence` aujourd'hui** : `server/providerTerms` et `schemas/effort.schema`, rien d'autre. Ni Kalman, ni `multiDayTrek`, ni `candidatePlans`, ni `recalcTriggers`.

### 1.2 Les briques d'apprentissage qui existent déjà

| Mécanisme | Fichier | Table(s) |
|---|---|---|
| Profil terrain appris : Kalman séquentiel sur `θ = [plat, montée, descente]`, rejet MAD, demi-vie 90 j, sorties de groupe sous-pondérées (variance × 4,5) | `domain/performanceProfile.ts` | `performance_observations`, `user_performance_profiles`, `user_performance_profile_versions` |
| Démarrage à froid en cascade profil → générique → standard (15 min/km) | `domain/paceResolver.ts` | — |
| Intervalles conformes asymétriques par case `dataLevel × historyBucket (0, 1-4, 5-19, 20+) × routeType`, avec repli hiérarchique | `domain/conformalCalibration.ts` | — |
| Backtesting P50/P90, couverture ≥ 0,85, étanchéité temporelle, ablations | `domain/backtesting.ts` | `route_predictions`, `segment_predictions` |
| Test en ombre + preuve de rollback (tolérance 15 %) | `domain/shadowMode.ts`, cron `run-adventure-shadows` | `adventure_shadow_runs` |
| Difficulté collective par segment, normalisée par personne | `domain/collectiveIntelligence.ts`, cron `aggregate-segments` | `segment_collective_aggregates`, `session_segment_passages`, `trail_segments`, `trail_segment_features` |
| Traitement des sorties GPS | cron `process-hike-sessions` | `hike_sessions` |
| Journal d'événements et versions de plan | `domain/events.ts`, `domain/versioning.ts` | `adventure_domain_events`, `adventure_plan_versions`, `adventure_plan_decisions`, `adventure_engine_runs` |

### 1.3 Déconnexions et risques, par priorité

**P0 : bloquants**

- **P0-1 : Compas V6 introuvable.** `src/features/compas/v6/` et `src/app/api/compas/generate/route.ts` sont **[ABSENT DE MAIN]**, de même que `nuiteeBookingProvider.ts`. Si la V6 vit sur le Mac, elle doit être poussée avant toute implémentation. Ce document s'appuie sur ce qui est vérifiable.
- **P0-2 : les boucles d'apprentissage sont probablement arrêtées.** `src/lib/cron/dailyTasks.ts` regroupe `process-hike-sessions`, `aggregate-segments`, `run-adventure-shadows` et `process-adventure-events` derrière `/api/cron/daily`. Ce tir était déclenché par Vercel. Or `cloudflare.config.ts` ne déclare aucun déclencheur cron, et aucun workflow `.github/workflows/*.yml` n'appelle `cron/daily`. **À confirmer dans les journaux de prod** (un ordonnanceur externe est possible). Si c'est confirmé, le profil appris, les agrégats collectifs et les tests en ombre sont figés.
- **P0-3 : la promesse « 0 € » est fausse sur deux sources.**
  - Open-Meteo : `api.open-meteo.com` est appelé à 12 endroits (`compas/server/weather.ts`, `explorer-v2/routing/corridorBuilder.ts`, `api/explorer/v2/*`…). Son offre gratuite est **réservée à un usage non commercial** (moins de 10 000 appels par jour). LKDV est commercial (MoR, commissions). Il faut basculer sur MET Norway (`api.met.no`, CC BY 4.0, usage commercial autorisé, cache minimal de 3 h hors pays nordiques), déjà utilisé dans `compas/server/weather.ts` et `hub`, ou payer Open-Meteo.
  - Overpass : `src/lib/overpass.ts` et `corridorBuilder.ts` (« 2 miroirs publics ») interrogent des serveurs dont la politique demande aux usages commerciaux d'aller sur une instance auto-hébergée ou payante. La parade à 0 € consiste à précharger les extraits OSM utiles dans PostGIS, comme le font déjà les workflows `geo-pois-monthly.yml` et `geo-places-monthly.yml`.
  - Geoapify (`GEOAPIFY_API_KEY`) et LocationIQ : offres gratuites à quota. Il faut documenter le comportement une fois le quota dépassé.

**P1 : silos qui dégradent directement la qualité**

- **P1-1 : trois modèles de fatigue** (`explorer-v2 … computeFatigue`, `adventure-intelligence/domain/fatigue.ts` `a3-v1` / `effort-score-v1`, capacité de `multiDayTrek.ts`) et **deux règles d'acclimatation** (`compas/engine/acclimatisation.ts` : +300 à 500 m de couchage par nuit au-dessus de 2 500 m ; `computeExplorerReadiness` : fenêtre de 21 j). Les mêmes vitesses de repli (4 km/h, 300 m/h en montée, 500 m/h en descente) sont recopiées dans `multiDayTrek.ts` et `performanceProfile.ts`.
- **P1-2 : la physiologie ne sert pas à la génération.** Compas lit `materiel_kits` (`compasActions.ts:1227`, `:1382`) mais ni `hike_sessions`, ni `user_performance_profiles`, ni `computeExplorerReadiness` / `scoreOutingFit` (`explorer-v2/adaptive/outingFit.ts`, qui plafonne `fitScore ≤ 25` sur veto).
- **P1-3 : le crate Rust ne connaît que la journée.** Il n'a ni découpage multi-jours, ni ressources (eau, vivres), ni nuits.
- **P1-4 : bivouac sans base légale.** Aucune source structurée des règles de bivouac n'existe dans le dépôt, et la recherche n'a trouvé **aucun jeu de données ouvert national** : chaque parc national fixe ses règles par arrêté (par exemple Pyrénées 19 h – 9 h, portions de GR interdites dans les Cévennes).
- **P1-5 : le matériel ne contraint pas le plan.** Les données existent (`materiel_kits`, `materiel_kit_items`, `materiel_kit_history`, `materiel_loans`, `product_ownership`, migration `gear_mileage_alerts`, prêts club `club_gear_atomic_loans`), mais aucune règle « pas de duvet adapté → pas de bivouac » n'est appliquée.

**P2 : manques secondaires**

- **P2-1 : réservation.** Le routeur par défaut renvoie `unavailable` (« on n'invente pas ») et Nuitée passe par `routeStackBookingProvider.ts`. Le cerveau doit traiter l'hébergement réservable comme une **contrainte optionnelle**, jamais comme une condition d'existence du plan.
- **P2-2 : tables remplies sans appel direct** depuis `src/` : `segment_condition_buckets`, `activity_catalog_metrics` (cf. `memory/STATE.md`). `map_refuges` n'a que 3 références.
- **P2-3 : passerelle IA.** `src/lib/ai/providers/index.ts` est le **point d'extension unique**. Une décision du 2026-10-05 en fait un fournisseur unique, NVIDIA, puis `noop`. Ajouter OpenCode Go revient sur cette décision et demande un ADR.

---

## 2. Architecture décisionnelle unifiée (R2)

### 2.1 Principe : un cerveau, des moteurs existants comme organes

```
                ┌────────────────────── Couche copilote (optionnelle) ──────────────────────┐
                │  src/lib/ai/askAI.ts → providers/opencodeGo.ts [NOUVEAU] → noop           │
                │  Rôle : comprendre la phrase, reformuler, expliquer. Ne décide jamais.     │
                └───────────▲──────────────────────────────────────────────▲────────────────┘
                            │ faits + patch d'intention (Zod)              │ faits du plan
┌───────────────────────────┴──────────────────────────────────────────────┴───────────────┐
│ CŒUR DÉTERMINISTE 0 €                                                                    │
│ 1 Intention      compas/engine/intent.ts (+ patch copilote validé)                       │
│ 2 Instantané     WorldSnapshot [NOUVEAU] : lieux/GR/refuges/eau (PostGIS), relief        │
│   du monde       (Terrarium), météo (MET Norway), alertes, formalités, offres MoR        │
│ 3 Instantané     TravellerState [NOUVEAU] : profil appris (user_performance_profiles),    │
│   voyageur       readiness/vetos (Explorer v2), sac (materiel_*), groupe                 │
│ 4 Élagage        vetos durs : gating.rs, danger.ts, outingFit, acclimatisation, légalité  │
│ 5 Macro          ancres : arrivée/départ, nuits candidates, points de ravitaillement     │
│ 6 Méso           découpage en jours : DP exacte (corridor) | OPHS-VNS (voyage ouvert)     │
│ 7 Micro          lkdv-route-core : A* + ADGW, coût par arête, 3 variantes (for_role)      │
│ 8 Vérification   invariants durs (§2.6) → sinon abstention motivée                       │
│ 9 Variantes      candidatePlans.ts (confort / équilibré / aventure)                       │
│10 Versions       versioning.ts + adventure_plan_versions, décisions confirmées           │
│11 Exécution      recalcTriggers.ts, reroute.ts, pack hors-ligne                           │
│12 Apprentissage  performanceProfile (Kalman), conformal, préférences [NOUVEAU], shadow    │
└──────────────────────────────────────────────────────────────────────────────────────────┘
```

**Carte de fusion** (proposition à valider, règle anti-dette : la v1 est supprimée dans le commit qui livre la v2) :

| Brique | Devient | Sort |
|---|---|---|
| G3 `adventure-intelligence` | Colonne vertébrale du domaine : plan, versions, décisions, apprentissage, live | Conservé, étendu |
| G1 `compas/engine` + `compas/server` | Chargeur `WorldSnapshot` + surface produit `/compas` | Conservé. `itinerary.ts` et `trailRoute.ts` deviennent des générateurs de **nuits candidates** de l'étage 5 |
| G5 crate Rust | Étage 7, plus une fonction `segment_cost` réutilisée par l'étage 6 | Conservé, étendu (§2.4) |
| G2 `trips/engine` | `budgetEngine`, `contextualKitEngine`, `climate` absorbés comme modules d'étage | **`autoGenPipeline`, `allocateDays`, `buildItinerary` supprimés** une fois la parité prouvée |
| G4 `routes/loop` | Générateur de candidates pour la forme « boucle » | Conservé comme module |
| Fatigue | **Une seule source** : `adventure-intelligence/domain/fatigue.ts` étendu (§3.1) | Les autres modèles deviennent des adaptateurs, puis sont supprimés |
| Acclimatation | **Une seule source** : `compas/engine/acclimatisation.ts` (règle WMS de couchage) + historique Explorer comme entrée | `computeExplorerReadiness` lit cette règle au lieu de la sienne |

### 2.2 Matrice des signaux

| Domaine | Source vérifiée | Rôle | Effet sur le cerveau |
|---|---|---|---|
| Physiologie et télémétrie | `hike_sessions`, `performance_observations`, `user_performance_profiles`, `explorer-v2/adaptive/loadAndReadiness.ts`, `outingFit.ts`, `safeEta.ts`, `compte/progression/trainingLoad.ts`, `workouts/domain/recovery.ts` | Entrée, contrainte, rétroaction | Vitesses personnelles `θ` ; vetos `rehab_pain_high`, `high_altitude_unacclimatized`, `extreme_wind_storm`, `thunderstorm_ridge` = suppression d'arêtes ou de jours ; TSB et ACWR modulent la capacité initiale `C₁` |
| Matériel | `materiel_kits`, `materiel_kit_items`, `materiel_kit_history`, `materiel_loans`, `product_ownership` ; migrations `gear_mileage_alerts` et `club_gear_atomic_loans` | Contrainte, entrée biomécanique | Masse du sac par jour → crate ; couchage et abri → légalité thermique du bivouac ; capacité d'eau → longueur maximale d'un tronçon sec ; usure → alerte et possible abaissement du grade technique |
| Social, clubs, carnets | `trip_collaborators`, `club_events`, `club_event_registrations`, `club_members`, `carnets`, `groupIntelligence.ts`, `collectiveIntelligence.ts`, `terrain_reports` | Contrainte de groupe, rétroaction collective | Membre dimensionnant ; redistribution du matériel ≤ `MAX_GEAR_TRANSFER_KG = 5` ; difficulté collective des segments ; signalements terrain |
| Spatial et relief | RPC `compas_search_routes`, `compas_route_stages`, `compas_route_pois`, `geo_pois_around`, `geo_trails_by_ref`, `geo_places_in_box` ; tables `hiking_routes`, `trail_metadata`, `map_refuges`, `places`, `geo_cache` ; Terrarium DEM | Vérité terrain | Rien n'existe sans géométrie (prédicat `phase3_route_navigable`) |
| Météo et dangers | MET Norway, `metno.ts`, `meteoalarmFeeds.ts`, `officialAlerts.ts`, `worldAlerts.ts`, `danger.ts`, `computeOfflineDaylight`, `computeEffectiveRidgeWind`, `computeThermalStress` | Contrainte dynamique, déclencheur | Fenêtres horaires, températures de nuit, vetos rouges, fin de journée avant le coucher du soleil |
| MoR | `booking/server/routeStackBookingProvider.ts` (dont Nuitée), `viatorBookingProvider.ts`, `discovery/providers/viator`, `discovery/providers/klook`, `bookings` | Contrainte optionnelle, rétroaction | Une nuit réservable disponible est une candidate avec prix et coordonnées. Jamais de réservation sans confirmation (`autonomy.ts`) |
| Historique | `trips`, `trip_steps`, `trip_expenses`, migration `trip_step_execution`, `adventure_plan_versions`, `adventure_domain_events` | Rétroaction | Écarts prévu/réel, éditions, abandons, dépenses réelles |

### 2.3 Le plan multi-jours comme problème

On note `D` le nombre de jours, `N` la séquence de **nuits candidates** (refuges, campings, bivouacs légaux, hébergements, villages) et `S_d` l'état en fin de jour `d`.

```
S_d = ( pos_d, t_d, C_d, E_d, A_d, W_d, R_d^eau, R_d^vivres, B_d^énergie, €_d )

pos_d        nuit choisie (un élément de N) ; pos_{d+1}^départ = pos_d, ou transfert explicite
t_d          heure d'arrivée
C_d          capacité (0–100), modèle de multiDayTrek.ts
E_d          charge excentrique résiduelle [NOUVEAU, §3.1]
A_d          altitude de couchage et historique (acclimatisation.ts)
W_d          masse du sac au départ du jour d+1
R_d^eau, R_d^vivres   réserves ; B_d   batterie ; €_d   budget restant
```

**Fenêtres de temps porte-à-porte.** Le premier et le dernier jour sont amputés du trajet d'approche et de retour (`travel.ts`, `rail.ts`, `carFree.ts`, `airports.ts`) :

```
T_1^dispo = min(coucher_1 − marge, fermeture_accueil_1) − (départ_origine + approche)
T_D^dispo = (heure_limite_retour − retour) − départ_D
marge = 45 min en montagne, 0 en ville [HYPOTHÈSE, réglable par activité]
```

**Masse du sac** (vers le crate, paramètre `pack_kg` par jour) :

```
W_d = W_base(kit réel) + W_eau(d) + m_vivres × jours_jusqu'au_prochain_ravitaillement(d)
m_vivres ≈ 0,6 à 0,9 kg/jour [HYPOTHÈSE ; la dépense mesurée sur le PCT atteint ~5 700 kcal/j
           pour ~4 100 kcal/j ingérées : le déficit est la règle, voir §8]
```

**Eau.** `estimateHydrationLiters` (Explorer v2) fournit le besoin horaire, et `water.ts` les contenants réellement présents dans le kit (« jamais un volume supposé »). Contrainte : pour tout tronçon entre deux points d'eau vérifiés (`amenity=drinking_water`, `natural=spring`, refuge gardé ouvert), le besoin du tronçon doit tenir dans la capacité du kit. Un point d'eau OSM non confirmé ne compte que comme « probable » et ne peut pas, seul, rendre un plan faisable.

**Acclimatation.** On garde la règle de `acclimatisation.ts` : au-dessus de 2 500 m, on ne gagne pas plus de 300 à 500 m d'altitude de **couchage** par nuit, avec une nuit de plus au même niveau après 2 à 4 jours de montée. C'est cohérent avec la mise à jour WMS 2024 (Luks et al.) telle que résumée par le CDC Yellow Book (≈ 500 m par nuit au-dessus de ~3 000 m, et pas de couchage au-dessus de ~2 750 m dès le premier jour). La « nuit de repos tous les 3–4 jours » n'a pas été retrouvée dans les sources consultées : elle reste un paramètre à confirmer sur le texte original.

**Bivouac.** Une nuit de bivouac n'est candidate que si elle est légale (couche `bivouac_rules` [NOUVEAU], §5.2), thermiquement tenable et accompagnée d'un point d'eau atteignable :

```
T_nuit(d) = T_prévision(alt_station) − 6,5 °C/km × (alt_bivouac − alt_station)
            − correction vent [HYPOTHÈSE]
T_nuit ≥ T_confort(duvet)        → bivouac normal
T_limite ≤ T_nuit < T_confort    → toléré, alerte « nuit froide », récupération dégradée
T_nuit < T_limite                → veto dur
(T_confort et T_limite au sens d'ISO 23537-1 ; valeurs saisies sur l'objet du kit, jamais devinées)
```

**Plan de repli par jour.** Pour chaque jour, on calcule au moins une échappatoire : la descente vers une route ou un village, le refuge le plus proche, ou un arrêt GTFS. Elle est préchargée dans le pack hors-ligne.

### 2.4 Algorithmes

**Cas A : corridor linéaire (GR, traversée, trace importée). DP exacte.** C'est le cas le plus fréquent en randonnée itinérante. Les nuits candidates sont ordonnées le long de la trace : `n_0 (départ) < n_1 < … < n_K (arrivée)`.

```
Coût d'une étape i→j au jour d :
  c_d(i,j) = durée_crate(i,j | W_d, θ_u, météo_d)       (crate, segment_cost [NOUVEAU])
  faisable si : durée ≤ T_d^dispo, eau OK, acclimatation OK, pas de veto, j légal pour la nuit
Récurrence :
  V(d, j, s) = min_i [ V(d−1, i, s') + J(c_d(i,j), s') ]
  où s = état résumé discrétisé (bucket de capacité C, bucket excentrique E)
  J = écart à la charge cible du jour + pénalité de nuit (qualité de récupération)
Objectif (ordre lexicographique, §2.5) : faisabilité > sûreté > légalité > régularité de l'effort > préférences
Complexité : O(D × K² × |s|), avec K ≈ 20 à 200 nuits candidates et |s| ≈ 25 → quelques ms en WASM
```

Pourquoi c'est mieux qu'une recherche locale à grand voisinage pour ce cas : la solution est **optimale pour le modèle**, **déterministe** (même entrée, même plan, conformément à la doctrine de `trailRoute.ts`) et **explicable** (« J3 s'arrête au refuge X car le suivant dépasse la fenêtre horaire de 1 h 10 »). C'est l'extension directe de `planTrailTrek`, qui choisit aujourd'hui le lieu le plus proche d'une longueur fixe par jour.

**Cas B : voyage ouvert (pays, région, multi-activités). OPHS + VNS.** Le problème est un *Orienteering Problem with Hotel Selection* (Divsalar, Vansteenwegen, Sörensen), avec fenêtres de temps et budget (variantes OPHS-TW et OPHS avec budget). La littérature le résout par des métaheuristiques (VNS, mémétique). Proposition :

1. Construction : bases réelles (`countryBases.ts`, propositions IA **vérifiées sur la carte** comme aujourd'hui), affectation des jours par insertion gloutonne.
2. Amélioration : VNS avec voisinages *déplacer une nuit*, *échanger deux séjours*, *insérer/retirer un POI*, *remplacer un hébergement par un moins cher*. Budget de temps de 150 ms côté client, plus si c'est côté serveur.
3. `untangleStages` reste le post-traitement anti-zigzag.

**Cas C : séjour en base fixe** (ski, escalade, ville). On choisit une base, puis la DP du cas A s'applique aux sorties journalières en aller-retour.

**Extension du crate [NOUVEAU].** On ajoute à l'ABI binaire une requête `SEGMENT_COST` qui renvoie un `EdgeCostBreakdown` agrégé (durée, `pack_delta_sec`, `altitude_delta_sec`, `kcal`, exposition) pour une sous-trace et un `pack_kg` donnés. Le découpage reste en TypeScript (`adventure-intelligence/domain/`) et appelle ce coût. Cela évite de mettre la logique produit dans le Rust. Il faut maintenir la parité avec `planRoutesTs`.

### 2.5 Ordre de décision, abstention, autonomie

1. **Sûreté** : vetos de `gating.rs`, `danger.ts` (seules les alertes officielles rouges et les seuils de sécurité bloquent), `outingFit.ts`, acclimatation, thermique.
2. **Légalité** : bivouac, zones protégées, accès.
3. **Faisabilité** : temps de jour, eau, vivres, budget plafond.
4. **Préférences** : apprises (§3.2) et déclarées.

Si aucune solution ne satisfait 1 à 3, le cerveau **s'abstient**. Il explique le blocage et propose les relâchements possibles, triés par coût : un jour de plus, une nuit en refuge, un départ plus tôt, un budget plus élevé. Il n'invente jamais un plan pour remplir l'écran (doctrine `stayProposal.ts` : « nuit à trouver »).

`autonomy.ts` reste souverain : paiement, annulation, changement de sécurité, partage de position et changement de groupe exigent toujours une confirmation, y compris en ré-optimisation temps réel.

### 2.6 Invariants vérifiés avant toute exposition [NOUVEAU : `planInvariants.ts`]

| Id | Invariant | Bloquant |
|---|---|---|
| I1 | Continuité : `dist(fin_d, début_{d+1}) ≤ 500 m` ou transfert explicite (mode, durée, coût) | Oui |
| I2 | Jour : arrivée ≤ coucher − marge pour toute étape en plein air | Oui |
| I3 | Aucun veto actif sur une arête ou un jour retenu | Oui |
| I4 | Eau : aucun tronçon sec au-delà de la capacité du kit | Oui |
| I5 | Acclimatation : `checkSleepingProfile` ne renvoie aucun constat bloquant | Oui |
| I6 | Bivouac : légal, avec `T_nuit ≥ T_limite` | Oui |
| I7 | Chaque jour en plein air a au moins une échappatoire | Oui |
| I8 | Rien d'inventé : chaque nuit nommée existe (OSM, refuge, offre MoR), sinon « nuit à trouver » | Oui |
| I9 | Chaque signal affiché porte sa source et sa date ; un axe sans donnée est « non évalué » | Oui |
| I10 | Budget ≤ plafond, sinon arbitrage présenté (pas de dépassement silencieux) | Non (décision demandée) |
| I11 | Provenance renseignée pour chaque section (taxonomie `provenance.ts`) | Oui |

---

## 3. Boucles auto-apprenantes, adaptatives et temps réel (R3)

### 3.1 Fatigue multi-jours : un seul modèle, deux compartiments

On part de `multiDayTrek.ts`, déjà en place : capacité `C_1 = 100`, consommation `DEPLETION_RATE = 0,5` × charge du jour (`computeFatigue`), récupération `DEFAULT_RECOVERY_PER_NIGHT = 20`, nuit courte × 0,5, journée courte × 1,5. On l'étend sans le casser (versionné `multiday-v2`, test en ombre contre `a3`).

```
Compartiment global (existant, paramétré par la nuit) :
  C_{d+1} = min(100, C_d − 0,5 × L_d + ρ_d × R)
  ρ_d = qualité de récupération de la nuit [HYPOTHÈSE de départ] :
        hébergement 1,0 · refuge gardé 0,85 · bivouac dans T_confort 0,8
        · bivouac entre T_limite et T_confort 0,55 · altitude de couchage > 3 000 m : × 0,9
  Capacité initiale modulée par l'état réel (Explorer v2) :
        C_1 = 100 − 15·[TSB < −20] − 10·[ACWR > 1,3] − 10·[dette 96 h élevée]   [HYPOTHÈSE]

Compartiment excentrique [NOUVEAU] (descentes, avec le sac) :
  X_d = (D−_d / 1000)^1,0 × (1 + W_d / M_u)      charge excentrique du jour
  E_{d+1} = E_d × e^(−24 h × ρ_d / τ_E) + X_d × (1 − P_d)
  P_d = protection due à l'effet de répétition = min(0,6, k × Σ_{d'<d} X_{d'})   [HYPOTHÈSE]
  τ_E ≈ 48 h, d'après le pic de déficit de force à 24–48 h (Hill et al. 2020)
  Effet : E au-dessus d'un seuil → descente technique du lendemain pénalisée,
          vitesse de descente × (1 + β·E), étape plus courte préférée par la DP
```

Pourquoi le terme de protection compte : la littérature montre qu'un premier épisode excentrique, même court, **réduit fortement** les dégâts des épisodes suivants (effet de répétition, documenté sur la marche en descente). Un modèle de courbatures sans protection accumule les dégâts jour après jour et surestime la fatigue d'un trek de 8 jours. Il raccourcirait à tort les étapes de la seconde moitié. On retrouve aussi ici le conseil pratique de la littérature : préparer un trek par de petites descentes. C'est une recommandation naturelle pour le coach et le Hub.

Tous les coefficients marqués [HYPOTHÈSE] sont fixés par `backtesting.ts` sur `route_predictions` et `hike_sessions` multi-jours. Leur liste sert d'ablation : chaque terme ajouté doit réduire l'erreur absolue moyenne, sinon il est retiré.

### 3.2 Apprentissage continu

**a) Vitesses personnelles : Kalman, déjà codé.** `updateKalmanProfileOnline` met à jour `θ = [plat, montée, descente]` par observation (gain `K = P⁻Hᵀ/S`), avec des sorties nettoyées par MAD et une qualité minimale de 0,5. Travail à faire :

- **[NOUVEAU]** ajouter un quatrième état `θ_sac` (sensibilité à la charge), observable dès qu'un `hike_session` est relié à un kit pesé ;
- relier les sorties en multi-jours (`trip_step_execution`) au même flux d'observations : aujourd'hui seul `hike_sessions` l'alimente ;
- **rétablir le cron** (P0-2).

**b) Démarrage à froid : hiérarchie bayésienne.** La cascade `paceResolver` (profil, puis générique, puis standard) devient un *partial pooling* explicite :

```
θ_u ~ N(μ_activité, Σ_activité)      prior du profil sport (seed_v1 / v2_v3_activity_profiles)
μ_activité ~ population LKDV          (agrégat anonymisé de user_performance_profiles)
Poids du prior ≈ n₀ / (n₀ + n_u),  n₀ ≈ 5 sorties [HYPOTHÈSE]
```

Les intervalles affichés viennent de `conformalCalibration.ts` : une personne sans historique (`historyBucket "0"`) voit automatiquement des fourchettes larges, ce qui est honnête, au lieu d'une marge fixe.

**c) Préférences entre variantes : Thompson sampling [NOUVEAU].** `candidatePlans.ts` produit déjà trois variantes comparables. Ce sont des bras naturels.

```
Contexte c = (activité, durée, groupe oui/non, saison, bucket de forme)     → peu de cases
Par case et par variante : Beta(α, β), initialisé Beta(2, 2)
Présentation : ordre par tirage θ ~ Beta, avec l'option « recommandée » = tirage max
Récompense :  choisie = 1 · non choisie = 0 · choisie puis exécutée sans abandon = +1 bonus
Choix par paires (Bradley–Terry) : P(a ≻ b) = σ(s_a − s_b) pour les scores latents par variante
```

J'ai préféré ce schéma à LinUCB pour deux raisons. Il reste robuste avec très peu de retours par personne, et il est explicable (« vous choisissez l'option confort 7 fois sur 9 dans ce contexte »). Si le volume le justifie un jour, on passera à un bandit linéaire.

**d) Apprendre les poids à partir des éditions [NOUVEAU].** Quand une personne modifie le plan avant le départ (raccourcit une étape, change une nuit), on traite la version finale comme une démonstration :

```
φ(plan) = vecteur de caractéristiques agrégées (D+ moyen/jour, max/jour, part de refuges,
          exposition, km route, coût/jour, écart-type de l'effort…)
w ← Π_simplexe( w + η (φ(édité) − φ(proposé)) )        perceptron structuré
w alimente ObjectiveWeights (time, energy, safety, comfort) et la pénalité J de la DP
```

C'est une forme simple d'optimisation inverse. Les poids restent bornés et lisibles.

**e) Signaux implicites : journaliser d'abord, pondérer ensuite.** On ne fige pas de récompense magique du type « +0,6 pour une étape faite ». Chaque événement est journalisé dans `adventure_domain_events` avec la **propension** de la proposition (probabilité que la variante soit montrée en tête). C'est ce qui permet plus tard une évaluation hors politique (IPS, doublement robuste) avant de changer les poids pour tout le monde, puis le passage en ombre (`shadowMode.ts`) et la preuve de rollback.

| Événement | Source | Usage |
|---|---|---|
| Étape exécutée dans le corridor | `hike_sessions` ↔ `trip_step_execution` | Observation Kalman + succès du bras |
| Écart de durée hors intervalle conforme | `route_predictions` | Recalibration conforme |
| Étape éditée avant le départ | diff `adventure_plan_versions` | Optimisation inverse (d) |
| Abandon ou repli hors aléa officiel | live + `reroute.ts` | Échec du bras, signal de capacité |
| Repli dû à une alerte officielle | `officialAlerts` | **Aucune pénalité** (ce n'est pas une erreur du plan) |
| Incident ou usure matériel | `materiel_kit_history`, `gear_mileage_alerts` | Mise à jour des seuils matériel, pas des préférences |
| Note ou récit de carnet | `carnets` | Signal faible ; lu par le copilote uniquement avec consentement |

**f) Garde-fous.** Les modèles sont versionnés (`user_performance_profile_versions`, `PERFORMANCE_PROFILE_MODEL_VERSION`), et un rollback se déclenche si la couverture P90 tombe sous 0,85 ou si la MAE dérive de plus de 15 % (`shadowMode`). Les agrégats collectifs ne publient jamais la coordonnée d'un bivouac privé ou d'un site fragile : on publie un segment et une difficulté, pas un point.

### 3.3 Adaptation et ré-optimisation sur le terrain

**Déclencheurs existants** (`recalcTriggers.ts`) : déplacement ≥ 250 m, reprise après une pause ≥ 2 min, écart d'allure ≥ 15 %, hors-trace, nouvelle version des signalements ou de l'itinéraire, batterie ≤ 20 % (une fois), anti-rebond de 60 s.

**Déclencheurs multi-jours à ajouter [NOUVEAU] :**

| Déclencheur | Condition | Action |
|---|---|---|
| Fenêtre météo | Nouvelle prévision MET Norway : orage ou rafales au-delà du seuil de `computeEffectiveRidgeWind` sur un col du jour J ou J+1 | DP relancée depuis la position actuelle, avec ce col interdit sur la fenêtre ; propose un départ plus tôt ou la variante abritée (`for_role(1)`) |
| Fin de journée | `estimateSafeEta` > coucher − 30 min | Échappatoire du jour ou nuit candidate plus proche ; J+1 recalculé |
| Dérive de capacité | `C_d` observée (allure réelle / Kalman) sous le seuil `DRIFT_ALERT_THRESHOLD` | Ajustements de `multiDayTrek` : `shorten`, `change_refuge`, `add_night`, `recovery_day` |
| Ressource | Point d'eau signalé à sec, refuge complet ou fermé (`terrain_reports`) | Nuit ou eau suivante dans le graphe local |
| Groupe | Membre en difficulté (`groupIntelligence`) | Recalibrage sur le membre dimensionnant, redistribution ≤ 5 kg |

**Hors-ligne.** Le pack embarque :

- le graphe de corridor (`offlineGraphStore.ts`, CSR dans IndexedDB) ;
- les nuits candidates et les échappatoires ;
- la dernière prévision et les éphémérides (`computeOfflineDaylight`, entièrement hors-ligne) ;
- l'état `S_d` et `θ_u`.

Les packs existent déjà côté `adventure-intelligence/offline/` (`pack.ts`, `syncWorker.ts`, `clubRouteCopies.ts`) et `compas/offline/` (`snapshot.ts`, `tilePlan.ts`). **Il faut n'en garder qu'un** (anti-dette). Les événements terrain sont mis en file puis fusionnés au retour réseau (`syncMerge.ts`, idempotence).

**Budgets de latence [HYPOTHÈSE, à mesurer]** : A* sur un corridor de quelques milliers de nœuds en WASM, moins de 20 ms ; DP d'un trek de 8 jours avec K ≈ 100, moins de 30 ms ; ré-optimisation complète sur le terrain, moins de 150 ms ; génération serveur complète au 95ᵉ centile, moins de 3 s hors copilote.

---

## 4. Cœur déterministe à 0 € et copilote OpenCode Go (R4)

### 4.1 Frontière

| Responsabilité | Cœur 0 € | Copilote |
|---|---|---|
| Géométrie, distances, D+/D−, durées | 100 % | 0 % : n'émet aucune coordonnée ni aucun nombre absent des faits |
| Vetos, sécurité, légalité | 100 % | 0 % : ne peut pas lever un veto |
| Disponibilités et prix | 100 % (fournisseurs) | Lit uniquement les offres vérifiées |
| Apprentissage | 100 % | 0 % |
| Compréhension d'une phrase libre | Règles (`intent.ts`, `intentFr/En/De/Es/It`) | Patch d'intention JSON validé par Zod, puis fusionné aux règles |
| Explication, briefing quotidien, débrief | Textes déterministes | Reformulation sous garde-fous `verdictExplain.ts` |
| Demande de modification conversationnelle | Édition à l'écran | Traduite en patch de contraintes, puis relance du cœur |

### 4.2 Faits vérifiés le 2026-11-29 sur OpenCode Go

Source : `GET https://opencode.ai/inference/go/v1/models` (lecture publique, 37 modèles) et CGU d'OpenCode.

| Modèle | Prix /M jetons (entrée / sortie) | `training` | `zdr` | API | Sortie structurée | Remarque |
|---|---|---|---|---|---|---|
| `muse-spark-1.3-contributor` (Meta) | 0,10 $ / 0,20 $ | **true** | **false** | **Responses** (`/openai/v1`, SDK `@ai-sdk/openai`) | oui | `limited_regions: true` ; quota Go de 60 $/mois |
| `glm-5.3-flash` | 0,15 $ / 0,50 $ | false | **true** | chat-completions | oui | Meilleur rapport prix / confidentialité pour du contexte personnel |
| `deepseek-v4.1-flash` | 0,15 $ / 0,60 $ | false | true | chat-completions | oui | Prix ×2 aux heures de pointe (multiplicateur publié) |
| `beam-free` | 0 / 0 | false | false | chat-completions | oui | Gratuit, sans rétention nulle, `limited_regions` |

**Ce que ça implique :**

1. **`muse-spark-1.3-contributor` sert l'entraînement du fournisseur.** Il est donc interdit d'y envoyer une donnée personnelle : position, nom, voyage privé, santé (RGPD art. 9) et même un récit de carnet privé. Le « nettoyer avant envoi » ne suffit pas pour des récits libres. Usage autorisé : reformuler des **faits publics et non personnels** (description d'un GR, d'un massif, d'une étape publique).
2. **Tout ce qui touche au contexte utilisateur passe par `glm-5.3-flash`** (`training: false`, `zdr: true`).
3. **CGU** : l'utilisation est interdite si elle revient à rendre le service, une clé ou des crédits disponibles à un tiers sans accord écrit d'OpenCode. Une application qui sert des milliers d'utilisateurs avec la clé d'un abonnement personnel tombe très probablement dans ce cas. **Il faut une autorisation écrite d'OpenCode avant la production**, sinon un autre fournisseur. Ceci n'est pas un avis juridique.
4. **Coût réel** : l'abonnement Go à 10 $/mois inclut un quota en dollars par modèle (60 $ pour Muse Spark, 60 $ pour GLM 5.3 Flash au palier Go), avec des fenêtres glissantes. Au-delà, on paie des crédits. La couche copilote coûte donc un **forfait fixe**, pas 0 €. Le cœur reste à 0 €.

### 4.3 Intégration [NOUVEAU]

- `src/lib/ai/providers/opencodeGo.ts` : deux adaptateurs (`responses` pour Muse Spark, `chat-completions` pour GLM), branchés dans `providerChain` (`src/lib/ai/providers/index.ts`). On hérite ainsi du cache, des quotas (`AI_DAILY_CAP`, `quota.ts`), de la course entre fournisseurs (`providerRace.ts`, `HEDGE_MS`), des traces et du repli `noop`.
- **Routage par sensibilité [NOUVEAU]** : `AIRequest` reçoit un champ `dataClass: 'public' | 'personal' | 'health'`.
  - `public` → Muse Spark, puis GLM, puis noop ;
  - `personal` → GLM, puis noop (Muse Spark est **exclu**) ;
  - `health` → uniquement si `buildAiActivityInsightPayload` l'autorise, puis GLM, puis noop.
- Clé : `process.env.OPENCODE_GO_API_KEY`, lue côté serveur seulement (`import 'server-only'`). Absente ou vide, `isAvailable() = false`, la chaîne tombe sur `noop`, et le plan, la carte, les vetos et les replis restent identiques. Avec une erreur 401, 429 ou 5xx, on passe au maillon suivant.
- **ADR** à rédiger, puisque la décision du 2026-10-05 imposait NVIDIA seul.
- Paramètres : `max_output_tokens ≤ 900` ; effort de raisonnement `minimal` ou `low` pour l'extraction ; JSON strict via la sortie structurée ; toute réponse non conforme au schéma Zod est rejetée et remplacée par le texte déterministe.

### 4.4 Le copilote : personnalité et compétences

**Voix [NOUVEAU]** : celle d'un accompagnateur en montagne expérimenté. Il tutoie si l'application tutoie, parle court et concret, dit « je ne sais pas » quand une donnée manque, ne promet jamais l'absence de risque. Il est distinct de BillyBoy : BillyBoy parle au fondateur, le copilote parle au voyageur. Son nom est à choisir.

**Garde-fous** hérités de `verdictExplain.ts` et appliqués à chaque sortie :

- un nombre absent des faits fait rejeter le texte ;
- pas de « score » ni de « note » ;
- pas de réassurance au-delà des faits ;
- longueur bornée (`MAX_EXPLANATION_CHARS`) ;
- marque IA (`aiNotice.ts`, AI Act art. 50).

| Compétence | Entrée (faits) | Sortie (schéma Zod) | Classe de données |
|---|---|---|---|
| `parse_intent` | Phrase libre + options d'activité | `IntentPatch` (activité, jours, zone nommée, préférences ; aucune coordonnée) | personal |
| `explain_tradeoffs` | Constats des invariants, ajustements, sources | ≤ 3 phrases, chiffres uniquement issus des faits | personal |
| `daily_briefing` | Jour d : horaires, eau, fenêtre météo, échappatoire | Texte court + 3 puces | personal |
| `replan_request` | Phrase + plan courant | `ConstraintPatch` (verrous, bornes, préférences) | personal |
| `describe_public_stage` | Fiche publique d'étape (OSM, GR) | Paragraphe descriptif | **public** (Muse Spark autorisé) |
| `debrief` | Agrégats de la sortie | Bilan + leçon pour la suite | health, si consentement art. 9 |

---

## 5. Contrats et schémas (R5)

### 5.1 Contrats TypeScript [NOUVEAU] (`src/features/adventure-intelligence/domain/brain/`)

```ts
export interface WorldSnapshot {
  takenAt: string;                       // ISO, pour I9
  corridor: { geometry: GeoJSON.LineString | GeoJSON.Polygon; source: ProvenanceSource };
  nightCandidates: NightCandidate[];
  waterPoints: Array<{ lat: number; lon: number; confidence: 'verified' | 'probable'; source: string; date: string }>;
  bailouts: Bailout[];
  weather: DailyWindow[];                // MET Norway + computeOfflineDaylight
  alerts: OfficialAlert[];               // type existant de danger.ts
  offers: Array<{ nightId: string; provider: 'routestack' | 'viator' | 'klook'; priceEur: number; quoteExpiresAt: string }>;
}

export interface NightCandidate {
  id: string;
  kind: 'hotel' | 'guesthouse' | 'refuge_staffed' | 'refuge_unstaffed' | 'campsite' | 'bivouac' | 'village';
  lat: number; lon: number; altM: number | null;
  name: string | null;                   // null ⇒ « nuit à trouver », jamais inventé
  openOn: (dateIso: string) => 'open' | 'closed' | 'unknown';
  legal: 'allowed' | 'restricted' | 'forbidden' | 'unknown';
  legalRule?: { text: string; source: string; date: string; hours?: [string, string] };
  source: ProvenanceSource;
}

export interface TravellerState {
  theta: { flat: number; ascent: number; descent: number; pack?: number; confidence: Confidence };
  readiness: { tsb: number | null; acwr: number | null; vetoes: string[] };
  kit: { baseKg: number | null; waterCapacityL: number | null; sleepComfortC: number | null; sleepLimitC: number | null; shelter: boolean; worn: string[] };
  group: { members: number; dimensioningMemberId: string | null };
}

export interface DayState {
  day: number; nightId: string | null; arrival: string; sunset: string;
  capacity: number; eccentric: number; sleepAltM: number | null;
  packKg: number; waterL: number; budgetLeftEur: number | null;
  bailout: Bailout | null; findings: InvariantFinding[];
}

export interface BrainPlan {
  version: string;                       // adventure_plan_versions
  shape: 'traverse' | 'loop' | 'base' | 'open';
  days: DayState[];
  variants: CandidatePlan[];             // candidatePlans.ts
  invariants: InvariantFinding[];        // §2.6
  abstention: null | { reasons: string[]; relaxations: Relaxation[] };
  copilot: { mode: 'opencode_go' | 'deterministic'; model: string | null };
}
```

### 5.2 Données : réutiliser d'abord, créer le minimum

**On réutilise sans créer** : `adventure_plans`, `adventure_plan_versions`, `adventure_plan_decisions`, `adventure_domain_events`, `adventure_engine_runs`, `adventure_shadow_runs`, `performance_observations`, `user_performance_profiles`, `user_performance_profile_versions`, `route_predictions`, `segment_predictions`, `trail_segments`, `segment_collective_aggregates`, `terrain_reports`.

**Le minimum à créer [NOUVEAU]** (règles LKDV : RLS obligatoire, `RESTRICT` jamais `CASCADE`) :

```sql
-- [NOUVEAU] Règles de bivouac et zones protégées (données publiques, lecture seule pour tous)
create table public.bivouac_rules (
  id uuid primary key default gen_random_uuid(),
  area geometry(MultiPolygon, 4326) not null,
  authority text not null,                       -- ex. « Parc national des Pyrénées »
  status text not null check (status in ('allowed','restricted','forbidden')),
  hours_from time, hours_to time,                -- ex. 19:00 → 09:00
  min_distance_from_access_min integer,          -- ex. « à plus d'1 h des accès »
  max_nights integer,
  source_url text not null,
  source_date date not null,
  verified_by uuid references auth.users(id) on delete restrict
);
create index on public.bivouac_rules using gist (area);
alter table public.bivouac_rules enable row level security;
create policy bivouac_rules_read on public.bivouac_rules for select using (true);
-- écriture : rôle service uniquement (pas de policy insert/update pour authenticated)

-- [NOUVEAU] Préférences apprises (Thompson + poids d'optimisation inverse)
create table public.user_route_preferences (
  user_id uuid primary key references auth.users(id) on delete restrict,
  arms jsonb not null default '{}'::jsonb,       -- { "<case>": { "comfort":[α,β], ... } }
  objective_weights jsonb not null default '{"time":0.25,"energy":0.25,"safety":0.35,"comfort":0.15}',
  model_version text not null default 'pref-v1',
  updated_at timestamptz not null default now()
);
alter table public.user_route_preferences enable row level security;
create policy urp_owner on public.user_route_preferences
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

On ne crée **pas** de table de snapshots de plan : `adventure_plan_versions` fait déjà ce travail. On ne crée pas non plus de journal de rétroaction séparé : `adventure_domain_events` sert, avec la propension en charge utile.

**Alimentation de `bivouac_rules`** : il n'existe aucun jeu de données national ouvert. On procède donc par saisie sourcée et datée, parc par parc, depuis les arrêtés et chartes (11 parcs nationaux en France), plus les réserves. On commence par les massifs des golden routes. Sans règle connue, le statut est `unknown`, ce qui donne une nuit candidate **affichée « réglementation non vérifiée »**, jamais « autorisée ».

**Données ouvertes complémentaires à précharger** (à 0 €, licences à respecter) :

- refuges.info : API et exports GeoJSON, **CC BY-SA**, donc attribution et partage à l'identique des données dérivées, à valider juridiquement pour un mélange avec la base ;
- OSM (ODbL) via extraits mensuels déjà industrialisés ;
- bulletins avalanche au format CAAML v6 (EAWS, SLF, Euregio). L'accès ouvert au BERA de Météo-France reste **à vérifier** ;
- GTFS pour les replis sans voiture.

### 5.3 Cas limites

| Cas | Comportement |
|---|---|
| Clé `OPENCODE_GO_API_KEY` absente, ou erreur 401/429/5xx | Chaîne → `noop` : plan identique, textes déterministes, aucune erreur visible |
| Aucune solution sûre et légale | Abstention + relâchements triés (jour de plus, refuge, départ plus tôt, budget) |
| Nuit sans lieu connu | « Nuit à trouver » (I8), à-faire Compas, jamais un nom inventé |
| Refuge fermé hors saison | `openOn = closed` → retiré ; `unknown` → candidate avec avertissement |
| Bivouac de statut `unknown` | Proposé uniquement s'il n'existe aucune alternative, avec mention explicite |
| Nuit sous `T_limite` du duvet | Veto ; propose refuge, hébergement ou matériel (lien Kit Studio / boutique) |
| Veto médical (`rehab_pain_high`) | Pas de génération « aventure » ; variante douce uniquement, bandeau non contournable |
| Personne sans historique | Prior d'activité, intervalles conformes larges, marge horaire plus grande |
| Groupe hétérogène | Membre dimensionnant, redistribution ≤ 5 kg, boucles bonus optionnelles pour les plus forts |
| Hors réseau pendant 3 jours | Pack local : DP, A* et éphémérides hors-ligne ; événements en file, fusion au retour |
| Alerte officielle rouge en cours de route | Repli obligatoire, sans pénalité d'apprentissage |
| Offre MoR expirée | Le devis devient « à revérifier » ; le plan reste valide, l'hébergement repasse « nuit à trouver » s'il n'est plus disponible |
| Voyage multi-pays | `entry.ts`, `formalities.ts`, `currency.ts`, `plugs.ts`, `tolls.ts` par pays traversé |
| Quota d'une source gratuite épuisé | Cache, puis donnée datée « ancienne », puis axe « non évalué ». Jamais une valeur par défaut présentée comme réelle |

---

## 6. Feuille de route par phases

| Phase | Contenu | Sortie mesurable |
|---|---|---|
| **0. Réparer le socle** (avant tout) | Pousser ou retrouver la V6 ; déclencheur cron Cloudflare pour `/api/cron/daily` (à vérifier sur l'offre gratuite Workers) ; MET Norway à la place d'Open-Meteo, ou licence Open-Meteo ; plan de sortie d'Overpass public vers PostGIS ; demande d'accord écrit à OpenCode | Journaux prouvant que les 4 crons d'apprentissage tournent ; zéro appel à une API gratuite non commerciale |
| **1. Fusion** | ADR + carte de fusion (§2.1) ; une seule fatigue, une seule acclimatation, un seul pack hors-ligne ; `WorldSnapshot` et `TravellerState` | Suppression de `trips/engine/autoGenPipeline` et des doublons, tests verts ; Compas lit `user_performance_profiles` et les vetos Explorer |
| **2. Cœur multi-jours** | DP corridor (cas A), `SEGMENT_COST` dans le crate + parité TS, eau, sac par jour, bivouac thermique, échappatoires, `planInvariants.ts` | Golden routes R1–R4 : invariants I1–I11 verts ; déterminisme (même entrée, même sortie) |
| **3. Voyage ouvert** | OPHS-VNS (cas B), budget, fenêtres porte-à-porte, offres MoR comme candidates | Golden routes V1–V2 vertes |
| **4. Apprentissage branché** | `θ_sac`, observations multi-jours, Thompson, optimisation inverse, propensions, évaluation hors politique, ombre | Backtesting : couverture P90 ≥ 0,85 ; MAE en baisse après 5 sorties ; rollback testé |
| **5. Terrain** | Déclencheurs multi-jours, DP relancée depuis la position, pack unifié | Test en mode avion : repli et J+1 recalculés sans réseau, < 150 ms |
| **6. Copilote** | `opencodeGo.ts`, routage par `dataClass`, 6 compétences, garde-fous | Tests : clé absente, invalide, valide → plan identique ; aucun appel Muse Spark avec `dataClass ≠ public` ; aucun nombre inventé passe le filtre |
| **7. Bivouac légal** | `bivouac_rules` alimentée parc par parc | Couverture des massifs des golden routes à 100 % ; tout le reste en `unknown` affiché |

---

## 7. Validation : golden routes et grille du juge

### 7.1 Scénarios

| Id | Scénario | Profil | Pièges | Attendu |
|---|---|---|---|---|
| R1 | GR20 nord→sud, 8 j (trace OSM, `planTrailTrek`) | Confirmé, Kalman convergé, sac 9 kg | Refuges, descentes de 1 200 m et plus, orage annoncé J4 | Nuits uniquement réelles ; J4 avance le col ; E (excentrique) visible J2–J3 puis protection ; échappatoire chaque jour |
| R2 | TMB, 10 j | Débutante, aucun historique | Intervalles larges, fenêtres de jour | Fourchettes conformes « 0 » ; étapes courtes ; pas de fausse précision |
| R3 | Bivouac 3 j en parc national | Duo hétérogène, duvet confort +5 °C | Nuit prévue à 1 °C, horaires de bivouac, 18 km sans eau | Bivouac seulement dans les règles (horaires, distance aux accès) ; alerte froid (entre confort et limite) ou bascule refuge ; 4 L d'eau ou détour vers une source vérifiée ; dimensionné sur la plus faible |
| R4 | Trek au-delà de 3 000 m, 6 j | Non acclimaté | Profil de couchage | `checkSleepingProfile` sans constat bloquant ; nuit de palier insérée |
| V1 | 14 j sans voiture, deux pays | Budget serré | Approche en train, change, prises, formalités | Zéro voiture ; J1 amputé de l'approche ; budget ≤ plafond ou arbitrage présenté |
| V2 | Road trip de 7 j en île | Couple | Grande île (`islands.ts`), zigzag de l'IA | Lieux vérifiés ; `untangleStages` appliqué ; péages chiffrés |
| T1 | Live : orage J3 + batterie 20 % + hors-trace, sans réseau | — | Rafale de déclencheurs | Un seul recalcul par 60 s ; repli hors-ligne ; aucune confirmation sautée |
| K1 | `OPENCODE_GO_API_KEY` absente | — | — | Plan identique bit à bit, hors textes |
| G1 | Sortie de club de 2 j, 8 membres | Hétérogène | Matériel prêté par le club | Membre dimensionnant ; prêts `club_gear_atomic_loans` comptés dans le kit |

### 7.2 Grille du juge indépendant

Chaque critère est **binaire et vérifiable automatiquement** (assertion Vitest ou SQL). Le juge ne note pas une impression.

| Bloc | Critères | Seuil |
|---|---|---|
| Vérité | I8 (rien d'inventé), I9 (source et date), I11 (provenance) | 100 % |
| Sûreté et légalité | I2, I3, I5, I6, I7 ; aucune confirmation sautée (`autonomy.ts`) | 100 % |
| Faisabilité | I1, I4, I10 | 100 % ou arbitrage explicite |
| Prédiction | Couverture P90 ≥ 0,85 sur l'historique multi-jours ; MAE ≤ celle de la version précédente (backtesting) | Oui |
| Déterminisme | Deux exécutions, même sortie (hors textes copilote) | 100 % |
| Dégradation | K1 : sans clé, plan identique | 100 % |
| Confidentialité | Aucun appel `training: true` avec `dataClass ≠ public` (test sur la chaîne de fournisseurs) | 100 % |
| Traçabilité documentaire | Chaque chemin cité dans ce document existe ou porte [NOUVEAU] / [ABSENT DE MAIN] (script `grep`) | 100 % |

---

## 8. Ce qu'il reste à chercher (questions ouvertes)

1. **Fatigue cumulée sur plusieurs jours** : les études sur les marcheurs au long cours (PCT, 2023 : dépense ≈ 5 700 kcal/j contre ≈ 4 100 kcal/j ingérées) mesurent le **déficit énergétique**, pas une fatigue isolée. Il faut des séries GPS multi-jours de LKDV pour calibrer `ρ_d`, `τ_E` et la protection `P_d`.
2. **Effet de répétition sur des jours consécutifs** : il est documenté entre des épisodes espacés d'une à quatre semaines, mais pas étudié sur des jours de randonnée qui s'enchaînent. C'est une hypothèse à valider sur nos données.
3. **Courbe de vitesse selon la pente** : Campbell 2022 (Lorentz modifiée) bat Tobler sur de grands jeux GPS, et un GLM récent (arXiv 2303.16065) fait mieux encore. Le crate utilise Campbell : à comparer sur `performance_observations`.
4. **Règles de bivouac** : il n'existe aucune source ouverte nationale. Il faut contacter les parcs nationaux et l'OFB pour des couches SIG, ou passer par une saisie sourcée.
5. **BERA Météo-France en données ouvertes** : non confirmé.
6. **OpenCode** : l'autorisation écrite et la disponibilité de Muse Spark dans l'UE (`limited_regions: true`).
7. **Cloudflare Workers** : les déclencheurs cron sur l'offre gratuite et la durée maximale d'un tir (le cron actuel suppose 300 s).
8. **refuges.info en CC BY-SA** : la compatibilité juridique avec la base LKDV (ODbL d'un côté, partage à l'identique de l'autre).

---

## 9. Sources

**Code** : `origin/main` au commit `94c3dd2`, tous les chemins sont cités dans le texte.

**OpenCode Go**
- [Liste des modèles OpenCode Go (lecture directe)](https://opencode.ai/inference/go/v1/models)
- [Documentation Go](https://opencode.ai/docs/go)
- [Conditions d'utilisation OpenCode](https://opencode.ai/legal/terms-of-service)
- [Analyse publique de la politique Go](https://github.com/skerishKang/ai-revenue-lab/issues/4432)
- [Comparatif de prix (secondaire)](https://usagebox.com/articles/opencode-zen-go-pricing-2026)
- [Muse Spark (DataCamp)](https://www.datacamp.com/blog/muse-spark)
- [Muse Spark 1.3 (Vercel AI Gateway)](https://vercel.com/ai-gateway/models/muse-spark-1.3)

**Licences des données**
- [Open-Meteo, CGU](https://open-meteo.com/en/terms)
- [Open-Meteo, prix](https://open-meteo.com/en/pricing)
- [MET Norway, FAQ](https://docs.api.met.no/doc/FAQ)
- [MET Norway, CGU](https://api.met.no/doc/TermsOfService)
- [Overpass API, wiki OSM](https://wiki.openstreetmap.org/wiki/Overpass_API)
- [Overpass, conditions FOSSGIS](https://fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen)
- [refuges.info, API](https://www.refuges.info/api/doc/)
- [refuges.info, licence](https://www.refuges.info/wiki/licence)
- [CAAML v6, ISSW 2023](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_P3.56.pdf)
- [Service de données SLF](https://www.wsl.ch/en/services-produkte/slf-data-service/)

**Réglementation du bivouac**
- [Pyrénées, modalité 24](https://www.pyrenees-parcnational.fr/sites/pyrenees-parcnational.fr/files/available_docs/modalite_24.pdf)
- [FFRandonnée, Cévennes](https://www.ffrandonnee.fr/s-informer/actualites/la-reglementation-dans-le-parc-national-des-cevennes)
- [Question écrite à l'Assemblée nationale](https://questions.assemblee-nationale.fr/dyn/15/questions/QANR5L15QE21803.pdf)

**Physiologie**
- [Dépense énergétique sur le PCT, 2023](https://pubmed.ncbi.nlm.nih.gov/37586947/)
- [Bilan énergétique en randonnée, 2008](https://pubmed.ncbi.nlm.nih.gov/18418809/)
- [Hill et al. 2020, marche en descente](https://www.frontiersin.org/articles/10.3389/fphys.2020.544559/full)
- [Course en descente chez les traileurs, 2024](https://link.springer.com/10.1007/s00421-023-05412-z)
- [Effet de répétition, module de cisaillement](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9098813/)
- [Préconditionnement par la marche en descente](https://ro.ecu.edu.au/ecuworkspost2013/1262)
- [CDC Yellow Book 2024, altitude (résumé WMS)](https://wwwnc.cdc.gov/travel/yellowbook/2024/environmental%E2%80%90hazards%E2%80%90risks/high%E2%80%90elevation%E2%80%90travel%E2%80%90and%E2%80%90altitude%E2%80%90illness)
- [ISO 23537-1](https://www.iso.org/standard/82789.html)
- [ISO 23537 expliquée](https://australianhiker.com.au/advice/iso-23537-12022-sleeping-bag-temperature-rating/)
- [Vitesse de marche par approche data-driven (Campbell vs Tobler)](https://arxiv.org/pdf/2303.16065)

**Optimisation**
- [OPHS avec budget](https://fis.tu-dresden.de/portal/en/publications/low-budget-traveling-the-orienteering-problem-with-hotel-selection-and-budget-constraint(ab5162ca-b466-4f87-aa46-217e1e376965).html)
- [Thèse OPHS, recherche tabou](https://thesis.eur.nl/pub/34358/vanHoek.pdf)
- [Itinéraires multi-jours, approximation](https://math.uwaterloo.ca/~cswamy/papers/trips-wsdmfnl.pdf)

---

## Annexe : écarts relevés dans la version précédente du document

Le document reçu le 2026-11-29 présentait comme « vérifiés » des éléments que `origin/main` contredit :

| Affirmation | Constat |
|---|---|
| `src/features/compas/v6/*`, `src/app/api/compas/generate/route.ts`, `nuiteeBookingProvider.ts` existent | [ABSENT DE MAIN] |
| Muse Spark via `/chat/completions` | Le modèle est servi via l'API **Responses** |
| Une « sanitisation » suffit pour le modèle *contributor* | `training: true`, `zdr: false` : aucune donnée personnelle ne doit y aller ; les CGU exigent en plus un accord écrit |
| Open-Meteo à 0 € | Gratuit en usage **non commercial** seulement |
| « Free tiers Supabase/Vercel » | Vercel a été supprimé (CLAUDE.md, LESSONS `CF-01`) |
| 3 nouvelles tables (état d'apprentissage, feedback, snapshots) | Elles doublonnent `user_performance_profiles`, `adventure_domain_events` et `adventure_plan_versions`, qui existent |
| « Zéro boucle d'apprentissage » | Kalman, conformal, backtesting, ombre et agrégats collectifs existent. Le problème réel est leur déclenchement (P0-2) et leur absence dans Compas |
| Modèle de courbatures cumulatif | Ignore l'effet de répétition, donc surestime la fatigue en fin de trek |
| Coefficients à 2 décimales (0,014 ; 0,55/0,45 ; τ = 18 h / 60 h…) présentés comme établis | Aucune source citée : ce sont des hypothèses à calibrer |
| ALNS comme solveur unique | Pour un corridor linéaire, une DP exacte est optimale, déterministe et explicable. La métaheuristique n'est utile que pour un voyage ouvert |
