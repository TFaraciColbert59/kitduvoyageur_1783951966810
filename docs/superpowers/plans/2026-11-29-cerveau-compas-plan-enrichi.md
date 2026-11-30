# Cerveau d'itinéraire Compas V6 — Plan enrichi (tout ce qu'il faut chercher)

> Date : 2026-11-29 · Auteur : BillyBoy · Statut : plan de recherche + conception, **zéro modification de code applicatif**
> Sources de cet enrichissement : `memory/` (STATE, USER_PROFILE, RESEARCH_LOG, LESSONS), session « Logique d'itinéraire et variables » (2026-11-29), spec `2026-11-28-compas-v6-copilot-design.md`, session « Trailer LKDV » (l'histoire produit), session « Optimisation performance » (`isNamedTrail`, `/x/[slug]`), `DECISIONS.md` (D-10 à D-13, D-24), et un scan du dépôt.
> Working directory : `/Users/fr168256/LKDV/repo` · Integrity mode : development

---

## 0. Ce que je veux vraiment (la vision, à ne jamais perdre)

1. **L'histoire de LKDV** : *une photo donne envie de partir, LKDV rend l'aventure possible (même sans argent), et ce qu'on vit inspire le voyage suivant.* Le générateur est le moteur central de cette boucle. Il doit pouvoir partir d'un **post, d'une story, d'un carnet, d'un club ou d'une sortie**, pas seulement d'un message tapé.
2. **Zéro blocage, zéro double saisie** : on déduit tout ce qui manque depuis le profil et on l'affiche (« Déduit pour toi »). Si une contrainte **critique** reste floue, on pose **une seule** question, au lieu de partir sur un repli faux (Paris ou Grenoble).
3. **Grand public ET aventuriers engagés** : un week-end famille, un city-trip, un road-trip, un trek itinérant, du bivouac en haute montagne, de l'alpinisme ou du cyclotourisme. Le ton, le rythme, les étapes et le sac s'adaptent au profil réel.
4. **Le LLM comprend et raconte, un solveur décide, des contrôles vérifient** (principe validé en session : LLM seul = 4,4 % de plans valides, LLM + solveur = 94 à 97 %).
5. **Notre avantage injuste** : le budget d'effort est calibré sur les **vraies sorties GPS** de l'utilisateur, sur l'**usure réelle de son matériel** et sur son **réseau** (abonnés et clubs qui prêtent ou louent). Ni Komoot ni AllTrails n'ont cette boucle.
6. **0 € d'exploitation**, offline-first montagne, Liquid Glass, sobriété (rien d'ajouté par automatisme).
7. **Honnêteté** : quand c'est impossible, on le dit franchement avec 2 alternatives. Score affiché : « Fidélité 87 % ».

---

## 1. Le constat qui change tout (trouvé en relisant le dépôt)

**Il n'y a pas « pas de cerveau » : il y en a au moins cinq, déconnectés, et Compas V6 n'en utilise aucun.**

| # | Cerveau existant | Où | Ce qu'il sait faire | Branché à Compas V6 ? |
|---|---|---|---|---|
| 1 | **Pipeline Compas V6** | `src/app/api/compas/generate/route.ts` (812 l.), `src/features/compas/v6/engine/*` | Le LLM écrit « jour N → lieu », puis on décore le plan (géocodage, météo, POI). km et D+ **en dur** (10/14/18 km, 380/620/920 m) | — |
| 2 | **Ancien autofill Compas** | `src/features/compas/server/autofillActions.ts` + `engine/trailRoute.ts` (`planTrailTrek`), `stageOrder.ts` (`untangleStages`), `acclimatisation.ts` (`checkSleepingProfile`), `legDistance.ts` (`estimatedLegKm`), `intent.ts` (`isNamedTrail`), `contextualKitEngine` | Suivi d'un vrai tracé OSM, remise en ordre anti-zigzag, acclimatation, distances par type d'étape | **Non** |
| 3 | **Adventure Intelligence (lots A1–A9, P1–P6)** | `src/features/adventure-intelligence/domain/*` (~12 500 l.), `/api/adventure/*`, tables `adventure_plans`, `adventure_plan_versions`, `adventure_plan_decisions`, `user_performance_profiles`, `performance_observations`, `route_predictions`, `segment_predictions`, `segment_collective_aggregates`, `segment_condition_buckets`, `terrain_reports`, `adventure_shadow_runs`, `adventure_engine_runs` | `performanceProfile` (**filtre de Kalman** plat/montée/descente), `conformalCalibration` (P10/P90), `multiDayTrek` (capacité, récupération nocturne, dérive), `fatigue` (effort-score-v1), `collectiveIntelligence` (difficulté par segment, médiane pondérée, MAD), `recalcTriggers` (250 m, pause 2 min, allure ±15 %, batterie 20 %), `reroute`, `offlinePack`, `shadowMode`, `backtesting`, `groupIntelligence`, `planGroupTrek`, `mapMatching`, `terrainLive`, `provenance`, `confidence`, `autonomy` | **Non** |
| 4 | **Hiking intelligence** | `src/features/hiking/{copilot/CopilotEngine, intelligence/HikerProfileEngine, TrailIntelligenceEngine, TrailRecommendationEngine, safety/SafetyEngine}` | Copilote terrain, profil randonneur, recommandations de sentiers, sécurité | **Non** |
| 5 | **Planning / Explorer** | `/api/planning/{stages,lodging,split,boundary,weather}`, `/api/explorer/v2/{route-plan,hazards,fires,airspace,terrain,sos,suggestions}`, `crates/lkdv-route-core` (A*, Minetti, Campbell, `gating`, `plan_routes`) | Découpage d'étapes, hébergement, dangers, routage biomécanique | Partiel (Rust reçoit les faux km) |

