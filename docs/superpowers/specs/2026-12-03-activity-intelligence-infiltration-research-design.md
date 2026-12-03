# Spécification de Conception — Opération « Caméléon » : Recherche d'Infiltration & Encyclopédie Mondiale des Activités LKDV

- **Date** : 2026-12-03
- **Statut** : En revue (Chantier 1 sur 2 — Recherche & Vérité Terrain avant Architecture UI/Code)
- **Auteurs** : Tony (Fondateur) & BillyBoy
- **Emplacement des livrables finaux de la recherche** :
  - Index maître : `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md`
  - Fiches détaillées par escouade : `docs/05-modules-produit/activities/01-*.md` à `12-*.md`
  - Contrat & validateur d'exhaustivité : `docs/05-modules-produit/activities/activity-intelligence.schema.json`

---

## 1. Intention Stratégique & Pourquoi (« Le Bien Commun Mondial »)

Aujourd'hui, un passionné est forcé de jongler entre 4 à 6 applications verticales coûteuses et fragmentées : Surfline/Windy pour surfer (jusqu'à >100 €/an rien que pour voir les cams et les prévisions à 5 jours), Strava/Runna pour courir, Whympr/Fatmap/Iphigénie en montagne, 27crags en escalade, Navily en voile, Park4Night en van, PhotoPills en astrophoto, Fishbrain à la pêche, Merlin/eBird pour la faune.

À l'inverse, dans le code actuel de LKDV :
- **Seuls la randonnée, la course et le vélo** possèdent de vrais moteurs physiologiques et terrain profonds (`summaryAnalysisEngine.ts`, GAP Minetti, VAM/cols, FTP/MMP, Riegel).
- **Les 46 autres profils d'`Explorer`** (`v1/v2/v3Profiles.seed.ts`) sont en grande partie des coquilles déclaratives (ex. `surf_bodyboard` hérite littéralement de `BASE_HIKE` et retombe sur `legacySport: 'kayak'`).
- **Le reste de l'écosystème est fragmenté en 6 silos** qui ne parlent pas la même langue : `Explorer` (49 profils), `Sport` historique (8 valeurs), `Hub` (`hiking | travel` uniquement), `Compas` (7 profils de déplacement), `LKDV_GEAR_TAXONOMY` (20 tags d'activité) et `Discovery` (16 types de spots).
- **De nombreuses pratiques humaines majeures sont absentes** (packraft, surf foil/downwind, bodyboard, wingfoil séparé du kite, canyoning avec débits barrages, cascade de glace, randonnée équestre, cani-rando/cani-trail, pèlerinages type Compostelle, vanlife/4x4/moto trail, astrophotographie, cueillette champignons, pêche, chasse sous-marine, baignade sauvage, guidage déficience visuelle, etc.).

**L'ambition de ce Chantier 1** est de mener une **recherche d'infiltration éthique, scientifique et concurrentielle exhaustive** sur l'ensemble des activités outdoor, sportives, contemplatives et d'exploration humaines (~86 activités réparties en 12 escouades), afin que LKDV maîtrise les codes d'initiés, les métriques, les alertes vitales et les sources Open-Data `0 €` de chaque pratique **mieux que les applications spécialisées payantes**, au bénéfice de toute l'humanité.

### Découpage en 2 Chantiers Indépendants (Ordre convenu avec Tony)
1. **Chantier 1 (objet du présent document)** : **Recherche approfondie & Encyclopédie Mondiale des Activités** — comprendre chaque milieu de l'intérieur, ajouter toutes les activités manquantes, vérifier chaque formule et chaque source Open-Data `0 €`, et structurer les données propres à chaque activité.
2. **Chantier 2 (ultérieur, après livraison de la recherche)** : **Affichage polymorphe & Intégration parfaite dans LKDV** — brancher ces données spécifiques à chaque activité dans l'application **en réutilisant les blocs canoniques Liquid Glass existants** (`Carnets`, `Clubs`, `Explorer`, `Hub`, `Compas`, `Communauté`) sans casser l'harmonie visuelle ni multiplier les composants redondants.

---

