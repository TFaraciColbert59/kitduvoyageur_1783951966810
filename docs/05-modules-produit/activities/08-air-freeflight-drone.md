# Escouade 08 — Air, Vol Libre & Vent (`08-air-freeflight-drone.md`)

> **Couverture** : 4 activités canoniques (`paragliding_hike_fly`, `hang_gliding_sailplane`, `skydiving_wingsuit`, `fpv_drone_outdoor`).
> **Sources d'infiltration croisées** : *ParaglidingForum.com*, `r/freeflight`, `r/Gliding`, `r/SkyDiving`, `r/fpv`, documentation FFVL (*ParachecK*), SIA France / FAA SUA, Open-Meteo Pressure Levels (`1000–500 hPa`), NOAA SWPC Kp Index, avis 1★–3★ XCTrack / Flyskyhy / Burnair / Syride / DroneKeeper.

---

### `paragliding_hike_fly` — Parapente, Cross-Country (XC), Marche & Vol & Vol-Bivouac

1. **Culture, Codes & Jargon d'Initié** :
   - **Catégories d'homologation d'ailes (Norme EN 926-2)** : **`EN-A`** (école/sécurité passive max) → **`EN-B`** (*Low-B / High-B* progression cross) → **`EN-C`** (2-lignes sportives exigeantes) → **`EN-D / CCC`** (compétition).
   - **Sous-disciplines** : *Plouf* (vol du matin calme en air laminaire), *Soaring dynamique*, **Cross-Country (`XC` : triangles FAI `50 à 300+ km` de thermique en thermique !)**, **Marche & Vol (*Hike & Fly* type X-Alps : sellette string + voile ultralégère `1,3 à 2,8 kg`)**, **Vol-Bivouac** (dormir en crête et redécoller dans les thermiques le lendemain !).
   - **Jargon authentique** : *Vario sonore (`m/s` : bip aigu dès `+0,2 m/s`, son grave de dégueulante `<-2,0 m/s`)*, *Finesse sol (`Glide ratio` L/D : ex. `9,5` sans vent, s'effondre à `3` face à `25 km/h` de vent !)*, *Plafond / Base des cumulus (`Cloudbase`)*, *Brise de vallée* (peut atteindre `35–45 km/h` à `15h` dans les vallées alpines encaissées et faire voler le pilote **en marche arrière** !), *Foehn* (**ΔP trans-alpin Zurich–Lugano `>= 4 hPa` = piège mortel de rotors turbulents sous un ciel parfois bleu !**), *Parachute de secours*, *Espaces aériens (`CTR`, `TMA`, `ZRT`, `SIV`, survol interdit `< 300 m / 1 000 m` des Parcs Nationaux !)*, *Câbles de débardage forestier*.
   - **Faux-pas d'amateur CRIMINEL à bannir absolument** : Regarder uniquement le vent météo à `10 m` en plaine ! En parapente, il peut y avoir `5 km/h` dans le jardin et **`55 km/h` de vent météo à `2 000 m` (`800 hPa`) qui met le décollage sous le vent en rotor meurtrier** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (*ParaglidingForum*, `r/freeflight`)** : **XCTrack** est le roi absolu… mais **n'existe QUE sur Android** (forçant les pilotes iPhone à payer **Flyskyhy** ou acheter une tablette Android dédiée !), **Burnair** coûte **`~70 à 140 €/an`** juste pour lire le diagramme de pression Foehn et les thermiques, et **aucune app cross ne gère simultanément la montée à pied rando (`VAM / sentier`) PUIS la bascule automatique en instrument de vol XC au décollage** !
   - **Killer Feature LKDV `0 €` (« Marche & Vol Unifié iOS + Android + Diagramme Foehn ΔP Gratuit »)** :
     1. **Diagramme de Gradient de Pression Trans-Massif Gratuit (`Foehn & Bise ΔP hPa` calculé en direct via Open-Meteo `pressure_msl` Nord/Sud Alpes & Pyrénées !)**.
     2. **Émagramme Simplifié Lisible (`Plafond Thermique = Z_sol + 125 × (T - T_dew)` + Vent par tranche `1000m / 2000m / 3000m`)** + **Balises Vent Temps Réel `FFVL / OpenWindMap` (5 min)** sur la carte 3D !
     3. **Transition Automatique `Marche d'approche` → `Cockpit Vol Vario Baro + Finesse requise vers l'Atterro`** dès que le pilote décolle !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Checklist FFVL `ParachecK` & Météo 3D (`1 à 5★`)** :
     - Alignement du vent réel (balise déco) dans le cône d'orientation du décollage (`±35°` de face, `8–22 km/h` idéal ; **si vent arrière / cul au déco ou `rafales > 30–35 km/h` ou `|ΔP Foehn| >= 4 hPa` ou surdéveloppement Cumulonimbus `CAPE > 800` = 0★ RESTER AU SOL** !).
     - Calcul dynamique en vol du **Cône de Finesse vers l'Atterrissage Officiel** : tient compte de l'altitude réelle, du relief intermédiaire MNT et du **vent de vallée estimé** pour garantir qu'on rentre toujours au terrain sans « vacher » dans les lignes électriques !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Oubli d'attacher les cuissardes de la sellette** avant le gonflage (glissade mortelle hors de la sellette au décollage → check pré-vol visuel/vocal **`Cuissardes — Ventrale — Mousquetons — Poignée Secours — Casque — Radio`** !).
   - **Aspiration dans le nuage (*Cloud suck* sous Cumulus congestus / Cb)**, **câbles forestiers et paravalanches non balisés**, **infraction espace aérien contrôlé (`CTR/TMA` aéroport)** et **interdiction stricte de survol `< 1 000 m / sol` des Cœurs de Parcs Nationaux et réserves d'aigles/gypaètes** (`Biodiv'Sports`). Secours : `112` + **Fréquence Radio Sécurité FFVL `143.9875 MHz`**.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` fixé par velcro sur le **porte-instruments cockpit ventral** devant le pilote (`clActivityType: 'airborne'`, `gpsDesiredAccuracyM: 0`, baromètre haute fréquence `10–20 Hz` lissé par filtre de Kalman vertical pour un **bip vario instantané `< 0,15 s` de latence** ! Cordon de sécurité obligatoire au cockpit).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires en vol** : `Vario instantané & moy 15s (m/s)` · `Altitude QNH / Hauteur sol AGL via DEM (m)` · `Finesse courante & Finesse requise vers l'Atterro + Flèche Vent calculé en dérive thermique`.
   - **Métriques expertes post-session** : Export certifié trace **`.IGC`** (pour la CFD FFVL / XContest), distance Triangle FAI / Triangle plat / Libre 3 points, gain max et taux de montée thermique moyen.
   - **Métriques INTERDITES** : Plaquer la trace 3D du vol au sol sur le MNT (en vol libre, l'altitude barométrique/GNSS 3D dans l'air **ne doit jamais être écrasée sur `DEM_only`** !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags & Couches Air exacts** : Sites officiels FFVL (`data.ffvl.fr` terrains décos/atterros) + OSM `` `sport=free_flying` ``, `` `free_flying:site=takeoff|landing` ``, espaces aériens SIA/FAA (`CTR`, `TMA`, `R`, `P`, `D`), **calque vital haute visibilité des câbles** `` `power=line|minor_line` `` et `` `aerialway=*` ``, zones sensibilité rapaces Gypaète barbu !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Suivi Vital d'Aéronef (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** :
     - **Alerte Repliage/Aération du Parachute de Secours tous les `6 à 12 mois`** (un secours non replié depuis 2 ans colle par électricité statique/humidité et met 6 secondes de trop à s'ouvrir bas sol !).
     - **Compteur précis d'Heures de Vol sur la Voile (`révision porosité / calage suspentes tous les 100h ou 2 ans`)** — particulièrement crucial sur les voiles *Hike & Fly* en tissu ultraléger `27 g/m²` type Skytex 27 !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Au déco / Atterro)** : *Ça tient / Plafond 2400m !* · *Brise de vallée déjà très forte à l'atterro* · *Sous le vent / Rouleaux au déco (DANGER)* · *Navette club qui monte dans 15 min*.
   - **Règles Compas Marche & Vol** : Sélectionner un sommet dont la face de décollage herbeuse (sans barres ni arbres) est **orientée face à la brise thermique de l'heure prévue d'arrivée au sommet** (ex. face Est `09h30–11h`, face Ouest `14h–17h` !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Déco Face (Balise Live : W 14 km/h max 19) · Plafond 2450m · Foehn ΔP 0.8 hPa`
    - `LiveEyePreview` : `Balise FFVL 5 min + Webcam Déco + Cône Finesse Atterro + Zones TMA/Câbles`
    - `GearOfTheDayPill` : `Voile Light EN-B (64/100h avant calage) · Secours plié il y a 4 mois · Radio 143.9875`
    - `SessionPrimaryKpis` : `Marche : +850m (1h35) → Vol : Vario +2,4 m/s · Alt 2 380m (AGL 1 120m) · Finesse 8.6`
    - `SafetyRedFlagBanner` : `CHECK PRÉ-VOL : Cuissardes · Ventrale · Mousquetons · Secours · TMA 2500m au Nord`
    - `CommunitySpotPulse` : `Thermiques doux +2 m/s devant la dent · Brise atterro 12 km/h axée`
    - `ShareTrophyCard` : `Hike & Fly · Montée +850m → Triangle FAI 48,2 km (Plafond 2 510m) · Trace .IGC`

---

### `hang_gliding_sailplane` — Deltaplane & Vol à Voile (Planeur)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Deltaplane (`Classe 1` souple sans mât / avec mât, `Classe 5` rigide : finesse `15 à 20`, vitesse `35 à 120 km/h`)** et **Planeur / Vol à Voile (`FFVP` : finesse `40 à 60+`, circuits de `300 à 1 000+ km` sans une goutte d'essence en thermique, pente ou onde orographique de ressaut *Mountain Wave* jusqu'à `6 000 m` sous oxygène !)**.
   - **Jargon authentique** : *Calage MacCready (`MC` en m/s : théorie mathématique optimale de Paul MacCready dictant à quelle vitesse voler entre deux thermiques selon la force du prochain thermique attendu !)*, *Polaire des vitesses*, *Rues de cumulus*, *Lenticulaire (onde)*, **Champs vachables** (*Outlanding* : terrains agricoles répertoriés dégagés de lignes/cultures hautes où se poser en sécurité si on ne rentre plus à l'aérodrome !), *FLARM* (anticollision entre planeurs dans le même thermique !), *remorqué avion vs treuil*.
   - **Faux-pas d'amateur à bannir** : Proposer à un deltaplane un décollage de parapente accessible uniquement par `45 min` de sentier pédestre (une aile delta pèse `28 à 36 kg` dans un tube de **`5,50 mètres` de long** : il faut une **route carrossable jusqu'à la rampe** ET un terrain d'atterrissage **3× plus long et dégagé d'approche** qu'en parapente à cause de l'effet de sol à haute finesse !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/Gliding`)** : **SeeYou Navigator / SkySight / TopMeteo** (`~80 à 130 €/an` rien que pour les cartes de prévision thermique et d'onde !), **XCSoar** (moteur open-source génial mais interface années 2000 intimidante).
   - **Killer Feature LKDV `0 €`** : **Cartes de Prévision Thermique, Rue de Cumulus & Onde Orographique (`850–500 hPa` Open-Meteo) 100 % gratuites** + **Filtre exclusif Décollages Rampe Accès Voiture & Longueur d'Atterrissage Sans Obstacle d'Entrée** pour les pilotes Delta !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice Vol à Voile (`Potentiel Km XC du jour`)** : Hauteur de la couche limite convective (`boundary_layer_height`), gradient thermique adiabatique sec (`-1 °C / 100 m` sous la base des cumulus), absence d'étalement stratocumulus qui éteint le sol, ou régime d'onde laminaire en haute altitude.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Oubli d'accrochage à l'aile en Deltaplane (*Hang check* juste avant de courir sur la rampe : toujours soulever l'aile sur le dos jusqu'à sentir la sangle ventrale tendue !)**, **collision en spirale thermique** (sens de spirale unique imposé par le 1er aéronef dans le thermique + veille visuelle 360°), **hypoxie d'altitude au-delà de `3 800 m / FL125`** sans canule $\text{O}_2$ en vol d'onde ! Secours : `121.5 MHz` / `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` sur montant de trapèze (Delta) ou ventouse verrière (Planeur, attention à la **surchauffe thermique du smartphone sous la bulle plexiglas en plein soleil d'été** → support ventilé à l'ombre du tableau de bord obligatoire !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vario net / MacCready conseillé (m/s)` · `Altitude Finesse d'arrivée Aérodrome / Champ vachable (+marge sécurité m)` · `Vitesse sol (km/h)`.
   - **Métriques expertes post-session** : Vitesse moyenne sur Triangle FAI (ex. `512 km @ 104 km/h`), efficacité de centrage des thermiques (`% tours positifs`), export `.IGC` WeGlide / OLC.
   - **Métriques INTERDITES** : Toute métrique piétonne ou perte de trace 3D.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM & Air exacts** : `` `aeroway=airfield|gliding|runway` ``, `` `free_flying:hanggliding=yes` `` + vérification routière `` `highway=track|unclassified` `` jusqu'au déco, catalogue des **champs vachables** connus (Sisteron/Alpes du Sud), zones aériennes SIA/FAA.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist Rigging (`LKDV_GEAR_TAXONOMY`)** : Épingles de sécurité sur tous les axes/câbles latéraux delta + *Hang check* obligatoire, batterie FLARM / Radio `8.33 kHz`, bouteille $\text{O}_2$ chargée en onde, échelles de toit voiture rembourrées pour tube de `5,5 m`.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Rampe dégagée & route praticable* · *Ça déclenche à 12h30 (Vz +3 m/s)* · *Onde établie (Lenticulaires propres)* · *Champ vachable semé haut / labouré*.
   - **Règles Compas** : Hauts lieux mondiaux (Saint-Auban, Sisteron, Fayence, Vinon, La Cerdagne, Laragne Millau, Bitterwasser Namibie, Omarama NZ).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Journée 500 km XC · Plafond Cumulus 3 100 m · Vz prévue +3,2 m/s`
    - `LiveEyePreview` : `Carte Hauteur Couche Convective + Espaces Aériens + Champs Vachables`
    - `GearOfTheDayPill` : `Checklist Clavettes + Hang Check Rampe · FLARM + Eau 2L + Pare-soleil tel`
    - `SessionPrimaryKpis` : `Vario (+2,9 m/s) · Marge Arrivée Terrain (+420 m @ MC 2.0) · 98 km/h`
    - `SafetyRedFlagBanner` : `HANG CHECK OBLIGATOIRE AVANT COURSE RAMPE · Oxygène requis > 3 800 m`
    - `CommunitySpotPulse` : `Rue de nuages active sur Lure · Atterro fauché ras`
    - `ShareTrophyCard` : `Circuit Planeur / Delta · Triangle FAI 324 km · Vmoy 96 km/h · Plafond 3 280 m`

---

### `skydiving_wingsuit` — Parachutisme, Wingsuit & BASE Jump

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Parachutisme avion (*Dropzone DZ* : Vol Relatif `VR`, *Freefly*, Pilotage sous voile *Swoop*), **Wingsuit Avion & Proximity**, **BASE Jump** (*Building, Antenna, Span, Earth* — falaises mythiques type Lauterbrunnen, Monte Brento, Kjerag).
   - **Jargon authentique** : *Altitude de largage (`4 000 m / 13 500 ft`)*, *Séparation / Dérive (`Track`)*, *Hauteur d'ouverture (`Pull altitude`)*, **AAD (*Automatic Activation Device* type Cypres / Vigil : ouvre le secours automatiquement si vitesse verticale excessive à basse hauteur — révision légale stricte !)**, *Altimètre sonore (`Audible dytter` dans le casque)*, *Finesse Wingsuit (`L/D 2,5 à 3,5+`)*, *Hauteur d'exit jusqu'à l'impact théorique (`Rock drop` en secondes en BASE : `< 5s` *slider down* vs `> 7s` *slider up* !)*, *Vent nul ou léger face sur l'Exit* (**vent arrière ou travers fort sur falaise = ouverture retournée contre la paroi rocheuse *Off-heading strike* mortelle !**).
   - **Faux-pas d'amateur à bannir** : Échantillonner un saut de `45 secondes` de chute libre à `200 km/h` avec un GPS économique à `1 point toutes les 5 secondes` (qui ne capterait que `9 points` pour tout le saut ! Il faut un échantillonnage haute vitesse type **FlySight `5–10 Hz`** ou import direct FlySight `.CSV` !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/SkyDiving`)** : Capteur **FlySight** (référence Wingsuit mais logiciel d'analyse PC austère), carnets de sauts papier ou apps US fermées (*Burble*), météo de vent par tranches d'altitude (`sol`, `1 000 m`, `2 000 m`, `4 000 m` pour calculer le *Spot* de largage avion et le circuit sous voile *Pattern* `300m / 200m / 100m`) payante ailleurs !
   - **Killer Feature LKDV `0 €`** : **Profil Vertical des Vents `Sol → 4 500 m` (`1000hPa → 600hPa` Open-Meteo) en 1 coup d'œil** + **Importateur Natif FlySight 3D (visualisation de la finesse Wingsuit sur la vraie falaise 3D MapLibre !)** + **Carnet de Sauts Numérique & Suivi d'Échéance Légale du Pliage Secours / Cypres** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Grille Vent Multi-Étages (`DZ` & `Exit`)** :
     - Au sol (`10 m`) : limites selon brevet FFP/USPA (`< 14–18 nds` élèves, `< 24 nds` confirmés, zéro turbulence sous bâtiment).
     - Plafond nuageux : vue du sol obligatoire au largage VFR (`pas de couche soudée à 1 500 m` !).
     - En BASE : vent à l'altitude exacte de l'*Exit* **ET** dans la vallée d'atterrissage (`0 à 8 km/h` face idéal ; vent arrière ou *rotor* thermique = **0★ NO-GO**).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Collision sous voile dans le circuit final à basse hauteur (`< 300 m`)** : virages bas crochetés (*Low hook turns*) = cause n°1 de mortalité en parachutisme avion même voile grande ouverte !
   - **Péremption du pliage du parachute de secours par un plieur certifié** (`tous les 12 mois` FFP Europe / `180 jours` FAA USA) et batterie/maintenance **AAD Cypres** (`epiControlMandatory: true` bloquant !).
   - En BASE (Lauterbrunnen SBA) : **appeler obligatoirement Air Glaciers AVANT de sauter** (règle locale suisse pour ne pas percuter un hélicoptère de secours dans la vallée !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` haute cadence baro/GNSS zippé dans la combinaison (interdiction stricte d'accessoire accroche-suspentes sur le casque avant `200 sauts` FFP !) + import `.CSV` **FlySight** / altimètre Dekunu / Garmin Jumpmaster.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (Analyse post-saut)** : `Hauteur Largage & Hauteur d'Ouverture (m AGL)` · `Vitesse Verticale / Horizontale & Finesse Wingsuit (L/D)` · `Numéro de Saut (#N Carnet)`.
   - **Métriques expertes post-session** : Polaire réelle de la Wingsuit (`Vz` vs `Vx`), temps de chute libre cumulé (heures:min:sec), trajectoire 3D du circuit d'atterrissage.
   - **Métriques INTERDITES** : `min/km` ou plaquage de la trace au sol.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `sport=parachuting` ``, `` `aeroway=airfield|aerodrome` ``, zones parachutage SIA (`PJE`), lignes HT et obstacles autour de la *Dropzone* / *Landing area*.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Registre Légal du Rig (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Date limite du **prochain pliage réglementaire de la Réserve (`J-15` alerte orange, `J-0` alerte rouge !)**, date révision **AAD Cypres/Vigil**, compteur de sauts sur le **suspentage Vectran/HMA de la voile principale (`remplacement tous les 300–500 sauts`)** et état de la pochette extracteur (*BOC throwout*).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap sur la DZ** : *Ça tourne (Rotations avion rapides)* · *Plafond bas (Stand-by nuages)* · *Limite vent atteinte* · *Boogie / Load organizer présent*.
   - **Règles Compas** : Grandes Dropzones mondiales (Empuriabrava, Tallard, Pamiers, Algarve, Skydive Dubai/Eloy) & vallées légales encadrées (Lauterbrunnen avec carte *Swiss Base Association*).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `DZ Active · Ciel clair 4000m · Vent sol 8 nds (4000m : WNW 26 nds)`
    - `LiveEyePreview` : `Profil Vertical des Vents (0→4000m) + Sens du Circuit Atterro (270°)`
    - `GearOfTheDayPill` : `Rig vérifié : Pliage Réserve valide (reste 112j) · AAD Cypres ON · Audible`
    - `SessionPrimaryKpis` : `Saut #318 · Largage 4 050m · Ouverture 1 050m · Finesse WS 2,9`
    - `SafetyRedFlagBanner` : `Respecter sens d'atterrissage flèche DZ · Zéro virage bas < 100m`
    - `CommunitySpotPulse` : `Twin Otter en rotation toutes les 20 min · Nuages épars inoffensifs`
    - `ShareTrophyCard` : `Saut Wingsuit #318 · 58 s de vol libre (3,1 km horizontal · Finesse 2,9)`

---

### `fpv_drone_outdoor` — Drone FPV Cinématique (*Mountain Surfing*) & Prise de Vue Outdoor

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **FPV Long Range / *Mountain Surfing*** (`5 pouces / 7 pouces` plongeant le long des arêtes rocheuses et cascades à `120 km/h` lunettes DJI/HDZero sur les yeux !), *Cinewhoop* (`< 250 g` caréné), Drone stabilisé photo/vidéo montagne (Mavic / Mini `< 249 g` classe `C0`).
   - **Jargon authentique** : *Liaison radio `ELRS 2.4GHz / Crossfire 868MHz` + Retour vidéo `VTX` (**Line of Sight radio `LOS` impératif : passer derrière une arête rocheuse coupe instantanément le signal vidéo et radio = crash / `Failsafe GPS Rescue` !**)*, *Observateur visuel (Spotter)*, *Indice géomagnétique **`Kp`** (< 4 bon lock satellites ; **`Kp >= 5` tempête solaire = perte de satellites GPS Rescue !**)*, *Batteries `LiPo 6S` (`4,20 V/cell` chargé, `3,50 V` poser immédiatement, `3,80 V` tension de stockage *Storage* obligatoire !)*, *Catégorie Ouverte EASA (`A1 / A2 / A3`, plafond légal `120 m` au-dessus du sol, identifiant `AlphaTango`)* !
   - **Faux-pas d'amateur ILLÉGAL ET DANGEREUX à bannir absolument** :
     1. Laisser un télépilote décoller dans un **Cœur de Parc National français, une Réserve Naturelle ou une zone militaire/hélistation secours PGHM** (amende jusqu'à `15 000 €` + confiscation du drone + dérangement catastrophique des aigles royaux qui **attaquent physiquement les drones** pour défendre leur aire et se font lacérer les serres par les hélices carbone !).
     2. Voler sur une crête où évoluent des **parapentistes ou un hélicoptère Dragon/Choucas** (**priorité absolue et atterrissage immédiat au moindre bruit de rotor ou voile** !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/fpv`)** : **UAV Forecast** (devenu ultra-bridé gratuitement : **paywall `~35 €/an` juste pour voir la météo à plus de 24h !**), **Géoportail Zones Drones** (lent sur mobile terrain et sans météo d'altitude ni alerte parapentistes/rapaces !).
   - **Killer Feature LKDV `0 €` (« UAV Forecast Pro + Géoportail UAS + Coexistence Parapente/Rapaces 100 % Gratuit »)** :
     1. **Tableau UAV Complet Gratuit sur 7 jours** : Vent à `10 m` ET à **`120 m AGL` (`wind_speed_120m` / `975 hPa`)**, **Indice `Kp` NOAA SWPC temps réel**, satellites visibles, point de rosée (buée lentille/givrage hélices !), heure dorée !
     2. **Superposition Officielle des Zones UAS (DGAC Géoportail / FAA) + Parcs Nationaux + Zones de Sensibilité Rapaces (`Biodiv'Sports`) + Sites de Parapente FFVL actifs** !
     3. **Calculateur d'Ombre Radio 3D (*RF Line-of-Sight Shed*)** depuis le point du pilote sur le MNT AWS Terrarium : grise sur la carte toutes les combes cachées derrière une crête où la vidéo coupera net !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Vol Drone Outdoor (`0★ Interdit Légal` → `5★ Cinématique Parfait`)** :
     - Légalité UAS : Zone Rouge = **0★ INTERDIT** ; Zone Jaune (`plafond 30 m / 50 m / 60 m`) = alerte plafond réduit.
     - Vent à `120 m` : `< 25 km/h` pour Mini `< 249 g` ; `< 40 km/h` pour FPV `7 pouces` (mais attention : **partir vent dans le dos en aller simple le long d'une crête consomme `30 %` de batterie à l'aller et exige `80 %` au retour contre le vent = batterie vide avant de revenir ! Toujours monter FACE au vent et redescendre en *dive* avec le vent !**).
     - `Kp < 5`, zéro précipitation et température (`< 0 °C` + `HR > 85 %` = **givrage aérodynamique des hélices** dans le brouillard en 90 secondes = chute pierre !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Incendie chimique de batterie LiPo** (en cas de crash perforant une cellule sur des aiguilles de pin sèches l'été = départ de feu de forêt ! Et **en avion commercial IATA : batteries LiPo strictement interdites en soute (`cabinAllowed: 'cabine_uniquement'`), en sac ignifuge *LiPo Safe Bag* à tension `3,8 V` stockage `< 100 Wh` !**).
   - **Chute brutale de tension LiPo au froid (`Voltage Sag`)** : garder impérativement toutes les LiPo **au chaud (`> 20 °C`) dans une pochette isolée avec chaufferette dans le sac** jusqu'à `30 secondes` avant le branchement !
   - **Hélicoptères SAMU / PGHM volant très bas (`< 50 m`) au fond des vallées** : guet auditif permanent du *Spotter* !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` (le télépilote est **assis/calé de façon stable loin du bord de falaise** car avec le masque FPV sur les yeux, l'oreille interne perd l'équilibre et fait tanguer le corps ! Le téléphone sert au briefing pré-vol UAS/RF-LOS et à enregistrer la dernière coordonnée télémétrie GPS en cas de *Flyaway / Crash* pour retrouver le drone dans la montagne via boussole !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Statut Légal Zone UAS (Plafond m AGL)` · `Vent à 120m & Indice Kp Solaire` · `Nombre de Packs LiPo volés & Dernier point GPS Anti-Perte`.
   - **Métriques expertes post-session** : Journal réglementaire de vol du télépilote (lieu, durée, machine, incidents), suivi des cycles de santé par batterie LiPo numérotée (`Pack #1..#8` : résistance interne `mΩ`).
   - **Métriques INTERDITES** : Compter la vitesse à `140 km/h` du drone dans les statistiques sportives athlétiques du corps humain !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Couches exactes** : Tuiles officielles **Restrictions UAS (DGAC / FAA)**, `` `boundary=national_park|nature_reserve` ``, `` `aeroway=helipad|aerodrome` ``, `` `free_flying:site=takeoff` `` (alerte parapentes !), `` `power=line` ``, **Raycasting Visibilité Radio (`RF-LOS`) sur MNT AWS Terrarium**.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Gestion Parc LiPo & Conformité Avion (`LKDV_GEAR_TAXONOMY`)** : Sac ignifuge *LiPo Bag*, filtres **ND (`ND8 / ND16 / ND32 / ND64`)** recommandés automatiquement selon l'irradiance solaire Open-Meteo `direct_radiation` pour respecter la règle cinéma du *Shutter `180°` (`1/120s` à `60 fps`)* !, buzzer autonome alimenté (`Vifly Finder` qui sonne `100 dB` pendant 30h même si la LiPo est éjectée au crash !), rappel **mise en Storage `3,80 V`** le soir en rentrant !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Zone autorisée vérifiée (Hors PN/CTR)* · *⚠️ Parapentes / Hélico actifs dans le secteur (NE PAS DÉCOLLER)* · *⚠️ Nidification Aigle / Faucon signalée* · *Lumière dorée / Mer de nuages incroyable*.
   - **Règles Compas Voyage Drone** : Alerter **AVANT le départ international** sur les pays qui **confisquent les drones à la douane aéroportuaire** (ex. **Maroc, Égypte, Tunisie, Cuba, Nicaragua, Inde étrangers** : piège touristique n°1 qui gâche des milliers de voyages chaque année !) !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Autorisé Cat. Ouverte (Max 120m AGL) · Kp 2 (19 sats) · Vent 120m : 18 km/h`
    - `LiveEyePreview` : `Carte Zones UAS + Cône Radio RF-LOS 3D (Zones d'ombre grises) + Heure Dorée`
    - `GearOfTheDayPill` : `6 LiPo 6S au chaud (>20°C) · Soleil fort → Filtre ND32 (60fps) · Buzzer ON`
    - `SessionPrimaryKpis` : `Plafond légal 120m · Packs volés (5/6) · Coordonnée Secours Anti-Crash`
    - `SafetyRedFlagBanner` : `Décollage Parapente à 1,2 km Est : Guet visuel/sonore strict · LiPo Storage soir`
    - `CommunitySpotPulse` : `Aucun vol libre en l'air à 07h15 · Zéro interférence 2.4GHz`
    - `ShareTrophyCard` : `Session Cinématique · 5 Packs · Crête au lever du soleil · 100% Légal & Éthique`
