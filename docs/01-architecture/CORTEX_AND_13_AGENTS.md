# 01B — Encyclopédie Technique : `LKDV Cortex` & Les 13 Agents Auto-Distillants

> **Référence architecturale canonique** du système nerveux de **Le Kit du Voyageur (LKDV)**.  
> Complète [01 — Architecture Globale](ARCHITECTURE.md) et la spécification maîtresse [2026-12-02-lkdv-cortex-13-agents-design.md](../superpowers/specs/2026-12-02-lkdv-cortex-13-agents-design.md).

---

## 1. Philosophie Centrale : Les 4 Organes d'un Agent LKDV

Dans LKDV, un « Cerveau » n'est ni un simple script de règles figées, ni un prompt LLM lent. Chaque Agent est un **module autonome isomorphe** (exécutable sur Cloudflare Workers comme hors-ligne sur iPhone/Android) composé de **4 organes** :

1. **Capteurs & Maillage d'APIs (`sense`)** : lit le **Jumeau Numérique (`ExplorerTwinV1`, `< 8 Ko`)** du membre et les **Cellules Géographiques Mutualisées (`cortex_geo_cells_cache`)** alimentées par nos APIs mondiales à `0 €` et les retours citoyens (`k >= 5` membres).
2. **Solveur Scientifique Exact (`solve`, `< 5 ms`, offline, `0 €`)** : exécute les équations universitaires validées (physique, géométrie PostGIS/WASM, physiologie, thermique, finance) sur le **Tableau Noir (`CortexBlackboard`)** et pose des faits chiffrés ou des vetos durs.
3. **Apprentissage Mathématique en Ligne (`learn`, `< 1 ms`, `0 €`)** : ajuste ses paramètres (filtres de Kalman, bandits LinUCB, comparaisons Bradley-Terry, survie Weibull, crédibilité Bêta-Binomiale) à chaque sortie GPS, vote, achat ou clic **`[ Appliquer ] / [ Ignorer ]`**.
4. **Distillateur Cognitif (`distill`, `Muse Spark 1.3` / `GLM 5.3 ZDR`)** : intervient uniquement sur les cas flous ou qualitatifs inédits, et **compile sa réponse en capsule `Système 0`** réutilisable gratuitement en `0 ms` par tous les membres suivants.

---

## 2. Les 13 Agents en Détail (Données, Équations, APIs, Capsules & Purge Anti-Dette)