## 2. Objectifs, Non-Objectifs & Anti-Objectifs

### Objectifs (Goals)
1. **Couverture universelle (~86 activités en 12 escouades)** : couvrir aussi bien les 49 profils existants (en séparant ceux qui étaient mal fusionnés comme kite/wing/windsurf ou plongée bouteille/apnée) que les ~37 activités manquantes à travers tous les éléments (terre, route, roche, sous-terre, neige/glace, océan/vagues, eau vive/calme, air, motorisé/équestre, nature/science/ciel, force/multisport, handisport/rééducation/longévité).
2. **Infiltration éthique des milieux d'experts** : documenter pour chaque activité les vrais rituels des pratiquants, le jargon exact, les systèmes de cotation mondiaux, ce qu'ils regardent *avant* d'y aller (ex. système d'étoiles 1–5★ + webcams live + marée + vent offshore en surf), *pendant* (y compris la contrainte physique réelle du téléphone !) et *après*.
3. **Autopsie concurrentielle (« Tueur d'abonnements »)** : identifier pour chaque univers l'application de référence mondiale, ce qui fait sa force, le prix de son paywall, et **les frustrations n°1 des utilisateurs** (extraites des retours publics, forums et avis 1★–3★) pour que LKDV fasse mieux gratuitement.
4. **Faisabilité Open-Data & Calcul Local à `0 €` vérifiée** : associer chaque donnée métier (houle, période, marées, webcams publiques, débits rivières/barrages, vent balises, pentes >30°, BERA, pollution lumineuse Bortle, qualité eaux de baignade, tags OSM fins) à une vraie source mondiale gratuite, légale et compatible Cloudflare Workers / offline.
5. **Préparation native au futur affichage polymorphe (pont vers le Chantier 2)** : catégoriser les données uniques de chaque activité dans une grille commune de **slots fonctionnels** afin qu'au Chantier 2, chaque activité affiche ses propres données métier tout en réutilisant les mêmes blocs UI canoniques de LKDV.
6. **Diagnostic d'écart exact avec LKDV** : lister précisément par activité ce qui manque aujourd'hui dans `ActivityProfileSpec`, `LKDV_GEAR_TAXONOMY` (200 types d'objets), `Compas`, `Hub`, `Discovery` et `LKDV Cortex` (13 agents).

### Non-Objectifs (Non-Goals de ce Chantier 1)
- Modifier dès maintenant les composants React, les routes API, les schémas Supabase ou les styles CSS de l'application de production.
- Dessiner les maquettes UI finales ou trancher l'agencement pixel par pixel des écrans (réservé au Chantier 2 une fois toutes les données par activité connues).
- Intégrer des sports d'équipe de stade purement télévisuels sans lien avec le mouvement personnel, la préparation physique ou l'exploration (ex. gestion de ligue de football professionnel). *(Choix BillyBoy : garder l'ADN pratique personnelle, aventure, outdoor, préparation & exploration humaine.)*

### Anti-Objectifs (Ce qui constituerait un échec même si les fichiers sont livrés)
- **Zéro encyclopédie « Wikipédia tiède » rédigée de mémoire IA** : une fiche remplie de banalités sans formules précises, sans seuils chiffrés, sans tags OSM exacts et sans vraies recherches Web dans les communautés d'initiés est considérée comme **nulle et rejetée**.
- **Zéro dépendance payante déguisée** : proposer une API météo marine, webcam ou carto nécessitant une clé commerciale payante viole la règle d'or `0 €` de LKDV.
- **Zéro espionnage illégal ou malveillant** : interdiction absolue de contourner un paywall, scraper des données privées/protégées par CGU strictes, ou copier du contenu propriétaire (topos sous droits d'auteur). L'« infiltration » se fait 100 % par **renseignement en sources ouvertes (OSINT éthique)** : discussions publiques de passionnés, documentation fédérale, littérature scientifique et retours publics d'utilisateurs.
- **Zéro illusion matérielle** : ne jamais supposer qu'un téléphone capte le GPS sous l'eau, sous terre ou au fond d'un bidon étanche en canyoning, ni qu'un surfeur regarde un écran en ramant. Chaque fiche doit partir de la réalité physique du corps et de l'appareil.

---

## 3. Contraintes Techniques, Éthiques & Mémoire LKDV

1. **Budget d'exploitation strict `0 €`** : seules sont retenues les sources Open-Data gratuites (Open-Meteo Marine / Forecast / Air Quality / Soil / Pressure Levels, NOAA / bouées publiques, Vigicrues / Hub'Eau / USGS, OpenStreetMap Overpass / Waymarked Trails, AWS Terrarium DEM, GBIF / iNaturalist, EEA Bathing Water, NOAA SWPC KP, webcams publiques ouvertes type DOT / Panomax / flux publics institutionnels / Windy Free Embed ou équivalent légal vérifié) et les calculs côté client (TS / Rust WASM / capteurs natifs Capacitor).
2. **Architecture documentaire modulaire (Anti-explosion de tokens)** :
   - Interdiction de générer un monolithe unique de 15 000 lignes impossible à charger par les agents futurs.
   - Structure cible dans `~/LKDV/repo/docs/05-modules-produit/` :
     - `ACTIVITY_INTELLIGENCE_BIBLE.md` (**< 250 lignes**) : index maître des 86 activités, catalogue transversal des APIs Open-Data `0 €` vérifiées, taxonomie des archétypes de capture (avec/sans GPS, avec/sans téléphone sur soi) et matrice de pont vers les blocs UI canoniques pour le Chantier 2.
     - `activities/01-running-trail.md` … `activities/12-accessibility-rehab.md` : **12 dossiers thématiques** lisibles indépendamment (progressive disclosure : un agent travaillant plus tard sur le Surf ne charge que l'index + `04-ocean-surf-wind-foil.md`).
     - `activities/activity-intelligence.schema.json` + script de contrôle `scripts/verify-activity-bible.mjs` : garantit mathématiquement qu'aucune des 86 activités n'a de section manquante ou de `TODO`.
3. **Alignement avec les vérités uniques existantes** :
   - Matériel rattaché par ID canonique à **`LKDV_GEAR_TAXONOMY`** (`src/lib/materiel/taxonomy/index.ts`) + liste explicite des nouveaux items canoniques à y ajouter au Chantier 2 si un sport révèle un manque (ex. planches par volume/shape, ailes de kite/wing par m², combis néoprène par épaisseur `3/2`, `4/3`, `5/4`, crashpad, pulka, crédenciale).
   - Respect natif **RGPD Art. 9** (opt-in strict sur douleur/rééducation/santé) et **floutage géographique** (`>= 250 m` bivouac, `>= 200–400 m` domicile EPZ, masquage strict des nichées/espèces protégées et spots secrets fragiles).

---

## 4. Approches Considérées & Choix Retenu

### Approche 1 — L'Infiltration Totale par Escouades Parallèles (~86 activités) — **[CHOISIE PAR TONY]**
Cartographier dès maintenant la totalité du spectre humain en 12 escouades thématiques, déployer des agents de recherche en parallèle sur le Web (communautés d'experts, fédérations, science, avis 1★–3★ des apps leaders, APIs `0 €`), et livrer l'Encyclopédie complète avant toute conception UI/code.
- **Avantages** : vision complète à 360° ; élimine le risque de découvrir tardivement des contraintes structurelles majeures (sports sans téléphone sur soi, sports verticaux en cotations/voies sans distance, mode nuit rouge astro, alertes barrages) ; couvre à la fois les géants payants à détrôner et les activités orphelines où LKDV sera seul au monde.
- **Compromis accepté** : volume de recherche conséquent, maîtrisé grâce au découpage en 12 fichiers modulaires et à un validateur automatique de complétude.

### Approche 2 — Commando « Top 12 Tueurs d'Apps Payantes » d'abord *(Écartée)*
Limiter la recherche initiale aux 12 disciplines dominées par un abonnement coûteux (Surfline, Strava, Whympr, 27crags, Park4Night, Navily, Komoot, AllTrails, Fishbrain, PhotoPills, Merlin, Hevy) et reporter les ~70 autres activités.
- **Pourquoi écartée** : laisse dans l'angle mort les pratiques hybrides et humaines majeures (packraft, canyoning, cani-rando, pèlerinage, cueillette, handisport) et bride l'ambition universelle voulue par Tony.

### Approche 3 — Inventaire Léger maintenant, Recherche au fil du code *(Écartée)*
Lister simplement les noms des activités aujourd'hui et ne chercher les spécificités métier qu'au moment de coder chacune d'elles.
- **Pourquoi écartée** : garantit de la dette technique et des refontes répétées du socle de données et des blocs polymorphes faute d'avoir anticipé tous les cas extrêmes dès le départ.

---

## 5. Périmètre Complet : Les 12 Escouades & 86 Activités Humaines

Chaque activité porte un `slugId` stable (conservant les 49 `slugId` existants quand ils sont pertinents, scindant les amalgames imprécis comme `kite_wind_wing` ou `diving_freediving`, et ajoutant les 37 activités absentes marquées `[NEW]` ou `[SPLIT]`). *(Choix BillyBoy sur la granularité : séparer deux pratiques dès que leurs conditions météo Go/No-Go, leur matériel ou leurs métriques diffèrent significativement.)*

1. **Escouade 01 — Course, Trail & Athlétisme (`8`)** :
   `running` (Route 5k–Marathon), `track_athletics` `[NEW]` (Piste 400 m & VMA), `trail_running` (Trail court/moyen), `ultra_trail` (Ultra > 50 km), `skyrunning_kv` `[NEW]` (Kilomètre Vertical & Skyrunning), `treadmill_running` (Tapis FTMS), `cani_trail_run` `[NEW]` (Cani-cross & Cani-trail), `course_orientation` (CO & Rogaining).
2. **Escouade 02 — Rando, Trek, Pèlerinage & Marche (`8`)** :
   `hiking` (Rando journée), `trekking_bivouac` (Trek multi-jours), `fastpacking` `[NEW]` (Fastpacking MUL), `pilgrimage` `[NEW]` (Compostelle & grands pèlerinages), `walking` (Marche active & urbaine), `nordic_walking` (Marche nordique), `cani_rando` `[NEW]` (Rando avec chien), `family_stroller_hike` `[NEW]` (Balade famille, porte-bébé & poussette tout-terrain).
3. **Escouade 03 — Vélo, Gravel, VTT & Glisse Urbaine (`10`)** :
   `road_cycling` (Route & cols), `gravel_cycling` (Gravel), `bikepacking_touring` `[NEW]` (Bikepacking & Cyclotourisme au long cours), `mtb_xc_trail` (VTT XC / Trail), `mtb_enduro_dh` (VTT Enduro & Bike Park DH), `ebike_road_trek` (VAE Route/VTC), `emtb` (VTTAE), `bike_commute` (Vélotaf & Vélo cargo), `skate_roller_longboard` `[NEW]` (Longboard, Skate & Roller rando), `indoor_cycling` (Home-Trainer FTMS).
4. **Escouade 04 — Surf, Vagues, Vent & Foil Océanique (`7`)** :
   `surf_bodyboard` → précisé en `surf_shortboard_longboard` `[SPLIT]` (Surf shortboard, mid-length, longboard — avec alias rétrocompatible `surf_bodyboard`) + `bodyboard_bodysurf` `[SPLIT]` (Bodyboard & Bodysurf shorebreak/dalles), `surf_foil_downwind` `[NEW]` (Surf Foil, Pump Foil & Downwind), `kitesurf` `[SPLIT]` (Kitesurf twin-tip, vagues & big air), `wingfoil` `[SPLIT]` (Wingfoil), `windsurf` `[SPLIT]` (Planche à voile), `land_sand_yachting` `[NEW]` (Char à voile & Landkite).
5. **Escouade 05 — Eau Calme, Eau Vive, Voile & Monde Sous-Marin (`13`)** :
   `kayak_sea_lake` (Kayak mer & lac), `kayak_whitewater` (Kayak eau vive & Rafting), `packraft` `[NEW]` (Packraft marche + rivière), `canoe_bivouac` `[NEW]` (Canoë-camping itinérant), `stand_up_paddle` (SUP balade & race), `rowing_outdoor` (Aviron outdoor), `indoor_rowing` (Rameur FTMS), `sailing` (Voile légère & Croisière habitable / mouillages), `swim_pool` (Natation piscine), `swim_open_water` (Eau libre), `ice_cold_swimming` `[NEW]` (Nage en eau froide / glacée), `scuba_diving` `[SPLIT]` (Plongée bouteille), `freediving_snorkeling_spear` `[SPLIT]` (Apnée, Snorkeling & Chasse sous-marine).
6. **Escouade 06 — Montagne, Alpinisme, Escalade, Canyon & Sous-Terre (`8`)** :
   `mountaineering` (Alpinisme neige/glace/mixte/arêtes), `ice_climbing` `[NEW]` (Cascade de glace & Dry-tooling), `rock_climbing_outdoor` (Escalade falaise couenne & grande voie), `bouldering` (Bloc extérieur), `indoor_climbing` `[NEW]` (Escalade salle bloc & corde), `via_ferrata` (Via Ferrata), `canyoning` (Canyoning), `speleologie` (Spéléologie).
7. **Escouade 07 — Neige, Ski, Backcountry & Polaire (`8`)** :
   `ski_touring` (Ski de randonnée), `splitboard` (Splitboard), `alpine_ski` (Ski alpin & Freeride station), `snowboard` (Snowboard), `nordic_ski` (Ski de fond classique & skating), `snowshoeing` (Raquettes), `snowkite_speedriding` `[NEW]` (Snowkite & Speedriding), `polar_pulka_mushing` `[NEW]` (Raid nordique pulka & Mushing).
8. **Escouade 08 — Air, Vol Libre & Vent (`4`)** :
   `paragliding_hike_fly` (Parapente & Marche & Vol), `hang_gliding_sailplane` `[NEW]` (Deltaplane & Planeur), `skydiving_wingsuit` `[NEW]` (Parachutisme, Wingsuit & Base Jump), `fpv_drone_outdoor` `[NEW]` (Drone FPV & Cinématique nature).
9. **Escouade 09 — Cheval, Vanlife, Overlanding & Route Mythique (`5`)** :
   `equestrian_trail` `[NEW]` (Randonnée équestre & Endurance), `vanlife_camper` `[NEW]` (Vanlife, Fourgon & Camping-car), `overlanding_4x4` `[NEW]` (Raid 4x4 & Pistes), `moto_trail_adv` `[NEW]` (Moto Trail / TET & Roadtrip moto), `roadtrip_scenic` `[NEW]` (Roadtrip panoramique & Trains mythiques).
10. **Escouade 10 — Nature, Ciel Étoilé, Faune, Pêche & Cueillette (`7`)** :
    `astrophotography_stargazing` `[NEW]` (Astrophoto, Voie Lactée & Aurores), `landscape_golden_photo` `[NEW]` (Photo paysage, heure dorée & mers de nuages), `wildlife_birdwatching` `[NEW]` (Ornithologie & Affût animalier éthique), `foraging_mycology` `[NEW]` (Champignons, Plantes sauvages & Botanique), `angling_fishing` `[NEW]` (Pêche mouche, leurre & mer), `bushcraft_survival` `[NEW]` (Bushcraft & Vie en forêt), `wild_swimming_hot_springs` `[NEW]` (Baignade sauvage, Cascades & Sources chaudes).
11. **Escouade 11 — Force, Prépa Physique, Multisport & Import (`5`)** :
    `multisport_enchainement` (Triathlon, Swimrun & Raid), `strength_weights` (Musculation, Calisthénie & Prépa physique outdoor), `hiit_cardio` (HIIT, Cross-training & Hyrox), `yoga_pilates` (Yoga, Mobilité & Breathwork), `manual_generic_import` (Import universel montres/ordinateurs).
12. **Escouade 12 — Accessibilité Universelle, Handisport & Rééducation (`5`)** :
    `wheelchair_handbike` (Fauteuil tout-terrain FTT, Joëlette & Handbike), `visually_impaired_guiding` `[NEW]` (Course & Rando guidée déficience visuelle), `rehab_physio_mobility` (Kiné & Mobilité Art. 9), `rehab_physio_walk` (Reprise marche thérapeutique Art. 9), `senior_gentle_longevity` `[NEW]` (Marche douce longévité, bancs/ombre & Sylvothérapie).

*(Total consolidé : **88 profils canoniques** couvrant 100 % des 49 profils existants sans aucune perte de rétrocompatibilité + 39 spécialisations inédites.)*

---

## 6. Protocole d'Infiltration & Anatomie Obligatoire de Chaque Fiche

### 6.1 Méthode de Renseignement (Les 5 Sources Croisées Obligatoires)
Pour chaque escouade, les agents chercheurs doivent obligatoirement interroger le Web (`search_web` + docs techniques) sur **5 axes** avant d'écrire une seule ligne :
1. **Immersion Communautaire** : forums spécialisés et subreddits de référence de la discipline (ce que les pratiquants vérifient compulsivement, leurs débats récurrents, leurs check-lists terrain, leur argot exact FR + international).
2. **Autopsie des Apps Concurrentes** : identifier les 1 à 3 apps leaders du créneau, lister leurs fonctionnalités phares, leur modèle tarifaire, et **les 3 plaintes majeures des utilisateurs** (paywalls abusifs, batterie ruinée, données fausses, ergonomie terrain inutilisable, fonctions manquantes).
3. **Science, Physique & Standards Fédéraux** : formules mathématiques publiées et systèmes de cotation officiels (ex. calcul d'énergie de houle $E = \frac{1}{16}\rho g H_s^2$ et flux d'énergie $P \propto H_s^2 T_p$ + alignement houle/plage/vent pour l'indice 1–5★ en surf ; échelle EAWS en neige ; Bühlmann ZHL-16C en plongée ; Minetti/Riegel/Coggan ; échelle Bortle ; règles IOF/FFME/FFVL/FFS).
4. ** Audit Open-Data `0 €` Réel** : vérifier les paramètres exacts disponibles gratuitement (noms précis des variables Open-Meteo Marine/Forecast/Soil/Air, clés/valeurs OSM Overpass `surf=*`, `whitewater:*`, `climbing:*`, `seamark:*`, `maxheight=*`, `smoothness=*`, `mtb:scale=*`, APIs publiques de webcams/bouées/crues/marées, licences et quotas).
5. **Réalité Ergonomique & Capteurs** : où se trouve physiquement le téléphone ou la montre pendant l'action ? (Poche sèche, guidon plein soleil, poignet dans l'eau salée sans téléphone, sac au pied de la falaise, main gantée par -15 °C, trépied de nuit en vision scotopique).

### 6.2 Les 10 Rubriques Standardisées de Chaque Activité (Format Strict)
Chaque activité dans `docs/05-modules-produit/activities/*.md` suivra **exactement la même structure en 10 points** :
1. **Identité, Culture & Jargon d'Initié** : `slugId`, rétrocompatibilité LKDV, sous-pratiques couvertes, systèmes de cotation mondiaux et vocabulaire authentique à utiliser dans l'UI (et les faux-pas d'amateur à bannir absolument).
2. **Apps Concurrentes à Détrôner & Angle d'Attaque LKDV (`0 €`)** : leaders actuels, ce qui retient leurs utilisateurs, leurs paywalls/défauts détestés, et la « Killer Feature » LKDV qui déclenche la migration immédiate.
3. **Le « Go / No-Go » Avant de Partir & L'Œil sur le Spot** :
   - Formule exacte du score de conditions (étoiles 1–5★, indice de praticabilité ou fenêtre optimale heure par heure).
   - Flux visuels & capteurs terrain temps réel attendus (**webcams live**, bouées houle, balises vent, limnigraphes rivière, nivôses, radars pluie 15 min, couverture nuageuse par étage).
4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique Vivant)** : dangers mortels spécifiques au milieu, réglementations locales/saisonnières, protection de la faune/flore et protocole d'urgence dédié (`196` CROSS, `112/114`, PGHM, SSF, caisson, vétérinaire).
5. **Réalité Physique de Capture (Téléphone / Montre / Hors-ligne)** :
   - Archétype de session parmi : `LIVE_PHONE_HUD` (guidon/main), `POCKET_VOICE_LOCKSCREEN` (poche + audio/Dynamic Island), `WATCH_FIRST_NO_PHONE` (surf/natation/apnée : téléphone resté au parking/plage → check avant + sync montre ou journal intelligent après), `STATIONARY_SPOT_LOGGER` (escalade bloc/couenne, pêche, astrophoto : on loggue des voies/prises/clichés sur un spot, pas des km/h), `UNDERGROUND_NO_GPS` (spéléo/indoor), `ITINERANT_BASECAMP` (vanlife/bivouac/pèlerinage).
6. **Métriques Vraies Pendant & Après (Formules & Anti-Bruit)** : les 3 KPIs vitaux temps réel, les métriques d'analyse post-session qui font briller les yeux d'un expert, et **les métriques génériques interdites** (ex. bannir le `D+` barométrique ou le `min/km` là où ils sont ridicules).
7. **Couches Cartographiques 2D/3D & Tags OpenStreetMap Spécifiques** : fond de carte optimal, couches métier (bathymétrie, récifs, pentes >30°, espaces aériens, barres de hauteur, points d'eau, exposition paroi DEM) et requête Overpass / tags OSM exacts.
8. **Matériel, Quiver & Usure (`LKDV_GEAR_TAXONOMY`)** : règle de recommandation automatique selon la météo du jour (ex. T° eau + vent → épaisseur combi néoprène ; T° neige → fart ; vent → taille d'aile), suivi d'usure pertinent (km, heures d'eau salée, chutes EPI, cycles) et items canoniques éventuels à ajouter à `LKDV_GEAR_TAXONOMY`.
9. **Social, Check-in Terrain & Compas (« Je veux vivre ça »)** :
   - Les 3–4 tags de report live ultra-rapide par la communauté sur un spot (ex. Surf : *Glassy / Clapoteux / Du monde au pic / Méduses* ; Grimpe : *Résurgences humides / Magnésie OK / Nidification*).
   - Comment Compas doit planifier un voyage centré sur cette activité (rythme km/jour ou spot fixe, saisonnalité mondiale, logistique navette/bagage hors-gabarit avion comme boardbag/vélo/crashpad !).
10. **Mapping vers les Slots Polymorphes LKDV (Préparation Chantier 2)** : résumé structuré en clés/valeurs indiquant quelles données de cette activité viendront peupler les futurs blocs canoniques partagés (`SpotConditionBadge`, `LiveEyePreview`, `GearOfTheDayPill`, `SessionPrimaryKpis`, `SafetyRedFlagBanner`, `CommunitySpotPulse`, `ShareTrophyCard`).

---

## 7. Sources Open-Data `0 €` Transversales à Auditer en Profondeur

Un volet dédié de la recherche vérifiera techniquement (endpoints, paramètres exacts, limites de requêtes sans clé payante, licence de réutilisation commerciale, stratégie de cache Cloudflare / `geoCellStore`) les briques mondiales gratuites suivantes :
- **Océan, Houle & Marées** : Open-Meteo Marine API (`wave_height`, `wave_direction`, `wave_period`, `swell_wave_height`, `swell_wave_period`, `swell_wave_direction`, `secondary_swell_*`, `ocean_current_*`, `sea_surface_temperature`), bouées NOAA NDBC / Copernicus / Candhis CEREMA, modèles harmoniques de marées open-source / SHOM / NOAA Tides & Currents.
- **Webcams Live Mondiales (`0 €` & légales)** : audit comparatif complet des sources gratuites et intégrables légalement sans abonnement coûteux — API Windy Webcams (limites tier gratuit vs URLs de redirection/embed), flux ouverts institutionnels (DOT routes/cols, ports, stations météo/montagne publiques, Panomax/Roundshot embeds publics, flux YouTube Live publics de spots/plages, OpenStreetMap `man_made=surveillance` + `contact:webcam=*` / `url:webcam=*`, Wikimedia/communauté LKDV photo horodatée live).
- **Hydrologie, Rivières & Eaux de Baignade** : Hub'Eau / Vigicrues (France), USGS Water Services (USA), GloFAS / Open-Meteo Flood API (`river_discharge` mondial !), Agence Européenne pour l'Environnement (EEA Bathing Water Quality).
- **Montagne, Avalanches & Parois** : Météo-France BERA open-data / EAWS (Avalanche.report / SLF / Varsom), calcul local d'inclinaison et d'azimut/ensoleillement horaire des parois/pentes depuis les tuiles AWS Terrarium DEM déjà en place dans LKDV.
- **Air, Vent & Atmosphère Haute** : Open-Meteo Pressure Levels (`1000hPa` à `500hPa` pour émagrammes thermiques parapente et mer de nuages !), OpenWindMap / Pioupiou / FFVL / Holfuy (conditions d'accès gratuit), OpenSky / OpenAIP espaces aériens.
- **Ciel Nocturne, Sol & Vivant** : données d'atlas mondial de pollution lumineuse (World Atlas 2015 GeoTIFF / tuiles Bortle open-data), NOAA SWPC (`kp_index`, vent solaire temps réel pour aurores), calculs astronomiques purs JS hors-ligne (SunCalc / Astronomia : Lune, Voie Lactée, heure dorée), Open-Meteo Soil (`soil_temperature_*`, `soil_moisture_*` pour mycologie/boue VTT/gel), GBIF & iNaturalist.

---

## 8. Ce qui est Laissé à l'Exécutant du Plan (Marge du Builder)

- **Ordonnancement des vagues de recherche parallèle** : découper l'exécution des 12 escouades + de l'audit APIs `0 €` en vagues parallèles propres (ex. 3 ou 4 lots d'agents chercheurs spécialisés) afin de garantir une profondeur maximale par fiche sans troncature de contexte. *(Choix BillyBoy)*
- **Ajustement chirurgical des sous-activités (±5 %)** : si l'enquête dans les communautés révèle que deux disciplines doivent être séparées (ex. escalade grande voie terrain d'aventure vs couenne sportive) ou fusionnées, l'exécutant peut ajuster la liste autour des ~87 profils tant qu'aucune activité listée à la section 5 n'est perdue. *(Choix BillyBoy)*
- **Outillage de validation automatique** : implémenter `scripts/verify-activity-bible.mjs` (et son test Vitest documentaire) pour vérifier automatiquement la présence des 87 slugs, des 10 rubriques par fiche, de l'absence de `TODO` et du respect du plafond `< 250 lignes` sur l'index maître `ACTIVITY_INTELLIGENCE_BIBLE.md`. *(Choix BillyBoy)*

---

## 9. Critères d'Acceptation (Définition du « Terminé » pour le Chantier 1)

1. L'index maître `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md` (`< 250 lignes`) et les 12 volumes `docs/05-modules-produit/activities/01-*.md` à `12-*.md` sont rédigés en français clair, dense et sourcé.
2. Chacune des ~87 activités possède ses **10 rubriques complètes**, incluant des seuils numériques réels, une formule/logique de score Go/No-Go, l'archétype physique de capture (dont les cas sans téléphone dans l'eau ou sans GPS), les frustrations concurrentes visées et le mapping vers les slots polymorphes du futur Chantier 2.
3. Chaque source externe citée respecte strictement le budget **`0 €`** et l'éthique légale ; lorsqu'une donnée gratuite a une limite (ex. couverture géographique d'une API de crue ou quota gratuit de webcams), la limite **et** le fallback mondial gratuit (ex. Open-Meteo Flood ou photo live communauté) sont explicitement documentés.
4. Le script `node scripts/verify-activity-bible.mjs` passe à `100 %` avec zéro fiche incomplète.
5. Référencement propre dans `docs/README.md` et `wiki/INDEX.md` pour que tous les agents LKDV en héritent au Chantier 2.
