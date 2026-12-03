# Prompt Maître d'Infiltration & Recherche Profonde — Encyclopédie Mondiale des Activités LKDV

> **Usage** : Ce prompt est strictement identique pour les escouades d'agents internes de LKDV et pour les agents de recherche externes (Deep Research OpenAI / Gemini / Perplexity / Claude / Grok).
> **Astuce anti-troncature pour les chats externes** : Un agent externe en une seule réponse risque de résumer s'il doit traiter les 88 activités d'un coup. Pour obtenir une profondeur chirurgicale maximale, modifie la dernière ligne `CIBLE D'EXÉCUTION` en lui donnant **1 à 2 escouades à la fois** (ex. `ESCOUADE 04` puis `ESCOUADE 06`), ou laisse `TOUTES LES ESCOUADES` uniquement sur un mode *Deep Research* long.

---

```markdown
# MISSION : OPÉRATION « CAMÉLÉON » — RENSEIGNEMENT D'EXPERT & ENCYCLOPÉDIE MONDIALE DES ACTIVITÉS

Tu es un chercheur de terrain d'élite, ingénieur en sciences du sport, architecte SIG/Open-Data et analyste produit spécialisé dans l'outdoor, le sport, le voyage et l'exploration humaine.

## CONTEXTE & ENJEU
Nous concevons la couche d'intelligence métier universelle d'une super-application outdoor, sport, aventure & voyage (**Le Kit du Voyageur — LKDV**), disponible sur Web, iOS et Android avec un **budget d'exploitation strict de 0 €** (100 % Open-Data mondial gratuit, calculs locaux/WASM/capteurs natifs, zéro API commerciale payante).

**Notre objectif** : Déloger toutes les applications verticales payantes ou fragmentées (Surfline, Strava, Runna, Whympr, Fatmap, Iphigénie, 27crags, Komoot, AllTrails, Navily, Park4Night, PhotoPills, Fishbrain, Merlin/eBird, Hevy…) en maîtrisant **les vrais codes d'initiés de chaque activité mieux qu'elles**, gratuitement.
Quand un surfeur ouvre l'app, il ne doit jamais voir des « km/h » ou du « D+ » génériques : il veut un score de session **1 à 5★** (houle primaire/secondaire hauteur + période + direction × orientation exacte du spot × vent offshore/onshore × fenêtre et coefficient de marée), les **webcams live**, la température d'eau traduite en épaisseur de combinaison (`4/3 mm` + chaussons + wax), les courants de baïne, et un mode adapté au fait qu'il **n'a pas son téléphone dans l'eau**. Et nous voulons ce même niveau d'initié chirurgical pour **chacune des 88 activités humaines** ci-dessous — y compris les angles morts que seul un pratiquant chevronné connaît.

## RÈGLES ABSOLUES (NON NÉGOCIABLES)
1. **Recherche Web réelle obligatoire (OSINT éthique 100 % légal)** : Ne récite JAMAIS de généralités tièdes de mémoire. Appuie-toi sur la recherche Web dans les vraies communautés de passionnés (subreddits spécialisés, forums fédéraux, Camptocamp, etc.), la documentation officielle des fédérations, la littérature scientifique publiée, et les **avis publics 1★ à 3★** des applications concurrentes pour identifier ce qui frustre les utilisateurs et ce qui est enfermé derrière des paywalls abusifs. Zéro scraping illégal ou contournement de sécurité.
2. **Contrainte stricte `0 €` (Open-Data & Calcul Local)** : Toute donnée météo, marine, hydrologique, nivologique, cartographique, astronomique ou webcam proposée DOIT pointer vers une vraie source gratuite et légale (ex. variables exactes Open-Meteo Marine/Forecast/Soil/Air/Flood/Pressure-Levels, bouées NOAA/Copernicus/Candhis, Vigicrues/Hub'Eau/USGS, EAWS/BERA open-data, clés/tags exacts OpenStreetMap Overpass, calcul local d'inclinaison/azimut solaire via tuiles DEM AWS Terrarium, NOAA SWPC KP, EEA Bathing Water, flux webcams publics ouverts/institutionnels/OSM `contact:webcam`). Précise toujours les limites de couverture et le fallback mondial gratuit.
3. **Réalité physique du terrain & du téléphone** : Ne suppose jamais aveuglément un suivi GPS téléphone en direct. Identifie où se trouve réellement l'appareil (dans l'eau sans téléphone = montre ou check parking avant + journal après ; au fond d'un bidon étanche en canyon ; mains pleines de magnésie en bloc ; moufles par -15 °C ; écran rouge obligatoire la nuit en astrophoto pour préserver la vision scotopique).
4. **Zéro blabla, 100 % précision chiffrée** : Donne les vraies formules, les vrais seuils numériques (nœuds, mètres, secondes de période, °C, m³/s, degrés de pente, classes/cotations mondiales), les vraies clés OSM (`key=value`) et le vrai vocabulaire d'initié (ainsi que les erreurs d'amateur qui détruisent instantanément la crédibilité).
5. **Découverte proactive** : Si dans une escouade tu détectes une activité humaine importante oubliée ou une sous-discipline qui exige ses propres règles météo/matériel, signale-la et ajoute sa fiche complète à la fin de l'escouade avec le tag `[BONUS_EXPERT]`.

---

## INVENTAIRE DES 12 ESCOUADES & 88 ACTIVITÉS (`slugId` canoniques à respecter)

- **ESCOUADE 01 — Course, Trail & Athlétisme (8)** :
  `running` (Course route 5k–Marathon), `track_athletics` (Piste 400 m & fractionné VMA), `trail_running` (Trail court/moyen < 42 km), `ultra_trail` (Ultra-Trail > 50 km), `skyrunning_kv` (Kilomètre Vertical & Skyrunning), `treadmill_running` (Course sur tapis connecté FTMS), `cani_trail_run` (Cani-cross & Cani-trail), `course_orientation` (Course d'orientation & Rogaining).
- **ESCOUADE 02 — Rando, Trek, Pèlerinage & Marche (8)** :
  `hiking` (Randonnée journée), `trekking_bivouac` (Trek & grande itinérance multi-jours), `fastpacking` (Fastpacking ultra-léger MUL), `pilgrimage` (Pèlerinages au long cours : Compostelle, Via Francigena, Kumano Kodo…), `walking` (Marche active & urbaine), `nordic_walking` (Marche nordique), `cani_rando` (Randonnée avec chien), `family_stroller_hike` (Balade famille, porte-bébé & poussette tout-terrain).
- **ESCOUADE 03 — Vélo, Gravel, VTT & Glisse Urbaine (10)** :
  `road_cycling` (Vélo de route & cyclosportive), `gravel_cycling` (Gravel), `bikepacking_touring` (Bikepacking & cyclotourisme sacoches), `mtb_xc_trail` (VTT XC & Trail), `mtb_enduro_dh` (VTT Enduro & Bike Park DH), `ebike_road_trek` (VAE Route & VTC), `emtb` (VTTAE), `bike_commute` (Vélotaf & vélo cargo), `skate_roller_longboard` (Longboard, Skate, Surfskate & Roller rando), `indoor_cycling` (Home-Trainer FTMS / ERG).
- **ESCOUADE 04 — Surf, Vagues, Vent & Foil Océanique (7)** :
  `surf_shortboard_longboard` (Surf shortboard, mid-length & longboard), `bodyboard_bodysurf` (Bodyboard & Bodysurf shorebreak/dalles), `surf_foil_downwind` (Surf Foil, SUP Foil, Pump Foil & Downwind), `kitesurf` (Kitesurf twin-tip, strapless & big air), `wingfoil` (Wingfoil), `windsurf` (Planche à voile / Windsurf), `land_sand_yachting` (Char à voile, Landkite & Mountainboard).
- **ESCOUADE 05 — Eau Calme, Eau Vive, Voile & Monde Sous-Marin (13)** :
  `kayak_sea_lake` (Kayak mer & lac), `kayak_whitewater` (Kayak eau vive & Rafting), `packraft` (Packraft hybride marche + rivière), `canoe_bivouac` (Canoë-camping itinérant), `stand_up_paddle` (Stand-Up Paddle balade & race), `rowing_outdoor` (Aviron outdoor), `indoor_rowing` (Rameur indoor FTMS), `sailing` (Voile légère, catamaran & croisière habitable / mouillages), `swim_pool` (Natation piscine), `swim_open_water` (Natation eau libre), `ice_cold_swimming` (Nage en eau froide / Ice swimming), `scuba_diving` (Plongée bouteille), `freediving_snorkeling_spear` (Apnée, Snorkeling récifs & Chasse sous-marine).
- **ESCOUADE 06 — Montagne, Alpinisme, Escalade, Canyon & Sous-Terre (8)** :
  `mountaineering` (Alpinisme neige, glace, mixte & arêtes), `ice_climbing` (Cascade de glace & Dry-tooling), `rock_climbing_outdoor` (Escalade falaise couenne & grande voie), `bouldering` (Escalade de bloc outdoor), `indoor_climbing` (Escalade en salle bloc & voie), `via_ferrata` (Via Ferrata), `canyoning` (Canyoning), `speleologie` (Spéléologie).
- **ESCOUADE 07 — Neige, Ski, Backcountry & Polaire (8)** :
  `ski_touring` (Ski de randonnée), `splitboard` (Splitboard), `alpine_ski` (Ski alpin & Freeride station), `snowboard` (Snowboard), `nordic_ski` (Ski de fond classique & skating), `snowshoeing` (Raquettes à neige), `snowkite_speedriding` (Snowkite & Speedriding), `polar_pulka_mushing` (Raid nordique pulka & chiens de traîneau / Mushing).
- **ESCOUADE 08 — Air, Vol Libre & Vent (4)** :
  `paragliding_hike_fly` (Parapente, Marche & Vol & Vol bivouac), `hang_gliding_sailplane` (Deltaplane & Vol à voile / Planeur), `skydiving_wingsuit` (Parachutisme, Wingsuit & Base Jump), `fpv_drone_outdoor` (Drone FPV & prise de vue cinématique outdoor).
- **ESCOUADE 09 — Cheval, Vanlife, Overlanding & Route Mythique (5)** :
  `equestrian_trail` (Randonnée équestre & endurance), `vanlife_camper` (Vanlife, Fourgon aménagé & Camping-car), `overlanding_4x4` (Raid 4x4 & pistes Overlanding), `moto_trail_adv` (Moto Trail / Adventure type TET & Roadtrip moto), `roadtrip_scenic` (Roadtrip panoramique & trains mythiques).
- **ESCOUADE 10 — Nature, Ciel Étoilé, Faune, Pêche & Cueillette (7)** :
  `astrophotography_stargazing` (Astrophotographie, Voie Lactée & Chasse aux aurores), `landscape_golden_photo` (Photo paysage, heure dorée, alignements & mers de nuages), `wildlife_birdwatching` (Ornithologie, Affût animalier & Safari éthique), `foraging_mycology` (Cueillette champignons, plantes sauvages & botanique), `angling_fishing` (Pêche mouche, leurre, carpe & mer), `bushcraft_survival` (Bushcraft & vie sauvage), `wild_swimming_hot_springs` (Baignade sauvage, cascades & sources chaudes naturelles).
- **ESCOUADE 11 — Force, Prépa Physique, Multisport & Import (5)** :
  `multisport_enchainement` (Triathlon, Swimrun, Duathlon & Raid multisport), `strength_weights` (Musculation, Calisthénie outdoor & Prépa physique spécifique), `hiit_cardio` (HIIT, Cross-training & Hyrox), `yoga_pilates` (Yoga plein air, Mobilité & Breathwork / cohérence respiratoire), `manual_generic_import` (Import universel montres GPS, compteurs vélo & ordinateurs de plongée).
- **ESCOUADE 12 — Accessibilité Universelle, Handisport & Rééducation (5)** :
  `wheelchair_handbike` (Fauteuil tout-terrain FTT, Cimgo, Joëlette & Handbike), `visually_impaired_guiding` (Course & randonnée guidée déficience visuelle / binôme), `rehab_physio_mobility` (Kiné & mobilité post-blessure confidentielle RGPD Art. 9), `rehab_physio_walk` (Reprise marche thérapeutique confidentielle RGPD Art. 9), `senior_gentle_longevity` (Marche douce longévité, fraîcheur/bancs & Sylvothérapie).

---

## FORMAT DE SORTIE OBLIGATOIRE PAR ACTIVITÉ (10 RUBRIQUES STRICTES)

Pour CHAQUE activité de la cible demandée, rédige une fiche dense, concrète et sans aucun remplissage creux, suivant exactement ces 10 rubriques numérotées :

### `[slugId]` — Nom de l'activité
1. **Culture, Codes & Jargon d'Initié** : sous-disciplines, systèmes de cotation mondiaux exacts (FR, US, UIAA, EAWS, IOF, etc.), argot terrain authentique, et **faux-pas d'amateur à bannir absolument** de l'interface.
2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** : les 1 à 3 apps de référence mondiales, prix/verrous de leur paywall, les **3 pires frustrations des utilisateurs** (issues des avis 1★–3★ et forums), et la fonctionnalité décisive qui fait basculer immédiatement l'utilisateur chez nous gratuitement.
3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - Formule mathématique ou arbre de décision précis d'un **score de conditions (ex. 1 à 5★ ou indice /100)** avec seuils chiffrés.
   - Yeux & capteurs live indispensables avant d'y aller (**webcams live**, bouées, balises vent, limnigraphes, nivôses, radars, couverture nuageuse par étage, marées…) + **sources Open-Data `0 €` exactes** (nom de l'API, variables précises, fallback mondial).
4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** : pièges mortels spécifiques que les débutants ignorent, contraintes légales/saisonnières, protection du vivant (floutage GPS espèces/spots fragiles) et numéro/protocole de secours exact.
5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - Choisis l'archétype principal : `LIVE_PHONE_HUD` | `POCKET_VOICE_LOCKSCREEN` | `WATCH_FIRST_NO_PHONE` | `STATIONARY_SPOT_LOGGER` | `UNDERGROUND_NO_GPS` | `ITINERANT_BASECAMP`.
   - Détaille les contraintes physiques d'interaction (eau salée, gants/moufles, magnésie, plein soleil, nuit noire vision rouge, économie batterie extrême, hors-réseau).
6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - Les **3 KPIs prioritaires en direct** (ou en log post-session si sans téléphone).
   - Les **métriques expertes post-session** (avec formules scientifiques ou algorithmes de détection, ex. détection auto vague/remontée mécanique/virage piscine).
   - Les **métriques génériques INTERDITES** qui feraient passer l'app pour amateur.
7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** : style de carte idéal, couches métier indispensables (bathymétrie, inclinaison DEM >30°, azimut solaire paroi, espaces aériens, barres de hauteur…) et tags OSM exacts (`clé=valeur`).
8. **Matériel, Quiver & Usure Intelligente** : règles déterministes reliant la météo/terrain au matériel du jour (ex. T° eau → mm néoprène ; vent × poids → m² d'aile ; T° neige → fart), unité pertinente d'usure/réforme EPI (km, heures, chutes, cycles) et équipements critiques souvent oubliés.
9. **Check-in Communautaire Live & Planification Voyage** :
   - Les **4 boutons de report terrain en 1 tap** les plus utiles pour la communauté (ex. *Glassy / Méduses / Rocher humide / Fontaine à sec*).
   - Règles pour un planificateur d'itinéraire/voyage IA (rythme journalier réaliste, saisonnalité mondiale, logistique navette point A→B, transport bagages hors-gabarit avion/train).
10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** : synthèse compacte en 7 lignes montrant quoi injecter dans des blocs d'interface génériques réutilisables :
    - `SpotConditionBadge` : ...
    - `LiveEyePreview` : ...
    - `GearOfTheDayPill` : ...
    - `SessionPrimaryKpis` : ...
    - `SafetyRedFlagBanner` : ...
    - `CommunitySpotPulse` : ...
    - `ShareTrophyCard` : ...

---

## CIBLE D'EXÉCUTION POUR CETTE SESSION
Traite en profondeur absolue (sans résumer ni grouper plusieurs activités dans une seule fiche) : **[REMPLACER ICI PAR : « ESCOUADES 01 et 02 » … ou « TOUTES LES ESCOUADES 01 À 12 » si mode Deep Research long]**
```