Les règles déjà actées dans `DECISIONS.md` s'appliquent à ce chantier : **D-12** (fermer la boucle d'apprentissage par une promotion déterministe), **D-13** (seuils collectifs ≥ 5 utilisateurs, confiance ≥ 0,5), **D-10/D-11** (`activity_catalog` + `logistics_scope`), **D-24** (kit partagé au groupe).

**Conséquence** : le chantier est d'abord un travail d'**unification** (un seul cerveau, anti-dette), puis seulement d'invention.

---

## R1. Audit complet de l'existant et cartographie — ce qu'il faut chercher

**Lire et cartographier (avec `chemin:ligne`) :**
- Les 5 cerveaux du tableau §1 : entrées, sorties, types, tests, et qui les appelle réellement (`grep` des imports, routes appelées par l'UI).
- `wiki/INDEX.md`, `wiki/DATA_FLOWS_AND_ENGINES.md`, `wiki/CAPABILITY_GRAPH.md`, `wiki/SURFACE_MAP.md`.
- Les moteurs Compas oubliés : `water.ts`, `fuel.ts`, `danger.ts`, `river.ts`, `rail.ts`, `carFree.ts`, `passage.ts`, `stays.ts`, `stayProposal.ts`, `crew.ts`, `team.ts`, `parcoursMix.ts`, `geoMassifs.ts`, `geoTrails.ts`, `geoSites.ts`, `sun.ts` (`daylightMinutes`), `riskBars.ts`, `verdictExplain.ts`, `decisionApply.ts`, `compas/offline/{snapshot,tilePlan}.ts`.
- Explorer v2 : `summaryAnalysisEngine.ts`, `computeExplorerReadiness`, `computeTrainingLoad` (CTL/ATL/TSB), `outingHandoff.ts`, connecteurs `strava`/`garmin`/`healthkit` (`src/features/connectors`, `/api/sensors/*`), `watches`, `workouts`.
- Kit Studio et matériel : `product_ownership` (`condition`, `maintenance_due_at`, `expiry_date`, `is_lent`, `listing_mode`), `/api/materiel/optimize`, `kit-simulation/feedback.ts`, `is_shared_with_group` (D-24), poids `NULL` inconnu (D-28).
- Social : `carnets`, `clubs`, `club_members`, `user_follows`, `hike_sessions` (+ participants, gear, photos), sorties de club (`ClubEventRouteProposal.tsx`), Pokédex (`/api/explorer/v2/pokedex/near`, `/api/clubs/[id]/pokedex`), `places` (scoring bayésien + floutage éthique des spots de bivouac).
- Sécurité terrain : `live-tracking` (`safetyContacts`, `watchAdapter`), `/api/explorer/v2/sos`, `terrain_reports` + confirmations.
- MoR : Nuitée Connect, RouteStack (D-04 à D-06, D-21, D-22), Viator (D-07, D-08), `/api/compas/offers`, `/api/compas/checkout`, `src/features/booking/server/checkoutService.ts`, `/go/[slug]` (affiliation).
- LLM actuels : chaîne **NVIDIA NIM → OpenRouter `:free`** (une quarantaine de fichiers dont `compas/server/sources.ts`, `/api/ai/chat-completion`, `HikeNarrativeService.ts`) à inventorier pour la bascule OpenCode Go.

**Mesurer en base (Supabase, lecture seule)** : `count(*)` et fraîcheur de `performance_observations`, `user_performance_profiles`, `hike_sessions`, `session_segment_passages`, `segment_collective_aggregates`, `terrain_reports`, `product_ownership`, `adventure_plans`, `trips`/`trip_steps`. C'est ce qui dira si le démarrage à froid est la norme ou l'exception.

**Livrable R1** : matrice « brique × état (vivant, mort, doublon) × appelants × décision (garder, porter dans le cerveau, supprimer) » + la liste priorisée des silos.

---

## R2. Architecture décisionnelle multi-jours — ce qu'il faut chercher et trancher

**Pipeline cible (déjà esquissé en session, à formaliser) :**
1. **Comprendre** → `TripSpec` typé : chaque variable est une *contrainte dure* ou une *préférence*, avec sa source (message, réglages, profil, défaut) et sa confiance.
2. **Choisir la forme** du voyage, chacune avec son générateur :

| Forme | Exemple | Méthode à valider |
|---|---|---|
| Ligne | GR20, TMB, haute route | DP sur les nuits le long du tracé OSM (`planTrailTrek`) |
| Boucle | tour du lac, tour du massif | Beam search / ILS sur un graphe de nuitées |
| Étoile | ski, escalade, alpi depuis une base | 1 base + sorties à la journée bornées par l'effort |
| Circuit multi-bases | 10 jours au Chili | 2 à 4 bases + ordre optimisé (`untangleStages`) |
| Ville | city-trip | Grille de POI |
| **À ajouter** : itinérance vélo / road-trip / mixte (train + rando) | Loire à vélo, Islande, Écosse sans voiture | Graphe multimodal (marche + rail + bus + ferry) |

3. **Graphe réel** : nœuds = lieux où l'on peut vraiment dormir (refuges, campings, bivouac **légal**, villages avec hébergement, gares) ; arêtes = trajets routés (km, D+, D−, SAC, saison, horaires).
4. **Résoudre** avec un budget par jour et par personne (le plus lent du groupe), sous plafonds durs.
5. **Contrôler, réparer (≤ 3 fois), raconter** ; sinon, franchise + 2 alternatives.

**Variables à modéliser (liste de contrôle, rien ne doit manquer) :**
- *Corps* : niveau, profil Kalman (`performanceProfile`), CTL/ATL/TSB, readiness, fatigue cumulée inter-jours (`multiDayTrek`), récupération selon la nuit (refuge, tente, altitude), acclimatation (+500 m/nuit au-dessus de 2 500–3 000 m, repos tous les 3–4 jours), DOMS excentriques (18–48 h), chaleur et froid.
- *Sac* : poids de base + eau + nourriture qui **diminue chaque jour** puis remonte au ravitaillement (correction Pandolf), usure et péremption, matériel manquant à emprunter, louer ou acheter.
- *Logistique* : points d'eau (`drinking_water`, sources, filtration), ravitaillement (commerces, refuges gardés), carburant réchaud (`fuel.ts`), hébergements et leurs **saisons d'ouverture et réservations**, accès en transport si sans voiture, retours, points d'échappatoire.
- *Terrain et dangers* : SAC/T-scale, glaciers, gués (`river.ts`), lumière du jour (`sun.ts`), météo jour par jour, bulletins avalanche, incendies, alertes officielles, espaces protégés (bivouac interdit ou réglementé), chasse, enneigement des cols.
- *Social et budget* : groupe (rythme du plus lent, kit partagé), clubs et sorties, budget max (et **mode « sans argent »** : bivouac, prêt entre abonnés, transport public), offres MoR réservables.
- *Plans de repli* : par jour, une variante courte, une échappatoire et un abri, calculés d'avance et embarqués offline.

**À chercher (recherche scientifique et ingénierie) :**
- *Orienteering Problem with Hotel Selection* (OPHS, Divsalar et al.) et *Tourist Trip Design Problem* : la formulation exacte de notre problème (multi-jours + choix des nuitées).
- Team OP with Time Windows (fenêtres d'ouverture des refuges, lumière du jour), ALNS / ILS / beam search, et les solveurs exécutables en **Rust/WASM** (programmation dynamique maison, ou un solveur CP/MIP léger compilable en WASM).
- Optimisation robuste ou stochastique face à la météo (scénarios), et horizon glissant (MPC) pour la replanification.
- Modèles d'effort : DIN 33466 / Club Alpin Suisse (déjà notés), Munter, Naismith-Langmuir, Tobler, **Pandolf + correction de Santee** (charge portée, descente), dépense calorique et besoins en eau par jour.
- Fatigue multi-jours : Banister appliqué au trek, récupération du glycogène, qualité du sommeil en altitude et en tente.
- Implémentations réelles déjà repérées : HutHop, TREK (GitHub). À compléter par d'autres dépôts éprouvés.

---

## R3. Boucles auto-apprenantes, adaptatives et temps réel — ce qu'il faut chercher

**3.1 Auto-apprentissage (une grosse partie existe déjà dans Adventure Intelligence, à brancher)**
- *Signaux implicites* : écart prévu/réel par segment (`performance_observations`), étapes modifiées, supprimées, inversées ou abandonnées dans `/compas`, temps passé, plans régénérés, offres cliquées ou réservées, matériel finalement emporté.
- *Signaux explicites* : RPE, notes de carnet, « trop dur / trop facile », signalements terrain, usure constatée au retour.
- *Démarrage à froid* : priors par population (activité × niveau × âge déclaré), puis **mise en commun partielle bayésienne** (modèle hiérarchique) qui bascule vers l'individuel au fil des sorties ; calibration conforme par case (`conformalCalibration` : `dataLevel × historyBucket × routeType`).
- *Préférences* : apprendre des modifications de plan par comparaisons par paires (Bradley-Terry) et choisir entre plans candidats par **bandit contextuel** (Thompson / LinUCB), évalué hors-ligne (off-policy, IPS) avant tout déploiement.
- *Usure du matériel* : modèle de survie (Weibull) par catégorie, alimenté par km, D+, nuits et météo réellement subis → nourrit Kit Studio et le sac.
- *Intelligence collective* : `collectiveIntelligence` + seuils D-13, promotion déterministe D-12, `shadowMode` + `backtesting` avant toute promotion.
- **À chercher** : hierarchical Bayes pour l'estimation de vitesse en rando, bandits contextuels pour la recommandation de voyage, apprentissage de préférences à partir d'éditions, détection de dérive, et ce que publient Strava Labs, Komoot et Outdooractive sur leurs ETA personnalisés.

**3.2 Adaptation multi-facteurs**
- Fonction de score unique et explicable : écart à l'effort visé + envies satisfaites + type de nuit respecté + coût − risques − incertitude, avec poids par profil (et poids appris).
- Déclencheurs avant départ : nouvelle prévision météo, alerte, refuge complet, membre qui rejoint ou quitte le groupe, matériel signalé usé, fatigue (TSB) qui chute dans les jours qui précèdent.

**3.3 Temps réel sur le terrain**
- Base existante : `recalcTriggers` (250 m, pause 2 min, allure ±15 %, hors-trace, batterie ≤ 20 %, anti-rebond 60 s), `reroute`, `mapMatching`, `terrainLive`, `offlinePack`, `cockpitLive`, `live-tracking`.
- À spécifier : budget de latence (< 100 ms local en WASM), **point de non-retour** (heure limite pour faire demi-tour avant la nuit), ETA conforme P10/P90 vers le prochain abri, replanification du lendemain chaque soir (le « briefing du soir »), synchronisation sans conflit au retour réseau (`syncMerge`).
- **À chercher** : map-matching HMM (Newson & Krumm), exécution Rust/WASM dans Capacitor iOS/Android (mémoire, batterie), stockage offline (Dexie déjà utilisé), stratégies de mise en cache des tuiles DEM et des graphes de nuitées par massif.

---

## R4. Cœur déterministe 0 € + copilote IA OpenCode Go — ce qu'il faut chercher

**Cœur 0 €** : Rust/WASM (`lkdv-route-core`), PostGIS, moteurs TS purs, open-data. Aucune inférence payante pour router, résoudre ou apprendre.

**Sources open-data à vérifier (manquantes dans le dépôt aujourd'hui) :**
- **Transport public sans voiture** : Transitous / GTFS (aucune trace dans le dépôt) : indispensable pour l'accès aux départs et aux retours.
- **Refuges** : refuges.info (API ouverte), OSM `tourism=alpine_hut|wilderness_hut|camp_site`, saisons et gardiennage.
- **Conditions d'itinéraires** : Camptocamp (API, sorties récentes, licence à vérifier).
- **Bivouac légal** : réglementations des parcs nationaux et réserves (WDPA / données nationales) ; c'est un trou majeur pour un générateur bivouac.
- **Neige et avalanche** : bulletins EAWS / Météo-France (BRA), enneigement satellite (Copernicus).
- **Eau** : `amenity=drinking_water`, `natural=spring`, fiabilité saisonnière.
- Déjà en place à réutiliser : Waymarked Trails, Overpass, Open-Meteo, MET Norway, AWS Terrarium, MeteoAlarm, NWS, Frankfurter, OurAirports, BRouter, OSRM, Valhalla.

**Copilote IA via OpenCode Go (à vérifier, rien n'existe encore dans le dépôt : 0 occurrence de `OPENCODE`) :**
- Vérifier sur la doc officielle : modèles réellement proposés, existence et nom exact de `muse spark 1.3` ou du modèle équivalent le moins cher, prix, quotas, latence, format d'API (compatible OpenAI ?), appel d'outils et sortie JSON stricte, compatibilité Cloudflare Workers, conditions de traitement des données (Art. 9 RGPD).
- Rôles du copilote, et seulement ceux-là : extraire le `TripSpec` depuis le texte libre, proposer un réservoir de candidats pour les circuits culturels (jamais l'ordre, méthode ItiNera), raconter le plan **figé** (titres, notes, briefing), répondre aux « pourquoi ? », personnalité de copilote distincte.
- Configuration exclusivement par la variable d'environnement `OPENCODE_GO_API_KEY`. Si elle est absente : extraction par règles (`engine/intent*.ts` multilingue) et textes par gabarits ; le plan reste identique.
- Décider du sort de la chaîne NVIDIA NIM → OpenRouter : bascule de Compas seul ou de tous les appelants, et ordre de repli.
- Garde-fous : jamais de position exacte (arrondi 0,01°), jamais de nationalité, jamais de donnée santé sans opt-in ; **aucune clé ni secret écrit nulle part** dans les livrables, uniquement des noms de variables.

---

## R5. Documentation et plan par phases — ce qu'il faut produire

- Architecture de bout en bout (schémas), contrats d'interface entre modules (`TripSpec`, `NightGraph`, `DayPlan`, `PlanCandidate`, `PlanVerdict`, `Observation`, `ReplanTrigger`), schémas de données (tables existantes réutilisées et tables **proposées**, marquées comme telles, avec RLS).
- Cas limites : destination ambiguë ou inconnue, sentier nommé non suivi sur OSM (`isNamedTrail`), refuges fermés, groupe hétérogène, enfant ou chien, sans voiture, budget nul, hiver, altitude extrême, pays sans données OSM, hors-ligne total, clé IA absente.
- Feuille de route (ordre déjà proposé en session, complété) :
  1. **Mesurer d'abord** : `TripSpec` + contrôles exécutables + banc de 30 demandes de référence.
  2. **Unifier** : un seul cerveau, on porte les briques d'`autofillActions` et d'Adventure Intelligence dans la V6, on supprime le reste dans le même commit (règle anti-dette).
  3. **Vrai modèle d'effort** branché sur le profil Kalman, à la place des constantes.
  4. **Aiguillage par forme + solveur Ligne**, puis Boucle, Étoile, Circuit, multimodal.
  5. **Réparation + calibrage GPS + boucle d'apprentissage** (shadow mode avant promotion).
  6. **Temps réel terrain** (cockpit, point de non-retour, briefing du soir, offline).
  7. **Copilote OpenCode Go** (extraction + narration), repli propre.

---

## R6 (nouveau). Validation : golden routes et juge indépendant

**Scénarios de référence à construire (au moins un par case) :**
- *Ligne* : GR20 en 12 jours, Tour du Mont-Blanc en 10 jours, une section du GR10, Haute Route Chamonix–Zermatt, Kungsleden.
- *Boucle* : tour du Queyras, W de Torres del Paine, bivouac de 2 nuits dans le Vercors.
- *Étoile* : semaine d'escalade à Céüse, ski de rando depuis une base.
- *Circuit* : 10 jours au Chili, road-trip Islande, Écosse sans voiture (train + rando).
- *Ville et grand public* : Lisbonne en 3 jours, week-end famille avec enfants de 6 et 9 ans.
- *Pièges* : « 3 jours au soleil pas trop loin », « bivouac sans argent », Annapurna (acclimatation), raquettes en hiver, groupe débutant + confirmé, destination inexistante, clé IA absente, mode avion.

**Grille du juge (indépendant du générateur, à la TravelPlanner) :** taux de livraison, respect des contraintes dures, bon sens (effort par jour à ±20 % de la cible, nuit réelle à moins de X km, acclimatation, accès, alerte rouge), fidélité à la demande, honnêteté (aucune invention), explicabilité, coût IA par plan, latence. Les 500 scénarios actuels ne mesurent que la compréhension de la demande : ils restent, mais ne suffisent plus.

---

## 7. Mes idées à réintégrer (oubliées en route)

- **Partir d'une inspiration** : bouton « Je veux vivre ça » sur un post, une story, un carnet ou une sortie de club, qui pré-remplit le `TripSpec`.
- **Boucle complète** : voyage vécu → carnet pré-rempli par la télémétrie (`outingHandoff`) → nouveau post → inspire le voyage suivant ; le carnet sert aussi de retour d'expérience au cerveau.
- **Mode « même sans argent »** : bivouac légal, prêt de matériel entre abonnés et clubs, transport public, coût affiché à 0 € quand c'est possible.
- **Le groupe qui dit oui** : invitation, rythme du plus lent, répartition du kit partagé (D-24), chacun voit son propre sac.
- **Le sac qui arrive** : matériel manquant → prêt d'un abonné, location, ou boutique (`/go/[slug]`, `ProductGlassCard`).
- **Envies nature** : le Pokédex comme envie (« voir des bouquetins », « edelweiss ») qui oriente le choix des zones.
- **Spots de bivouac communautaires** : `places` (scoring bayésien + floutage éthique) comme nœuds de nuitée.
- **Sécurité** : partage de suivi live aux contacts, SOS, signalements terrain qui replanifient le groupe.
- **Progression / XP** : le générateur peut proposer un voyage-défi calé sur la progression de l'utilisateur, seulement si c'est utile.

---

## 8. Ce que je n'ai pas pu consulter

- **Documents Drive** : aucun connecteur Google Drive n'est disponible dans cette session. À fournir (export ou accès) pour compléter ce plan.
- L'ancien dossier `~/Projets/LKDV` n'existe plus sur la machine : seules les traces de sessions ont pu être relues.

---

## Acceptance Criteria (inchangés, complétés)

**Ancrage dépôt et traçabilité**
- Chaque fichier, module, table, RPC, crate ou capacité cité est vérifié comme existant, ou marqué « proposition nouvelle ».
- Toutes les sources (Compas V6, Explorer v2 télémétrie/physiologie, Kit Studio usure/maintenance, Clubs/Social/Carnets, `crates/lkdv-route-core`, Nuitée Connect/RouteStack/Viator, Supabase Postgres + PostGIS) **ainsi qu'Adventure Intelligence, Hiking intelligence, `/api/planning` et l'ancien `autofillActions`** apparaissent dans la matrice d'entrée, de contrainte ou de rétroaction, avec une décision (garder, porter, supprimer).

**Profondeur technique et domaine multi-jours**
- Boucles décrites avec algorithmes, équations et flux concrets (démarrage à froid, mise à jour en ligne, signaux implicites et explicites, latence, déclencheurs, hors-ligne).
- Multi-jours couvert : enchaînement des journées, fatigue cumulée et récupération, bivouac légal et hébergement, ravitaillement en eau et nourriture, poids du sac qui évolue, matériel, aléas, plans de repli.

**Budget, IA OpenCode Go et sécurité**
- Cœur 0 € ; copilote OpenCode Go isolé (`OPENCODE_GO_API_KEY`, modèle ultra-économique vérifié sur la doc officielle) avec repli gracieux.
- Aucune clé API ni secret écrit dans les livrables.

**Validation et intégrité**
- Golden routes (§R6) + grille de juge indépendant, construits depuis le dépôt.
- Aucun code applicatif de `/Users/fr168256/LKDV/repo` modifié.
