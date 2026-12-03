# Escouade 01 — Course, Trail & Athlétisme (`01-running-trail.md`)

> **Couverture** : 8 activités canoniques (`running`, `track_athletics`, `trail_running`, `ultra_trail`, `skyrunning_kv`, `treadmill_running`, `cani_trail_run`, `course_orientation`) + 1 découverte proactive (`backyard_ultra` `[BONUS_EXPERT]`).
> **Sources d'infiltration croisées** : `r/AdvancedRunning`, `r/trailrunning`, `r/ultrarunning`, `r/canicross`, `r/orienteering`, World Athletics Technical Rules, IFSS Dryland Mushing Regulations, International Skyrunning Federation (ISF), IOF ISOM 2017-2, littérature Minetti (2002), Banister (1991), Riegel (1981), Liljegren WBGT, avis publics 1★–3★ Strava / Runna / Garmin Connect / TraceDeTrail / Livelox.

---

### `running` — Course sur Route (5 km au Marathon)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : 5 km, 10 km, Semi-marathon (`21,0975 km`), Marathon (`42,195 km`), footing d'endurance fondamentale (`EF`), seuil lactique (`SL1` / `SL2` ou *tempo / threshold*), sorties longues avec blocs allure spécifique (`AS10`, `AS21`, `AS42`).
   - **Jargon authentique** : *Negative split* (2e moitié plus rapide), *dérive cardiaque* (*cardiac drift* Pa:Hr), *cadence* (`spm` / `ppm`, cible fréquente `170–185 ppm`), *économie de course*, *mur du 30e*, *affûtage* (*tapering*), *RP / PB* (Record Personnel), *rTSS*, *VDOT* (Jack Daniels).
   - **Faux-pas d'amateur à bannir absolument** : Afficher la vitesse en **`km/h`** en KPI principal (un coureur ne parle qu'en **`min/km`** ou `min/mi`, ex. `4:15/km`), arrondir un marathon à `42,0 km`, ou calculer des zones cardio uniquement via `220 - âge` au lieu de Karvonen (`FCréserve`) ou du seuil lactique (`LTHR`).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **Strava** (`~60–80 €/an` pour l'analyse de segments, GAP complet et comparaisons d'efforts), **Runna** (`~120 €/an` pour les plans structurés), **Campus Coach** (`~140 €/an`).
   - **3 pires frustrations utilisateurs (avis 1★–3★ & `r/AdvancedRunning`)** :
     1. Strava enferme derrière l'abonnement l'historique de progression sur ses propres boucles habituelles (*Matched Runs*) et la forme/fatigue.
     2. Runna impose des allures trop agressives sans ajuster automatiquement l'allure cible le matin même selon la **chaleur humide (WBGT)** et le vent de face, menant au surentraînement ou à l'échec de séance.
     3. Rebond complexe entre Runna, Strava et Apple Watch/COROS qui casse parfois les intervalles de récupération ou fausse les *splits* au kilomètre.
   - **Killer Feature LKDV `0 €`** : Ajustement automatique instantané de l'allure cible (`AS10/AS21/AS42`) selon le **WBGT thermique + vent réel Open-Meteo** (formule d'équivalence thermique Daniels/Ely : `+1,5 % à +6 %` sec/km dès que le point de rosée dépasse `16 °C`), couplé aux *Matched Runs* gratuits et au suivi d'usure multi-paires dans le sac.

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule du Score de Conditions Course (`0 à 100` / `1 à 5★`)** :
     $$\text{Score}_{\text{run}} = 100 - P_{\text{WBGT}} - P_{\text{AQI}} - P_{\text{vent}} - P_{\text{verglas}}$$
     - Optimum record (`5★`) : Température `7–12 °C`, point de rosée `< 10 °C`, vent `< 12 km/h`, `european_aqi < 25`.
     - Pénalité chaleur `P_WBGT` : dès `WBGT > 18 °C` (drapeau jaune Marathon), `-4 pts/°C` ; `WBGT > 23 °C` (drapeau rouge), `-10 pts/°C` ; `WBGT >= 28 °C` = **1★ Danger hyperthermie** (drapeau noir World Athletics).
     - Pénalité air `P_AQI` : si `pm2_5 > 25 µg/m³` ou `ozone > 120 µg/m³` (hyperventilation d'effort = inhalation 5× supérieure au repos), `-25 à -50 pts`.
   - **Sources Open-Data `0 €` exactes** : Open-Meteo Forecast (`temperature_2m`, `dew_point_2m`, `direct_radiation`, `wind_speed_10m`, `wind_gusts_10m`), Open-Meteo Air Quality (`european_aqi`, `pm2_5`, `ozone`, `grass_pollen`), RainViewer (`nowcast 30 min`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Coup de chaleur d'exercice (EHS)** : survient même à `21 °C` si l'humidité dépasse `85 %` lors d'un 10 km au seuil.
   - **Pollution à l'ozone de fin d'après-midi** en été le long des axes routiers + verglas noir matinal (`surface_temperature <= 0 °C` après pluie).
   - **Sécurité personnelle & vie privée** : un coureur partant de chez lui à 6h du matin expose son domicile exact sur les réseaux → **EPZ obligatoire** (`epzRadiusDefaultM: 400 m` masquant départ/arrivée) et partage Live Beacon chiffré avec un proche. Protocole secours : `112` / `114`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` (complété par sync native Apple Watch / Garmin / COROS).
   - **Contraintes terrain** : Le téléphone est serré dans une ceinture type FlipBelt ou brassard ; le coureur ne déverrouille pas son écran à `3:50/km`. Il dépend des **annonces vocales claires au km** (allure du tour, écart cible, FC), de la **Dynamic Island / Live Activity** lisible d'un coup d'œil au poignet/écran verrouillé, et de boutons tactiles géants anti-sueur.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires en direct** : `Allure lissée 5s (min/km)` · `Distance (km)` · `Chrono / Écart allure cible`.
   - **Métriques expertes post-session** : Allure ajustée à la pente (**GAP Minetti**), **Découplage aérobie Pa:Hr** (`< 5 %` = endurance fondamentale maîtrisée ; `> 5 %` = dérive cardiaque/déshydratation), **Indice d'efficacité (EF = vitesse m/min ÷ FC moy)**, prédictions Riegel recalibrées (`5k/10k/Semi/Marathon`), *Best Efforts* nettoyés des sauts GPS urbains (canyons d'immeubles).
   - **Métriques génériques INTERDITES** : Vitesse principale en `km/h`, VAM `m/h` sur plat, calories brutes non pondérées.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Style & Couches** : Fond clair haute lisibilité piétonne mettant en valeur les berges sans feux rouges, parcs, fontaines potables et toilettes publiques (crucial sur sortie longue !).
   - **Tags OSM exacts** : Voies sans coupure voiture `` `highway=pedestrian` ``, `` `highway=footway` ``, `` `highway=path` `` avec `` `surface=asphalt` `` ou `` `surface=compacted` ``, `` `lit=yes` `` (parcours éclairés l'hiver après 18h !), `` `amenity=drinking_water` ``, `` `amenity=toilets` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Règles météo → équipement (`LKDV_GEAR_TAXONOMY`)** : `> 14 °C` débardeur/short split ; `6–13 °C` t-shirt technique + manchettes ; `< 5 °C` gants légers + bandeau ; pluie + vent coupe-vent déperlant respirant ; `lit=no` de nuit → lampe frontale/thoracique + gilet réfléchissant.
   - **Rotation & Usure Chaussures** : différencier dans le quiver **Daily Trainer** (mousse EVA/TPU : alerte `550 km`, critique `750 km`), **Tempo / Seuil**, et ** Super-shoe plaque carbone PEBA** (mousse ZoomX/Lightstrike Pro : perte de rebond performance dès `250–350 km`, reconversion entraînement jusqu'à `500 km` — item canonique `chaussures_route_carbone` à distinguer au Chantier 2 !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons de report terrain 1-tap** : *Fontaine ouverte/fermée* · *Berges inondées* · *Verglas matinal* · *Éclairage en panne*.
   - **Règles Compas Voyage** : En voyage (citytrip/vacances), proposer automatiquement la **boucle « Sightrunning » matinale de 6 à 12 km** passant par les parcs/quais sans feux tricolores dès l'aube.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Conditions RP · 10°C (Rosée 6°C) · AQI 18 · Vent 8 km/h`
    - `LiveEyePreview` : `Radar pluie 30 min + Boucle éclairée sans feux + Fontaines actives`
    - `GearOfTheDayPill` : `Débardeur + Paire Rotation EF (340/700 km)`
    - `SessionPrimaryKpis` : `Allure (min/km) · Distance (km) · Zone FC / GAP`
    - `SafetyRedFlagBanner` : `Alerte WBGT > 23°C ou Pic Ozone / PM2.5 > seuil OMS`
    - `CommunitySpotPulse` : `Fontaines actives · Quais secs · Éclairage OK`
    - `ShareTrophyCard` : `Distance · Allure moy · Negative Split % · Découplage Pa:Hr`

---

### `track_athletics` — Piste d'Athlétisme 400 m & Fractionné VMA

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Séances VMA courte (`30/30`, `15×200 m`, `12×300 m`), VMA longue / spécifique demi-fond (`10×400 m`, `6×800 m`, `5×1000 m`), pyramides, tests `Demi-Cooper (6 min)` et `Vameval`.
   - **Jargon authentique** : *Couloir 1 à 8*, *lice* (bordure intérieure), *départ au 200 m / 1500 m*, *récup trot pincée (`r=45''` / `R=3'`)*, *pointes (`6 mm` tartan)*, *temps de passage aux 100 m / 200 m* (ex. *« tourner en 1'12 au 400 »*, jamais exprimé en `min/km` par les pistards pendant la répétition, mais en **secondes au tour** !).
   - **Faux-pas d'amateur à bannir absolument** : Utiliser la trace GPS brute sur un stade (qui coupe les virages ou zigzague à `430 m` au lieu de `400 m`), ou déclencher l'auto-pause pendant la récupération trot/marche entre deux 400 m !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **COROS Track Mode**, **Apple Watch Track Detection**, **Garmin Track Run**.
   - **3 pires frustrations (forums & `r/AdvancedRunning`)** :
     1. Sur les pistes municipales non standard (`250 m`, `300 m`, `333,3 m` en cendrée ou bitume), le mode piste rigide de certaines montres force un ovale fictif de `400 m` et fausse toutes les allures en virage.
     2. Apple Watch ne détecte automatiquement les couloirs que dans certains pays couverts par sa base propriétaire fermée.
     3. Difficulté à programmer en 10 secondes sur le parking une séance complexe type `(5×400m r=100m trot) × 2 R=3'` sans passer par 15 sous-menus Garmin Connect.
   - **Killer Feature LKDV `0 €`** : **Track-Snap Géométrique Universel basé sur le polygone OSM réel du stade** (`leisure=track` partout dans le monde !) + constructeur de fractionné en langage naturel 1 ligne (`10x400m @ 1:16 r=100m`) + double lecture **Secondes/tour ET min/km**.

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score de séance Piste (`1 à 5★`)** : Vent dans la ligne droite opposée (`wind_speed_10m > 25 km/h` ajoute `+1,5 à +3 s/tour`), tartan mouillé/glissant en virage serré si sans pointes, chaleur rayonnante du tartan noir en plein soleil (`+8 °C` au sol vs air sous `direct_radiation > 600 W/m²`), et horaires d'ouverture publique du stade.
   - **Formule exacte World Athletics par couloir** :
     $$L(n) = 2S + 2\pi\bigl(R + \delta_n + (n - 1)w\bigr)$$
     Avec $S = 84,39\text{ m}$ (lignes droites), $R = 36,50\text{ m}$ (rayon bordure), $w = 1,22\text{ m}$ (largeur couloir), et $\delta_1 = 0,30\text{ m}$ (lice présente) ou $\delta_{n \ge 2} = 0,20\text{ m}$ → Couloir 1 = `400,00 m` ; Couloir 2 = `407,04 m` ; Couloir 4 = `422,37 m` ; Couloir 8 = `453,03 m` !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Tendinopathie d'Achille & périostite** : passer brutalement aux pointes d'athlétisme carbone sans progressivité ni mollets échauffés + tourner toujours dans le sens anti-horaire (surcharge asymétrique du moyen fessier/cheville gauche → conseiller l'échauffement/retour au calme en sens horaire couloir 8 quand le règlement local l'autorise).
   - **Éthique sacrée de la piste** : **Couloir 1 strictement réservé aux séries rapides** — crier/alerter l'utilisateur débutant de toujours faire sa récup/échauffement aux couloirs extérieurs (`4 à 8`) ! Secours : défibrillateur du stade (`emergency=defibrillator`) + `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` combiné à `WATCH_FIRST_NO_PHONE` (le téléphone est posé sur le banc au départ du 400 m ou sert de gros chronomètre de bord de piste / déclencheur audio Bluetooth dans les écouteurs, tandis que le coureur appuie sur **LAP manuel** à chaque marquage peint au sol).
   - **Règle d'or métrologique** : **Le bouton LAP manuel sur la ligne blanche bat toujours le GPS** ; l'auto-pause doit être **verrouillée sur OFF** (`lockDisabledBySafety: true` pour les fractionnés).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Temps du tour en cours (s, dixièmes)` · `Numéro de répétition (ex. 6/10)` · `Chrono de récupération restante`.
   - **Métriques expertes post-session** : Régularité des fractions ($\sigma$ écart-type en secondes entre le 1er et le 10e 400 m), vitesse en `% VMA`, FC pic fin de fraction vs FC baisse à `1 min` de récup (**HRR60** : indicateur royal de forme parasympathique).
   - **Métriques INTERDITES** : `D+` / `D-` GPS ou barométrique (une piste est plate à `0,1 %` près : afficher `42 m D+` sur 10 km de piste détruit toute crédibilité).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Couches & Tags OSM exacts** : `` `leisure=track` `` + `` `sport=athletics` ``, `` `lanes=*` ``, `` `length=*` `` (`400`, `333`, `250`), `` `surface=tartan` `` / `` `surface=asphalt` `` / `` `surface=cinder` ``, `` `access=public` `` vs `` `access=club` ``, `` `lit=yes` ``, `` `emergency=defibrillator` ``. Vecteur flèche de vent superposé directement sur l'ovale du stade pour savoir dans quelle ligne droite le vent pousse !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Quiver dédié** : Pointes demi-fond (`chaussures_pointes_piste` à ajouter à `LKDV_GEAR_TAXONOMY`, aiguilles pyramide `6 mm` réglementaires tartan — jamais `9–12 mm` cross qui percent la piste !) ou chaussures *Streakfly / Takumi Sen* basses. Suivi d'usure court (`200–350 km` max pour pointes carbone).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Accès libre ouvert* · *Créneau club bondé* · *Éclairage projecteurs allumé* · *Couloir 1 humide/glissant*.
   - **Règles Compas Voyage** : Pour un coureur en déplacement pro/voyage, localiser la piste publique ouverte la plus proche de son hôtel avec sa longueur réelle OSM (`400 m` vs `250 m`).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Stade 400m · 6 couloirs Tartan · Vent face ligne opposée 11 km/h`
    - `LiveEyePreview` : `Ovale du stade orienté + vecteur vent sur les 2 lignes droites`
    - `GearOfTheDayPill` : `Pointes 6mm ou Racing Flat · Couloir choisi : n°1 (400,0m)`
    - `SessionPrimaryKpis` : `Chrono Tour (s.d) · Répétition (k/N) · Récup restante`
    - `SafetyRedFlagBanner` : `Règle d'or : Récupération couloirs 4-8 uniquement · Auto-pause OFF`
    - `CommunitySpotPulse` : `Grille ouverte · Calme · Projecteurs ON`
    - `ShareTrophyCard` : `10×400m · Moy 1'15"8 (σ ±0,6s) · HRR60 -34 bpm`

---

### `trail_running` — Trail Court & Moyen (< 42 km)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Trail découverte (`< 21 km`), Trail court (`21–41 km`, format *Golden Trail Series* / *OCC*).
   - **Jargon authentique** : *Indice UTMB / Cote ITRA*, *km-effort* ($1\text{ km} + 100\text{ m D+} = 2\text{ km-effort}$), *single* (*singletrack*), *relance*, *casse de fibres* (excentrique en descente), *pierrier*, *droit dans le pentu*, *flasques souples 500 ml*.
   - **Faux-pas d'amateur à bannir** : Juger l'allure brute `7:30/km` comme « lente » dans une montée à `18 %` sans afficher le **GAP Minetti** ni la **VAM (`m/h`)**, ou router sur de la route départementale alors qu'un sentier monotrace longe la crête.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **TraceDeTrail** (abonnement payant pour fond IGN/fonctions avancées, UI mobile datée), **Strava** + **AllTrails** (mélange balades touristiques et vrais sentiers techniques sans distinguer la technicité du pied).
   - **Killer Feature LKDV `0 €`** : Calcul automatique du **km-effort ITRA**, de la **technicité du sentier (`sac_scale` T1–T5)**, du **score de boue (`soil_moisture_0_to_7cm`)** pour choisir ses crampons `4 mm` vs `6 mm`, et de la **fatigue musculaire excentrique (DOMS 48h)** sur les quadriceps après les gros `D-`.

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Score Trail (`1 à 5★`)** : Croise la visibilité sommets (`cloud_base > altitude_max` via écart $125 \times (T_{2m} - T_{\text{dew}})$), l'indice de boue (`soil_moisture_0_to_7cm > 0,38 m³/m³` = gras/glissant), les rafales crêtes (`wind_gusts_10m < 50 km/h`), le risque d'orage (`cape < 800 J/kg`) et la marge avant nuit civile (**NOAA offline daylight**).
   - **Sources `0 €`** : Open-Meteo Forecast (`freezing_level_height`, `soil_moisture_0_to_7cm`, `cape`, `precipitation`), Webcams sommets Windy v3 / Panomax, tuiles DEM AWS Terrarium.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Hypothermie en fond de sac vide** : partir en t-shirt à `18 °C` en vallée et se bloquer une cheville à `2 100 m` sous `4 °C` et brouillard.
   - **Orage d'été sur crête après 15h**, **tiques (maladie de Lyme)** dans les fougères mai–octobre, et **coupe sauvage de lacets** qui détruit les sentiers. Secours : `112` / PGHM (`114` SMS hors voix faible signal).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` + consultation rapide `LIVE_PHONE_HUD` aux embranchements (téléphone dans la poche poitrine du gilet d'hydratation, dégainé en 2 secondes pour vérifier une bifurcation hors-trace). Alerte sonore + vibration immédiate si **écart hors-trace `> 35 m`**.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs en direct** : `D+ cumulé / restant (m)` · `Distance restante (km)` · `Allure GAP ou VAM (m/h dès pente > 10 %)`.
   - **Métriques expertes post-session** : Ratio vitesse montée / vitesse descente (révèle si le coureur perd du temps en descente technique !), **GAP Minetti borné `[-35 %, +35 %]`**, `km-effort`, temps passé par tranche de pente (`< -15 %`, `-15..-5 %`, `plat`, `+5..15 %`, `> +15 %`).
   - **Métriques INTERDITES** : Prédiction Marathon route depuis une sortie trail technique (fausse tout si on n'isole pas le terrain).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Couches & Tags OSM exacts** : Courbes de niveau `10 m` + relief 3D, `` `highway=path` ``, `` `sac_scale=hiking|mountain_hiking|demanding_mountain_hiking` `` (`T1` à `T3`), `` `surface=ground|rock|dirt|grass` ``, `` `trail_visibility=*` ``, `` `natural=spring` ``, `` `amenity=drinking_water` ``, `` `information=guidepost` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Météo → Kit (`LKDV_GEAR_TAXONOMY`)** : Gilet d'hydratation `5–12 L` (`sac_gilet_trail`), flasques souples `2×500 ml`, couverture de survie (`couverture_survie` obligatoire), veste imperméable `> 10 000 Schmerber` si altitude/pluie, chaussures trail crampons `4 mm` (sec/mixte) vs `6–7 mm` type Speedcross/Mudtalon si `soil_moisture > 0,38`. Usure crampons/tige Mesh : alerte dès `450 km` en terrain rocheux.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Sentier gras/boueux* · *Névé résiduel* · *Arbre en travers* · *Source qui coule*.
   - **Règles Compas Voyage** : Boucles de `15 à 35 km-effort/jour`, départ tôt pour éviter la convection orageuse de 15h.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `4★ Sec & Dégagé · Iso 0°C 3100m · Sol sec (0.21) · Marge jour 4h20`
    - `LiveEyePreview` : `Profil altimétrique 3D + Webcam crête + État des sources`
    - `GearOfTheDayPill` : `Gilet 8L (1,0L eau) + Chaussures Trail Mixtes + Coupe-vent fond de sac`
    - `SessionPrimaryKpis` : `D+ (m) · Distance (km) · VAM (m/h) / GAP`
    - `SafetyRedFlagBanner` : `Alerte Hors-Trace >35m + Orage crête 16h + Couverture survie`
    - `CommunitySpotPulse` : `Source active · Single sec · Zéro névé`
    - `ShareTrophyCard` : `24,5 km · 1 420 m D+ (38,7 km-effort) · VAM max 1 080 m/h`

---

### `ultra_trail` — Ultra-Trail (> 50 km à 300+ km)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** :Formats `50K`, `80K–100K` (CCC, Templiers), `100 Miles / 170K` (UTMB, Diagonale des Fous, Western States, Hardrock), `200+ Miles` (Tor des Géants).
   - **Jargon authentique** : *Barrière horaire (`BH` / Cut-off)*, *Base de vie (`Drop bag` / sac d'allègement)*, *Gut training* (`60–110 g` de glucides/heure ratio glucose:fructose `1:0,8`), *Pacer*, *Crew / assistance autorisée*, *micro-sieste 12 min*, *deuxième nuit*, *pieds macérés / tanner les pieds*.
   - **Faux-pas d'amateur à bannir** : Vider la batterie du téléphone en 6 heures avec un GPS haute fréquence mal réglé alors que la course dure **24 à 46 heures**, ou calculer les temps de passage aux ravitaillements à vitesse constante sans intégrer le **ralentissement nocturne (`-15 à -25 %`)** et la dérive de fatigue après `15h` d'effort !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **LiveTrail** (uniquement pendant les courses partenaires), feuilles Excel artisanales ou **UltraPacer** (souvent déconnecté du GPS live et de la météo réelle heure par heure par altitude).
   - **Killer Feature LKDV `0 €`** : **Roadbook Prédictif Dynamique « Live Pacing & Ravito »** qui recalcule en direct la marge sur la prochaine **Barrière Horaire (`+1h12 sur BH`)**, sonne le bip nutrition toutes les `20–30 min` (`g glucides + mg sodium + ml eau` ajustés à la température de l'étape), et génère une **fiche Crew imprimable/partageable** avec l'heure exacte d'arrivée du coureur à chaque village pour ses proches !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Fenêtre Météo Multi-Étages (`48h` × tranche d'altitude)** : Un ultra traverse `400 m` à `38 °C` à 14h puis un col à `2 600 m` à `-3 °C` à 03h du matin ! Le briefing doit afficher le **différentiel thermique Jour/Nuit × Vallée/Col** (`ΔT` souvent `> 30 °C`), la température ressentie éolienne aux cols nocturnes, et les heures exactes de lever/coucher de soleil pour dimensionner les **2 batteries de frontale**.
   - **Sources `0 €`** : Open-Meteo Forecast multi-points le long de la trace GPX (altitude corrigée par gradient adiabatique `-0,65 °C / 100 m` + `wind_gusts_10m` + `freezing_level_height`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Hyponatrémie associée à l'exercice (EAH)** : boire trop d'eau pure sans électrolytes (`sodium 500–800 mg/L`) → œdème cérébral mortel.
   - **Rhabdomyolyse & insuffisance rénale aiguë (AINS / Ibuprofène strictement INTERDIT : alerte rouge explicite !)** : l'automédication aux anti-inflammatoires sur ultra détruit les reins.
   - **Hallucinations de privation de sommeil** en 2e nuit sur sentier vertigineux. Secours : PC Course prioritaire (numéro sur dossard enregistré en 1 champ dans LKDV) + `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` en **Mode Ultra-Éco Intelligent** (`sampleIntervalEcoMs: 5000–10000`, extinction écran immédiate, tuiles vectorielles et MNT pré-cachés 100 % offline sur tout le corridor GPX `offlineTilePreloadRadiusKm: 25`), ou suivi passif en compagnon d'une montre Enduro/Vertix/Ultra.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance & D+ jusqu'au prochain Ravito` · `Marge Barrière Horaire (+Xh Ym)` · `Rappel Glucides/Eau (g/h)`.
   - **Métriques expertes post-session** : Temps total arrêté aux ravitaillements (*Pit-stop efficiency*, où se gagnent souvent 90 minutes sur 100 miles !), courbe de dégradation du GAP entre le km 0 et le km 160, charge interne/externe cumulée et programme de récupération sur **14 à 21 jours**.
   - **Métriques INTERDITES** : Auto-pause classique sensible (en côte à `25 %` avec bâtons à `2,2 km/h`, une auto-pause route coupe la trace par erreur ! Seuil abaissé à `< 0,3 m/s` ou désactivé).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=hiking|foot` ``, `` `sac_scale=*` ``, `` `tourism=alpine_hut|wilderness_hut` ``, `` `amenity=shelter|drinking_water|toilets|pharmacy` ``, `` `highway=pass` `` (`mountain_pass=yes`).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist Matériel Obligatoire Type UTMB intégrée (`LKDV_GEAR_TAXONOMY`)** : Veste à capuche coutures étanches, surpantalon imperméable, **2 lampes frontales + batteries de rechange**, gobelet personnel, réserve `>= 1 L` (`1,5–2 L` si kit canicule), sifflet, bande élastique strapping, couverture de survie, gants étanches + couche chaude `>= 180 g` (kit grand froid), bâtons pliables 3 brins carbone. Vérification 1-tap avant retrait dossard !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Coureur / Crew)** : *Ravito passé OK* · *Besoin changement chaussettes/frontale au prochain point* · *Sentier détrempé* · *Micro-sieste 15 min*.
   - **Règles Compas Voyage** : Planifier J-3 d'acclimatation/repos sur place, repérer les parkings accessibles aux accompagnateurs (*Crew access*) sans routes fermées par la course, et J+2 sans longue marche après l'arrivée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Amplitude +26°C jour / -2°C col nuit · Kit Froid requis · 2 Frontales`
    - `LiveEyePreview` : `Profil vers prochain Ravito (8,4 km / +610m) + Marge BH +1h25`
    - `GearOfTheDayPill` : `Checklist Obligatoire 14/14 validée + Drop Bag Base de Vie km 82`
    - `SessionPrimaryKpis` : `Prochain Ravito · Marge Barrière Horaire · Timer Nutrition 75g/h`
    - `SafetyRedFlagBanner` : `ZÉRO Anti-inflammatoire (AINS) · Sodium requis · PC Course en 1 tap`
    - `CommunitySpotPulse` : `Col enneigé/gras · Point d'eau km 54 actif · Accès Crew ouvert`
    - `ShareTrophyCard` : `171 km · 9 960 m D+ · 34h18 (Temps ravito : 1h42) · Finisher`

---

### `skyrunning_kv` — Kilomètre Vertical (KV) & Skyrunning

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Kilomètre Vertical (`VK` normes ISF)** : `1 000 m D+` (tolérance `±5 %`) sur `< 5 km` de distance horizontale avec pentes moyennes `> 20 %` et passages `> 33 %` ; **SkyRace / SkyMarathon** : haute altitude (`> 2 000 m`), pentes `> 30 %`, passages d'escalade facile grade `II UIAA` ou chaînes/câbles, crêtes aériennes (ex. Trofeo Kima, Tromsø Skyrace, Marathon du Mont-Blanc, Fully VK).
   - **Jargon authentique** : *VAM (`m/h`, graal absolu : `1 000 m/h` amateur solide, `1 500–1 950 m/h` élite mondiale)*, *triple poussée bâtons*, *dré dans l'pentu*, *arête aérienne*, *chaussures minimalistes < 220 g*, *redescente en benne (téléphérique)* pour épargner les genoux après un KV !
   - **Faux-pas d'amateur à bannir** : Afficher `min/km` (courir à `18:00/km` dans une pente à `48 %` à Fully correspond en réalité à une VAM stratosphérique de `1 600 m/h` !) ou compter le retour en téléphérique dans la trace sportive.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Strava / Suunto / Garmin** — sur des pentes à `45–55 %` (ex. VK de Fully ou Nantaux), la distance 2D projetée au sol sous-estime la distance réelle hypoténuse de **12 à 18 %**, et le GPS seul sans fusion barométrique fait osciller l'altitude en paroi encaissée. De plus, oublier de couper sa montre au sommet avant de redescendre en téléphérique pollue le record !
   - **Killer Feature LKDV `0 €`** : **Mode KV Pur VAM Baro+DEM** affichant la **distance 3D réelle** ($\sqrt{\Delta x^2 + \Delta z^2}$), la **VAM glissante `30 s / 3 min`**, la projection du chrono final aux `1 000 m D+` exacts, et la **coupure automatique de la montée au sommet / exclusion auto de la redescente en téléphérique** (`liftDetectionEnabled: true`).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Skyrunning (`1 à 5★`)** : Plafond nuageux (courir sur une arête classe II dans le brouillard givrant avec `visibility < 100 m` = **No-Go 1★**), vent sur crête (`> 55 km/h` déséquilibre dangereux sur arête effilée), présence de verglas/névé dur exigeant des crampons légers *microspikes* (`freezing_level_height`), et horaires de la dernière benne de redescente si KV sec !
   - **Sources `0 €`** : Open-Meteo (`freezing_level_height`, `wind_gusts_10m`, `cloud_cover_low/mid`, `cape`), calque d'inclinaison DEM AWS Terrarium `> 30° / > 40°`, webcams sommet station.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Glissade sur névé dur au printemps** en baskets souples (cause n°1 d'accidents mortels en Skyrunning : un névé à `38°` gelé le matin est un toboggan mortel sans micro-crampons acier).
   - **Chutes de pierres** déclenchées sur les coureurs en dessous dans les couloirs raides, et **foudre sur câbles/arêtes**. Secours : `112` / PGHM.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` avec **baromètre actif haute sensibilité** (`barometer.enabled: true`, `hysteresisM: 1.5`, `demRecalibrationIntervalS: 120`) car les deux mains tiennent les bâtons (ou le rocher en grade II) du pied au sommet sans jamais pouvoir lâcher une prise. Annonce vocale tous les **`100 m D+`** (et non au km !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `VAM instantanée 60s (m/h)` · `D+ acquis / 1 000 m` · `Temps projeté à 1 000 m D+`.
   - **Métriques expertes post-session** : Courbe `VAM = f(Pente %)` (révèle la pente optimale personnelle du coureur avec/sans bâtons, typiquement entre `28 %` et `38 %`), splits par tranche de **`100 m D+`**, puissance mécanique verticale ($P_{\text{vert}} \approx m \cdot g \cdot \text{VAM} / 3600$ en Watts/kg).
   - **Métriques INTERDITES** : Allure `min/km` au premier plan, auto-pause par vitesse horizontale GPS (sur une pente à `50 %`, la vitesse 2D tombe à `1,8 km/h` en plein effort maximal !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `sac_scale=demanding_mountain_hiking|alpine_hiking|demanding_alpine_hiking` `` (`T3` à `T5`), `` `assisted_trail=yes` ``, `` `safety_rope=yes` ``, `` `ladder=yes` ``, `` `aerialway=cable_car|gondola` `` (pour planifier la redescente mécanique et ses horaires OSM `opening_hours=*` !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement spécifique** : Bâtons fixes monobrin ultra-légers carbone (`100–130 g`, longueur KV $\approx 0,66 \times \text{taille}$, un peu plus courts qu'en ski de fond pour les pentes à `40 %`), chaussures Skyrunning semelle Vibram Megagrip (adhérence dalle mouillée critique), casque léger homologué ou micro-crampons chaînes (`crampons_trail_forestiers`) si névés signalés.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Arête sèche* · *Névé dur (crampons requis)* · *Câble/chaîne endommagé* · *Téléphérique redescente ouvert*.
   - **Règles Compas Voyage** : Repérer les KV permanents balisés des stations alpines/pyrénéennes/norvégiennes et coupler la sortie aux dates d'ouverture estivale des remontées de descente.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `KV Praticable · Crête sèche · Rafales 18 km/h · Benne ouverte jusqu'à 17h`
    - `LiveEyePreview` : `Coupe 3D raideur (>35°) + Webcam Sommet + Iso 0°C`
    - `GearOfTheDayPill` : `Bâtons fixes carbone + Vibram Megagrip (Zéro névé signalé)`
    - `SessionPrimaryKpis` : `VAM (m/h) · D+ cumulé (m) · Projection 1000m D+`
    - `SafetyRedFlagBanner` : `Passage T4/II exposé · Alerte Névé dur matinal sous 0°C`
    - `CommunitySpotPulse` : `Rocher sec · Pas de névé · Benne active`
    - `ShareTrophyCard` : `1 000 m D+ en 41'18" (VAM 1 452 m/h) · Pente moy 34 %`

---

### `treadmill_running` — Course sur Tapis Connecté (FTMS & Indoor)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Tapis motorisé classique, tapis incurvé non motorisé (*AssaultRunner / Woodway Curve* : `+20 à +30 %` de dépense énergétique !), entraînement en côte simulée (*Incline walking / Uphill treadmill `10–15 %`* pour préparer un trail en plaine !), tests paliers labo.
   - **Jargon authentique** : *Pente `1 %` d'équivalence air* (règle de Jones & Doust 1996 pour compenser l'absence de résistance de l'air au-delà de `13 km/h`), *protocole BLE FTMS `0x1826`*, *capteur NPE Runn / Stryd*, *calibration fin de séance*, *chaleur convective nulle*.
   - **Faux-pas d'amateur à bannir** : Laisser le GPS allumé en salle (qui dessine une pelote de laine de `800 m` à travers les murs de l'immeuble !) ou faire confiance aveuglément à l'accéléromètre seul du poignet quand l'utilisateur tient sa gourde.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Zwift Run**, **Kinomap** (`~12 €/mois`), mode tapis natif montres.
   - **3 pires frustrations** :
     1. Écart de `10 à 18 %` entre la distance affichée sur la console du tapis de salle de sport et la montre lors de fractionnés rapides (car la foulée change à `18 km/h` vs `11 km/h`).
     2. Impossible dans la plupart des apps gratuites d'enregistrer proprement le **`D+` virtuel** quand un traileur parisien fait `1h à 12 % de pente` sur tapis (`+840 m D+` perdus dans son volume hebdo !).
     3. Surchauffe et dérive cardiaque incomprise faute de prendre en compte la température de la pièce sans vent relatif.
   - **Killer Feature LKDV `0 €`** : Connexion directe **Web Bluetooth / Capacitor BLE FTMS (`0x1826` Treadmill Data)** OU saisie rapide en 1 slider de la **vitesse + inclinaison `%` par bloc**, calculant automatiquement le **vrai `D+` gagné ($\text{Dist} \times \sin(\arctan(\text{pente}))$)** et la calibration post-séance en 1 tap !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Contexte déclencheur intelligent** : Proposé automatiquement en repli par LKDV quand dehors il y a **verglas noir, tempête `> 80 km/h`, nuit non éclairée ou pic de pollution `AQI > 100`**, en convertissant la séance prévue dehors en équivalent tapis exact (vitesse + pente `%`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Déshydratation sévère & dérive thermique indoor** : sans flux d'air frontal à `14 km/h`, l'évaporation sudorale chute de moitié (`+15 à +20 bpm` de dérive cardiaque au bout de 40 min sans ventilateur !).
   - **Éjection arrière** lors de fractionnés courts sans clip d'arrêt d'urgence attaché au t-shirt.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` posé directement sur le pupitre du tapis devant les yeux ! GPS strictement coupé (`gpsRequired: false`, `pipeline: 'indoor_no_gps'`), écran maintenu éveillé (*WakeLock*), gros boutons `+0,5 km/h` / `+1 % pente` / `Tour suivant`.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Allure tapis (min/km & km/h console)` · `Inclinaison (%) & D+ cumulé (m)` · `FC & Chrono bloc`.
   - **Métriques expertes post-session** : Équivalence effort extérieur (Jones & Doust 1996 + Minetti sur pente `%`), perte hydrique estimée (pesée avant/après optionnelle), intégration complète du `D+` tapis dans la charge musculaire montagne de la semaine.
   - **Métriques INTERDITES** : Trace GPS sur carte, vitesse maximale satellite.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Usage malin** : Localiser une salle de sport équipée en voyage via `` `leisure=fitness_centre` `` (`indoor=yes`), ET mode **« Grimper un vrai col LKDV sur tapis »** où la progression sur le profil 3D du Mont Ventoux ou du KV de Chamonix dicte à l'écran quelle pente `%` afficher sur le tapis toutes les 3 minutes !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement** : Chaussures route légères bien ventilées (jamais ses chaussures trail cramponnées qui chauffent et s'usent sur la bande abrasive !), serviette + ventilateur haut débit + `750 ml/h` d'eau électrolytes.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Salle en voyage)** : *Tapis compatibles FTMS Bluetooth* · *Pente jusqu'à 15%* · *Salle climatisée* · *Pass journée dispo*.
   - **Règles Compas Voyage** : Dans les villes à climat extrême (`+40 °C` Dubaï/Bangkok ou `-25 °C` Montréal/Rovaniemi) ou air pollué, filtrer les hébergements disposant d'un espace fitness/tapis.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Repli Indoor optimal (Extérieur : AQI 115 / Verglas) · Pente éq. 1%`
    - `LiveEyePreview` : `Profil de séance par blocs (Vitesse × Pente %) en direct`
    - `GearOfTheDayPill` : `Paire Route ventilée + Serviette + 800 ml Électrolytes + Ventilateur`
    - `SessionPrimaryKpis` : `Allure / Vitesse console · Pente (%) & D+ virtuel · FC`
    - `SafetyRedFlagBanner` : `Pensez au ventilateur (sinon dérive FC +15 bpm) & pince sécurité`
    - `CommunitySpotPulse` : `Tapis FTMS OK · Inclinaison 15% · Clim active`
    - `ShareTrophyCard` : `10,0 km Tapis · +620 m D+ (Côte 12 %) · Séance validée`

---

### `cani_trail_run` — Cani-cross & Cani-trail

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Cani-cross court explosif (`3–7 km`, vitesse `15–22 km/h` en binôme !), Cani-trail (`10–25 km`), Bikejoring / Trottinette attelée (cousins dryland mushing régis par la FFST / FSLC / **IFSS**).
   - **Jargon authentique** : *Baudrier fessier* (jamais une ceinture lombaire haute qui casse le dos !), *ligne de trait amortie (`2 m` tendue réglementaire)*, *harnais X-Back / court traction* (jamais un collier ni un harnais anti-traction en Y bloquant les épaules !), ordres vocaux mushing (*« Devant ! », « Droite / Gee », « Gauche / Haw », « Doucement / Whoa », « On passe ! »*), *hydratation / mouillage pré-course*.
   - **Faux-pas d'amateur à bannir absolument** : Assimiler les records de vitesse d'un coureur en cani-cross aux classements Strava course à pied solo (triche involontaire détestée, `leaderboardEligible: false` ou classement Cani dédié !), ou ignorer la température et l'humidité qui tuent un chien en **15 minutes** bien avant qu'un humain ait chaud !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Strava** (aucun sport *Canicross* natif propre pendant des années → les pratiquants doivent mettre leurs sorties en privé pour ne pas voler tous les KOM/CR à `2:55/km` et se faire insulter !), apps généralistes aveugles au stress thermique canin et aux arrêtés parcs/chasse.
   - **Killer Feature LKDV `0 €`** : **Jauge Thermique Vétérinaire IFSS en direct** (combinant température à hauteur de chien `50 cm` + humidité relative + rayonnement bitume), **classement isolé Binôme Humain-Chien**, et carte filtrée `100 % Dog-Safe` (points d'eau de baignade sains, zéro asphalte brûlant, zéro réserve interdite).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Officielle Sécurité Thermique IFSS (Dryland Canicross)** :
     Le chien ne transpire pas par la peau ; il refroidit uniquement par halètement (évaporation respiratoire qui s'effondre dès que l'humidité monte) :
     - **Zone Verte (`5★` Optimal)** : Température `< 14 °C` et règle musher $(T_{°F} + \text{HR}_{\%}) < 100$.
     - **Zone Jaune (`2–3★` Vigilance — Raccourcir de 50 % & mouiller le chien)** : Température apparente **`18,0 °C à 21,5 °C`** ou $(T_{°F} + \text{HR}_{\%}) \in [100, 120]$.
     - **Zone Rouge (`1★` INTERDICTION DE HARNACHER — Norme IFSS)** : Température réelle ou apparente **`>= 22,0 °C`** (abaissée à **`>= 18 °C`** pour chiens nordiques à sous-poil épais / brachycéphales ou en Bikejoring !).
   - **Sources `0 €`** : Open-Meteo (`temperature_2m`, `relative_humidity_2m`, `apparent_temperature`, `direct_radiation` pour estimer la surchauffe du bitume qui atteint `55 °C` sous `26 °C` d'air ensoleillé !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Coup de chaleur d'effort post-arrivée** : la température rectale d'un chien de cani-cross **continue de monter pendant 5 minutes après l'arrêt** → règle vitale vétérinaire **« Cool First, Transport Second »** : mouiller ventre/aines/coussinets et faire marcher au frais **avant** de mettre le chien dans le coffre de la voiture !
   - **Torsion-dilatation d'estomac (SDTE)** : ne jamais nourrir abondamment moins de `3h` avant ni laisser engloutir `2 L` d'eau glacée d'un trait juste après le sprint.
   - **Cyanobactéries mortelles** dans les étangs stagnants l'été, **chenilles processionnaires du pin** (février–mai), **épillets** (juin–août), **zones de chasse battues** et **troupeaux avec patous**. Secours : Urgences vétérinaires `3115` (gratuit France) + géolocalisation clinique vétérinaire ouverte OSM `` `amenity=veterinary` ``.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` (mains libres obligatoires pour gérer la longe en croisement congénère ; annonces vocales de changement de direction anticipées de `30 m` pour donner l'ordre *« Droite / Gauche »* au chien avant l'intersection !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance (km)` · `Allure binôme (min/km)` · `Distance jusqu'au prochain point d'eau`.
   - **Métriques expertes post-session** : Indice de traction / régularité en côte vs descente (en descente raide, on détache ou met le chien derrière « *Derrière !* » pour épargner ses épaules et nos genoux !), suivi santé/charge spécifique du chien par profil d'animal (âge, race, kilométrage hebdo coussinets), isolation stricte hors classements course solo (`motorAssistIsolatedCategory: true`).
   - **Métriques INTERDITES** : Attribuer une estimation de `VO2max` humaine standard depuis l'allure tractée à `3:10/km` (fausse complètement le profil physio humain !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Pénalité sévère de routage sur le bitume** (brûlure/abrasion coussinets) → privilégier `>= 85 %` terre/forêt : `` `highway=track|path` ``, `` `surface=ground|dirt|grass|forest_litter` ``, `` `Natural=water|stream` `` (points de trempette chien), `` `dog=yes|leashed` ``, exclusion stricte de `` `dog=no` `` et `` `boundary=national_park` `` (cœurs de Parcs Nationaux français interdits même en laisse !), `` `amenity=veterinary` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Binôme (`LKDV_GEAR_TAXONOMY` section `famille_animaux_accessibilite`)** : Harnais de traction long + baudrier + longe amortie élastique (vérifier coutures & élasticité détendue toutes les `100 sorties`), bottines chien Cordura si cailloux coupants/neige croûtée, flasque dédiée au chien + gamelle souple pliable.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Ruisseau actif (trempette OK)* · *Alerte Chenilles processionnaires / Cyanobactéries* · *Battue de chasse en cours* · *Troupeau / Patous présents*.
   - **Règles Compas Voyage** : Créneau horaire forcé **à l'aube (`06h00–08h30`)** dès le printemps, hébergements acceptant les chiens et vérification automatique des frontières sanitaires (passeport européen, rage, échinococcose UK/Norvège/Finlande).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `IFSS Vert (11°C · HR 68% · F+H=119) · 92% Sentier souple ombragé`
    - `LiveEyePreview` : `Carte Dog-Safe : 3 ruisseaux sur la boucle · Zéro zone interdite`
    - `GearOfTheDayPill` : `Harnais traction + Baudrier + Longe amortie + 500ml eau chien`
    - `SessionPrimaryKpis` : `Allure Binôme · Distance · Prochain point d'eau (1,4 km)`
    - `SafetyRedFlagBanner` : `Alerte IFSS >=22°C : PAS DE TRACTION · Refroidir 5 min avant coffre`
    - `CommunitySpotPulse` : `Ruisseau clair · Zéro chenilles · Pas de chasse signalée`
    - `ShareTrophyCard` : `Binôme avec [Nom du Chien] · 8,2 km (94% forêt) · Classement Cani`

---

### `course_orientation` — Course d'Orientation (CO) & Rogaining

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Sprint urbain (`12–15 min`, échelle `1:4 000`, barrières infranchissables), Moyenne distance forêt technique (`1:10 000`), Longue distance (`1:15 000`), CO de nuit, **Rogaining** (`6h à 24h` par équipe aux points sur immense territoire).
   - **Jargon authentique** : *Azimut*, *main courante*, *point d'attaque*, *ligne d'arrêt*, *courbe maîtresse*, *rentrant / talweg vs croupe*, *définition de poste IOF* (pictogrammes universels), *poinçonner / SIAC sans contact*, *jardiner* (chercher une balise en tournant en rond = temps perdu appelé *Mistake time* !), *choix d'itinéraire droit vs contournement chemin*.
   - **Faux-pas d'amateur à bannir absolument** : **Afficher la position GPS de l'orienteur sur la carte PENDANT la course !** En CO réglementaire IOF/FFCO, regarder un point bleu GPS en course est de la **triche pure (disqualification)**. L'enregistrement doit être une **boîte noire scellée pendant la course**, puis déverrouiller une **analyse post-course magique type Livelox** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Livelox** (référence mondiale pour rejouer les traces sur la carte de CO, mais synchronisation Apple Watch longtemps galère et fonctions complètes d'analyse sous abonnement payant), **MapRun** / **Vikazimut** (interfaces très austères).
   - **Killer Feature LKDV `0 €`** : **Mode « Boîte Noire Fair-Play IOF »** en 1 tap + **Import/Calage photo ou image de sa carte papier après l'arrivée** (3 points d'ancrage rapide) qui superpose la trace GPS colorée par allure (vert = course fluide, rouge = « jardinage » autour du poste !) et calcule automatiquement le **temps perdu en erreur de navigation par interposte** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Conditions Forêt (`1 à 5★`)** : Pénétrabilité de la végétation saisonnière (ronciers/fougères hautes en juillet-août = vert 2/3 ISOM impénétrable vs hiver/printemps ouvert !), chasse en battue le dimanche en forêt domaniale, visibilité brouillard, et pluie détrempant un porte-carte non étanche.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Tiques & maladie de Lyme / encéphalite à tiques (FSME)** : en courant hors-sentier à travers fougères et hautes herbes, le risque de piqûre est **10× supérieur** au trail sur sentier → **Rappel inspection tiques obligatoire en fin de séance** + guêtres montantes anti-ronces !
   - **Barres rocheuses non cotées, dolines/gouffres karstiques cachés sous les feuilles**, battues de chasse, et **zones sensibles interdites ISOM violet hachuré** (régénération forestière, nidification). Secours : sifflet obligatoire (code international détresse : 6 coups/min) + bouton SOS brisant le scellé boîte noire en cas de blessure grave (`112`).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` en **Mode Scellé Compétition** (`1 Hz` impératif `sampleIntervalStandardMs: 1000`, `distanceFilterStandardM: 1` pour capter chaque crochet de 5 m autour d'un rocher !) — ou mode Entraînement Découverte avec validation virtuelle de balises GPS rayon `15 m` façon parcours permanent ESO / Vikazimut.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (post-course / entraînement)** : `Ratio Distance Réelle ÷ Vol d'oiseau (Indice de détour, ex. +24 %)` · `Temps de "Jardinage" estimé (min:sec perdues)` · `Allure au km-effort hors-sentier`.
   - **Algorithme expert LKDV (« Mistake Detector »)** : Détecte automatiquement les chutes brutales d'allure + changements erratiques de cap ($\Delta\theta > 90°$) dans un rayon de `120 m` avant chaque poste poinçonné pour chiffrer à la seconde près chaque erreur d'orientation !
   - **Métriques INTERDITES** : Guidage vocal gauche/droite ou carte live déverrouillée en mode Compétition.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Style pseudo-ISOM & Parcours permanents** : `` `route=orienteering` ``, `` `information=board` `` (`board_type=orienteering`), `` `natural=wood|scrub|wetland|cliff|rock|boulder|sinkhole` ``, `` `landuse=forest` ``, `` `barrier=fence|wall|cliff` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement d'initié** : Chaussures à **picots métalliques (clous tungstène type VJ iRock / Inov8 Oroc)** pour tenir sur les troncs mouillés en dévers (`chaussures_co_picots` à ajouter à `LKDV_GEAR_TAXONOMY`), **guêtres protège-tibias kevlar** anti-ronces, **boussole pouce** (main gauche pour droitier), porte-définition poignet, doigt électronique SIAC, tire-tique en pharmacie.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Parcours permanents PPO)** : *Balise présente intacte* · *Balise arrachée/disparue* · *Ronces denses (vert 3)* · *Chasse en cours*.
   - **Règles Compas Voyage** : Recenser tous les **Parcours Permanents d'Orientation (PPO)** gratuits des forêts/parcs autour de la destination pour transformer n'importe quel week-end famille ou sportif en chasse aux balises !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Forêt claire (Hiver) · Zéro chasse déclarée · 18 balises PPO actives`
    - `LiveEyePreview` : `Carte PPO / Calage Carte Papier + Densité végétation saisonnière`
    - `GearOfTheDayPill` : `Chaussures picots métal + Guêtres tibias + Boussole pouce + Tire-tique`
    - `SessionPrimaryKpis` : `Mode Boîte Noire 1Hz actif (ou Postes validés k/18 en loisir)`
    - `SafetyRedFlagBanner` : `Rappel Inspection Tiques post-forêt · Bouton Bris de Scellé SOS`
    - `CommunitySpotPulse` : `Postes 1-18 intacts · Sol humide · Pas de battue`
    - `ShareTrophyCard` : `Circuit Noir 7,4 km (9,3 km réels, +25%) · Erreur nav : 2'14"`

---

### `backyard_ultra` — Backyard Ultra (Format Boucle Infinie 6,706 km / heure) `[BONUS_EXPERT]`

1. **Culture, Codes & Jargon d'Initié** :
   - **Principe mondial inventé par Lazarus Lake** : Une boucle exacte de **`6,7056 km` (`4,1667 miles`)** avec départ **toutes les heures pile**, jour et nuit (`24 tours = 100 miles`), jusqu'à ce qu'un seul coureur termine un tour dans le délai de `60m00s` (*Last One Standing*). Tous les autres sont déclarés **`DNF`** (*Did Not Finish*), et l'avant-dernier a le titre honorifique d'**`Assist`**.
   - **Jargon authentique** : *Yard* (1 boucle), *le Corral* (zone de départ où il faut avoir les deux pieds **avant** le coup de gong de `H:00:00`), *les 3 coups de sifflet (`3 min`, `2 min`, `1 min` avant le départ)*, *gestion du temps de pause (`10–14 min` idéales en chaise)*, *boucle de jour (trail) vs boucle de nuit (route)*.
   - **Faux-pas d'amateur à bannir** : Partir trop vite en `36 min` le tour (erreur classique qui brûle du glycogène inutilement au lieu de caler un métronome de `46–50 min` laissant `10–14 min` pour manger, soigner les pieds et fermer les yeux `6 min` !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustration majeure (`r/ultrarunning`)** : Aucune montre ni app grand public ne gère nativement le **cycle horaire strict de 60 minutes** avec compte à rebours des sifflets `3-2-1 min` avant l'heure pleine et séparation automatique `Temps couru` vs `Temps de chaise au camp` tour après tour pendant 30+ heures !
   - **Killer Feature LKDV `0 €`** : **Mode Métronome « Backyard Corral »** synchronisé sur l'horloge atomique : affiche en géant le temps restant dans l'heure courante, sonne les alertes à `-5 min / -3 min / -2 min / -1 min` pour rejoindre le corral à temps, et trace le graphique d'évolution du temps de repos tour `1 → N` !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Analyse thermique sur 24–48h au camp de base** : amplitude thermique jour/nuit (le refroidissement brutal pendant les `12 min` assis immobile trempé de sueur à `03h00` du matin fait abandonner plus de coureurs que les jambes !), pluie prévue exigeant tonnelle/bâche et 3 tenues sèches.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Mise hors course stupide au gong** pour 3 secondes de retard aux toilettes, **refroidissement convectif assis au camp**, troubles digestifs liés aux prises alimentaires précipitées toutes les heures, et endormissement en courant après `30+ yards`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` au camp de base (téléphone branché sur batterie externe sur la table de ravitaillement affichant le **Grand Horloger du Corral** pour le coureur et son assistant *Crew*) + `POCKET_VOICE_LOCKSCREEN` léger sur la boucle.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Numéro du Yard (#N · X km cumulés)` · `Compte à rebours prochain Gong (mm:ss)` · `Temps de pause disponible estimé à l'arrivée`.
   - **Métriques expertes post-session** : Courbe de stabilité des temps au tour (`Lap 1..N`), temps moyen au stand, apports caloriques/hydriques cochés par heure.
   - **Métriques INTERDITES** : Record de vitesse maximale au km ou incitation à accélérer.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Conception d'entraînement Backyard local** : générateur de boucle exacte de `6,71 km` partant d'un parking/abri `` `amenity=shelter` `` + `` `amenity=toilets` `` via `` `highway=path|track|footway` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Camp de base Backyard (`LKDV_GEAR_TAXONOMY`)** : Chaise pliante confortable, doudoune chaude d'attente (`veste_duvet_synthetique`) à enfiler à chaque arrêt, 2–3 paires de chaussures (dont 1 pointure `+0,5` pour les pieds gonflés après 24h !), frontale + backup, réchaud bouillon salé chaud la nuit.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Crew / Club)** : *Dans le Corral prêt* · *Yard validé* · *Besoin repas chaud au camp* · *Boucle de nuit activée*.
   - **Règles Compas** : Idéal pour organiser en 2 clics un **Backyard Club LKDV gratuit** entre amis le week-end autour d'un refuge ou d'un parc !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Boucle 6,71 km · Météo 24h : 19°C jour / 5°C nuit (Tonnelle sèche)`
    - `LiveEyePreview` : `Horloge Atomique Prochain Gong + Temps de chaise projeté (12m40s)`
    - `GearOfTheDayPill` : `Chaise camp + Doudoune inter-tours + 3 tenues sèches + Bouillon salé`
    - `SessionPrimaryKpis` : `Yard #18 (120,7 km) · Prochain départ dans 11:24 · Allure cible 7:15/km`
    - `SafetyRedFlagBanner` : `ALERTE CORRAL -3 MIN : Rejoindre la ligne immédiatement !`
    - `CommunitySpotPulse` : `14 coureurs encore en lice · Boucle sèche · Ambiance feu`
    - `ShareTrophyCard` : `24 Yards (160,9 km / 100 Miles) · Moy tour 48'12" · Assist / Winner`