### Agent 01 — Géographe, Traces & Multimodal (`01-geographer-traces`)
- **Rôle** : Autorité unique de routage, découpage d'étapes, continuité spatiale et géométrie sur les 11 cartes de l'app (`/explorer`, Compas, `/hub`, `/clubs/[id]`, `/carnets/[id]`, `/sorties/[id]`).
- **Données LKDV lues** : `geo_trails`, `hiking_routes`, `compas_search_routes`, `compas_route_stages`, `hike_sessions`, `segments`, `segment_collective_aggregates`.
- **APIs externes** : OpenStreetMap / Overpass, Waymarked Trails (`hiking`, `cycling`, `mtb`, `slopes`), AWS Terrarium DEM + IGN RGE ALTI (France 1–5 m), Valhalla / BRouter / OSRM, **Transitous (GTFS train/bus sans voiture)**, **OpenAIP** (espace aérien vol libre/drone), **OpenSeaMap** & grades d'eau vive OSM.
- **Équations & Algorithmes** :
  - Graphe client Rust/WASM `crates/lkdv-route-core` (A* multi-objectifs jusqu'à `120k` nœuds / `400k` arêtes, 3 profils : *Équilibré*, *Abrité/Sûr*, *Doux*) ;
  - Programmation dynamique sur sentiers nommés (`GR20`, `TMB`, `GR10`, `Kungsleden`, `Laugavegur`) + `untangleStages` anti-zigzag ;
  - Solveur multi-jours **TDTOPTW-FR + ALNS** (*Adaptive Large Neighborhood Search* avec opérateurs destroy/repair `< 250 ms`) ;
  - Map-matching par chaîne de Markov cachée (**HMM**, Newson & Krumm) pour projeter proprement les fixes GPS bruités en gorge/forêt.
- **Capsules `Système 0` compilées** : squelettes de corridors multi-modes validés par saison, temps de correspondance réels gare→sentier, variantes d'échappatoires pré-calculées.
- **Propositions 1-Tap types** : *« Arrivée train décalée de 40 min : raccourcir J1 par le sentier balcon (-3,2 km, arrivée 35 min avant la nuit) ? »*
- **Anciens fichiers supprimés à l'intégration** : `src/features/compas/engine/trailRoute.ts`, `src/features/compas/engine/rail.ts`, `src/features/explorer-v2/routing/tsFallbackEngine.ts`, `src/features/navigation/rerouteEngine.ts`, `src/features/trips/engine/segmentEngine.ts`.

---

### Agent 02 — Météo, Atmosphère & Risques Naturels (`02-weather-hazards`)
- **Rôle** : Prévisionniste micro-climatique horaire par altitude et détecteur d'aléas naturels pour Compas, Explorer, Hub, Sorties Club et préparation du sac.
- **Données LKDV lues** : traces/étapes datées, altitudes DEM des cols/sommets/camps, `alerts`, `terrain_reports`.
- **APIs externes** : **Open-Meteo** (fusion AROME / ECMWF IFS / DWD ICON / NOAA GFS + qualité de l'air CAMS + houle marine), **GloFAS** (`flood-api.open-meteo.com`) + **Vigicrues** (crues), **RainViewer** (radar précipitations live), **Blitzortung** (impacts foudre), **NASA FIRMS & EONET** (feux satellites MODIS/VIIRS), **BERA Météo-France / EAWS** (avalanches), **MeteoAlarm / NWS / GDACS**, **NASA VIIRS Black Marble** (pollution lumineuse Bortle) + indice planétaire `Kp` (aurores boréales), calculs solaires **NOAA 100 % offline**.
- **Équations & Algorithmes** :
  - Gradient thermique altitudinal dynamique (`-6,5 °C / 1 000 m` standard modulé par humidité/inversion) + accélération Venturi du vent sur crête (`computeEffectiveRidgeWind`) ;
  - Indice de refroidissement éolien (*Windchill*) et stress thermique humide (*WBGT* simplifié `computeThermalStress`) ;
  - Détection déterministe des pentes `> 30°` depuis les tuiles normales/Terrarium DEM croisée au niveau de risque avalanche BERA.
- **Capsules `Système 0` compilées** : profils climatiques saisonniers par massif/pays (fenêtres optimales, vents dominants locaux type Mistral/Foehn, probabilités d'orages thermiques d'après-midi).
- **Propositions 1-Tap types** : *« Rafales à 75 km/h prévues samedi dès 13h sur la crête du Club : avancer le départ à 7h30 ou basculer sur la boucle forestière sous le col ? »*
- **Anciens fichiers supprimés à l'intégration** : duplication météo dans `/api/planning/weather` et `adventure-prep` ; migration propre de `explorer-v2/adaptive/environment.ts` vers `src/brains/agents/02-weather-hazards/`.

---

### Agent 03 — Découverte, Activités & Biodiversité Pokédex (`03-discovery-pokedex`)
- **Rôle** : Dénicheur unique d'activités, de spots hors-sentiers battus et de faune/flore sur **toute l'app** (remplissage des journées Compas, suggestions Explorer autour de soi, cartes Pays, inspirations Club et Fil).
- **Données LKDV lues** : `discovery_activities` (Wiki × Reddit), `pokedex_observations` / `pokedex_discoveries`, `places`, `community_posts`, `post_saves`, état LinUCB du membre.
- **APIs externes** :
  - *Biodiversité* : **iNaturalist API v1** (espèces locales en français + phénologie), **GBIF** (2,5 Mds d'occurrences + tuiles densité), **Xeno-canto** (chants d'oiseaux/faune), **IUCN / Wikidata SPARQL** ;
  - *Culture & Plein air gratuit (`0 €`)* : **DATAtourisme** (France entière), **OpenTripMap** (10M+ POIs monde), **Ticketmaster Discovery API**, **Recreation.gov / NPS** (USA), POIs spécialisés PostGIS/OSM (grottes, cascades, via ferrata, sources chaudes) ;
  - *Activités réservables & sensations* : **Viator Partner API** (déjà câblé), **Travelpayouts** (Tiqets, GetYourGuide, Klook, BikesBooking), **Awin** (**Manawa** : parapente, kayak, canyoning, spéléo, plongée ; Sport Découverte ; SamBoat ; Eatwith), **Civitatis**, **Funbooker**, **Wecandoo**.
- **Équations & Algorithmes** :
  - Bandit contextuel **LinUCB** ($\mathbf{x} \in \mathbb{R}^{16}$) + mise à jour par paires **Bradley-Terry** lors des choix utilisateur ;
  - Probabilité d'observation d'espèce $P(\text{espèce} \mid \text{cellule}, \text{mois}, \text{heure}, \text{météo})$ calculée sur les histogrammes mensuels iNaturalist/GBIF ;
  - Pénalité de redondance intra-voyage (*Determinantal / MMR diversity*) pour ne jamais proposer 4 musées ou 4 belvédères identiques d'affilée.
- **Capsules `Système 0` compilées** : sélections « pépites locales vérifiées + plan pluie + astuce 0 € + espèces phares du mois » par cellule géographique.
- **Propositions 1-Tap types** : *« Ciel Bortle 2 dégagé et pic d'activité du brame ce soir à 2,1 km de ton bivouac : ajouter le poste d'écoute crépusculaire à 19h15 ? »*
- **Anciens fichiers supprimés à l'intégration** : `src/features/pays/recommendations/recommendationEngine.ts`, `src/features/compas/v6/engine/recommendationsEngine.ts`, `src/features/compas/v6/brain/corridorEnrichmentEngine.ts`.

---

### Agent 04 — Budget, Économie Réelle & Réservations (`04-budget-bookings`)
- **Rôle** : Économe de haute précision calculant le vrai coût porte-à-porte et orchestrant les devis réservables dans Compas, Hub, Sorties Club et Panier.
- **Données LKDV lues** : `trips`, `trip_expenses` (vraies dépenses constatées), `bookings`, `cart_lines`, `user_gear` (ce que le membre possède déjà), `materiel_loans` (prêts disponibles dans son réseau/clubs).
- **APIs externes** : **Nuitée Connect / LiteAPI** (hôtels MoR), **RouteStack** (vols/voitures, auth HMAC `D-04`/`D-21`), **Viator / affiliés** (`D-07`/`D-08`), **Frankfurter** (taux de change BCE gratuits), **Radical Storage / Bounce** (consignes bagages J1/J_fin).
- **Équations & Algorithmes** :
  - Coût complet journalier $C_d = C_{\text{transit},d} + C_{\text{stay},d} + C_{\text{food},d}(\text{pays}, \text{mode}) + C_{\text{activities},d} + C_{\text{gear\_delta},d}$ ;
  - Solveur de ré-allocation sous plafond dur ($\sum C_d \le B_{\max}$) générant les 3 paliers cohérents (`0 € Bivouac & Autonomie` / `Calibré` / `Pépite Confort`) ;
  - Arbitrage économique matériel : `Coût Prêt Club/Ami (0 €)` $<$ `Location courte durée` $<$ `Achat amorti sur N sorties prévues`.
- **Capsules `Système 0` compilées** : matrices de coûts réels terrain par pays × saison (prix réel ravitaillement supermarché vs refuge vs resto local, péages/vignettes routières, forfaits train régionaux) auto-corrigées par les `trip_expenses` des membres.
- **Propositions 1-Tap types** : *« Le train direct de vendredi a pris +48 € : partir jeudi 19h10 avec nuit en auberge partenaire économise 31 € au total et te fait gagner 3h sur le sentier J1. »*
- **Anciens fichiers supprimés à l'intégration** : `src/features/trips/engine/budgetEngine.ts`, `src/features/hub/mobile/budgetEngine.ts`, `src/features/compas/v6/brain/bookingAutoSelector.ts`.

---

### Agent 05 — Réglementation, Bivouac Légal, Eau & Formalités (`05-regulations-bivouac-water`)
- **Rôle** : Juriste et logisticien terrain garantissant zéro amende en parc naturel, zéro panne sèche d'eau et zéro blocage douane/embarquement.
- **Données LKDV lues** : `map_refuges`, `places` (bivouacs communautaires), `user_documents`, attributs `cabinAllowed` de `LKDV_GEAR_TAXONOMY`.
- **APIs & Données** : Polygones **WDPA / Parcs Nationaux & Réserves** (règles FR Cœur de Parc 19h–9h ou interdiction stricte, Suisse districts francs, *Allemansrätten* SE/NO/FI, Écosse *Right to Roam*, USA *Backcountry Permits*), API **`refuges.info`** (places, gardiennage, dates d'ouverture, poêle/couvertures), points d'eau OSM (`drinking_water`, `spring`) pondérés par saisonnalité.
- **Équations & Algorithmes** :
  - Invariant hydrique : pour tout segment entre deux points d'eau fiables $(w_i, w_{i+1})$, vérifie $\text{VolumeRequis}(w_i \to w_{i+1}, T, D^+) \le \text{CapacitéEmportSac}$, sinon impose ravitaillement ou capacité supplémentaire ;
  - Vérificateur de bagage cabine avion : croise le mode `flight` avec `LKDV_GEAR_TAXONOMY.cabinAllowed` (cartouches gaz interdites en soute/cabine → génère un point d'achat gaz à l'arrivée ; bâtons/couteau/piquets → alerte bagage soute).
- **Capsules `Système 0` compilées** : fiches réglementaires vérifiées par parc/pays + formalités (visa, passeport validité 6 mois, vaccins, type de prise/voltage).
- **Anciens fichiers supprimés à l'intégration** : `src/features/compas/v6/engine/bivouacRegulations.ts`, `src/features/explorer-v2/redesign/proximityResupplyEngine.ts`, `src/features/hub/mobile/docsEngine.ts`.

---

### Agent 06 — Corps, Biomécanique & Capteurs des 48 Sports (`06-body-biomechanics`)
- **Rôle** : Physiologiste personnel calibrant l'effort, l'ETA, la récupération et l'entraînement sur les **48 disciplines** d'Explorer v2, Compas, Hub et Sorties de groupe.
- **Données LKDV lues** : `user_performance_profiles`, `performance_observations`, `hike_sessions`, `strength_logs`, `user_wellness_snapshots`, `adventure_data_consents`.
- **Capteurs & Connecteurs** : GPS natif L1+L5 + altimètre barométrique, **CoreBluetooth / Web BLE** (FC `0x180D`, puissance vélo `0x1818`, cadence `0x1816`, foulée `0x1814`), **Apple HealthKit**, **Android Health Connect**, **Garmin / Coros / Suunto**, imports `.FIT`/`.GPX`/`.TCX` *(données Strava strictement confinées hors IA/collectif)*.
- **Équations Universitaires** :
  - Coût énergétique en pente **Minetti (2002)**, rendement surface **Looney (2019) / Weyand (2021)**, pénalité de charge portée et hypoxie **Vecchiato MOVE (2026)** dans `lkdv-route-core` ;
  - Charge canonique **Foster sRPE / Banister TRIMP** (`CTL` 42j, `ATL` 7j, `TSB`, `EWMA ACWR`) ;
  - **Modèle de fatigue multi-jours à double compartiment** : compartiment métabolique rapide ($\tau_{\text{met}} = 18\text{ h}$) + compartiment musculaire excentrique retardé **DOMS** ($\tau_{\text{ecc}} = 60\text{ h}$, pic à 24–48h après fort $D^-$ sac chargé), modulé par la qualité de nuit $\rho_d \in [0.55, 1.0]$ ;
  - Calibration personnelle **Kalman 1D** séparée montée ($\hat{\theta}_{\text{up}}$), descente ($\hat{\theta}_{\text{down}}$) et sensibilité au sac ($\hat{\theta}_{\text{pack}}$) + calibration conforme des intervalles d'ETA **P10/P90** ;
  - Règle d'acclimatation **UIAA / WMS** (`+500 m/nuit` max au-dessus de `3 000 m`) + règle de cordée sur le **maillon contraignant** ($\min_u C_u$) ;
  - `MultiSourceSessionDeduplicator` à 3 niveaux (fusionne FC/puissance montre + photos/kit/repères iPhone sans double comptage XP/CTL).
- **Capsules `Système 0` compilées** : priors populationnels par discipline × morphologie/niveau pour le démarrage à froid (Jour 1) et protocoles de récupération `0–48 h`.
- **Anciens fichiers supprimés à l'intégration** : `src/features/hiking/intelligence/HikerProfileEngine.ts`, `src/features/compas/v6/brain/coupledFatigue.ts`, doublons de `adventure-intelligence/domain/fatigue.ts`.

---

### Agent 07 — Matériel, Kit Studio 3D & Cycle de Vie (`07-gear-kit-lifecycle`)
- **Rôle** : Maître d'équipement assemblant le sac exact au gramme, prédisant la casse/usure et connectant inventaire perso, prêt de club et Boutique LKDV.
- **Données LKDV lues** : **`LKDV_GEAR_TAXONOMY`** (source unique des 200 types canoniques), `user_gear` / `product_ownership`, `materiel_kits`, `materiel_kit_items`, `materiel_kit_history`, `kit_field_reports`, `materiel_loans`, `shop_products`.
- **Équations & Algorithmes** :
  - Système thermique multicouches (3 à 6 couches corps + extrémités) vérifiant l'adéquation $T_{\text{comfort}}(\text{duvet}) \le T_{\text{min\_nuit}}(\text{altitude}) - 3\,^\circ\text{C}$ ;
  - Masse dynamique du sac jour par jour : $W_d^{\text{pack}} = W_{\text{base}} + W_{\text{eau}}(d) + 0.65\text{ kg} \times \text{jours\_avant\_ravito}(d)$ réinjectée dans l'Agent 06 ;
  - **Modèle de survie de Weibull** par catégorie d'objet : probabilité de défaillance $F(x) = 1 - \exp(-(x / \eta_k)^{\beta_k})$ où $x$ combine km parcourus, $D^-$ encaissé (semelles/bâtons), heures UV/pluie (tentes/hardshells) et nuits ;
  - Répartition optimale du matériel collectif en groupe (`is_shared_with_group`, `D-24` : tente, réchaud, popote, pharmacie, filtre) équitablement ventilée selon la capacité physique de chaque membre !
- **Capsules `Système 0` compilées** : listes types `ultralight` / `équilibré` / `sécurité hiver` indexées sur les IDs canoniques `LKDV_GEAR_TAXONOMY` par biome × météo × activité.
- **Propositions 1-Tap types** : *« Tes chaussures trail approchent 740 km (semelle usée à 88 %) avant les pierriers du GR20 : basculer sur ta 2e paire ou voir le modèle équivalent ? »*
- **Anciens fichiers supprimés à l'intégration** : **les deux** `shakedownEngine.ts` (`src/features/materiel/domain/shakedownEngine.ts` et `src/features/gear/services/shakedownEngine.ts`), `src/features/trips/engine/contextualKitEngine.ts`, `src/features/trips/engine/kitCompletenessEngine.ts`, `src/features/hub/mobile/gearEngine.ts`.

---

### Agent 08 — Sécurité Terrain, Waze Outdoor & SOS (`08-safety-sos-live`)
- **Rôle** : Ange gardien temps réel en sortie GPS, sortie Club et itinérance hors-réseau.
- **Données LKDV lues** : fix GPS/baro/batterie live, `live_tracking_sessions` (Beacon), `terrain_reports`, `sos_alerts`, corridor offline 3 km.
- **Équations & Mécanismes** :
  - **Point de Non-Retour dynamique** : calcule à chaque minute si $\text{ETA}_{\text{retour\_ou\_abri}} > t_{\text{sunset}} - 30\text{ min}$ ou fenêtre d'orage ;
  - Détecteur d'anomalies cinématiques : oubli d'arrêt en voiture (`> 35 km/h` pendant `45 s` sur sport pédestre → proposition de découpe `Crop 1-tap`), hors-trace `> 50 m`, immobilité anormale hors pause déclarée ;
  - **Mode Survie `< 15 %` batterie** (cadence GPS réduite, déchargement couches non vitales, ping dernier point Beacon) + **Fiche SOS 112 / SMS 114 satellite 100 % offline** (coordonnées DD, DMS, UTM/MGRS, altitude, batterie).
- **Anciens fichiers supprimés à l'intégration** : `src/features/hiking/safety/SafetyEngine.ts`, `src/features/hiking/engine/HikeAlertEngine.ts`, `src/features/hub/mobile/safetyEngine.ts`.

---

### Agent 09 — Pertinence Sociale, Fil, Reels & Matching Clubs (`09-social-feed-matching`)
- **Rôle** : Moteur de découverte humaine et d'inspiration saine sur `/communaute`, `/communaute/reels`, Stories, `/clubs/[id]` et suggestions de cordée.
- **Données LKDV lues** : `ExplorerTwinV1`, `community_posts`, `stories`, `carnets`, `clubs`, `club_events`, `user_follows`, `discovery_activities`.
- **Équations & Algorithmes** :
  - Score de pertinence non-toxique (zéro prime à la polémique) :
    $$\text{Score}(p \mid u) = w_1 \text{Sim}_{\text{ADN}}(p, u) + w_2 \text{Prox}_{\text{géo/projet}}(p, u) + w_3 \text{QualitéTerrain}(p) + w_4 \text{Fraîcheur}(p) - w_5 \text{DéjàVu}$$
    (si $u$ prépare l'Islande ou le Vercors, les carnets, bivouacs et kits réels de cette zone remontent naturellement !) ;
  - **Matching de Cordée & Clubs** : associe des membres dont l'allure Kalman ($\pm 15\%$), l'objectif et le calendrier concordent, et fusionne les 3 anciens moteurs de groupe en un seul.
- **Anciens fichiers supprimés à l'intégration** : `src/features/compas/v6/engine/groupEngine.ts`, `src/features/hub/mobile/groupeEngine.ts`, `src/features/hub/mobile/teamEngine.ts`.

---

### Agent 10 — Storytelling, Carnets & Médias (`10-storytelling-carnets-media`)
- **Rôle** : Éliminer la page blanche après l'effort en pré-assemblant un brouillon vivant de Carnet, Post ou Story directement dans les drawers `*FormV2` sur place.
- **Données LKDV lues** : payload `outingHandoff.ts`, timestamps/coordonnées photos (avant `stripImageMetadata`), sommets/cols franchis, météo vécue, observations Pokédex de la sortie.
- **Équations & Algorithmes** :
  - Alignement temporel trace GPS ↔ horodatage photos + sélection de diversité visuelle/spatiale des moments clés (départ, col culminant, lac/refuge, espèce rare) ;
  - Extraction en retour des **signaux implicites des carnets écrits** (remplaçant les regex fragiles de `travelerDnaEngine.ts`) pour enrichir le `ExplorerTwinV1` et les capsules locales.
- **Anciens fichiers supprimés à l'intégration** : `src/features/trips/engine/carnetConversionEngine.ts`, `src/features/hub/mobile/journalEngine.ts`, anciens helpers narratifs dispersés.

---

### Agent 11 — Confiance, Modération, Anti-Triche & Vie Privée (`11-trust-moderation-privacy`)
- **Rôle** : Gardien de l'intégrité des classements, de la qualité des données collaboratives et du respect absolu de la vie privée.
- **Mécanismes & Équations** :
  - Validation biomécanique par discipline sur les segments (`antiCheatEngine` : VAM humaine max, accélération véhicule, cohérence FC/vitesse, ventilation par `leg` en multisport) ;
  - Pondération de confiance bayésienne des contributeurs Wiki×Reddit (`consensusEngine`) et `terrain_reports` ;
  - **Verrou de sortie obligatoire du Tableau Noir** : applique `epzEngine` (zones privées domicile/travail), impose le floutage `>= 250 m` des spots de bivouac fragiles, vérifie `k >= 5` utilisateurs sur tout agrégat collectif, bloque `strava_tainted` vers l'IA et vérifie `adventure_data_consents` (RGPD Art. 9).

---

### Agent 12 — Progression, Défis XP & Boutique Contextuelle (`12-progression-xp-shop`)
- **Rôle** : Maintenir la motivation long terme sans artifice gamifié creux, et relier un vrai besoin matériel détecté au bon produit `ProductGlassCard`.
- **Mécanismes & Équations** :
  - Calibration des défis personnels dans la *Zone de Flow* (`1.08×` à `1.18×` la capacité habituelle du membre sur 28 jours, jamais un objectif irréaliste ni dérisoire) en respectant `docs/progression/2.0/rules-registry.json` ;
  - Attribution XP idempotente multi-sources ;
  - Recommandation Boutique **uniquement sur besoin prouvé** (manque vital détecté par l'Agent 07 ou usure Weibull `> 85 %` quand aucun prêt de club n'est disponible).

---

### Agent 13 — Back-Office, Catalogue & Tour de Contrôle `/admin` (`13-admin-ops`)
- **Rôle** : Copilote opérationnel du fondateur dans `/admin` (scopé `.lkdv-admin-root`).
- **Capacités** :
  - Extension de `prefillEngine.ts` : génération/vérification 1-clic de fiches produits (mappées sur `LKDV_GEAR_TAXONOMY`), kits types et guides des 195 pays via `Muse Spark 1.3` (`dataClass: 'public'`) ;
  - **Tour de Contrôle du Cortex** : affiche en direct le taux d'autonomie Marche 0/1 (`%` de requêtes résolues à `0` token), les économies d'APIs réalisées, la précision MAE d'ETA par sport, les capsules promues `gold_offline` et les capsules purgées par le terrain.

---

## 3. Matrice Récapitulative de Gouvernance des Données & Modèles IA

| Classe de Données (`dataClass`) | Exemples concrets | Marche 0 / 1 (WASM, TS, SQL) | `muse-spark-1.3-contributor` (`training: true`) | `glm-5.3-flash` (`zdr: true`) |
| :--- | :--- | :---: | :---: | :---: |
| **`public`** | Pays, massifs, météo, sentiers OSM, barèmes coûts locaux, espèces Pokédex, catalogue produits, **et vecteurs symboliques purs sans texte libre** (`{ maxKm, maxSlopePct, budgetMaxEur, tags }`) | **OUI** | **OUI** *(et compilé en capsule partagée)* | Repli si indisponible |
| **`personal` (dont texte libre saisi)** | Saisie libre d'intention floue par un membre (avant extraction symbolique), texte d'un carnet privé, notes personnelles | **OUI** | **INTERDIT** *(risque PII implicite)* | **OUI** *(fail-closed vers Marche 1 si indisponible, zéro repli NVIDIA)* |
| **`health` (RGPD Art. 9 / AIPD A14)** | FC, VFC/HRV, sommeil, zones cardio, séances `rgpd_art9_sensitive` / douleur rééducation | **OUI** *(usage personnel local/serveur exclusivement)* | **INTERDIT ABSOLU** | **INTERDIT** *(confiné Marche 1 conformément à `activity_sessions_rgpd_art9_guard`)* |
| **`strava_tainted`** | Toute session ou métrique importée via `source_origin = 'strava_api'` (isolée dans `localMetrics`, exclue de `aiCleanMetrics`) | **OUI** *(calcul perso non-ML uniquement)* | **INTERDIT ABSOLU** | **INTERDIT ABSOLU** |

---

## 4. Cartographie d'Implémentation Live (Code, Routes API & Surfaces UI 13/13)

### 4.1 Noyau Cortex & Persistance Supabase (`src/brains/`)
- **Orchestrateur & Arbitre** : `src/brains/index.ts`, `src/brains/cortex/blackboard.ts`, `src/brains/cortex/lexicographicArbiter.ts` (verrou `legality` bloquant les actions de publication incompatibles + fusion automatique des conflits `departHour` sur l'horaire le plus prudent).
- **Jumeau Numérique SQL réel** : `src/brains/server/cortexSupabaseStore.ts` lit `activity_sessions` (`distance_m`, `elev_gain_m`, `moving_s`, `source_origin`), `hike_sessions` (`distance_km`, `duration_seconds`, `elevation_gain_m`), `product_ownership` (`weight_g`, `condition`, `maintenance_due_at`), `user_profiles` (`level`), `club_members` et `pokedex_observations`, et persiste dans `public.cortex_explorer_twins` (`< 8 Ko`, TTL 6 h).
- **Coffre Système 0 & Geo-Cells** : `lookupSystem0CapsuleDb`, `distillSystem0CapsuleDb` (clé canonique sans PII ni stop-words FR, `after()` serverless-safe, promotion naturelle `probation → verified → gold_offline`), `lookupOrWriteGeoCellDb` (`public.cortex_geo_cells_cache`).
- **Anti-empoisonnement strict** : `resolveProposalDecisionDb` n'autorise la mise à jour Bêta-Binomiale d'une capsule que via le `capsule_id` rattaché en base à une vraie proposition `pending` (UUID valide) appartenant à l'utilisateur authentifié.

### 4.2 Routes API & Crons
- `POST /api/cortex/evaluate` (`src/app/api/cortex/evaluate/route.ts`) : évaluation multi-agents + passerelle ZDR Marche 2 (`glm-5.3-flash`, authentifiée, fail-closed `0 €`) + persistance `after()`.
- `GET` & `POST /api/cortex/proposals` (`src/app/api/cortex/proposals/route.ts`) : lecture des propositions `pending` par surface et validation 1-tap (`applied` / `ignored`).
- `POST /api/compas/generate` (`src/app/api/compas/generate/route.ts`) : lookup Système 0 avant `askAI`, auto-distillation `agent-01-geographer-traces` via `after()`, cache `cortex_geo_cells_cache` sur alertes officielles, et évaluation Cortex sur données météo/altitude réelles.
- `GET /api/admin/cortex-health` (`src/app/api/admin/cortex-health/route.ts`) : télémétrie live des 4 tables `cortex_*` protégée par `supabase.rpc('is_admin')`.
- `POST /api/cron/cortex-nightly-sleep` (`src/app/api/cron/cortex-nightly-sleep/route.ts`) : consolidation quotidienne `0 LLM` (enregistrée dans `DAILY_CRON_TASKS`, autorisée via `CRON_SECRET` ou session `is_admin()`, purge probation > 30 j, propositions expirées et géo-cellules expirées).
- `POST /api/cron/recompile-deprecated-capsules` (`src/app/api/cron/recompile-deprecated-capsules/route.ts`) : isolée dans `MANUAL_ONLY_CRON_ROUTES`.

### 4.3 Socle UI Universel & Couverture 13/13 Surfaces
- **Hook & Ruban Liquid Glass (100 % mode clair vert forêt, 0 noir pur)** : `src/brains/proposals/useCortexSurface.ts`, `src/brains/proposals/CortexSurfaceRibbon.tsx`, `src/brains/proposals/CortexProposalPill.tsx` (toast contextuel + nettoyage timer).
- **Hub & Compas** (Agents `01, 02, 04, 05, 06, 07`) : `CompasFieldCockpitCard.tsx`, `CompasBrainPanel.tsx`.
- **Explorer Pokédex** (Agent `03`) : `src/features/explorer-v2/redesign/lenses/PokedexCategoryLenses.tsx`.
- **HUD GPS Live SOS** (Agent `08`) : `src/features/explorer-v2/redesign/hud/GpsSafetySosSubDrawer.tsx`.
- **Clubs** (Agent `09`) : `src/app/clubs/[id]/page.tsx`.
- **Carnets** (Agents `10, 11`) : `src/components/carnet/v2/CarnetScreenV2.tsx`.
- **Kit Studio** (Agents `05, 07, 12`) : `src/features/kit-studio/ui/sheets/BilanSheet.tsx`.
- **Admin Ops** (Agent `13`) : `src/features/admin/hubs/EconomyOpsHub.tsx`.

