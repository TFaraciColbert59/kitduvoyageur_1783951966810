# Escouade 03 — Vélo, Gravel, VTT & Glisse Urbaine (`03-cycling-gravel-mtb-urban-glide.md`)

> **Couverture** : 10 activités canoniques (`road_cycling`, `gravel_cycling`, `bikepacking_touring`, `mtb_xc_trail`, `mtb_enduro_dh`, `ebike_road_trek`, `emtb`, `bike_commute`, `skate_roller_longboard`, `indoor_cycling`).
> **Sources d'infiltration croisées** : `r/Velo`, `r/gravelcycling`, `r/bikepacking`, `r/MTB`, `r/longboarding`, modèles physiques Coggan (NP/IF/TSS) & Martin et al. (1998), calculateurs d'impédance pneumatique SILCA / SRAM AXS, échelle Singletrail-Skala `S0–S5`, avis publics 1★–3★ Komoot / Trailforks / Strava / Geovelo / Zwift.

---

### `road_cycling` — Vélo de Route & Cyclosportive

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Sortie peloton/club, cyclosportive haute montagne (*Étape du Tour, Marmotte*), contre-la-montre / aérodynamisme.
   - **Cotations & Jargon** : Cols **Catégorie 4 → 1 → HC (Hors Catégorie)**, *W/kg* (`3,0 W/kg` cyclosportif solide, `4,0+` élite amateur, `6,0+` WorldTour), *FTP* (*Functional Threshold Power*), *NP* (*Normalized Power*), *IF* (*Intensity Factor*), *TSS*, *courbe MMP* (*Mean Maximal Power* 5s / 1min / 5min / 20min), *bordure* (éventail par vent de côté), *ratonner* vs *prendre un relais*, *fringale*, *pause boulangerie / café*, *radar arrière Garmin Varia*.
   - **Faux-pas d'amateur à bannir** : Afficher des `min/km` au lieu de **`km/h` + `Watts` + `VAM m/h` en col**, ou tracer une boucle « route » qui envoie des pneus lisses de `28 mm` sur `3 km` de chemin empierré agricole faute d'avoir filtré `surface=asphalt` !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **Strava** (`~60–80 €/an` pour la courbe de puissance, segments cols live et routage heatmap), **Komoot** (packs cartes payants + abonnement Premium pour météo sur le parcours), **myWindsock** (payant pour l'impact du vent sur un GPX).
   - **Killer Feature LKDV `0 €`** : **Analyseur Aéro-Météo du Parcours type « myWindsock gratuit »** montrant kilomètre par kilomètre où le vent sera de face, de 3/4 bordure ou dans le dos au retour (règle sacrée cycliste : **partir face au vent, rentrer vent dans le dos !**), couplé au statut **Ouvert / Fermé en direct des grands cols routiers** + `powerCurve` (`cycling-physics-v1` déjà dans LKDV) !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Route (`1 à 5★`)** : Rafales latérales (`wind_gusts_10m > 45 km/h` = danger d'embardée mortelle avec jantes carbone hautes `>= 50 mm` en descente de col !), chaussée humide/verglas dans les épingles à l'ombre, ouverture hivernale/printanière des cols > 1 500 m, et visibilité brouillard.
   - **Sources `0 €`** : Open-Meteo Forecast multi-points (`wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m`, `precipitation_probability`), Webcams de cols publics (`DIR / Vegvesen / Windy v3`), OSM `access:conditional` hivernal des cols.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Tunnels routiers alpins longs non éclairés (`tunnel=yes`, `lit=no`)** : sans feu arrière flash diurne puissant (`>= 65 lumens`), le cycliste entrant du plein soleil dans un tunnel sombre devient invisible pendant 4 secondes aux automobilistes ! Alerte vocale `500 m` avant tout tunnel > `150 m` sur la trace !
   - **Redescente de col glacée** (`70 km/h` à `2 200 m` trempé de sueur = refroidissement éolien `-8 °C` et tétanie des doigts sur les leviers de frein). Secours : détection de chute accéléromètre/décélération brutale + `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` fixé sur cintre (support type QuadLock plein soleil → contraste maximal antireflet mode clair LKDV `#FBFAF6` / `#172B24`) OU import/compagnon compteur GPS (Garmin Edge / Wahoo / Hammerhead) + capteurs BLE Puissance `0x1818`, Cadence/Vitesse `0x1816` et Cardio `0x180D`.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (km/h)` · `Puissance lissée 3s (W ou W/kg estimé physique)` · `Profil du Col en cours (Pente % à 200m + Reste sommet)`.
   - **Métriques expertes post-session** : `NP`, `IF`, `TSS`, `Facteur de Variabilité (VI = NP / Puissance moy : < 1,05 = gestion chrono parfaite)`, catégorisation auto des cols (`analyzeClimbs` Cat 1–HC, VAM), records de la courbe MMP (`5s`, `1m`, `5m`, `20m`, `60m`).
   - **Métriques INTERDITES** : Allure `min/km` ou pas podométriques.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `highway=tertiary|unclassified|secondary` `` avec `` `surface=asphalt|paved` `` et `` `smoothness=excellent|good` ``, évitement strict de `` `highway=trunk|motorway` `` et `` `surface=gravel|unpaved` ``, `` `mountain_pass=yes` ``, `` `tunnel=yes` ``, `` `amenity=drinking_water|cafe|bicycle_repair_station` ``, `` `shop=bakery|bicycle` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Calculateur Pression Route & Météo (`LKDV_GEAR_TAXONOMY`)** : Pression Tubeless / Chambre TPU selon poids système + section réelle (`28 mm` vs `32 mm`), coupe-vent gilet sans manches pliable en poche maillot obligatoire dès col `> 1 000 m`, manchettes/jambières sous `14 °C`, feu arrière flash radar. Suivi d'usure précis au km : **chaîne (`3 000–5 000 km`, cire vs huile)**, **pneus arrière (`4 000 km`)**, **plaquettes disque (`2 500 km` montagne)**.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Gravillons DDE en virage !* · *Col ouvert & sec* · *Travaux / Route barrée* · *Fontaine / Boulangerie pépite*.
   - **Règles Compas Voyage** : Boucles de `60 à 160 km` conçues pour **finir vent dans le dos**, intégrant un arrêt café/boulangerie à mi-parcours et vérifiant les dates d'ouverture des grands cols mythiques.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Col Ouvert · Vent 14 km/h (Face aller / Dos retour) · Bitume sec`
    - `LiveEyePreview` : `Profil ClimbPro du Col (8,4 km @ 7,8% · Cat 1) + Webcam Sommet`
    - `GearOfTheDayPill` : `Pneus 28mm (4,6 / 4,9 bar) + Gilet coupe-vent descente + Feu tunnel`
    - `SessionPrimaryKpis` : `Vitesse (km/h) · Puissance 3s (W) · Reste Col & Pente %`
    - `SafetyRedFlagBanner` : `Tunnel sombre 420m au km 31 (Allumer feu) · Gravillons signalés D902`
    - `CommunitySpotPulse` : `Bitume billard · Fontaine place de l'église OK · Zéro gravillon`
    - `ShareTrophyCard` : `94 km · +2 180 m D+ · 28,4 km/h · NP 235 W (3,4 W/kg) · 2 Cols Cat.1`

---

### `gravel_cycling` — Vélo Gravel (Pistes, Chemins Blancs & All-Road)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Champagne gravel* (chemins blancs roulants `grade1/grade2`), *Chunky / Underbiking* (cailloux & singletracks souples avec cintre route évasé *flare*), courses ultra-gravel (*Unbound, The Traka*).
   - **Jargon authentique** : *Ratio Pavé / Unpaved (%)*, *Tubeless + préventif latex + mèches (« bacon strips »)*, *pneus `40 à 50 mm`*, *jantes Hookless (sans crochets)*, *Hike-a-bike* (poussage cauchemardesque quand une app t'envoie dans un ravin VTT enduro avec un gravel !), *peanut butter mud* (argile collante qui bloque les haubans et arrache la patte de dérailleur !).
   - **Faux-pas d'amateur à bannir** : Traiter tous les chemins « non goudronnés » comme identiques ! Entre un chemin de halage calcaire (`tracktype=grade1`, `32 km/h`) et un sentier forestier défoncé par les débardeurs (`tracktype=grade5`, `5 km/h` à pied), il y a un monde.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/gravelcycling`)** : **Komoot** est surnommé sur Reddit *« The Hike-a-Bike Generator »* parce qu'il route régulièrement des vélos gravel sur des sentiers pédestres à marches ou ronces infranchissables dès qu'OSM indique `highway=path` sans vérifier `mtb:scale` !
   - **Killer Feature LKDV `0 €`** : **Indice de Roulabilité Gravel Certifié (`G1 Champagne → G4 Underbiking`, zéro piège `mtb:scale >= 2`)** + **Calculateur Physique de Pression Tubeless (modèle d'impédance type SILCA/SRAM ajusté à l'humidité du sol Open-Meteo `soil_moisture_0_to_7cm` et plafond de sécurité Hookless `<= 5,0 bar / 72 PSI`)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Pression Gravel & Alerte Argile (`1 à 5★`)** :
     - Si `soil_moisture_0_to_7cm > 0,40 m³/m³` sur sol argileux après `> 15 mm` de pluie : **Alerte « Boue Collante / Bourrage Cadre »** + baisse conseillée de `-0,25 bar (-3,5 PSI)` pour le grip.
     - Répartition de charge `47 % Avant / 53 % Arrière` sur le poids système total (`cycliste + vélo 9,5 kg + sacoches/bidons`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Déjantage explosif sur jante Hookless** si gonflé au-delà de `5,0 bar (72,5 PSI)` ou pneu non certifié Hookless.
   - **Casse de patte de dérailleur (`UDH` ou propriétaire)** dans la boue épaisse ou branche à `25 km` de toute gare, et barbelés/chiens de ferme isolée.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` sur support amorti anti-vibrations (les vibrations haute fréquence de la tôle ondulée *washboard* détruisent la stabilisation optique OIS des iPhones sans amortisseur !) ou compteur cintre.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance restante & % Piste à venir` · `Vitesse (km/h)` · `Prochain point d'eau / ravito`.
   - **Métriques expertes post-session** : Répartition exacte des surfaces roulées (`% Asphalte`, `% Chemin blanc G1-G2`, `% Singletrack G3`), vitesse moyenne séparée Route vs Piste, indice de secousses.
   - **Métriques INTERDITES** : Pénaliser la vitesse moyenne globale d'une sortie à `75 %` de gravier en la comparant aux sorties 100 % route bitumée !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `highway=track|bridleway|cycleway|unclassified` ``, `` `tracktype=grade1|grade2|grade3` ``, `` `surface=gravel|fine_gravel|compacted|dirt|unpaved` ``, `` `smoothness=good|intermediate` ``, **exclusion stricte** de `` `mtb:scale=2|3|4|5` ``, `` `sac_scale=mountain_hiking` `` et `` `highway=steps` `` !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Réparation Tubeless obligatoire (`LKDV_GEAR_TAXONOMY`)** : Kit mèches + outil fourchette, cartouche `CO2` + mini-pompe volume (le CO2 fige parfois certains préventifs ammoniaqués sur le long terme !), attache rapide chaîne + **patte de dérailleur de secours**, suivi de **renouvellement du liquide préventif Tubeless tous les `90 à 120 jours`** (il sèche dans le pneu sans prévenir !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Gravier roulant (Champagne)* · *Boue collante (bourrage)* · *Piège poussage (Hike-a-bike)* · *Arbre tombé / Chasse*.
   - **Règles Compas Voyage** : Étapes de `60 à 110 km/j`, connexion directe aux gares TER acceptant les vélos non démontés.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Pistes Sèches · 72% Gravier (G1-G2) · Zéro Hike-a-Bike vérifié`
    - `LiveEyePreview` : `Barre de surfaces colorée (28% Bitume · 62% Chemin blanc · 10% Single)`
    - `GearOfTheDayPill` : `Pneus 42mm Tubeless : 2,1 bar AV / 2,3 bar AR · Kit mèches OK`
    - `SessionPrimaryKpis` : `Trace & Bifurcations · Vitesse (km/h) · Reste 34 km (dont 24 piste)`
    - `SafetyRedFlagBanner` : `Rappel support cintre amorti (OIS caméra) · Liquide Tubeless >90j`
    - `CommunitySpotPulse` : `Chemin sec & rapide · Pas de boue argileuse · Fontaine km 28 OK`
    - `ShareTrophyCard` : `82 km Gravel (74% Unpaved) · +1 140m D+ · Zéro crevaison`

---

### `bikepacking_touring` — Bikepacking & Cyclotourisme au Long Cours

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Bikepacking léger sans porte-bagages** (sacoche de selle *seatpack* + cadre *framebag* + cintre *harness* sur pistes/montagne) vs **Cyclotourisme classique** (4 sacoches étanches type Ortlieb sur porte-bagages le long des EuroVelo / canaux).
   - **Jargon authentique** : *EuroVelo (`EV1 Vélodyssée`, `EV6 Loire/Danube`, `EV17 ViaRhôna`)*, *moyeu dynamo (`SON28 / Shimano` + chargeur tampon USB)*, *Warmshowers* (hospitalité entre voyageurs à vélo), *Accueil Vélo*, *eau des cimetières* (astuce universelle en France/Europe : chaque cimetière municipal a un robinet d'eau potable gratuit ouvert 24h/24 !), *démontage housse train/carton vélo aéroport*.
   - **Faux-pas d'amateur à bannir** : Ignorer le gabarit et le poids (`22 à 35 kg` vélo chargé) en envoyant un cyclotouriste à sacoches franchir des **chicanes anti-scooter ou des escaliers de passerelle SNCF sans rampe goulotte** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Komoot** (paywall multi-jours), **Cycle.travel** (excellent routage calme mais interface web/app rustique sans gestion matériel ni budget ni train).
   - **Killer Feature LKDV `0 €`** : **Compas Bikepacking Intégral** combinant les vraies **EuroVelo / Voies Vertes**, la carte des **points d'eau 24/24 (cimetières + fontaines)**, les **abris/bivouacs légaux + campings Accueil Vélo**, les **gares acceptant les vélos montés** (`transitousClient.ts`), et le bilan énergétique **Dynamo / Solaire / Powerbank** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Fenêtre Multi-Jours (`1 à 5★`)** : Sens du vent dominant synoptique sur `3 à 15 jours` (ex. descendre la Vallée du Rhône avec le Mistral dans le dos = `5★` magique ; la remonter contre `70 km/h` de Mistral = enfer absolu !), températures nocturnes bivouac et jours fériés/dimanches après-midi (épiceries de campagne fermées !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Rupture de rayons roue arrière** sous surcharge mal équilibrée + **vol du vélo en 30 secondes devant la boulangerie** (1re cause de fin brutale d'un voyage au long cours → rappel antivol cadre + alarme mouvement téléphone/capteur !).
   - **Règles bagage vélo train/avion** (`cabinAllowed: 'soute_uniquement'` carton vélo dégonflé pédales démontées + **interdiction stricte des cartouches CO2 et batteries VAE > 160 Wh en avion IATA** !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` + `LIVE_PHONE_HUD` basse consommation (alimenté en roulant au-delà de `15 km/h` par moyeu dynamo `3 W` ou sur *powerbank* `20 000 mAh` dans la sacoche *top-tube*).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Km restants jusqu'au Bivouac/Camping` · `Prochain Ravitaillement ouvert avant fermeture (horaires OSM !)` · `Eau potable 24/24 la plus proche`.
   - **Métriques expertes post-session** : Carnet d'expédition étape par étape (`J1..Jn`), budget quotidien (`Bivouac 0 €` vs camping municipal `8 €`), pays/régions traversés, kg de CO₂ évités vs avion/auto.
   - **Métriques INTERDITES** : Juger un voyageur chargé à `16 km/h` de moyenne sur des critères cyclosportifs.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=bicycle` `` (`network=icn|ncn|rcn`, EuroVelo), `` `highway=cycleway` ``, `` `amenity=drinking_water|Compressed_air|bicycle_repair_station|shelter` ``, `` `landuse=cemetery` `` (astuce eau potable !), `` `tourism=camp_site|wilderness_hut` ``, `` `shop=bicycle|supermarket|bakery` `` (`opening_hours=*`), détection de `` `barrier=cycle_barrier|stile` `` problématiques avec remorque/sacoches larges.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Répartition des masses (`LKDV_GEAR_TAXONOMY`)** : Lourd au centre bas dans le *framebag* (eau, outils, cuisine), volumineux léger compressé au cintre (couchage) et sous selle (vêtements), zéro sac à dos lourd qui détruit le périnée/ischions ! Ajout rayons de rechange à la longueur exacte + huile chaîne longue durée.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Robinet eau ouvert 24/24* · *Spot bivouac plat & discret* · *Chicane infranchissable sacoches* · *Borne réparation vélo fonctionnelle*.
   - **Règles Compas Voyage** : `dayKm: [45, 75, 110]`, sens de traversée aligné sur les vents dominants saisonniers, et règles exactes SNCF/Deutsche Bahn/avion pour le transport du vélo.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Étape J4 EuroVelo · Vent arrière +18 km/h · Épicerie ouverte jusqu'à 19h30`
    - `LiveEyePreview` : `Tracé Voie Verte + Eau 24/24 + Bivouacs/Campings Accueil Vélo`
    - `GearOfTheDayPill` : `Set Sacoches équilibré (11,2 kg) · Antivol + Recharge Top-Tube`
    - `SessionPrimaryKpis` : `Vers Bivouac (28 km) · Ravito avant fermeture (9 km) · Eau (3,5 km)`
    - `SafetyRedFlagBanner` : `Dimanche 13h : dernière épicerie ouverte à 9 km avant ce soir !`
    - `CommunitySpotPulse` : ` Eau cimetière active · Halage roulant · Camping cyclistes 7 €`
    - `ShareTrophyCard` : `Traversée Bikepacking · 640 km en 8 jours · 5 nuits bivouac · 0 € essence`

---

### `mtb_xc_trail` — VTT Cross-Country (XC) & All-Mountain / Trail

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : XC Olympique / Marathon (`XCO / XCM`, débattement `100–120 mm`), Downcountry / Trail / All-Mountain (`130–150 mm`).
   - **Cotations mondiales** : **Singletrail-Skala (`S0` à `S5` = OSM `mtb:scale=0..5`)** + **FFC VTT (Vert / Bleu / Rouge / Noir)** + **IMBA** (Cercle vert / Carré bleu / Losange noir / Double diamant noir).
   - **Jargon authentique** : *Single* (*singletrack*), *flow*, *dalle*, *marche / drop*, *racines mouillées (patinoire !)*, *coup de cul* (`mtb:scale:uphill`), *tige de selle télescopique (dropper post)*, *SAG suspension (`20–30 %`)*, *pincement / burp tubeless*, *shaper / trailbuilding respectueux*.
   - **Faux-pas d'amateur à bannir** : Tracer une boucle VTT sur `80 %` de piste forestière large 4×4 monotone ou de route au lieu de privilégier le **ratio de vrais singletracks joueurs**, ou envoyer rouler sur des singles argileux détrempés l'hiver (ce qui creuse des ornières irréversibles et met les trailbuilders locaux en furie : règle **« No Dig, No Ride / Don't Ride Muddy Clay »**) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/MTB`)** : **Trailforks** était gratuit et alimenté bénévolement par des milliers d'associations VTT locales… avant son rachat par Outside qui a **verrouillé la carte hors d'un minuscule carré derrière un abonnement à `~36–60 €/an`**, provoquant une révolte mondiale des vététistes ! **UtagawaVTT** (excellent en France mais vieillissant et franco-centré).
   - **Killer Feature LKDV `0 €`** : **Carte Mondiale Gratuite & Hors-Ligne des Singletracks colorés par difficulté `S0 → S5` (`Waymarked MTB + OSM mtb:scale`)** + **Indice d'Adhérence du Sol (« Hero Dirt vs Boue Destructrice »)** calculé via `soil_moisture_0_to_7cm` et les reports communautaires !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice « Hero Dirt » (`1 à 5★`)** : Le graal absolu du VTTiste est le *Hero Dirt* (`soil_moisture` intermédiaire `0,18–0,28 m³/m³` : terre souple qui accroche sans coller ni poussiérer !). Si sec extrême (`< 0,10`) = *dusty/fuyant* ; si saturé (`> 0,38`) après pluie sur racines calcaires/argile = **2★ Racines verglacées → privilégier les secteurs granitiques/sablonneux drainants** !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **OTB (*Over The Bars* — soleil par-dessus le cintre)** sur marche non vue (`S3`), **racines obliques humides**, **arbres tombés à hauteur de cou après coup de vent**, et **période de chasse en battue** (gilet/maillot haute visibilité + clochette VTT type *Timber Bell* pour prévenir piétons et chasseurs sans gâcher le silence !). Secours : détection d'impact + géolocalisation précise sous canopée dense (`112`).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` (en VTT technique, un téléphone sur le cintre vole au premier OTB ! La majorité des riders gardent le téléphone protégé dans la poche dorsale/banane *hip-pack* et le consultent en haut des intersections, ou utilisent une montre/petit GPS potence).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `D+ / D- cumulés (m)` · `Distance & Prochaine bifurcation single` · `Difficulté du segment à venir (S0–S4)`.
   - **Métriques expertes post-session** : `% Singletrack réel`, temps et fluidité dans les descentes techniques, nombre de descentes nommées parcourues, calories ajustées au gainage permanent du haut du corps.
   - **Métriques INTERDITES** : Comparer la vitesse moyenne (`12,5 km/h` en vrai VTT montagne technique est excellent !) à du vélo de route.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=mtb` ``, `` `mtb:scale=0|1|2|3|4|5` ``, `` `mtb:scale:uphill=0..5` ``, `` `mtb:scale:imba=*` ``, `` `bicycle=yes|designated|permissive` `` (respect strict de `` `bicycle=no` `` sur sentiers piétons interdits !), `` `amenity=bicycle_wash` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Réglages & Entretien critique (`LKDV_GEAR_TAXONOMY`)** : Pression pneus (`1,3 à 1,7 bar` en `29×2.4"` Tubeless), **aide-mémoire personnel des clics de suspension** (pression PSI fourche/amortisseur + clics Rebond/Compression stockés dans la fiche vélo LKDV pour ne jamais les oublier !), et compteur d'**heures de roulage pour l'entretien fourche/amortisseur (`50h` joints bas de fourche / `100–200h` service complet)** + purge freins et scellant !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Hero Dirt (grip parfait !)* · *Arbre tombé en travers du single* · *Racines glissantes / Boue* · *Battue de chasse secteur*.
   - **Règles Compas Voyage** : Orienter vers les sols sablonneux/granitiques drainants après la pluie (ex. Fontainebleau, Vosges grès, Estérel) et éviter les marnes argileuses détrempées.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Hero Dirt (Humidité sol idéale 0.23) · Singles S1-S2 propres`
    - `LiveEyePreview` : `Carte Singletracks colorée S0-S4 (0 € hors-ligne) + Sens de descente`
    - `GearOfTheDayPill` : `29×2.4" (1,45 / 1,60 bar) · Fourche : reste 12h avant entretien 50h`
    - `SessionPrimaryKpis` : `D+ / D- (m) · Difficulté single (S2) · Prochain croisement (320 m)`
    - `SafetyRedFlagBanner` : `Arbre signalé en travers sur "La Crête" il y a 2j · Clochette piétons`
    - `CommunitySpotPulse` : `Terre souple top grip · Zéro chasse · Lavage vélo station OK`
    - `ShareTrophyCard` : `34 km VTT (68% Singletrack S1-S3) · +1 290 m D+ / -1 290 m D-`

---

### `mtb_enduro_dh` — VTT Enduro & Descente Bike Park (DH)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Bike Park DH** (`180–200 mm` double té, pistes shapées par remontées mécaniques : *Flow Line, Jump Line / Tables, Tech Line noire / Pro Line*), **Enduro** (`160–170 mm` : liaisons à la pédale tranquilles non chronométrées + **Spéciales chronométrées descendantes SP1..SP6**).
   - **Jargon authentique** : *Run / Lap*, *berm* (virage relevé), *table vs double / gap* (trou au milieu : mortel si pris trop lentement !), *step-up / step-down*, *rock garden* (pierrier), *arm pump* (tétanie des avant-bras au freinage sur la tôle ondulée *braking bumps*), *navette / shuttle*, *full face* (casque intégral mentonnière MIPS) + *neck brace / dorsale niveau 2*.
   - **Faux-pas d'amateur à bannir absolument** : **Compter les montées en télésiège ou en camionnette navette dans le `D+` sportif du pilote !** Un rider qui fait `8 runs` aux Portes du Soleil veut voir **`8 Runs · -4 200 m de D- pur`** (et `0 m D+` si télésiège, ou le `D+` réel isolé des liaisons pédalées en Enduro) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Strava** compte souvent les remontées télécabine comme du vélo si mal typé ou mélange le temps d'attente dans la queue du télésiège ; **Trailforks** payant.
   - **Killer Feature LKDV `0 €`** : **Découpeur Automatique « Runs vs Remontées / Liaisons »** (`liftDetectionEnabled: true` : toute montée régulière le long d'un `aerialway=*` ou à vitesse motorisée sur route est taguée *Uplift* et exclue du `D+` effort !), chronométrage séparé des **Spéciales Enduro (SP1..SPn)** et carte des **pistes Bike Park officielles** avec statut des remontées !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Bike Park / Enduro (`1 à 5★`)** : Ouverture effective des télésièges été/automne + vent en altitude (arrêt des télécabines dès rafales `> 60–70 km/h`), orage, et état des passerelles bois *North Shore* (ultra-glissantes sous la bruine si non grillagées !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Saut « Gap » pris à l'aveugle au 1er run** → rappel sacré **« Pre-ride, Re-ride, Freeride »** (toujours reconnaître au ralenti le 1er run du matin).
   - **Commotion cérébrale & traumatisme rachidien** : casque intégral certifié **ASTM F1952 (norme DH)** + dorsale homologuée **EN 1621-2** obligatoires. Si choc casque détecté → **marquer le casque à réformer dans `LKDV_GEAR_TAXONOMY`** (mousse EPS écrasée = usage unique !). Secours : **Numéro direct des Bike Patrol / Secours des Pistes de la station** en 1 tap avant même le `112` !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` haute fréquence (`1 Hz` GPS + baromètre + accéléromètre, téléphone rangé dans une poche protégée hors des côtes pour ne pas perforer le thorax en cas de chute !). Consultation uniquement dans la benne du télésiège.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (lus en bas de piste / dans la benne)** : `Nombre de Runs (#N)` · `Dénivelé Négatif cumulé (D- en m)` · `Chronos des Spéciales (SP1..SPn)`.
   - **Métriques expertes post-session** : Vitesse max par piste filtrée Doppler, temps net en descente vs temps en remontée/attente, charge neuromusculaire avant-bras/quadris.
   - **Métriques INTERDITES** : Attribuer `4 500 m D+` de télécabine au score d'endurance aérobie CTL/VO2max du cycliste !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `piste:type=downhill` `` ou `` `route=mtb` `` avec `` `oneway=yes` ``, `` `mtb:scale=2|3|4|5` ``, `` `aerialway=gondola|chair_lift|cable_car` `` (`bicycle=yes`), `` `amenity=bicycle_wash|first_aid` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Usure accélérée DH (`LKDV_GEAR_TAXONOMY`)** : Pneus carcasse **DH / DoubleDown** (`1,6–1,9 bar` + inserts mousse type CushCore anti-pincement jante), contrôle du serrage au couple des axes de pivot après chaque grosse journée Bike Park, plaquettes métalliques frittées (peuvent fondre en `3 jours` de boue alpine !), **contrôle EPI casque intégral ASTM F1952 (`epiControlMandatory: true`)**.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Queue télésiège fluide (<5 min)* · *Tôle ondulée (braking bumps) creusée* · *Passerelles bois glissantes* · *Piste fermée pour shape*.
   - **Règles Compas Voyage** : Aligner strictement les dates du séjour Bike Park sur les dates d'ouverture estivale des remontées VTT (souvent mi-juin à mi-septembre uniquement !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Bike Park Ouvert · 14/15 pistes actives · Passerelles sèches`
    - `LiveEyePreview` : `Plan 3D des Pistes (Verte→Pro Line) + Webcam Télécabine + Attente`
    - `GearOfTheDayPill` : `Intégral ASTM + Dorsale · Carcasse DH (1,7/1,9 bar) · Plaquettes OK`
    - `SessionPrimaryKpis` : `Runs descendus (7) · Cumul D- (-3 840 m) · Chrono dernière SP`
    - `SafetyRedFlagBanner` : `1er Run de chauffe obligatoire (Repérage Gaps) · Secours Pistes 1-tap`
    - `CommunitySpotPulse` : `Zéro attente benne · Berms refaits sur la Bleue · Jet lavage actif`
    - `ShareTrophyCard` : `9 Runs · -4 920 m D- pur (0 m télésiège compté) · 5 Spéciales`

---

### `ebike_road_trek` — Vélo à Assistance Électrique (VAE Route, VTC & Voyage)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : VAE trekking/cyclotourisme (`moteur pédalier 50–85 Nm`, batterie `500–800 Wh`), Vélo de route électrique léger (`moteur moyeu/léger Mahle/TQ/Fazua 40–50 Nm`, `250–360 Wh`, coupure assistance légale UE `25,0 km/h` où l'on roule à la force pure des jambes sur le plat !).
   - **Jargon authentique** : *Consommation en `Wh/km` et `Wh / 100 m D+`*, *Range Extender* (batterie bidon additionnelle `+160 à 250 Wh`), *modes Eco / Tour / Sport / Turbo*, *le mur des 25 km/h*, *chargeur rapide 4A/6A* au restaurant à midi.
   - **Faux-pas d'amateur à bannir** : Afficher l'autonomie constructeur fantaisiste (« 140 km d'autonomie » calculée à plat à 18 km/h par 20 °C !) alors qu'avec `1 200 m D+`, un cycliste de `85 kg`, deux sacoches et `4 °C`, la batterie de `500 Wh` tombe **à 0 % au km 42** et laisse l'utilisateur pousser un vélo mort de `25 kg` en côte (*Range Anxiety*) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Bosch eBike Flow / Mahle** (enfermés dans une seule marque de moteur), **Komoot / Strava** (ignorent la capacité `Wh` réelle du vélo lors du tracé d'un col).
   - **Killer Feature LKDV `0 €`** : **Simulateur Physique Universel d'Autonomie Batterie en `Wh` (toutes marques !)** calculant avant le départ — et recalculant en direct — le `% de batterie prévu à l'arrivée` en intégrant : capacité `Wh`, masse totale $M$, profil `D+` exact ($E_{\text{grav}} = M \cdot g \cdot \Delta h / \eta_{\text{moteur}}$), vent de face Open-Meteo et **perte chimique Li-Ion au froid (`-15 à -25 %` sous `5 °C`)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Bilan Énergétique (`Go / Recharge midi requise / Trop court en Wh`)** :
     $$E_{\text{requise (Wh)}} \approx \frac{M \cdot g \cdot \text{D+}}{3600 \cdot 0,78} \cdot \alpha_{\text{assistance}} + E_{\text{roulement+vent}} \times \frac{1}{\kappa_{\text{froid}}(T)}$$
     Si $E_{\text{requise}} > 0,85 \times E_{\text{batterie}}$, LKDV propose automatiquement soit de passer les 2 premiers cols en **mode Eco**, soit un **arrêt déjeuner avec prise de recharge vélo** à mi-parcours !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Panne sèche batterie loin en montagne**, **sous-estimation de la vitesse d'approche en virage** pour les néo-pratiquants qui grimpent sans effort mais n'ont pas encore les réflexes de freinage en descente avec `26 kg` d'inertie, et **interdiction totale des batteries VAE `> 160 Wh` en avion commercial** (piège majeur en voyage Compas → proposer la location batterie sur place ou train/ferry !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` sur cintre (souvent branché directement sur le port USB-C du display VAE → zéro souci de batterie téléphone !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Batterie estimée à l'arrivée (%)` · `Mode conseillé maintenant (ex. Eco pour passer le 2e col)` · `Vitesse & Reste km/D+`.
   - **Métriques expertes post-session** : Consommation réelle `Wh / 100 m D+`, part d'énergie humaine vs moteur (si capteur BLE disponible), isolation stricte dans les classements VAE dédiés (`motorAssistIsolatedCategory: true` : zéro vol de KOM vélo musculaire !).
   - **Métriques INTERDITES** : Calculer des calories brûlées comme sur un vélo sans moteur (`diviser le coût métabolique par le facteur d'assistance` sauf si FC mesurée !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `amenity=charging_station` `` avec `` `bicycle=yes` `` (bornes de recharge VAE gratuites dans les villages de montagne et voies vertes !), `` `route=bicycle` ``, exclusion absolue des passages de portage (escaliers, barrières étroites `` `barrier=stile|turnstile` `` : impossible de soulever `26 kg` au-dessus d'une barrière !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Spécificités VAE (`LKDV_GEAR_TAXONOMY`)** : Chargeur dans la sacoche sur grande étape, chaîne renforcée certifiée **e-Bike** (le couple de `85 Nm` allonge une chaîne standard en `1 500 km` !), plaquettes disques `203 mm`, housse néoprène isolante batterie en hiver, stockage hivernal batterie entre `30 et 60 %` au sec.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Borne recharge VAE fonctionnelle* · *Resto vélo-friendly (prise OK)* · *Portage impossible avec VAE lourd !* · *Casier batterie sécurisé*.
   - **Règles Compas Voyage** : Interdire le vol aérien avec sa propre batterie VAE dans le planificateur international, privilégier le train/voiture ou la location locale, et garantir une prise chaque soir.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Autonomie Validée : Arrivée estimée avec 24% (Mode Tour · 14°C)`
    - `LiveEyePreview` : `Courbe de décharge Wh projetée sur le profil des 2 cols + Bornes VAE`
    - `GearOfTheDayPill` : `Batterie 625 Wh chargée 100% + Antivol lourd (Chargeur inutile)`
    - `SessionPrimaryKpis` : `Réserve Arrivée (24%) · Vitesse (km/h) · Reste 28 km (+540m)`
    - `SafetyRedFlagBanner` : `Zéro passage à portage vérifié · Classement isolé VAE Fair-Play`
    - `CommunitySpotPulse` : `Borne place mairie active (prises Schuko) · Route propre`
    - `ShareTrophyCard` : `68 km VAE · +1 450 m D+ · Conso 7,2 Wh/km · 21% restants`

---

### `emtb` — VTT à Assistance Électrique (VTTAE)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : VTTAE *Full Power* (`85–105 Nm` type Bosch CX / Shimano EP8 / DJI Avinox, `600–800 Wh`, `22–25 kg`) vs *VTTAE Light* (`50–60 Nm`, `360–430 Wh`, `16,5–19 kg` comportement proche musculaire).
   - **Jargon authentique** : *Mode eMTB / Trail adaptatif*, *Montée technique (« Technical Climb »)* : en VTTAE, la montée sur marches et racines (`mtb:scale:uphill=3..4`) devient un jeu de pilotage aussi excitant que la descente !, *portage (« poussette » assistance marche Walk Assist)*, *touchette sabot moteur* sur marche haute.
   - **Faux-pas d'amateur à bannir** : Envoyer un VTTAE de `24 kg` sur un sentier alpin comportant `300 m D+` de portage sur le dos ou des tourniquets pastoraux, ou ignorer que le terrain meuble/boueux double la consommation en `Wh` par rapport au bitume !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations VTTAE** : Ni Komoot ni AllTrails ne filtrent les **sentiers à portage obligatoire** (`sac_scale=alpine_hiking` ou `mtb:scale:uphill=5`), piégeant régulièrement des vététistes électriques bloqués devant une barre rocheuse avec `24 kg` impossibles à hisser sur les épaules !
   - **Killer Feature LKDV `0 €`** : **Routage « Zéro Portage Épaule + Spécial Montées Joueuses »** combiné au **calculateur `Wh` spécifique tout-terrain** (intégrant le surcoût de résistance au roulement des pneus crampons `2.5"` basse pression et de la boue `+25 % Wh/km` !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score VTTAE (`1 à 5★`)** : Autonomie `Wh` tout-terrain (`~18 à 28 Wh / 100 m D+` en mode Trail/eMTB), portance du sol (un VTTAE de `24 kg` au couple de `85 Nm` creuse les sentiers boueux **2× plus vite** qu'un VTT musculaire → éthique terrain capitale en hiver !), et absence d'interdictions locales spécifiques aux VTTAE (ex. certains sentiers US Forest Service *Class 1 eMTB*).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Coincement sous le vélo lourd en chute seule**, **casse de chaîne en plein effort debout en côte** si passage de 3 vitesses sous `85 Nm` de couple moteur, et **conflits d'usage en montée** (arriver à `22 km/h` sans bruit derrière des randonneurs pédestres → ralentir à allure de marche et saluer systématiquement !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` (poche dorsale/banane sécurisée) + lecture d'embranchement rapide.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `D+ restant vs Capacité Wh restante` · `Difficulté montée/descente (Uphill/Downhill S0–S4)` · `Distance restante`.
   - **Métriques expertes post-session** : Montées techniques franchies sur le vélo (« *Zero-foot climbs* »), `D+` / `D-` totaux isolés en catégorie VTTAE dédiée, usure transmission renforcée.
   - **Métriques INTERDITES** : Mélanger les chronos de montée VTTAE avec les segments VTT musculaire.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=mtb` ``, `` `mtb:scale=0..3` ``, **plafond strict `` `mtb:scale:uphill=0|1|2|3|4` ``** (exclure `5` = portage pur !), `` `barrier=stile|kissing_gate` `` signalés en rouge sur la carte, `` `ebike=no` `` respecté là où réglementé (USA/parcs).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Usure sévère VTTAE (`LKDV_GEAR_TAXONOMY`)** : Chaîne **Shimano Linkglide / SRAM T-Type** (suivi dès `1 200 km`), pneu arrière carcasse **e-MTB / Enduro renforcée** (`usure 1 000–1 500 km`), plaquettes freins 4 pistons disques `203/220 mm` épaisseur `2,0 mm`, maillon rapide + dérive-chaîne obligatoires dans le sac !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Passe 100% sur le vélo (Zéro portage)* · *Barrière infranchissable VTTAE* · *Terrain gras (éviter mode Boost)* · *Recharge possible au refuge/resto*.
   - **Règles Compas Voyage** : Boucles en trèfle autour d'un gîte/station avec recharge à midi permettant d'enchaîner `2 500 à 3 500 m D+` dans la journée avec une deuxième boucle l'après-midi !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Sec & Joueur · Zéro portage épaule · Batterie estimée arrivée 18%`
    - `LiveEyePreview` : `Carte Singles + Montées techniques (Uphill S2-S3) + Obstacles portage`
    - `GearOfTheDayPill` : `750 Wh @ 100% · Pneus 2.5" (1,5/1,7 bar) · Dérive-chaîne + Maillon`
    - `SessionPrimaryKpis` : `Réserve Wh (18% fin) · D+ / D- (m) · Prochaine bifurcation`
    - `SafetyRedFlagBanner` : `Tourniquet étroit au km 14,2 (contournement piste 200m proposé)`
    - `CommunitySpotPulse` : `Tout passe à la pédale · Sol sec · Refuge prête une prise`
    - `ShareTrophyCard` : `46 km VTTAE · +1 890 m D+ · 0 portage · Catégorie e-MTB`

---

### `bike_commute` — Vélotaf, Mobilité Douce & Vélo Cargo

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Vélotaf quotidien toutes saisons, **Vélo Cargo (*Longtail* ou *Biporteur/Triporteur* avec enfants)**, intermodalité vélo pliant (`Brompton`) + train.
   - **Jargon authentique** : *Piste cyclable séparée (« REV / Voie Lyonnaise / VéloPolis / Coronapiste pérennisée »)* vs *bande peinte meurtrière dans la « door zone » (portières)*, *sas vélo / M12 (cédez-le-feu cycliste)*, *arceau en U inversé* vs *pince-roue (« tord-jante » détesté !)*, *consigne sécurisée (Véligo / Parkings gares)*, *pantalon de pluie + surchaussures*.
   - **Faux-pas d'amateur à bannir** : Proposer une piste avec des **barrières anti-intrusion en chicane serrée à un parent en Biporteur Cargo de `2,60 m` de long**, ou ignorer qu'une averse violente démarre dans `12 minutes` alors qu'en partant `10 minutes` plus tôt le cycliste arrive sec au bureau !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Geovelo** (très bon en France mais faible hors d'Europe et sans dimension aventure/écosystème complet), **Google Maps Vélo** (célèbre pour jeter des cyclistes sur des départementales à `80 km/h` avec camions sans accotement !).
   - **Killer Feature LKDV `0 €`** : **Fenêtre Départ « Zéro Pluie 15 min » (RainViewer nowcast)** + **Mode Gabarit Vélo Cargo / Remorque** (évite chicanes serrées, escaliers et pentes extrêmes) + **Protection Vie Privée Domicile/Bureau automatique** (`epzMode: 'dual_home_work'`) + **Compteur CO₂ & Euros économisés** (`computeCommuteCo2Grams` base ADEME `192 g/km`) !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Briefing Flash 3 secondes le matin** : Pluie dans les `45 prochaines minutes` (`0 mm` = tenue civile normale ; `> 0,5 mm` = pantalon pluie), vent de face (prévoir `+4 min` sur le trajet), risque de verglas sur les pistes cyclables non salées (`T_sol <= 1 °C`), et rappel d'éclairage si retour prévu après le coucher du soleil !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Angle mort poids lourds / bus aux carrefours à droite** (1re cause d'accidents mortels urbains : ne jamais remonter un camion par la droite au feu !), **rails de tramway mouillés pris de biais** (`railway=tram` : les franchir à angle franc `> 45°` !), portières de voitures garées, et vol de vélo mal attaché (toujours prendre cadre + roue arrière sur point fixe avec U certifié `FUB 2 roues / Sold Secure Gold`).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` ultra-rapide (zéro friction au départ quotidien) ou `LIVE_PHONE_HUD` lors de la découverte d'un nouveau trajet sûr.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `ETA Heure d'arrivée exacte` · `% Voies sécurisées séparées` · `Pluie sur le trajet (mm)`.
   - **Métriques expertes post-session** : Cumul mensuel/annuel de **kg de CO₂ évités**, **économies carburant (€)**, série de jours vélotafés, contribution anonymisée (hors zones privées domicile/travail !) à la qualité cyclable.
   - **Métriques INTERDITES** : Publier par défaut l'adresse de départ à 08h15 et d'arrivée à 08h42 en public (`defaultVisibility: 'private'` ou double zone d'exclusion EPZ obligatoire !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `highway=cycleway` ``, `` `cycleway=track` `` (séparée physiquement >> `lane` peinte !), `` `oneway:bicycle=no` `` (double-sens cyclable légal !), `` `amenity=bicycle_parking` `` (`bicycle_parking=stands|shed|lockers` vs `wall_loops` pince-roues !), `` `railway=tram` `` (alerte rails glissants par pluie), `` `barrier=cycle_barrier` `` (`maxwidth:physical=*` pour Cargo !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Vélotaf 4 Saisons (`LKDV_GEAR_TAXONOMY`)** : Pneus renforcés anti-crevaison type *Marathon Plus*, garde-boue intégraux + bavette longue, éclairages fixes homologués non clignotants à l'avant (réglementation FR/DE `StVZO`), antivol U `2 roues` + marquage Bicycode enregistré dans sa fiche matériel LKDV en cas de vol !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Verre brisé sur la piste* · *Véhicule garé sur piste cyclable* · *Travaux déviation vélo* · *Arceaux libres ici*.
   - **Règles Compas** : Intégrer nativement le vélo en libre-service ou pliant dans les déplacements urbains sans voiture.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Départ au sec (0 pluie sur 45 min) · 89% Piste séparée · ETA 08:38`
    - `LiveEyePreview` : `Radar pluie minute + Parking Arceaux couverts à 40m de l'arrivée`
    - `GearOfTheDayPill` : `Veste légère respirante + Éclairages retour soir (Nuit à 17h18) + U`
    - `SessionPrimaryKpis` : `ETA Arrivée · Distance (7,8 km) · CO₂ évité aujourd'hui (1,5 kg)`
    - `SafetyRedFlagBanner` : `Chaussée humide : vigilance rails de tramway place République`
    - `CommunitySpotPulse` : `Piste dégagée · Consigne gare avec places dispo`
    - `ShareTrophyCard` : `Mois Vélotaf : 312 km · 59,9 kg CO₂ évités · 100% ponctuel`

---

### `skate_roller_longboard` — Longboard LDP, Skate, Surfskate & Roller Randonnée

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Longboard LDP (*Long Distance Pushing / Pumping* : `20 à 100+ km` sur voies vertes !)**, **Roller randonnée / Vitesse (`Fitness / Marathon 42 km` en roues `100–125 mm`)**, **Cruising urbain / Surfskate** (entraînement surf sur bitume plat lisse / bowl), **Downhill Freeride** (gants à *pucks* de slide, cuir).
   - **Jargon authentique** : *Duromètre des roues (`75A–80A` tendres absorbantes vs `85A–99A` dures)*, *roulements céramique / étanches (l'eau rouille l'acier en 24h !)*, *gratton / chicanes / pavés / plaques podotactiles / gravillons* (ennemis mortels des petites roues polyuréthane `60–110 mm` !), *footbrake / Coleman slide*, *switch push / mongo*, *pump track*.
   - **Faux-pas d'amateur à bannir absolument** : Utiliser un routage « Vélo » standard pour un roller ou un longboard ! Un vélo passe sans broncher sur `200 m` de gravier compacté, de pavés ou une descente à `9 %` avec stop en bas — alors qu'en **roller ou longboard sans frein mécanique, une descente à `9 %` finissant sur un carrefour ou `10 m` de gravillons est un piège mortel** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Vide mondial total (`r/longboarding`, `r/rollerblading`)** : Il n'existe **quasiment aucune grande app mondiale vivante** capable de router selon **la finesse réelle du bitume (`smoothness=excellent`) ET le plafond de pente descendante freinable (`incline < 4–5 %`)** ! Les patineurs/longboardeurs sont obligés d'inspecter Google Street View mètre par mètre avant de partir !
   - **Killer Feature LKDV `0 €` (Monopole mondial immédiat !)** : **Routage « Billard d'Asphalte & Pente Maîtrisée »** filtrant strictement `surface=asphalt|concrete` + `smoothness=excellent|good` + alerte rouge sur toute pente descendante `> 4 %` (débutant) ou `> 7 %` (confirmé), plus la carte mondiale de tous les **Pump Tracks, Bowls et Skateparks éclairés** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Règle Absolue Sol Sec (`1 à 5★`)** : Le polyuréthane sur bitume mouillé, peinture blanche de passage piéton humide ou feuilles mortes d'automne perd **`70 %` d'adhérence latérale** (glissade instantanée à la poussée + destruction des roulements acier). Dès `precipitation > 0` ou route encore mouillée (`evapotranspiration` faible après averse) = **1★ Verglas Uréthane (attendre séchage ou bowl couvert)** !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Prise de vitesse incontrôlable (*Speed wobble* + absence de freins sur route mouillée)** en descente débouchant sur un carrefour routier.
   - **Blocage net de roue avant (*wheelbite / pebble stop*)** sur fissure transversale, rail de portail ou gravillon : casque bol certifié **EN 1078 / ASTM F1492** + protège-poignets (fracture du scaphoïde = blessure n°1 en roller/skate !).
   - **Statut juridique piéton vs EDPM/cycle** variable par pays (en France, rollers/skates assimilés aux piétons avec tolérance voies vertes : prudence aux débouchés).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` (mains libres pour l'équilibre, le *pumping* ou les gants de protection ; annonces vocales prévenant **200 m à l'avance** de toute descente raide, pavés ou fin d'asphalte !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (km/h)` · `Qualité bitume & Pente max à venir (%)` · `Distance (km)`.
   - **Métriques expertes post-session** : Vitesse de croisière sur plat lisse, symétrie/rappel d'alternance jambe de poussée en LDP (*Regular vs Switch* toutes les 10 min pour sauver le genou d'appui !), spots / pump tracks ridés.
   - **Métriques INTERDITES** : Compter de la cadence de course à pied ou proposer un chemin en terre battue.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=inline_skates` `` (Waymarked Skating !), `` `highway=cycleway|footway|pedestrian` `` **UNIQUEMENT SI** `` `surface=asphalt|concrete:plates|paved` `` ET `` `smoothness=excellent|good` `` ; **bannissement radical** de `` `surface=cobblestone|sett|paving_stones|gravel|unpaved|wood` `` ; spots : `` `leisure=pitch` `` + `` `sport=skateboard|roller_skating|bmx` `` et `` `cycleway=pumptrack` `` / `` `pumptrack=yes` `` !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Suivi spécifique (`LKDV_GEAR_TAXONOMY`)** : Rappel de **rotation/inversion des roues de roller en croix toutes les `8–10 sorties`** (car le patinage use l'intérieur des roues en biseau !), nettoyage/lubrification des roulements si pluie subie, semelle de chaussure de *footbrake* en longboard, casque bol + protège-poignets.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Enrobé neuf billard (5★ !)* · *Gravillons / Brindilles / Feuilles* · *Sol sec dans le bowl* · *Descente dangereuse finissant sur stop*.
   - **Règles Compas Voyage** : Grands itinéraires de **Voies Vertes bitumées sur anciennes voies ferrées** (pente ferroviaire garantie `< 2,5 %` et enrobé continu sur `50–150 km` : le paradis mondial du Roller & Longboard LDP !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Enrobé Sec & Lisse (98% Smoothness Excellent · Pente max 2,4%)`
    - `LiveEyePreview` : `Carte Billard Asphalte + Pump Tracks/Bowls autour + Alertes Pente`
    - `GearOfTheDayPill` : `Roues 85mm 78A · Protège-poignets + Casque · Roulements au sec`
    - `SessionPrimaryKpis` : `Vitesse (km/h) · Distance (km) · Pente devant (+1,2% / -2,1%)`
    - `SafetyRedFlagBanner` : `Zéro pavé sur la trace · Attention descente -4,5% au km 8,3`
    - `CommunitySpotPulse` : `Voie verte balayée · Bowl sec & éclairé jusqu'à 22h`
    - `ShareTrophyCard` : `Raid Longboard LDP · 42,2 km · 100% Enrobé lisse · 19,4 km/h moy`

---

### `indoor_cycling` — Home-Trainer Connecté (FTMS ERG, Simulation Cols & Piste)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Séances structurées en **mode ERG** (le home-trainer *Direct Drive* impose la puissance cible exacte en Watts quelle que soit la cadence !), simulation de pente libre (*SIM mode*), échauffement contre-la-montre, maintien hivernal.
   - **Jargon authentique** : *Direct Drive* vs *Wheel-on*, *mode ERG* vs *spirale de la mort ERG* (quand la cadence chute sous `60 rpm` de fatigue, le trainer durcit le couple pour maintenir les Watts jusqu'à bloquer net les jambes !), *protocole BLE FTMS `0x1826` Indoor Bike (`0x2AD2`) & Target Power (`0x2AD9`)*, *Sweet Spot (`88–94 % FTP`)*, *Over-Unders*, *ventilateur soufflant industriel*, *tapis de sueur*.
   - **Faux-pas d'amateur à bannir** : Facturer `20 €/mois` juste pour afficher 4 barres de puissance en mode ERG alors que le cycliste regarde une série ou écoute un podcast (révolte majeure sur `r/Velo` et `r/Zwift` après la hausse de Zwift à `19,99 €/mois` !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **Zwift** (`~20 €/mois`), **TrainerRoad** (`~22 €/mois`), **Rouvy** (`~15 €/mois`) ; alternatives gratuites comme MyWhoosh lourdes de `15 Go` qui font brûler les petits ordinateurs/téléphones !
   - **Killer Feature LKDV `0 €`** : **Contrôleur Bluetooth FTMS ERG / Pente ultra-léger 100 % gratuit (`0 Mo` de jeu 3D lourd, tourne sur n'importe quel téléphone !)** capable soit de piloter une **séance structurée en `% FTP`**, soit de **rejouer la vraie pente `%` de n'importe quel col ou futur voyage Compas LKDV** pour s'entraîner spécifiquement sur le profil exact de son été !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Bascule Météo Intelligente** : Proposé automatiquement quand l'extérieur affiche pluie glaciale `< 3 °C`, nuit hivernale ou rafales `> 65 km/h`, avec calcul du besoin hydrique accru en intérieur.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Surchauffe corporelle & perte de puissance de `-10 à -15 %` sans gros ventilateur** + corrosion galvanique de la sueur salée qui ronge le cintre aluminium sous la guidoline jusqu'à la rupture brutale du guidon en danseuse dehors au printemps (piège mécanique ultra-connu des mécanos cycle → protéger le cintre par une serviette absorbante !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` posé sur pupitre ou support cintre, GPS désactivé (`indoor=yes`), connexion BLE FTMS `0x1826` + Cycling Power `0x1818` + Heart Rate `0x180D`.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Puissance 3s / Cible ERG (W)` · `Cadence (rpm)` · `Chrono intervalle restant & FC`.
   - **Métriques expertes post-session** : `NP`, `IF`, `TSS`, respect des cibles de puissance par bloc (`Compliance %`), découplage cardiaque `Pw:Hr`, mise à jour directe de la courbe `MMP / FTP` dans le profil athlète LKDV.
   - **Métriques INTERDITES** : Simuler une vitesse descendante à `85 km/h` en roue libre pour gonfler artificiellement son kilométrage annuel !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tag indoor & Rejeu de cols réels** : Session marquée `` `indoor=yes` `` (aucune pollution des segments routiers extérieurs), mais possibilité de charger le profil d'un vrai col OSM `` `mountain_pass=yes` `` (Galibier, Tourmalet, Stelvio) en vue 3D légère !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Suivi spécifique (`LKDV_GEAR_TAXONOMY`)** : Compteur séparé d'heures Home-Trainer (n'use ni les pneus ni les plaquettes de frein sur Direct Drive, mais use la **chaîne**, la **cassette dédiée** et exige le **changement préventif de la guidoline anti-corrosion sueur** une fois par hiver !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Séance Club groupe)** : *Partant pour séance Club 18h30* · *Test FTP validé* · *Reconnaissance Col été bouclée* · *Séance récup Z2*.
   - **Règles Compas** : À `J-60` d'un voyage vélo Compas en montagne, générer des séances Home-Trainer reproduisant la pente moyenne et la durée du col clé du futur séjour !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `FTMS Prêt (ERG actif) · FTP actuelle : 265 W · Dehors : Pluie 4°C`
    - `LiveEyePreview` : `Graphique Blocs Sweet Spot (4×10 min @ 240 W) ou Profil Col simulé`
    - `GearOfTheDayPill` : `Ventilateur MAX + Serviette protège-cintre + 2 Bidons 750ml`
    - `SessionPrimaryKpis` : `Puissance 3s / Cible (240 W) · Cadence (92 rpm) · Fin bloc (04:18)`
    - `SafetyRedFlagBanner` : `Anti-Spirale ERG actif (<55 rpm relâche auto) · Rincer sueur cadre`
    - `CommunitySpotPulse` : `6 membres du Club en séance Z2/Seuil ce soir`
    - `ShareTrophyCard` : `1h00 Home-Trainer · Sweet Spot · NP 228 W (IF 0.86 · 74 TSS)`
