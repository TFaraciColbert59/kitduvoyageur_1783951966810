# Escouade 02 — Rando, Trek, Pèlerinage & Marche (`02-hiking-trek-pilgrimage.md`)

> **Couverture** : 8 activités canoniques (`hiking`, `trekking_bivouac`, `fastpacking`, `pilgrimage`, `walking`, `nordic_walking`, `cani_rando`, `family_stroller_hike`).
> **Sources d'infiltration croisées** : `r/hiking`, `r/Ultralight`, `r/CaminoDeSantiago`, `r/BackpackingDogs`, échelle CAS/SAC T1–T6, méthode IBP Index, équation de marche de Tobler (1993) & Naismith, avis publics 1★–3★ AllTrails / Visorando / FarOut (Guthook) / Buen Camino / Gronze, chartes Parcs Nationaux de France & pastoralisme (chiens de protection patous).

---

### `hiking` — Randonnée à la Journée

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Balade découverte, randonnée montagne journée (`500 à 1 500 m D+`), hors-sentier panoramique crêtes/lacs d'altitude.
   - **Systèmes de cotation mondiaux** : **Échelle du Club Alpin Suisse (CAS / SAC `T1` à `T6`)** — standard absolu en Europe (`T1` sentier bien tracé → `T2` randonnée montagne → `T3` exigeant passages câblés/mains possibles → `T4` randonnée alpine hors sentier → `T5/T6` très exposée quasi-alpinisme), **YDS Class 1–3** (USA), et **IBP Index** (`< 50` facile, `50–100` moyen, `> 100` difficile).
   - **Jargon authentique** : *Balisage PR (jaune) / GR (blanc-rouge) / GRP (jaune-rouge)*, *cairn*, *pierrier / éboulis*, *névé*, *col*, *cabane non gardée*, *patou*, *fond de sac*.
   - **Faux-pas d'amateur à bannir** : Annoncer une durée unique figée type « 4h00 » sans tenir compte de la vitesse réelle du randonneur (Naismith de base suppose `4,8 km/h` et `+600 m/h`, alors qu'une famille marche à `+300 m/h` et un montagnard aguerri à `+750 m/h` !) ou envoyer quelqu'un sur du **`T4` vertigineux** avec la simple mention « Randonnée modérée » comme le fait trop souvent AllTrails.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **AllTrails+** (`~36 €/an` rien que pour télécharger la carte hors-ligne et recevoir l'alerte de sortie d'itinéraire !), **Visorando Club** (`~25 €/an` pour IGN), **Outdooractive Pro**.
   - **3 pires frustrations (avis 1★–3★)** :
     1. **Le piège du hors-ligne payant** : découvrir au parking en montagne sans réseau 4G que le bouton « Télécharger la carte » exige un abonnement CB immédiat — une aberration sécuritaire !
     2. Fiches doublons ou traces GPS mal nettoyées avec des pointes erratiques ajoutant `+300 m D+` fantômes.
     3. Cotations subjectives floues qui ne séparent pas **l'effort physique (`km / D+`)** de **la difficulté technique/vertige (`T1–T6`)** : un sentier de `4 km` à plat le long d'une falaise câblée est « Facile » en cardio mais « `T3/T4` interdit aux personnes sujettes au vertige » !
   - **Killer Feature LKDV `0 €`** : **Cartes 3D + MNT + Alerte Hors-Trace 100 % gratuits hors-ligne**, double cotation systématique **Effort (IBP/Kalman perso) × Technicité (`CAS T1–T6`)**, et heure de départ maximale conseillée pour redescendre avant l'orage ou la nuit.

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Temps de Marche Personnalisée (Tobler 1993 + Kalman LKDV)** :
     $$W(s) = 6 \cdot e^{-3,5 |s + 0,05|} \quad (\text{km/h selon la pente } s = \Delta z / \Delta x)$$
     Recalibrée par le coefficient personnel de l'utilisateur (`user_performance_profiles`) + marge pause photo/repas.
   - **Score Go/No-Go (`1 à 5★`)** : Plafond nuageux vs altitude du sommet (inutile de monter à un belvédère `T2` pris dans le brouillard épais `cloud_cover_low > 85 %` !), orages convectifs dès `14h–15h`, rafales crêtes, isotherme `0 °C` et **marge de lumière du jour** (`Heure retour prévue + 1h30 < Crépuscule civil NOAA`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Sous-estimation de la descente et de la nuit automnale/hivernale** (1re cause d'intervention PGHM pour randonneurs bloqués dans le noir sans frontale à `17h30` en novembre !).
   - **Chiens de protection de troupeaux (Patous / Kangals)** : ne jamais courir, ne jamais menacer avec les bâtons, contourner largement le troupeau en parlant calmement.
   - **Chutes de neige précoces / névés de début d'été** en versant Nord (calculables via exposition DEM + historique neige). Secours : `112` / `114` SMS + coordonnées UTM / degrés décimaux lisibles hors-ligne en gros caractères pour l'hélicoptère Dragon/Choucas.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` ponctuel aux intersections + `POCKET_VOICE_LOCKSCREEN` économe (`distanceFilterStandardM: 8`, `sampleIntervalStandardMs: 3000`, consommation `< 4 % batterie/heure` en mode avion avec cache offline).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Altitude actuelle & D+ restant (m)` · `ETA Heure d'arrivée au parking (et marge avant nuit)` · `Distance restante (km)`.
   - **Métriques expertes post-session** : Vitesse ascensionnelle moyenne `m/h`, score `IBP`, Sommets & Cols franchis automatiquement cochés dans le Passeport Montagne (`peak bagging`), observations faune/flore rattachées au **Pokédex**.
   - **Métriques INTERDITES** : Mettre en avant des `min/km` culpabilisants pendant la pause pique-nique au lac (distinguer strictement **Temps en mouvement** et **Temps de contemplation**).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=hiking` `` (Waymarked Trails), `` `sac_scale=hiking|mountain_hiking|demanding_mountain_hiking|alpine_hiking` ``, `` `trail_visibility=*` ``, `` `natural=peak|saddle|spring` ``, `` `tourism=viewpoint|alpine_hut|wilderness_hut|picnic_site` ``, `` `amenity=drinking_water|shelter` ``, `` `information=guidepost` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Fond de sac infaillible (`LKDV_GEAR_TAXONOMY`)** : **Lampe frontale chargée MÊME pour une sortie journée** (règle d'or sécurité montagne !), coupe-vent imperméable + polaire (`thermoregulation`), `1,5 à 2,5 L` d'eau selon chaleur/sources, couverture de survie, bâtons télescopiques pour soulager de `20–25 %` l'impact articulaire en descente, chaussures tige basse/mid rodées.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Source d'eau active / à sec* · *Troupeau + Patous dans ce secteur* · *Névé sur le sentier* · *Sentier propre & bien balisé*.
   - **Règles Compas Voyage** : Alterner les grosses journées `> 1 000 m D+` avec des journées lac/vallée plus douces et proposer le bus/train de montagne (`transitousClient.ts`) pour les **traversées point A → point B** bien plus belles qu'un aller-retour !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Vue dégagée · Cotation T2 (Effort IBP 68) · Retour 2h40 avant nuit`
    - `LiveEyePreview` : `Relief 3D du cirque + Webcam massif + État des sources`
    - `GearOfTheDayPill` : `Sac 22L + 2L Eau + Coupe-vent + Frontale sécurité fond de sac`
    - `SessionPrimaryKpis` : `D+ restant (m) · ETA Parking (16h20) · Distance restante (km)`
    - `SafetyRedFlagBanner` : `Alpage Patous au km 4,2 (contourner sans courir) · Hors-ligne prêt`
    - `CommunitySpotPulse` : `Source du col coule bien · Zéro névé · Vue 360°`
    - `ShareTrophyCard` : `Lac Blanc & Col · 13,4 km · +890 m D+ · Cotation T2 · 2 espèces Pokédex`

---

### `trekking_bivouac` — Trek & Grande Itinérance Multi-Jours

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Grands sentiers mythiques (`GR20`, `TMB`, `GR10`, `HRP`, `Kungsleden`, `Laugavegur`, `PCT`, `Te Araroa`), trek en autonomie sous tente vs trek en refuges gardés.
   - **Jargon authentique** : *Autonomie alimentaire (`jours sans ravitaillement`)*, *densité calorique (`>= 450 kcal / 100 g`)*, *R-Value du matelas* (`ASTM F3340-18` : `R >= 2` été, `R >= 4` 3-saisons montagne, `R >= 5,5` neige/gel !), *température confort vs limite (ISO 23537)* du sac de couchage, *bivouac (19h–09h, montage au coucher / démontage au lever)* vs *camping sauvage*, *variante alpine*, *resupply / ravitaillement*.
   - **Faux-pas d'amateur à bannir** : Confondre la **température extrême** d'un duvet (`-15 °C`, seuil de survie en hypothermie !) avec sa **température confort** (`+2 °C`), ou indiquer un ruisseau OSM sur la carte sans dire s'il est **à sec en août** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **FarOut (ex-Guthook)** (`15 à 60 $ par sentier individuel` ! Adoré sur le PCT américain uniquement pour ses **commentaires datés sur chaque point d'eau et spot tente**, mais hors de prix et quasi vide en Europe), **AllTrails / Komoot** (mauvaise gestion des étapes multi-jours flexibles quand la météo tourne au jour 4).
   - **Killer Feature LKDV `0 €`** : **Système « FarOut-Killer » gratuit mondial de statuts horodatés sur chaque source d'eau, cabane et zone de bivouac** (*« Coule 1L/min le 12/08 »* vs *« À sec depuis le 02/08 »*), combiné au moteur **`bivouacRegulations.ts`** (Parcs Nationaux FR/Suisse vs *Allemansrätten* nordique) et au recalcul d'étape 1-clic en cas d'orage (`CompasFieldCockpitCard`) !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Analyse Nuit Bivouac (`1 à 5★`)** : Température minimale nocturne à l'altitude exacte du bivouac (attention aux **trous à froid / cuvettes glaciaires** qui perdent `-4 à -6 °C` par rapport aux pentes environnantes par nuit claire sans vent = condensation/givre intense !), rafales nocturnes sur col (`> 60 km/h` = casse d'arceaux si tente mal orientée face au vent), et risque de foudre nocturne.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Protozoaires (`Giardia`, `Cryptosporidium`) & virus fécaux ovins** en aval des alpages : **filtration `0,1 µm` (Sawyer/Katadyn) + pastilles dioxyde de chlore Micropur Forte** systématiques sous un troupeau.
   - **Amendes lourdes (`135 € à 1 500 €`)** pour bivouac hors zone/horaire réglementé en cœur de Parc National ou feu sauvage (risque d'incendie mortel).
   - **Floutage strict LKDV `>= 250 m`** sur les spots de bivouac partagés publiquement pour éviter la surfréquentation type Instagram (*Leave No Trace*).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` + `POCKET_VOICE_LOCKSCREEN` **Ultra-Sobriété Énergétique** (`3 à 10 jours sans prise murale` : mode avion permanent, pré-téléchargement complet de tout le couloir du trek en Wi-Fi avant J1, bilan batterie `mAh` restant dans le téléphone/powerbank).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance/D+ jusqu'au Bivouac/Refuge du soir` · `Prochaine eau fiable (km)` · `Autonomie énergie & vivres (jours restants)`.
   - **Métriques expertes post-session** : Trace continue multi-jours assemblée par **Étapes J1..Jn** dans un **Carnet d'Expédition vivant**, poids du sac départ vs arrivée (consommables déduits automatiquement jour après jour !).
   - **Métriques INTERDITES** : Réinitialiser/perdre le contexte du trek global à chaque fin de journée.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=hiking` `` (`network=iwn|nwn|rwn`), `` `tourism=alpine_hut|wilderness_hut|camp_site` ``, `` `backcountry=yes` ``, `` `natural=spring|saddle` ``, `` `amenity=drinking_water|shelter` ``, `` `shop=convenience|bakery|supermarket` `` (ravitaillements villages traversés), `` `boundary=national_park|protected_area` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Validation Thermique Croisée (`LKDV_GEAR_TAXONOMY`)** : Vérifier automatiquement que `T° confort duvet <= T° min prévue au bivouac - 3°C de marge` ET `R-Value matelas cohérente avec T° sol Open-Meteo` ! Suivi du nombre de nuits de compression du duvet (lavage régénérant conseillé toutes les `40–50 nuits`), cartouche de gaz isobutane restante en grammes (pesée cuisine : `~25–30 g gaz/jour/pers`).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Débit source OK / Filet / À sec* · *Refuge/Cabane propre (bois/matelas)* · *Réglementation garde-parc active* · *Ravitaillement épicerie ouvert*.
   - **Règles Compas Voyage** : Découpage intelligent des étapes (`14–22 km`, `800–1 300 m D+`) ancré sur les **vrais refuges (`refugesInfoClient.ts`) et zones de bivouac légales (`bivouacRegulations.ts`)**, jamais un point arbitraire au milieu d'une pente à `35°` !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Étape J3/7 · Nuit Bivouac +3°C (Vent 15 km/h) · Bivouac autorisé 19h-9h`
    - `LiveEyePreview` : `Profil Étape J3 + Statut daté des 3 sources d'eau sur le tracé`
    - `GearOfTheDayPill` : `Sac 9,4 kg (dont 2,1 kg eau/vivres) · Duvet 0°C + Matelas R4.2 OK`
    - `SessionPrimaryKpis` : `Reste vers Bivouac (6,8 km / +420m) · Eau fiable à 2,1 km · Batterie 78%`
    - `SafetyRedFlagBanner` : `Source km 11 signalée À SEC hier → Charger 2,5 L dès le refuge`
    - `CommunitySpotPulse` : `Source col coule bien · Cabane 6 places sèche · Pas d'orage`
    - `ShareTrophyCard` : `Tour du Massif · 7 jours · 118 km · +7 450 m D+ · 6 nuits bivouac`

---

### `fastpacking` — Fastpacking & Marche Ultra-Légère (MUL)

1. **Culture, Codes & Jargon d'Initié** :
   - **Philosophie (`r/Ultralight`)** : Traverser en `2 à 4 jours` ce qu'un trekkeur classique fait en `6 à 8 jours`, en alternant marche rapide en montée et trot léger sur le plat/descente grâce à un **Poids de Base hors consommables (*Base Weight*) `< 4,5 kg` (`10 lbs`)** — voire *Sub-Ultralight* `< 2,3 kg` (`5 lbs`).
   - **Jargon authentique** : *Base Weight (`BW`)* vs *Total Pack Weight (`TPW`)* vs *Worn Weight* (porté sur soi), *le Big Three* (Abri tarp/DCF + Couchage *quilt* sans capuche/zip + Sac sans armature `25–38 L` à bretelles gilet), *Cold soaking* (réhydratation à froid sans réchaud pour gagner `350 g`), *DCF / Dyneema*, *polycro*, *multi-usage de chaque gramme* (les bâtons de marche servent de mâts de tente !).
   - **Faux-pas d'amateur à bannir** : Proposer dans le configurateur de kit une tente autoportante de `2,2 kg` ou une popote fonte, ou calculer l'usure et la vitesse comme un randonneur chargé à `16 kg`.

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **LighterPack** (outil web culte de `r/Ultralight` pour peser chaque objet au gramme près avec camembert `BW / Consumables / Worn`, mais **totalement figé sur ordinateur, sans lien météo, sans carte ni GPS** !) + **FarOut**.
   - **Killer Feature LKDV `0 €`** : **LighterPack 3D natif intégré au Kit Studio LKDV** (`Base Weight` vs `Consommables` vs `Porté sur soi` au gramme près depuis `LKDV_GEAR_TAXONOMY`) directement couplé à la météo nocturne du parcours pour **empêcher le « Stupid Light »** (Andrew Skurka : quand alléger trop met en danger d'hypothermie !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice « Stupid Light Guard » & Condensation Tarp (`1 à 5★`)** : En tarp/abri mono-paroi ultraléger, le cauchemar n°1 est le **point de rosée égal à la température nocturne (`T_min - T_dew < 1,5 °C`)** dans un pré humide sans brise → pluie interne de condensation qui trempe le *quilt* en duvet naturel ! Le moteur conseille un **emplacement sous couvert forestier aéré en légère contre-pente** plutôt qu'un bord de lac.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Marge thermique quasi nulle en cas de blessure** : avec seulement une doudoune de `180 g` et un *quilt* limite `+5 °C`, un arrêt forcé sous pluie froide devient critique immédiatement.
   - **Fracture de fatigue métatarsienne & tendinite tibiale** : courir avec `6 kg` sur le dos multiplie les forces d'impact par rapport au trail pur.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` + `POCKET_VOICE_LOCKSCREEN` (le fastpacker porte une unique *powerbank* carbone `5 000 ou 10 000 mAh` pesée au gramme près type Nitecore NB10000 `150 g` : budget énergétique de l'app strictement `< 12 % batterie par journée de 12h` !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Km & D+ réalisés / Étape longue (30–50 km/j)` · `Prochain point d'eau/boulangerie (flux tendu <= 1L porté)` · `Ratio vitesse de déplacement globale (Moving vs Elapsed)`.
   - **Métriques expertes post-session** : Ratio **Performance / Poids du sac** (`km-effort par kg de TPW`), économie calorique et audit après-coup des objets « non utilisés pendant le raid » à retirer au prochain départ !
   - **Métriques INTERDITES** : Temps de marche estimé sur barème rando classique `4 km/h` (sous-estime de `40 à 70 %` le rayon journalier réel en fastpacking).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Stratégie « Flux Tendu »** : Repérer chaque `` `natural=spring` ``, `` `amenity=drinking_water` ``, `` `shop=bakery|convenience` `` tous les `10–15 km` pour ne jamais porter plus de `1 L` d'eau ni `24h` de nourriture !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Items MUL dédiés (`LKDV_GEAR_TAXONOMY`)** : `sac_fastpack_gilet_30l`, `abri_tarp_monoparoi_montage_batons`, `quilt_duvet_ultraleger`, `filtre_eau_flasque` (`42 g` type BeFree/Sawyer Squeeze), `matelas_gonflable_ultraleger` ou mousse pliante `6 brins`. Alerte d'abrasion sur tissus fins `7D–15D` et semelles trail écrasées par le surpoids du sac (`seuil usure réduit à 400 km`).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Eau filtrable rapide* · *Sol plat abrité du vent (piquets OK)* · *Boulangerie/ravito express ouvert* · *Forte rosée/condensation*.
   - **Règles Compas Voyage** : Étapes de **`30 à 48 km/jour`** (`dayKm: [25, 36, 50]`), maximisant les traversées intégrales de massifs en un week-end de 3 jours avec retour train.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `MUL Optimal · Nuit sèche (Écart rosée 4,5°C) · Eau tous les 9 km`
    - `LiveEyePreview` : `Camembert LighterPack (BW 3,82 kg + 1,4 kg conso) + Points ravito`
    - `GearOfTheDayPill` : `Fastpack 28L · Tarp sur bâtons · Quilt 5°C · max 1,0L eau portée`
    - `SessionPrimaryKpis` : `Étape 38 km (+1 950m) · Eau à 4,2 km · Moy globale 5,8 km/h`
    - `SafetyRedFlagBanner` : `Alerte "Stupid Light" si pluie + <4°C : ajouter couche imperméable`
    - `CommunitySpotPulse` : `Fontaine village active · Sol meuble (sardines OK)`
    - `ShareTrophyCard` : `Traversée en 3j · 112 km · +5 800m D+ · Base Weight 3,82 kg`

---

### `pilgrimage` — Pèlerinages au Long Cours (Compostelle, Via Francigena, Kumano Kodo…)

1. **Culture, Codes & Jargon d'Initié** :
   - **Grands chemins mondiaux** : *Camino de Santiago* (*Francés, Norte, Portugais, Primitivo, Voie du Puy GR65*), *Via Francigena* (Canterbury → Rome), *Kumano Kodo & Shikoku Henro 88 temples* (Japon), *St Olavsleden* (Norvège).
   - **Jargon authentique** : *Ultreia / Buen Camino !*, *Crédenciale / Credencial* (passeport pèlerin tamponné 1 à 2×/jour — **2 tampons/jour obligatoires sur les 100 derniers km** à pied pour obtenir la *Compostela* !), *Sello* (tampon), *Albergue municipal / paroissial / donativo* (libre participation financière et repas communautaire — ne jamais traiter un *donativo* comme « gratuit 0 € sans rien laisser » !) vs *albergue privé*, *Hospitalero*, *flèches jaunes / coquilles*.
   - **Faux-pas d'amateur à bannir absolument** : Traiter le Camino comme un trek sauvage américain type FarOut (stresser sur la filtration des ruisseaux alors qu'il y a une *fuente* potable et un *café con leche* tous les `5 km` !) ou imposer des étapes rigides « officielles » qui jettent tous les pèlerins dans la course aux lits des mêmes villes étapes bondées (*stage-end bottleneck* type Roncevaux/Sarria) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/CaminoDeSantiago`)** : **Gronze** (adoré pour la liste des *albergues* mais web-first et sans vraie navigation offline 3D fluide), **Buen Camino** (UI chargée), **Camino Ninja** (simple mais figé depuis le décès de son créateur), **FarOut** (détesté sur le Camino : cher et vide).
   - **3 pires frustrations des pèlerins** :
     1. **Devoir jongler entre 3 apps** (Gronze pour les lits/services par village + Organic Maps pour le tracé hors-ligne + WhatsApp/Booking pour réserver ou vérifier l'ouverture hivernale).
     2. **Épidémies de punaises de lit (*chinches / bedbugs*)** ou fermeture imprévue d'une auberge non signalées en temps réel.
     3. Étapes pré-découpées rigides au lieu d'un **curseur libre « Je veux m'arrêter dans 6 km au prochain hameau calme »** !
   - **Killer Feature LKDV `0 €`** : **Planificateur d'étape coulissant village par village (« Anti-Foule Hors Étapes Classiques »)** listant pour chaque bourg à venir (`+3,2 km`, `+7,8 km`, `+12,4 km`) : *Fontaine / Café / Pharmacie / Cuisine / Machine à laver / Albergue Donativo vs Réservable*, plus **Crédenciale souvenir photo des vrais tampons** dans le Carnet !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice Quotidien Pèlerin (`1 à 5★`)** : Chaleur sur la *Meseta* sans ombre dès `11h00` en été (conseil départ à la fraîche `06h00`), ouverture hivernale/printanière des cols critiques (**Route Napoléon à Saint-Jean-Pied-de-Port fermée par arrêté préfectoral du 1er novembre au 31 mars** → bascule obligatoire par Valcarlos !), et pourcentage de goudron dur sur l'étape du jour (tueur de tibias/ampoules).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Tendinites tibiales (*shin splints*) & ampoules infectées** causées par un sac trop lourd (`règle d'or <= 10 % du poids corporel`, hors eau) et les portions d'asphalte le long des nationales.
   - **Punaises de lit (*Cimex lectularius*)** : rappel préventif de **ne jamais poser son sac à dos sur le lit** en arrivant au dortoir + alerte discrète et vérifiée pour prévenir l'hospitalero sans diffamation.
   - **Insolation sur les longues lignes droites agricoles** sans ombre sur `17 km` (ex. *Carrión de los Condes → Calzadilla de la Cueza*). Secours : `112` (UE) / Guardia Civil *AlertCops* / pharmacies sur le tracé.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` contemplatif (le pèlerin ne veut **pas** un tableau de bord sportif stressant ! Il veut un compagnon serein, peu gourmand en batterie car 40 prises électriques se disputent parfois au dortoir le soir — conseiller un chargeur mural **multiprise USB GaN** !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Km jusqu'au prochain Village/Café & jusqu'à l'étape du soir` · `% Chemin terre vs Goudron du jour` · `Total parcouru depuis le départ & reste jusqu'à Santiago/Rome`.
   - **Métriques expertes post-session** : Collection horodatée et géolocalisée des **Tampons (*Sellos*)** photographiés dans le Carnet, budget réel cumulé (`€/jour` : donativo, menu pèlerin, cafés), rencontres marquantes privées.
   - **Métriques INTERDITES** : Chrono au km compétitif, classements de vitesse entre pèlerins (*anti-esprit du Chemin absolu !*).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=hiking` `` + `` `pilgrimage=yes` `` (`network=iwn`, réf. `GR65` / `Camino Francés`), variantes calme vs route, `` `tourism=hostel|guest_house` `` (`pilgrim=yes`), `` `amenity=drinking_water|cafe|pharmacy|place_of_worship|laundry` ``, `` `surface=paved|unpaved` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Pèlerin (`<= 10 % poids du corps` dans `LKDV_GEAR_TAXONOMY`)** : Sac `30–40 L`, **sac à viande soie/coton léger** (suffisant en auberge chauffée, ou duvet léger `10–15 °C`), **sandales de repos du soir** indispensables pour aérer les pieds, **épingles à nourrice** (sécher ses chaussettes sur le sac en marchant !), bouchons d'oreilles anti-ronfleurs dortoir, savon de Marseille lessive main, **Crédenciale papier officielle** (`credenciale_pelerin` à ajouter à `LKDV_GEAR_TAXONOMY`) + multiprise légère.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Albergue ouvert / complet* · *Fontaine potable OK* · *Café / Tampon (Sello) dispo ici* · *Chemin boueux → prendre variante route*.
   - **Règles Compas Voyage** : Étapes flexibles `18–28 km/j` privilégiant les **villages intermédiaires authentiques** hors bouchons touristiques, et option logistique transport de sac d'étape en étape (*Correos / Malle Postale*) pour seniors ou blessés !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Buen Camino · 22,4 km (74% sentier) · 4 villages avec café/eau`
    - `LiveEyePreview` : `Frise des villages à venir (+4,1 km Bar/Eau · +11,2 km Pharmacie)`
    - `GearOfTheDayPill` : `Sac 6,4 kg (8,5% poids corps) · Crédenciale (2 tampons/j requis)`
    - `SessionPrimaryKpis` : `Prochain bourg (4,1 km) · Fin d'étape (14,8 km) · Reste Santiago (312 km)`
    - `SafetyRedFlagBanner` : `Section 12 km sans ombre ni eau après 10h → Remplir gourdes au bourg`
    - `CommunitySpotPulse` : `Donativo ouvert · Repas partagé · Fontaine fraîche`
    - `ShareTrophyCard` : `Étape 14 · 342 km depuis Le Puy · Sello du jour ajouté au Carnet`

---

### `walking` — Marche Active, Flânerie Urbaine & Balade Quotidienne

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Marche sportive quotidienne (`6–7,5 km/h`), objectif santé OMS (`7 500–10 000 pas/jour`), flânerie patrimoniale (*Urban exploration / Sightwalking*), marche digestive ou réflexive.
   - **Jargon authentique** : *Pas quotidiens*, *cadence active (`> 110–125 pas/min` = intensité modérée validée scientifiquement Tudor-Locke 2018)*, *îlots de fraîcheur*, *rues piétonnes / passages couverts*, *promenade verte*.
   - **Faux-pas d'amateur à bannir** : Router un marcheur le long d'un boulevard à 4 voies bruyant et pollué parce que c'est `200 m` plus court qu'une ruelle arborée ou un quai !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Google Maps / Apple Plans** (optimisent uniquement le plus court chemin piéton, même sous un échangeur routier sinistre !), **Podomètres remplis de pubs** intrusives.
   - **Killer Feature LKDV `0 €`** : **Routage « Belle Balade Calme & Verte »** pondérant la canopée/parcs OSM, le calme (hors axes primaires), l'ombre en été (raycasting bâtiments/relief), les fontaines d'eau potable et les pépites collaboratives `Discovery` sur le chemin !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Agrément Marche (`1 à 5★`)** : Qualité de l'air (`pm2_5`, `nitrogen_dioxide` NO₂ trafic urbain), radar d'averse dans les `45 min`, indice UV / îlot de chaleur urbain l'été, et coucher du soleil doré.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - Traversées routières mal éclairées de nuit (`lit=no`), déshydratation estivale sur bitume minéral (`+5 °C` d'îlot de chaleur urbain), verglas sur trottoirs lisses. EPZ domicile active par défaut (`400 m`).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` + podomètre matériel basse consommation (`pedometerEnabled: true`, `distanceFilterStandardM: 10`).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Durée active (min)` · `Distance (km)` · `Pas & Cadence (pas/min)`.
   - **Métriques expertes post-session** : `% Parcours vert/calme`, minutes en zone aérobie santé (`>= 100 pas/min`), quartiers/rues explorés (carte personnelle façon *Fog of War / Wandrer* sans anxiété de performance).
   - **Métriques INTERDITES** : `VAM`, `FTP` ou jargon élitiste intimidant.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `highway=pedestrian|footway|living_street|steps` ``, `` `leisure=park|garden` ``, `` `amenity=drinking_water|bench|toilets` ``, `` `lit=yes` ``, pénalité forte sur `` `highway=trunk|primary` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - Sneakers confortables amorties (`usure 800 km`), parapluie compact coupe-vent ou casquette UV + gourde isotherme selon météo.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Fontaine active* · *Toilettes publiques propres* · *Passage agréable & fleuri* · *Travaux trottoir bloqué*.
   - **Règles Compas Voyage** : Boucles urbaines/nature de `4 à 10 km` reliant les pépites locales, marchés, belvédères et cafés authentiques sans jamais repasser deux fois par la même rue.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Air pur (NO₂ bas) · 21°C doux · 0% pluie sur 2h`
    - `LiveEyePreview` : `Boucle 82% parcs & ruelles piétonnes + 3 belvédères`
    - `GearOfTheDayPill` : `Chaussures confort + Gourde légère + Lunettes UV`
    - `SessionPrimaryKpis` : `Distance (km) · Pas & Cadence · Durée`
    - `SafetyRedFlagBanner` : `Canicule urbaine : privilégier l'itinéraire ombragé parcs`
    - `CommunitySpotPulse` : `Fontaine Wallace ouverte · Parc ombragé · Calme`
    - `ShareTrophyCard` : `Balade au coucher du soleil · 6,4 km · 8 420 pas · 85% zone verte`

---

### `nordic_walking` — Marche Nordique (Sport-Santé & BungyPump)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Marche nordique bien-être/santé, Marche Nordique Compétition (**MNC** labellisée FFA avec juges de style sanctionnant la course et le défaut de poussée !), *Nordic Fit / BungyPump* (bâtons à résistance élastique `4 à 10 kg`).
   - **Jargon authentique** : *Gantelet détachable* (différence fondamentale avec la dragonne de rando : permet d'ouvrir complètement la main derrière la hanche en fin de poussée !), *synchronisation bras/jambe opposés*, *embouts caoutchouc (« pads » asphalte) vs pointes tungstène obliques*, *ouverture de cage thoracique*, *interdiction absolue de phase de suspension aérienne* (un pied touche toujours le sol en MNC).
   - **Faux-pas d'amateur à bannir** : Confondre bâtons télescopiques alu de randonnée (qui vibrent et n'ont pas de gantelet) avec de vrais **bâtons monobrins carbone (`>= 50–80 % carbone`)** de marche nordique, ou router sur un pierrier rocheux alpin où le geste pendulaire fluide est impossible !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations des licenciés FFA / clubs** : Dans Strava ou Garmin, la marche nordique est noyée dans « Marche » ou « Randonnée » : elle sous-estime de **`25 à 40 %` la dépense énergétique réelle** (car `85–90 %` des chaînes musculaires haut + bas du corps travaillent simultanément, MET `5,5 à 8,0` selon vitesse !) et ne détecte jamais le passage illégal à la course !
   - **Killer Feature LKDV `0 €`** : **Calculateur de taille exacte de bâtons ($0,68 \times \text{taille cm}$) + Choix automatique Embouts Pads vs Pointes nues** selon le `% bitume / sentier forestier` OSM de la boucle, et **métabolisme Marche Nordique corrigé (`+30 %` sollicitation haut du corps)**.

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Parcours Nordique (`1 à 5★`)** : Le terrain idéal `5★` est une **allée forestière souple, large (`>= 1,5 m`), roulante (`T1`) et peu caillouteuse** (`surface=fine_gravel|compacted|dirt|grass`) permettant d'ancrer la pointe oblique sans choc articulaire au coude/épaule.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Épicondylite (tendinite du coude)** causée par des bâtons `100 % aluminium` rigides ou l'oubli des embouts caoutchouc sur le bitume (vibrations haute fréquence).
   - **Disqualification en MNC** si perte de contact bipodal (trot en descente).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` indispensable — les **deux mains sont clipsées dans les gantelets** ! Sortir un téléphone oblige à déclipser un gantelet. Guidage 100 % vocal + cadence métronomique optionnelle.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (km/h — cible sportive 6,0 à 9,2 km/h !)` · `Cadence de pas/poussées` · `Distance (km)`.
   - **Métriques expertes post-session** : Amplitude de foulée moyenne ($\text{Vitesse m/min} \div \text{Cadence}$ : en bonne technique nordique, la poussée arrière allonge l'amplitude à `0,95–1,15 m` sans courir !), dépense énergétique corrigée haut+bas du corps.
   - **Métriques INTERDITES** : Sous-évaluer l'effort comme une flânerie à `3 METs`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=nordic_walking` `` (stations Nordik Walk balisées !), `` `highway=track` `` (`tracktype=grade1|grade2|grade3`), `` `landuse=forest` ``, pénalité sur `` `sac_scale=mountain_hiking` `` et `` `surface=rock|cobblestone` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement spécifique (`LKDV_GEAR_TAXONOMY`)** : Bâtons monobrins carbone `0,68 × taille` (`batons_marche_nordique_carbone` à ajouter au Chantier 2), chaussures basses très flexibles à l'avant-pied (déroulé talon → orteils complet, jamais de semelle rigide montagne !), suivi d'usure des **pads caoutchouc biseautés** (à changer tous les `300–400 km` de bitume dès que le métal affleure).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Sol souple parfait (pointes nues)* · *Beaucoup de bitume (prévoir pads)* · *Allées larges (groupe club OK)* · *Boueux / glissant*.
   - **Règles Compas** : Privilégier les grands massifs forestiers domaniaux, voies royales, parcs et plages de sable dur à marée basse (`10–18 km`).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Allées forestières souples (88% terre) · Pointes nues conseillées`
    - `LiveEyePreview` : `Réseau Stations Marche Nordique + Ratio Terre 88% / Bitume 12%`
    - `GearOfTheDayPill` : `Bâtons Carbone (115 cm) · Pointes nues + Pads en poche · Chaussures souples`
    - `SessionPrimaryKpis` : `Vitesse (6,8 km/h) · Amplitude foulée (1,04 m) · Distance (km)`
    - `SafetyRedFlagBanner` : `Section bitume 1,2 km au départ → Clipsage des Pads anti-tendinite`
    - `CommunitySpotPulse` : `Allées sèches · Largeur groupe OK · Parking ombragé`
    - `ShareTrophyCard` : `11,5 km Marche Nordique · 6,9 km/h moy · Amplitude 1,05 m`

---

### `cani_rando` — Randonnée avec Chien (Montagne, Forêt & Bivouac Canin)

1. **Culture, Codes & Jargon d'Initié** :
   - **Pratique** : Randonner à la journée ou en trek sur plusieurs jours avec un ou plusieurs chiens (en libre maîtrisé, longe ou baudrier).
   - **Jargon authentique** : *Rappel au pied*, *zone Cœur de Parc National (interdit strict même tenu en laisse en France : Vanoise, Écrins, Mercantour, Pyrénées, Port-Cros, Guadeloupe… sauf rares routes transit !)*, *Réserve Naturelle Nationale (souvent interdit)* vs *Parc Naturel Régional (PNR : autorisé, laisse en période nidification/alpage)*, *passage d'échelles / câble impossible*, *bât canin* (`<= 10–15 %` du poids d'un chien adulte sain entraîné !).
   - **Faux-pas d'amateur à bannir absolument** : Proposer une magnifique rando dans les Écrins ou à Gavarnie à un propriétaire de chien sans **bloquer immédiatement l'itinéraire d'une alerte rouge d'interdiction légale (`amende 135 €` + refoulement par les gardes du Parc)** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/BackpackingDogs`, groupes FB Rando Chien)** : **AllTrails** possède un filtre « Chiens acceptés » notoirement **faux et dangereux en Europe** (des milliers d'avis signalent des randos marquées *Dog-friendly* sur AllTrails qui entrent en plein Cœur de Parc National interdit, comportent `15 m` d'échelles verticales métalliques infranchissables avec un berger australien de 25 kg, ou traversent des pierriers d'ardoise rasoirs !).
   - **Killer Feature LKDV `0 €`** : **Vérificateur Juridique & Physique « 100 % Dog-Passable »** croisant les polygones officiels INPN / WDPA / OSM (`dog=no|leashed`), la détection automatique des **obstacles verticaux (`ladder=yes`, `via_ferrata`, caillebotis métalliques ajourés qui arrachent les griffes !)**, la carte saisonnière des **chenilles processionnaires & cyanobactéries**, et les **refuges acceptant les chiens** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Rando Chien (`1 à 5★`)** :
     1. Légalité (`dog=no` = **0★ Interdit** ; du **15 avril au 30 juin**, rappel obligatoire ONF en forêt domaniale française : **chien tenu en laisse hors des allées forestières** pour protéger les faons et nichées au sol !).
     2. Chaleur & points d'eau : présence d'un point d'eau ou ruisseau au moins tous les `4–5 km` dès `T > 18 °C`.
     3. Absence d'échelles, tourniquets à bétail étroits (`stile=turnstile`) et pierriers tranchants.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Face-à-face Patou + Chien de compagnie** : **DÉTACHER son chien en dernier recours** s'il y a charge réelle pour qu'il puisse s'écarter, mais **en amont**, contourner le troupeau de `100+ m` avec son chien calme en laisse courte sans jamais le prendre dans les bras (ce qui excite le patou qui saute à hauteur d'homme !).
   - **Cyanobactéries neurotoxiques** (lacs/rivières tièdes fin d'été : décès foudroyant en `30 min`), **chenilles processionnaires du pin** (nécrose de la langue), **épillets** dans les oreilles/narines/entre-doigts, et **leptospirose** (flaques souillées). Urgence vétérinaire : `3115` + harnais de portage d'évacuation d'urgence en cas de patte coupée ou morsure de vipère !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` ponctuel + `POCKET_VOICE_LOCKSCREEN`.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance jusqu'au prochain Point d'eau (km)` · `Température au sol / Ombre (%)` · `Reste parcours (km / D+)`.
   - **Métriques expertes post-session** : Suivi carnet du chien, alerte inspection post-rando (coussinets, épillets interdigitaux, tiques).
   - **Métriques INTERDITES** : Ignorer le poids de l'eau supplémentaire portée pour le chien (`+50 à 80 ml/kg de chien` sur journée chaude !) dans le calcul du sac humain.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `dog=yes|leashed|no` ``, `` `boundary=national_park|nature_reserve` ``, détection d'obstacles `` `ladder=yes` ``, `` `barrier=stile|cattle_grid` `` (les grilles canadiennes à bétail cassent les pattes des chiens : les signaler sur la trace !), `` `natural=water|spring|stream` ``, `` `tourism=alpine_hut` `` (`dog=yes|no` — en refuge gardé les chiens dorment presque toujours hors dortoir ou sont refusés !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Trousse Chien (`LKDV_GEAR_TAXONOMY`)** : Longe `5–10 m` biothane (ne prend pas l'eau ni les ronces !), 2 bottines de secours, pince tire-tique, sérum physiologique + bande cohésive auto-agrippante *Vetrap* (ne colle pas aux poils !), tapis isolant léger pour le bivouac du chien, médaille avec téléphone international.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Troupeau/Patous sur ce versant* · *Eau saine accessible chien* · *Obstacle infranchissable chien (échelle/grille)* · *Alerte Chenilles / Cyanobactéries*.
   - **Règles Compas Voyage** : Substituer automatiquement tout Parc National interdit par le **massif voisin autorisé tout aussi spectaculaire** (ex. Queyras, Belledonne, Beaufortain, Chablais, Aiguilles Rouges hors réserve, Capcir/Cerdagne) !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `100% Autorisé Chien (Hors Cœur PN) · 3 ruisseaux · Zéro échelle`
    - `LiveEyePreview` : `Carte Dog-Passable + Zones pastorales + Laisse ONF (15 avr–30 juin)`
    - `GearOfTheDayPill` : `Longe Biothane + +1,2L Eau Chien + Gamelle + Bande Vetrap + Bottines`
    - `SessionPrimaryKpis` : `Prochain ruisseau (1,8 km) · T° air 16°C · Reste 6,5 km`
    - `SafetyRedFlagBanner` : `Grille canadienne bétail au km 3,1 (porter le chien) · Zéro cyanobactérie`
    - `CommunitySpotPulse` : `Pas de troupeau aujourd'hui · Ruisseau clair · Ombragé`
    - `ShareTrophyCard` : `Rando avec [Chien] · 11,2 km · +640m D+ · 100% Dog-Safe vérifié`

---

### `family_stroller_hike` — Balade Famille, Porte-Bébé & Poussette Tout-Terrain

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Balade **Poussette 3-roues tout-terrain / remorque type Thule Chariot**, rando **Porte-bébé physiologique / dorsal armature (`6 mois – 4 ans`)**, et **Rando Petites Jambes (`3 à 8 ans` autonomes)** où la psychologie ludique compte plus que les jambes !
   - **Règle d'or physiologique parentale** :
     - **Enfant autonome** : distance maximale plaisir $\approx \text{Âge (années)} \times 1,2\text{ à }1,5\text{ km}$ avec un `micro-objectif ludique` (cascade, cabane, marmotte, pont de bois, glace) toutes les **`30 à 40 minutes`** !
     - **Bébé porté sur le dos** : altitude plafond stricte recommandée par les pédiatres de montagne (IFREMMONT) : **`< 1 500–1 800 m` avant 1 an**, **`< 2 000–2 500 m` entre 1 et 2 ans**, et **JAMAIS de montée rapide en téléphérique à `> 2 500 m`** (risque grave de barotraumatisme tympanique et mal aigu des montagnes silencieux chez un nourrisson qui ne sait pas parler !).
   - **Faux-pas d'amateur à bannir** : Labelliser un sentier « Poussette OK » alors qu'il comporte **3 marches en rondins ou un tourniquet anti-moto au départ** qui bloque une Thule large de `80 cm` !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **AllTrails** (filtre *Stroller friendly* catastrophique dès qu'on sort des parcs bitumés américains), blogs parents dispersés sans traces GPS fiables.
   - **Killer Feature LKDV `0 €`** : **Filtre certifié « Zéro Marche / Largeur `>= 90 cm` / Pente `< 8 %` »** pour poussette + **Mode « Chasse aux Trésors Pokédex Famille »** qui transforme la balade en quête d'espèces réelles locales (`iNaturalist` : écureuil, pic-vert, hêtre, empreinte) pour que les enfants avancent sans jamais demander *« C'est quand qu'on arrive ? »* !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Famille (`1 à 5★`)** : Indice UV (`uv_index >= 6` = ombre forestière requise entre `11h et 16h` pour la peau/rétine fragile d'un enfant), vent froid, absence de vide non protégé (garde-corps sur les passerelles !), et proximité parking/toilettes/aire de pique-nique.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Hypothermie paradoxale du bébé en porte-bébé dorsal (Danger n°1 méconnu !)** : Le parent qui porte `15 kg` en montée transpire en t-shirt à `10 °C`, tandis que le bébé assis **totalement immobile**, jambes comprimées par les sangles (circulation ralentie) et exposé au vent au-dessus des épaules du parent, **gèle en silence** ! Règle médicale : habiller l'enfant porté comme s'il faisait **`-8 à -10 °C` de moins que pour le marcheur** + vérifier mains/nuque toutes les `20 min` !
   - **Insolation / UV oculaire** (lunettes catégorie `4` bébé obligatoires sur neige/lac). Secours : `112` / `15` SAMU pédiatrique.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` détendu et ludique (écran tenu à une main en poussant la poussette ou partagé avec l'enfant pour scanner une feuille/fleur dans le Pokédex).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Temps jusqu'à la prochaine surprise/pause (ex. Cascade dans 14 min)` · `Distance restante (km)` · `Pente max à venir (%)`.
   - **Métriques expertes post-session** : Découvertes nature ajoutées au **Pokédex familial**, souvenirs photo Carnet de grandir, et (côté parent porteur uniquement, en discret) charge physique réelle corrigée du poids du porte-bébé + enfant (`+12 à +20 kg` dans l'équation métabolique Pandolf !).
   - **Métriques INTERDITES** : Toute pression chronométrique ou alerte de lenteur quand un enfant observe une coccinelle pendant 10 minutes !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts Poussette** : `` `stroller=yes|limited` ``, `` `wheelchair=yes` ``, `` `smoothness=excellent|good|intermediate` ``, `` `incline=*` `` (`< 8 %`), `` `width=*` `` (`>= 0.9`), exclusion stricte de `` `highway=steps` `` et `` `barrier=stile|kissing_gate|turnstile` `` ; équipements famille : `` `changing_table=yes` ``, `` `leisure=playground` ``, `` `tourism=picnic_site` ``, `` `amenity=toilets|drinking_water` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist Parent Serein (`LKDV_GEAR_TAXONOMY` section `famille_animaux_accessibilite`)** : Porte-bébé dorsal à étriers repose-pieds (indispensables pour éviter les fourmillements dans les jambes de l'enfant !) + pare-soleil + housse pluie intégrale, lunettes Cat. 4 enfant, chapeau couvre-nuque, couches + sac hermétique zéro déchet, encas sucrés/compotes, couche chaude supplémentaire dédiée à l'enfant immobile.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Passe en poussette 100% sans porter* · *Chicane étroite / marches* · *Table à langer / WC propres* · *Beaucoup d'ombre*.
   - **Règles Compas Voyage** : Respecter les fenêtres de sieste, limiter les trajets voiture inter-étapes, exclure toute nuit ou téléphérique au-dessus du plafond d'altitude pédiatrique selon l'âge renseigné des enfants !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Certifié Poussette TT (Pente max 5% · Zéro marche · 80% Ombre)`
    - `LiveEyePreview` : `3 Pauses Magiques sur la boucle (Pont de bois · Cascade · Cabane)`
    - `GearOfTheDayPill` : `Porte-bébé + Étriers + Couche chaude enfant immobile + Lunettes Cat.4`
    - `SessionPrimaryKpis` : `Prochaine étape : Cascade (650 m · ~15 min) · Reste 2,4 km`
    - `SafetyRedFlagBanner` : `Rappel Bébé immobile : habiller +chaud que le porteur · Plafond <1800m`
    - `CommunitySpotPulse` : `Thule Chariot passe partout · Aire pique-nique ombragée · WC ouverts`
    - `ShareTrophyCard` : `Aventure en Famille · 4,2 km · Cascade atteinte · 4 espèces Pokédex`
