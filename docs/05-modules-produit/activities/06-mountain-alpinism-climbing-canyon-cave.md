# Escouade 06 — Montagne, Alpinisme, Escalade, Canyon & Sous-Terre (`06-mountain-alpinism-climbing-canyon-cave.md`)

> **Couverture** : 8 activités canoniques (`mountaineering`, `ice_climbing`, `rock_climbing_outdoor`, `bouldering`, `indoor_climbing`, `via_ferrata`, `canyoning`, `speleologie`).
> **Sources d'infiltration croisées** : *Camptocamp.org*, *Descente-Canyon.com*, *27crags*, *theCrag*, `r/alpinism`, `r/iceclimbing`, `r/climbharder`, `r/bouldering`, `r/canyoneering`, `r/caving`, manuels techniques FFME / FFCAM / UIAA / FFS / Spéléo Secours Français (SSF), mécanique de porosité des grès vs calcaires/granits, alertes hydroélectriques EDF.

---

### `mountaineering` — Alpinisme (Neige, Glace, Mixte & Arêtes Rocheuses)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Course de neige / glacier, Arête rocheuse, Goulotte / Mixte, Face Nord.
   - **Systèmes de cotation mondiaux** : **Cotation Globale Alpine IFAS (`F` Facile → `PD` Peu Difficile → `AD` Assez Difficile → `D` Difficile → `TD` Très Difficile → `ED` Extrêmement Difficile → `ABO` Abominable, avec nuances `-/+`)**, couplée à l'engagement romain (`I` à `VII`), cotation rocher **UIAA (`I` à `VII+`) / Française (`4c`, `5c`, `6a`)**, glace (`WI3..6`), mixte (`M4..M10`).
   - **Jargon authentique** : *Regel nocturne* (croûte dure porteuse formée par rayonnement infrarouge vers un ciel **100 % clair sans nuages** : si le ciel est bâché la nuit même à `-1 °C`, **il n'y a PAS de regel** et on brasse jusqu'aux cuisses avec ponts de neige fragiles sur les crevasses !), *rimaye* (crevasse maîtresse au pied de la paroi), *sérac*, *encordement à anneaux + nœuds de freinage vs corde tendue*, *broche à glace / coinceurs / friends*, *horaire départ frontale `03h00` du refuge*, *tenue de l'horaire (revenir du sommet avant le ramollissement diurne à `10h30–11h` !)*.
   - **Faux-pas d'amateur à bannir absolument** : Regarder uniquement la température de l'air `2 m` pour déduire le regel nocturne ! Sans intégrer la **couverture nuageuse nocturne (`cloud_cover` entre `22h et 05h`)** qui bloque le refroidissement radiatif de la neige, un faux « bon regel » annoncé met la cordée en danger mortel sur les ponts de neige glaciaires !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (*Camptocamp*, `r/alpinism`)** : **Whympr** (`~25–50 €/an` pour pentes 3D et hors-ligne complet), **Fatmap** (**tué et fermé par Strava en 2024**, laissant un vide immense et une colère noire chez tous les alpinistes pour la lecture 3D des couloirs/arêtes !), **Iphigénie** (payant IGN France uniquement).
   - **Killer Feature LKDV `0 €` (« L'Héritier Gratuit de Fatmap + Camptocamp Temps Réel »)** : **Vue 3D Relief Raideur (`30°/35°/40°/45°+`) + Exposition Solaire Horaire 100 % gratuite & hors-ligne** + **Indice de Qualité du Regel Nocturne Radiatif** (`Isotherme 0°C` × `Ciel clair nocturne`) + **Tenue d'Horaire de Sécurité** (alerte demi-tour *Turnaround Time* avant dégel des couloirs à chutes de pierres !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Indice de Regel Nocturne Radiatif LKDV (`Bon / Médiocre / Nul — Danger Ponts de Neige`)** :
     Un regel solide à l'altitude $Z$ exige simultanément :
     1. `freezing_level_height` nocturne $< Z + 300\text{ m}$ (car la neige rayonne vers un ciel à `-40 °C` et gèle même par `+2 °C` d'air sec **SI et seulement si** le ciel est dégagé !),
     2. `cloud_cover` moyen `00h–05h < 25 %`,
     3. Absence de vent chaud foehné (`relative_humidity < 80 %`).
   - **Sources `0 €`** : Open-Meteo Pressure Levels (`700hPa` ~`3 000 m`, `600hPa` ~`4 200 m` : vent réel sur l'arête sommitale !), EAWS / BERA, tuiles DEM AWS Terrarium, `refugesInfoClient.ts` + Webcams haute montagne Panomax/Roundshot.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Écroulement de pont de neige sur glacier** après `11h00` en plein soleil, **chutes de pierres liées à la fonte du permafrost** dans les couloirs secs d'août, **orage d'arête** (bourdonnement des piolets = effet de pointe électrique *Feu de Saint-Elme* → désescalader la crête immédiatement et s'isoler des ferrailles !), **Mal Aigu des Montagnes (MAM / OPHA / OPCA)** au-delà de `3 200 m` sans nuit d'acclimatation en refuge.
   - **Secours Haute Montagne** : **PGHM / CRS Alpes / Air Zermatt / Rega (`1414` Suisse) / `112`** + canal radio secours montagne (`Canal E 161.300 MHz`) + coordonnées exactes + altitude barométrique pour treuillage hélico.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` **Chaud Contre le Corps** (`pipeline: 'gps_baro_alpine'`) : à `3 800 m` par `-12 °C` et `50 km/h` de vent, une batterie Li-Ion dans une poche extérieure de veste hardshell meurt en **25 minutes** ! Le téléphone doit rester **dans la poche intérieure contre la poitrine**, en mode avion hors-ligne avec fusion baromètre (`hysteresisM: 2.0`), consulté uniquement au relais avec **gants tactiles ou boutons physiques Volume** !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Altitude Baro+DEM exacte (m)` · `VAM (m/h) vs Horaire Topo` · `Compte à rebours Heure Limite de Demi-Tour ("Turnaround Time")`.
   - **Métriques expertes post-session** : Cotation globale cochée (`ex. AD+ III 4c`), acclimatation haute altitude sur 21 jours (`computeExplorerReadiness`), trace 3D de la course dans le Carnet de Courses alpin.
   - **Métriques INTERDITES** : Allure `min/km` (sur une arête en 4c où l'on tire `6 longueurs` de corde, on avance à `300 m` horizontaux en 2 heures : les `min/km` n'ont aucun sens !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `natural=glacier|arete|ridge|peak|saddle|cliff|scree|couloir` ``, `` `tourism=alpine_hut|wilderness_hut` `` (bivouacs fixes type Vallot/Eccles !), `` `sac_scale=alpine_hiking|demanding_alpine_hiking|difficult_alpine_hiking` ``, `` `climbing:grade:uiaa=*` ``, `` `emergency=landing_site|mountain_rescue` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Gestion Normative des EPI (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** :
     - **Textiles EPI (Baudrier, Sangles Dyneema/Polyamide, Corde à double `2×50 m` ou randonnée `30 m` norme EN 892)** : **Durée de vie maximale absolue `10 ans` à partir de la date de fabrication** même stockés au placard, et **réforme immédiate (`0 jour restant`) si chute de facteur `> 1` ou tonche sur arête coupante** !
     - Crampons `10/12 pointes` acier (alu interdit sur glace vive/rocher mixte !) + **antibottes obligatoires** contre le sabot de neige mouillée, piolet, kit mouflage crevasse (*Micro Traxion + Tibloc + broche à glace*), lunettes glacier **Catégorie 4** avec coques latérales anti-ophtalmie des neiges !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Retour de course au refuge !)** : *Regel béton / Trace faite !* · *Rimaye ouverte délicate* · *Glacier sec (glace grise) / Chutes de pierres* · *Arête en bonnes conditions sèches*.
   - **Règles Compas Alpinisme** : Toujours découper en **J1 Montée au refuge (acclimatation + repas `18h30`) → J2 Sommet départ nocturne `03h30` + Redescente vallée avant `14h00`** !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Regel Nocturne Béton (Ciel 5% nuages · Iso 0°C 3600m · Vent crête 20 km/h)`
    - `LiveEyePreview` : `Vue 3D Couloir/Arête (Pentes >35°) + Webcam 3200m + Dernier retour cordée`
    - `GearOfTheDayPill` : `Crampons Acier antibottes + Corde 2×50m (EPI valide) + Kit Crevasse + Cat.4`
    - `SessionPrimaryKpis` : `Altitude (3 540 m) · VAM (420 m/h) · Marge Horaire Sommet (+35 min)`
    - `SafetyRedFlagBanner` : `Heure limite impérative de demi-tour : 10h00 (Dégel face Est dès 10h30)`
    - `CommunitySpotPulse` : `Hier : Trace béton · Rimaye passe à droite · Rocher sec sur l'arête`
    - `ShareTrophyCard` : `Aiguille · 3 842 m · AD+ (III / 45°) · Départ 04h10 — Sommet 08h35`

---

### `ice_climbing` — Cascade de Glace & Dry-Tooling (WI1 à WI7 / M4 à M12)

1. **Culture, Codes & Jargon d'Initié** :
   - **Échelles mondiales** : **Cotation Glace `WI1` à `WI7`** (*Water Ice* : raideur et épaisseur de la glace — `WI3` incliné `70°` bonnes marches de repos, `WI4` rideau vertical `80–85°` sur `10–15 m`, `WI5` vertical soutenu long/technique, `WI6/7` cigares/méduses décollés extrêmes !) **PLUS l'engagement romain (`I` à `VI`)** + **Dry-tooling / Mixte `M1` à `M14`**.
   - **Jargon authentique** : *Glace sorbet / plastique* (vers `-2 à -5 °C` : le piolet rentre en un coup *stick* onctueux sans casser d'assiette = Graal `5★` !) vs *glace vitreuse cassante (« assiettes / dinner-plating » par grand froid `< -12 °C`)* vs *glace mouillée qui purge / sonne creux*, *cigare / free-standing / méduse / chou-fleur*, *lunule d'Abalakov (`V-thread`)* pour réchapper, *onglée* (*screaming barfies* : douleur atroce quand le sang revient dans les doigts levés au-dessus du cœur !), *Règle d'or absolue : « En cascade, le leader NE DOIT PAS TOMBER »* (voler avec des crampons aux pieds = fracture ouverte de la cheville sur la glace en rebond !).
   - **Faux-pas d'amateur à bannir** : Croire qu'il suffit qu'il fasse `-4 °C` aujourd'hui pour qu'une cascade soit formée ! Une cascade de glace dépend de **l'historique thermique cumulé des `10 à 21 derniers jours` (degrés-jours de gel)** ET s'effondre en une seule heure si le soleil direct frappe l'ancrage sommital !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations (`r/iceclimbing`, Camptocamp)** : Savoir si une cascade est « formée, fine ou tombée » repose uniquement sur le bouche-à-oreille ; aucune app ne calcule **l'historique de gel sur 15 jours + l'heure exacte à laquelle le soleil touche le haut du cigare** !
   - **Killer Feature LKDV `0 €`** : **Indice Thermique de Formation Glace sur 14 jours (`Cumul Degrés-Jours de Gel Open-Meteo past_days=14`)** + **Alerte Raycasting Solaire Exacte sur la Cascade** (*« Ombre intégrale toute la journée »* vs *« Attention : soleil sur le cigare à 11h40 = danger d'effondrement ! »*) !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Fenêtre Thermique Critique (`Go 5★` vs `Danger Mortel Effondrement`)** :
     - Si $T_{\text{altitude}} > +1\text{ °C}$ depuis `> 12h` OU redoux brutal de `+10 °C` en 24h (dilatation thermique de la glace qui fissure les colonnes suspendues !) OU avalanche du bassin versant dominant le couloir (`BERA >= 3` au-dessus de la cascade : 1re cause de décès en cascade de glace !) = **0★ NO-GO ABSOLU** !
     - Plage optimale : `-8 °C à -2 °C` stable, ciel couvert ou face Nord stricte hors d'atteinte d'un entonnoir d'avalanche supérieur.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Avalanche venant des pentes `800 m` au-dessus de la gorge** (même si la cascade est à `1 400 m` en forêt, son entonnoir collecte le manteau neigeux de `2 400 m` → analyser tout le bassin amont sur le MNT 3D ! -> **DVA + Pelle + Sonde obligatoires au pied de presque toutes les cascades alpines !**).
   - **Assiettes de glace de `20 kg`** tombant du premier de cordée sur l'assureur → **relais toujours décalé hors de l'axe de chute d'eau** + casque à visière polycarbonate ! Secours : `112` / PGHM.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` + `POCKET_VOICE_LOCKSCREEN` au chaud sous la doudoune (eau ruisselante + `-8 °C` : on ne sort jamais un téléphone nu sous les embruns gelés d'une cascade ! Log des longueurs et cotations en redescendant à la voiture).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Longueurs grimpées & Hauteur (m)` · `Cotation max en tête / second (ex. WI4+ II)` · `Température paroi & Risque Bassin Amont`.
   - **Métriques expertes post-session** : Archive photo datée de l'état de formation de la ligne (trésor inestimable pour la communauté les hivers suivants à conditions comparables !).
   - **Métriques INTERDITES** : Distance horizontale GPS ou `min/km`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM & MNT exacts** : `` `waterway=waterfall` ``, `` `climbing=ice` ``, `` `climbing:grade:wi=*` ``, **analyse hydrologique MNT du bassin versant amont (`pentes > 30°` au-dessus de la cascade)** !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Quiver Glace (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Paire de piolets techniques galbés sans dragonnes (*leashless*), crampons monopointe ou bipointe verticaux acier affûtés à la lime douce (**jamais à la meuleuse électrique qui détrempe l'acier par chauffe !**), jeu de `10–12 broches à glace` (`10 cm`, `13 cm`, `16 cm`, `21 cm` + crochet Abalakov), corde à double traitée **Dry UIAA Water Repellent (`< 1,5 %` d'absorption d'eau, sinon la corde gèle en barre de fer dans le descendeur !)**, **3 paires de gants** (1 fine montée approche, 1 paire technique grimpe, 1 moufle chaude doudoune de relais !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Bien formée (Glace sorbet)* · *Fine / Décollée / Ça coule derrière* · *Déjà 3 cordées dedans (danger glaçons !)* · *Cône d'avalanche purgé*.
   - **Règles Compas** : Mecques mondiales (Fournel/Freissinières, Chamonix, Cogne, Kandersteg, Rjukan Norvège, Ouray/Canmore) entre décembre et début mars.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `4★ Formée (14j gel cumulé) · -4°C Glace plastique · Ombre 100% du jour`
    - `LiveEyePreview` : `Photo fraîche condition ligne + Analyse Pentes Avalanche Amont (BERA 2)`
    - `GearOfTheDayPill` : `12 Broches affûtées + Corde Double Dry + 3 paires de gants + DVA`
    - `SessionPrimaryKpis` : `Ligne 180 m (4 longueurs) · Cotation WI4+ II · T° pied de voie -4°C`
    - `SafetyRedFlagBanner` : `Vérifier absence de cordée au-dessus (chutes glace) · Relais décalé`
    - `CommunitySpotPulse` : `Hier : Cigare L3 épais · Ça broche en 16cm · Approche tracée`
    - `ShareTrophyCard` : `Cascade 180 m · WI4+ II en réversible · Glace sorbet parfaite`

---

### `rock_climbing_outdoor` — Escalade en Falaise (Couenne Sportive, Grande Voie & Trad)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Couenne sportive** (`1 longueur` équipée sur goujons/scellements : `15–40 m`), **Grande Voie équipée** (`3 à 20 longueurs` sur une paroi de `100 à 600 m` avec redescente en rappels ou à pied), **Terrain d'Aventure (*Trad*)** (pose de ses propres *friends* et coinceurs dans les fissures).
   - **Table de conversion native obligatoire des Cotations Mondiales** : **Française (`4a → 9c`)** ↔ **YDS USA (`5.5 → 5.15d`)** ↔ **UIAA (`IV → XII`)** ↔ **Ewbank Australie (`12 → 39`)** ↔ **British Trad (`E1 5b`)**.
   - **Styles d'enchaînement sacrés (qui changent toute la valeur d'une croix !)** :
     - **À vue (*Onsight / OS*)** : réussi au 1er essai sans aucune information ni avoir vu quelqu'un dedans !
     - **Flash** : réussi au 1er essai mais avec des *betas* (conseils de méthodes/prises).
     - **Après travail (*Redpoint / RP*)** : enchaîné en tête en posant les dégaines (ou dégaines en place * Pinkpoint*) après avoir travaillé les mouvements.
     - **Moulinette (*Top-rope / TR*)** : corde déjà passée en haut (ne compte pas comme une « croix » officielle en falaise !).
   - **Faux-pas d'amateur à bannir absolument** : Demander des « kilomètres » à un grimpeur de falaise, OU envoyer grimper sur du **grès mouillé après la pluie** (sacrilège absolu qui arrache définitivement les prises d'un site centenaire !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/climbharder`, `27crags`, `theCrag`)** : **27crags Premium** (`~40–60 €/an` pour consulter les topos), **Vertical-Life** (abonnements ou achats à l'unité coûteux), et **aucune app météo standard ne répond aux 2 seules questions du grimpeur le matin** : *« 1) Est-ce que ce secteur est à l'ombre à 14h (par 28°C) ou au soleil à 11h (par 6°C) ? 2) Il a plu avant-hier, est-ce que le rocher est sec ? »* !
   - **Killer Feature LKDV `0 €`** :
     1. **Horloge Solaire Exacte de la Falaise (Raycasting 3D DEM AWS Terrarium + Orientation Paroi)** : affiche minute par minute *« Soleil de 08h40 à 13h15 · Ombre dès 13h15 »* !
     2. **Modèle Physique de Séchage selon la Géologie de la Roche (`Granit` vs `Calcaire` vs `Grès` !)** croisant pluie `past_days=4`, vent et évapotranspiration !
     3. **Alertes Officielles de Nidification des Rapaces (Faucon pèlerin, Vautour, Aigle Bonelli — LPO / Biodiv'Sports)** pour respecter les fermetures temporaires de secteurs !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Loi Géologique de Séchage & Résistance du Rocher (`INTERDICTION GRÈS HUMIDE`)** :
     - **Grès poreux (*Sandstone* : Annot, Vosges, Albarracín, Berdorf, Red Rocks)** : l'eau dissout temporairement le ciment inter-granulaire et fait **chuter jusqu'à `-75 %` la résistance mécanique de la roche ET des scellements** ! Temps de séchage obligatoire après pluie franche : **`24 à 72 heures` complètes** (même si la surface semble sèche au soleil !) → **Bannière Rouge Éthique & Sécurité automatique**.
     - **Granit / Gneiss cristallin non poreux** : sèche en **`1 à 4 heures`** au soleil et au vent !
     - **Calcaire** : dalles compactes ventées sèches en `3 à 12h`, mais **colonnettes (*tufas*) et grottes résurgent (*seepage*) pendant `2 à 7 jours`** après de grosses pluies karstiques !
   - **Température de « Collante » (*Friction*)** : Entre `5 °C et 14 °C` avec point de rosée bas (`HR < 55 %`) = adhérence maximale `5★` pour les performances !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Bout de corde trop court à la redescente en moulinette / rappel (Accident grave n°1 en couenne !)** : descendre sur une voie de `38 m` équipée récemment avec une corde de `70 m` (`2 × 35 m < 38 m` !) sans avoir fait de **nœud en bout de corde** = la corde file dans l'assureur et chute au sol de `6 mètres` ! **Rappel Partner Check systématique LKDV : `Nœud d'encordement + Système d'assurage verrouillé + NŒUD EN BOUT DE CORDE + Longueur min requise (60 / 70 / 80 m)` !**
   - **Chutes de pierres** au pied de la falaise (casque pour l'assureur AUSSI !). Secours : `112` / PGHM.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` en couenne (le téléphone est dans le sac au pied de la falaise à l'abri de la poussière de magnésie qui encrasse les micros/ports ; on coche ses voies en 2 taps entre deux essais !) + `POCKET_VOICE_LOCKSCREEN` barométrique léger en Grande Voie pour l'horaire d'approche/retour.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Nombre de voies / longueurs & Mètres verticaux cumulés` · `Plus belle croix & Style (ex. 7a+ À vue / 7b+ RP)` · `Pyramide des cotations`.
   - **Métriques expertes post-session** : **Pyramide de progression sur 12 mois** (base de volume en `6b` soutenant le pic en `7a`), répartition par style de profil (*Dalle, Vertical, Dévers, Fissure*), carnet de Grandes Voies.
   - **Métriques INTERDITES** : Distance GPS au pied de la barre (génère un gribouillis absurde de `4,2 km` par réflexion *multipath* du signal satellite contre la falaise verticale de `100 m` !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts + Biodiv'Sports** : `` `sport=climbing` ``, `` `natural=cliff|rock` ``, `` `climbing=crag|route_bottom|multipitch|trad` ``, `` `climbing:rock=limestone|granite|sandstone|gneiss|basalt` ``, `` `climbing:length=*` ``, `` `climbing:bolts=*` `` (nombre de dégaines à prendre !), `` `climbing:orientation=N|S|E|W` ``, sentier d'approche précis du parking au pied du secteur (là où 80 % des grimpeurs se perdent dans le maquis !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist & Suivi EPI (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** :
     - **Alerte longueur de corde vs secteur choisi** (*« Ce secteur a des voies de 38 m → Corde `80 m` obligatoire + `16 dégaines` ! »*).
     - **Suivi coupe des bouts de corde** : quand un grimpeur recoupe `2 m` usés aux extrémités de sa corde de `80 m`, LKDV met à jour sa **vraie longueur restante (`76 m`)** pour qu'il ne se fasse jamais piéger sur une voie de `40 m` 2 ans plus tard !
     - Alerte ressemelage des **chaussons d'escalade** dès que l'enrobage avant s'affine (avant de percer le cuir = `40 €` de ressemelage au lieu de `160 €` de chaussons neufs !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Rocher sec (Bonne collante !)* · *Colonnettes résurgent (mouillé)* · *⚠️ Relais / Point douteux à vérifier* · *Nidification rapaces active (secteur fermé)*.
   - **Règles Compas Climbing Trip** : Sélectionner automatiquement la face **Sud abritée du vent** en hiver (Kalymnos, Siurana, Buoux, Orpierre) et la face **Nord ou altitude** en plein été (Céüse, Briançonnais, Frankenjura) !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Collante Top (11°C · HR 48%) · Calcaire sec · À l'ombre dès 13h20`
    - `LiveEyePreview` : `Courbe Soleil/Ombre du Secteur + Marche d'approche 18 min + Biodiv OK`
    - `GearOfTheDayPill` : `Corde 80 m (Reste réel : 78 m) + 15 Dégaines + Casque + Nœud bout corde`
    - `SessionPrimaryKpis` : `8 Voies (210 m grimpés) · Top croix : 7a À vue · Partner Check validé`
    - `SafetyRedFlagBanner` : `Voie n°12 = 38m : Corde 80m + Nœud en bout de corde OBLIGATOIRES`
    - `CommunitySpotPulse` : `Secteur Biographie sec sauf 2 colonnettes à gauche · Peu de monde`
    - `ShareTrophyCard` : `Session Falaise · 8 longueurs (210 m) · 7a Onsight & 7b Redpoint`

---

### `bouldering` — Escalade de Bloc Outdoor (Forêts de Blocs & Circuits)

1. **Culture, Codes & Jargon d'Initié** :
   - **Lieux cultes** : **Fontainebleau** (berceau mondial avec ses **Circuits fléchés par couleurs** : *Jaune PD, Orange AD, Bleu D, Rouge TD, Noir/Blanc ED* !), Magic Wood, Cresciano, Rocklands, Albarracín, Bishop.
   - **Cotations mondiales** : **Cotation Fontainebleau (`3` à `9A` — en majuscules en bloc pour distinguer de la falaise selon l'usage moderne, ex. `7A` bloc $\approx$ pas de `7b+/7c` falaise !)** ↔ **Échelle Vermin `V-Scale` USA (`VB, V0 → V17`)**.
   - **Jargon authentique** : *Crashpad* + *Parade active (`spotting` : guider le haut du dos/tête du grimpeur pour qu'il tombe au centre du pad, pouces rentrés !)*, *départ assis (`SD / Sit start` : fesses qui décollent en dernier des mains de départ !)*, *rétablissement (`mantle` — spécialité redoutable de Bleau !)*, *plat fuyant (`sloper`) / réglette (`crimp`)*, *brosse en poils de sanglier* (**brosse métallique strictement criminelle** !), *chiffon paillasson pour essuyer ses chaussons du sable avant de monter* (le sable sous la gomme polit le grès à jamais !), *pof / magnésie liquide*.
   - **Faux-pas d'amateur à bannir absolument** : **Grimper sur le grès de Fontainebleau ou d'Albarracín quand le bloc est humide** (casse irréversible des prises historiques), oublier d'essuyer ses semelles pleines de sable, ou ne pas nettoyer ses traits de magnésie (*tick marks*) en partant !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/bouldering`)** : **Boolder** (superbe app open-source dédiée à Fontainebleau uniquement !), **27crags** (payant ailleurs dans le monde) ; le drame universel en forêt de blocs est de **tourner pendant 35 minutes entre 400 rochers identiques sous les arbres pour trouver LE bloc n°17 du circuit Bleu** parce que le GPS standard flotte à `±15 m` sous la futaie !
   - **Killer Feature LKDV `0 €`** : ** Boussole Micro-Navigation « De Bloc en Bloc » + Indice « Grès Sec & Collante Point de Rosée »** calculant la vraie portance/humidité du grès (pluie 72h + vent en futaie) + **Suivi complet de Circuits Couleurs (cocher n°1 → n°42 d'un circuit Bleu ou Jaune !)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule « Collante & Grès Sec » (`0★ INTERDIT Humide` → `5★ Collante Hivernale`)** :
     - Si pluie dans les dernières `24–48h` avec vent faible sous forêt sur secteur `sandstone` : **0★ ROCHER FRAGILE — Attendre le séchage (proposer automatiquement une salle de bloc indoor à la place !)**.
     - **Collante légendaire (`5★`)** : Température **`0 °C à 10 °C`**, vent d'Est/Nord sec, **point de rosée `< 2 °C`** (les plats de grès adhèrent comme du velcro ; à `26 °C` l'été, le même `7A` sur plats devient un `7C` immonde où la peau fond !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Entorse grave / fracture du talus ou du rachis en tombant dans la jonction ouverte entre 2 crashpads** ou sur une racine/rocher derrière le pareur → utiliser un *blubber / pad de jonction* et parer les hanches/omoplates (jamais tenter de rattraper le poids mort dans ses bras !).
   - **Rupture de poulie digitale `A2` (`pop` sonore sur arquée fermée *full crimp*)** à froid sans échauffement progressif des doigts `20 min`.
   - **Éthique forêt** : Zéro feu, paillasson obligatoire sous les pieds, brossage doux sanglier, effacer les *tick marks*.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` (téléphone posé sur le bord du sac loin de la zone de réception du crashpad — sinon on écrase son téléphone en tombant dessus ! — utilisé aussi posé sur un mini-trépied pierre pour filmer sa méthode *beta video* et analyser la position de ses pieds !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Blocs enchaînés (Tops) / Essais` · `Avancement du Circuit (ex. Bleu Cuvier : 28/41)` · `Niveau Max Flash & Après-travail (ex. 7A / V6)`.
   - **Métriques expertes post-session** : Charge tendineuse doigts (alerte repos `48h` après grosse séance arquées maximales pour protéger les poulies `A2/A4`), carnet vidéo personnel horodaté de ses *betas*.
   - **Métriques INTERDITES** : Vitesse `km/h` ou `D+` !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `natural=stone|boulder|rock` ``, `` `sport=climbing` `` + `` `climbing=boulder` ``, `` `climbing:boulder=yes` ``, `` `colour=*` `` (circuits), parkings forestiers ONF hors barrières fermées la nuit.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Bleausard (`LKDV_GEAR_TAXONOMY`)** : Crashpad double ou triple pli (`crashpad_escalade` — signaler `cabinAllowed: 'soute_uniquement'` hors-gabarit avion, location sur place recommandée en trip aérien !), **paillasson microfibre**, brosse poils de sanglier, strap doigts + lime corne peau (*skin care* : limer les boursouflures de peau avant l'arrachement *flapper* !), chaussons souples vs rigides.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Crucial après la pluie !)** : *Secteur aéré déjà sec !* · *Sous-bois encore humide / Vert* · *Sable mouillé au pied* · *Prise cassée / Changement de cotation*.
   - **Règles Compas** : Orienter vers les dalles hautes déboisées ventées (ex. Apremont, Cul de Chien, Éléphant) qui sèchent **3× plus vite** que les chaos encaissés sous hêtres après une averse !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Collante Hivernale (6°C · Rosée -1°C · Sec depuis 5j)`
    - `LiveEyePreview` : `Plan Micro-Blocs du Secteur + Circuit Bleu (41 numéros) + Séchage`
    - `GearOfTheDayPill` : `2 Crashpads + Paillasson sable + Brosse sanglier + Échauffement doigts`
    - `SessionPrimaryKpis` : `19 Blocs enchaînés · Circuit Bleu (19/25) · Max : 7A (V6) en 4 essais`
    - `SafetyRedFlagBanner` : `Échauffer poulies A2 20 min au froid (6°C) · Couvrir jonction entre pads`
    - `CommunitySpotPulse` : `Rocher 100% sec sur le plateau · Sous-bois nord un peu frais`
    - `ShareTrophyCard` : `Session Bloc · 19 Tops · 7A "L'Angle Parfait" validé · Collante 5★`

---

### `indoor_climbing` — Escalade en Salle (Bloc Indoor, Voie, Kilter/MoonBoard & Poutre)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Salle de Bloc (*couleurs de prises / étiquettes circuits*), Salle à cordes + Enrouleurs automatiques (*Auto-belays TruBlue*), **Pans connectés standardisés LED (*Kilter Board, MoonBoard, Tension Board* inclinables de `20°` à `70°` — où un `7A @ 40°` est strictement identique à Tokyo, Paris et Chamonix !)**, entraînement sur **Poutre (*Hangboard* : suspensions `Max Hangs 7–10s` / `Repeaters 7s/3s`)**.
   - **Jargon authentique** : *Nouvelle ouverture de secteur (`Reset`)*, *Volume / Macro*, *Coordination / Dyno / Skate / Run & Jump* (*New school parkour boulder* vs *Old school crimps*), *Départ contrôlé à 2 mains / 4 points d'appui*, *Clipper son mousqueton d'enrouleur automatique (oubli mortel n°1 en salle de corde !)*, *Magnésie liquide uniquement* (souvent imposée en salle urbaine pour les particules fines PM10 !).
   - **Faux-pas d'amateur à bannir** : Confondre les couleurs internes propres à chaque franchise de salle (un « Rouge » chez Arkose n'est pas le même niveau qu'un « Rouge » chez Climb Up : mapper proprement la correspondance couleur de salle ↔ plage de cotation `6a–6c`) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations** : L'athlète a son carnet falaise sur 27crags, ses séances poutre sur Crimpd, sa Kilter Board sur une 3e app et sa course à pied sur Strava → **aucune vision unifiée de sa fatigue tendineuse doigts/épaules ni de son volume global** !
   - **Killer Feature LKDV `0 €`** : **Logger Express Salle + Timer Poutre (`7s/3s` avec bips sonores) intégré à la Charge Globale LKDV** pour relier directement l'entraînement hivernal en salle aux objectifs falaise/montagne du printemps !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Séance Salle** : État de fraîcheur neuromusculaire (`computeExplorerReadiness` : faire des arquées max sur MoonBoard le lendemain d'une grosse séance = blessure de poulie garantie !), affluence heure de pointe `18h00–20h30`, et fraîcheur des ouvertures.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Oubli de s'accrocher à l'enrouleur automatique (*Auto-belay free-solo accident*)** : toujours vérifier la toile triangle devant la voie et tirer dessus avant de décoller !
   - **Marcher ou s'asseoir sur les tapis sous un grimpeur en bloc** + réception bras tendus en arrière (luxation du coude : rouler sur le dos !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` (`gpsRequired: false`, `indoor=yes` ; interface anti-magnésie à gros boutons +1 par couleur/cotation ou chronomètre vocal mains libres pour les suspensions poutre).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Volume de Blocs / Voies par niveau` · `Intensité max / Angle pan (°)` · `RPE & État peau/tendons`.
   - **Métriques expertes post-session** : Charge tendineuse doigts (suivi progression *Hangboard* : poids ajouté/délesté en kg ou `% poids de corps` sur réglette `20 mm` !), densité de séance (`prises ou voies / heure`).
   - **Métriques INTERDITES** : GPS, `km/h`, altitude barométrique.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `leisure=sports_centre` `` + `` `sport=climbing` `` + `` `indoor=yes` ``, `` `climbing:boulder=yes` ``, `` `climbing:toprope=yes` ``, `` `climbing:lead=yes` ``, `` `opening_hours=*` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Sac Salle (`LKDV_GEAR_TAXONOMY`)** : Magnésie liquide (`alcool > 70 %` obligatoire dans la plupart des salles !), chaussons souples spécial volumes indoor (gomme tendre type *XS Grip 2* qui s'use vite sur les prises résine neuves granuleuses → suivi d'heures avant ressemelage !), brosse, lunettes d'assurage à prismes (*Belay glasses* sauvent les cervicales en salle à cordes !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Nouveau secteur ouvert aujourd'hui !* · *Salle calme* · *Blindé (18h-20h)* · *Kilter / MoonBoard libre*.
   - **Règles Compas** : Plan B automatique par jour de pluie lors d'un trip grimpe ou rando !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Fraîcheur Tendons 92% (Prêt Max/Kilter) · Affluence faible avant 17h30`
    - `LiveEyePreview` : `Programme Poutre 6×7s @ 20mm + Grille Couleurs / Cotations Salle`
    - `GearOfTheDayPill` : `Chaussons souples + Magnésie liquide + Lunettes à prismes (si corde)`
    - `SessionPrimaryKpis` : `22 Blocs (dont 4 Noir/7A) · Poutre +15 kg (20mm) · Durée 1h45`
    - `SafetyRedFlagBanner` : `Tapis dégagés sous les blocs · Vérifier clip Auto-Belay avant départ`
    - `CommunitySpotPulse` : `Arche centrale ré-ouverte ce matin · Kilter 40° dispo`
    - `ShareTrophyCard` : `Séance Bloc & Kilter 40° · 22 Tops · Max 7A+ · Zéro douleur doigts`

---

### `via_ferrata` — Via Ferrata & Parcours Câblés Verticaux

1. **Culture, Codes & Jargon d'Initié** :
   - **Échelles mondiales** : **Cotation Française (`F` → `PD` → `AD` → `D` → `TD` → `ED`)** ↔ **Échelle de Hüsler / Autriche-Allemagne (`A` à `F`)** ↔ **Italie (`EEA : F / M / D / MD / E`)**.
   - **Jargon authentique** : *Longe en Y à **absorbeur d'énergie par déchirement textile (norme obligatoire EN 958:2017 pour `40 à 120 kg`)***, *mousquetons automatiques type `K` (Klettersteig — résistance accrue à la flexion sur barreau !)*, *longe courte de repos (« vache » fixée au pontet pour se reposer les bras sur un barreau sans déclencher l'absorbeur !)*, *queue de cochon*, *pont népalais / pont de singe / passerelle / tyrolienne (poulie **tandem acier** spécifique câble acier obligatoire, jamais une poulie alu de corde qui fond/use sur le câble !)*, *échappatoire*, **règle absolue : `1 seule personne par tronçon entre deux ancrages du câble`**.
   - **Faux-pas d'amateur MORTEL à bannir absolument** : Laisser un débutant croire qu'on peut faire une via ferrata avec « deux sangles d'escalade statiques sans absorbeur » ! En via ferrata, le **facteur de chute peut atteindre `Facteur 4 ou 5`** (`5 m` de chute le long du câble sur `1 m` de longe) : sans absorbeur `EN 958`, la force de choc dépasse **`15 à 25 kN`** — la longe ou la colonne vertébrale explose net !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations** : Sites web épars remplis de bannières pubs, fermetures municipales hivernales/printanières (démontage des câbles contre les avalanches ou purge de blocs !) non sues avant `1h` de marche d'approche, et **aucune vérification du poids des enfants (`< 40 kg` : l'absorbeur adulte ne se déchire pas assez vite → encordement par le haut obligatoire !)** !
   - **Killer Feature LKDV `0 €`** : **Alerte Foudre Paratonnerre (`0 tolérance orage`)** + **Vérificateur Poids Utilisateur `EN 958` (`< 40 kg` ou `> 120 kg` sac compris → alerte encordement corde obligatoire !)** + **Indication Pylône/Poulie Tyrolienne (`poulie requise OUI/NON`, `louable au village`)** + **Échappatoires sur carte 3D** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Règle Absolue Zéro Orage (`CAPE` / Foudre)** : Une via ferrata est littéralement un **câble paratonnerre en acier de `600 m` courant du sommet jusqu'au fond de la vallée** : un impact de foudre à `1 km` sur l'arête électrocute simultanément toutes les personnes accrochées au câble ! Dès `risque d'orage > 15 %` ou `CAPE > 400 J/kg` dans le créneau prévu = **0★ INTERDICTION ABSOLUE D'ENTRER SUR LE CÂBLE** !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Foudre sur câble**, **enfant `< 40 kg` non contre-assuré par corde**, **deux grimpeurs sur le même intervalle de câble** (si celui du haut glisse, il fauche celui du bas !), **épuisement des avant-bras dans les dévers `TD/ED` sans longe de repos** (prévoir l'échappatoire avant le surplomb clé !), et chutes de pierres décrochées par les groupes au-dessus (**casque vissé sur la tête dès le pied de la falaise jusqu'à la fin du sentier retour**). Secours : `112` / PGHM.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` avec téléphone **obligatoirement attaché par un cordon spiralé anti-chute (*tether*)** s'il est sorti pour une photo au relais (un téléphone de `220 g` lâché de `150 m` de haut atteint `160 km/h` et tue l'assureur ou le touriste en bas !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `D+ paroi & Altitude` · `Progression sections & Prochaine Échappatoire` · `Marge avant évolution orageuse`.
   - **Métriques expertes post-session** : Temps d'approche / temps sur câble / temps de retour séparés, cotation `F–ED` et ateliers franchis (pont de singe, échelle inversée, tyrolienne).
   - **Métriques INTERDITES** : Allure `min/km` pendant l'évolution verticale sur barreaux.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `route=via_ferrata` `` ou `` `highway=via_ferrata` ``, `` `via_ferrata_scale=0..6` ``, `` `fee=yes|no` `` (gratuites municipales France vs payantes privées), location matériel au départ.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Contrôle EPI Vital (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Casque escalade, baudrier, **Longe absorbeur à déchirement `EN 958:2017`** (vérifier témoin d'intégrité de la pochette avant chaque départ : **usage unique absolu** en cas de chute !), **mitaines cuir/renforcées** indispensables (les brins cassés *gendarmes* d'un câble acier transpercent la paume nue !), **longe courte + mousqueton à vis de repos**, et **poulie tandem câble acier** (ex. *Petzl Tandem Speed*) uniquement si tyrolienne sur l'itinéraire !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Ouverte & câble inspecté* · *Fermée (arrêté municipal / purge)* · *Bouchon / Attente dans le surplomb* · *Rocher glissant / Mouillé*.
   - **Règles Compas** : Départ matinal impératif l'été (`08h00`) sur faces Sud/Est pour éviter à la fois la fournaise sur le rocher brûlant, les embouteillages de groupes à `11h` et les orages de `15h` !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Ouverte & Sèche · 0% Risque Orage · Face Est (Soleil doux matin)`
    - `LiveEyePreview` : `Tracé 3D Paroi : Approche 25' · Câble 2h15 (Échappatoire avant TD) · Retour 40'`
    - `GearOfTheDayPill` : `Longe EN 958 (40-120 kg) + Casque + Mitaines + Poulie Acier (Tyrolienne !)`
    - `SessionPrimaryKpis` : `Altitude (1 640 m) · Section 2/3 (AD+) · Échappatoire à +15 min`
    - `SafetyRedFlagBanner` : `1 personne max entre 2 ancrages · Corde obligatoire si enfant <40 kg`
    - `CommunitySpotPulse` : `Fluide ce matin · Tyrolienne ouverte · Barreau L2 rescellé`
    - `ShareTrophyCard` : `Via Ferrata · +380 m de paroi (Cotation TD-) · Pont de singe 45 m`

---

### `canyoning` — Canyoning & Descente de Gorges Techniques

1. **Culture, Codes & Jargon d'Initié** :
   - **Système de Cotation Officiel FFME / FFS / EFC (3 axes indissociables !)** : **`v` (Verticalité `1` à `7`) · `a` (Aquatique `1` à `7`) · `Engagement` (`I` à `VI`)**, ex. **`v4.a4.III`** (*v4* = rappels arrosés `> 30 m` techniques ; *a4* = sauts/courants/mouvements d'eau engagés ; *III* = échappatoire rare, mise hors d'eau sous `< 2h`).
   - **Jargon authentique** : **Règle vitale de corde = `au minimum 2 × la hauteur de la plus haute cascade (Cmax)` + corde de secours équivalente dans le sac !** (ex. `C35` = deux brins de `40 m` pour descendre à simple débrayable et rappeler la corde, ou au moins `1 × 40 m` + `1 × 40 m` secours !), *rappel débrayable du haut au ras de l'eau* (**JAMAIS de nœud bloqué ni de mousqueton qui empêche de mouliner un équipier coincé sous la cascade qui se noie sous le jet en `45 secondes` !**), *drossage / siphon / rappel/machine à laver / vasque piège*, *sonder la vasque en apnée AVANT le premier saut (troncs d'arbres/blocs charriés par la crue d'hiver !)*, *bidon étanche + sac canyon perforé auto-videur*.
   - **Faux-pas d'amateur MORTEL à bannir absolument** : Afficher « Grand soleil sur le canyon = 5★ » alors qu'**un orage tombe à `15 km` sur le plateau karstique supérieur** OU qu'un **barrage hydroélectrique EDF en amont déclenche une chasse automatique** ! En gorge étroite (*slot canyon*), une vague de crue de `2 m` balaye tout sous un ciel bleu azur !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (*Descente-Canyon.com*, *OpenCanyon*)** : *Descente-Canyon* est la bible absolue francophone des débits observés (*Petit filet / Débit correct / Gros débit*), mais **sans application native moderne 3D réunissant le contour complet du bassin versant d'alimentation (`km²`), le radar pluie en temps réel sur CE bassin amont et la détection des prises d'eau/barrages EDF** !
   - **Killer Feature LKDV `0 €`** :
     1. **Surveillance Météo du Bassin Versant Amont Réel (`km²` calculés sur MNT, pas juste le point parking !)** : croise RainViewer + cumul pluie `72h` + fonte nivale amont.
     2. **Détecteur Automatique d'Ouvrage Hydroélectrique Amont (`waterway=dam|weir`, `power=plant`)** avec affichage rouge obligatoire des **consignes/téléphones de barrage** !
     3. **Calculateur Automatique de Corde Minimale (`>= 2 × Cmax` + Secours)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Hydrologique Canyon (`Sec / Correct 5★ / Sportif / Trop d'eau MORTEL`)** :
     - Si `precipitation` prévue `> 2 mm` ou `CAPE > 500` **n'importe où dans le polygone du bassin versant amont** = **0★ NO-GO CRUE ÉCLAIR (Flash Flood)** !
     - Période légale préfectorale vérifiée (de nombreux canyons des Alpes-Maritimes, Pyrénées-Orientales, Jura, Sierra de Guara ou Tessin sont **strictement interdits par arrêté préfectoral de novembre à avril/mai** pour reproduction des truites/desmans et crues de fonte !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Lâcher d'eau hydroélectrique EDF / Forces Motrices Suisses** sans sirène audible au fond du fracas des cascades, **noyade sur corde trop longue faisant sac dans le bouillon au pied de la cascade** (**régler impérativement la corde « au ras de l'eau » débrayable depuis l'amarrage !**), **saut sans sonder la vasque**, et hypothermie en eau à `8 °C`. Secours : `112` / PGHM / GRIMP (hors réseau total au fond de l'encaissement → **déclarer son heure limite de sortie à un proche via la Veille Sécurité LKDV AVANT d'entrer dans la gorge !**).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `UNDERGROUND_NO_GPS` / Gorge encaissée (dans un encaissement de `80 m` de haut sur `2 m` de large sous l'eau vive, le GPS rebondit partout et le réseau `4G` est à `0 barre` ; le téléphone est **enfermé dans une coque étanche `IP68` + bidon étanche dans le sac** avec la fiche topo PDF/offline : *Cmax, plan de coupe des cascades, échappatoires RG/RD* consultable hors-ligne !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (Fiche Coupe Offline)** : `Cotation (ex. v4.a3.III)` · `Plus grande cascade Cmax (ex. C28 → Corde 2×30m min + secours)` · `Temps Approche / Descente / Retour & Échappatoires`.
   - **Métriques expertes post-session** : Log du **niveau d'eau constaté** + **état des amarrages (broches scellées / chaînes / sangles de relais)** partagé à toute la communauté !
   - **Métriques INTERDITES** : Trace GPS kilométrique au fond d'un slot canyon (totalement fausse par rebonds).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `sport=canyoning` ``, `` `waterway=stream|river|waterfall|dam|weir` ``, `` `natural=gorge|cliff` ``, navette parking Aval / parking Amont + sentier d'approche et sentier de sortie !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Canyoniste (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Combinaison néoprène **2 pièces `5 mm` renforcée fessier/genoux** + chaussons néoprène `3–5 mm` + **chaussures spécifiques canyon semelle Vibram Idrogrip / Stealth ultra-adhérente sur roche mouillée visqueuse** (les baskets running ordinaires sont de vraies savonnettes mortelles sur le calcaire poli par les algues !), baudrier canyon **avec culotte PVC protectrice**, **corde semi-statique type B/A hydrophobe dédiée canyon (`EN 1891` — JAMAIS une corde dynamique d'escalade qui fait yoyo sur les arêtes coupantes et boit 4 kg d'eau !)**, descendeur huit/Oka/Piranha + couteau coupe-corde d'urgence + sifflet sans bille (`Fox40`, `> 100 dB` pour couvrir le bruit de la cascade : codes `1 coup = Stop`, `2 coups = Lâche du mou / Corde libre` !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Débit correct (Vasques claires)* · *⚠️ GROS DÉBIT / Mouvements d'eau poussifs* · *⚠️ Amarrage tonché / Tronc dans vasque saut !* · *À sec / Croupi*.
   - **Règles Compas** : Mecques mondiales (Sierra de Guara, Tessin, Alpes-Maritimes, Réunion Trou de Fer/Fleur Jaune, Corse Bavella, Zion USA avec permis tirage au sort !) + rappel désinfection matériel anti-champignon *Batrachochytrium* entre deux vallées pour protéger les amphibiens rares (Euprocte / Salamandre) !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Débit Correct · Bassin amont 18 km² : 0 mm pluie prévue · Période ouverte`
    - `LiveEyePreview` : `Coupe Topographique Cascades (Cmax 28m) + Échappatoire RD après C4`
    - `GearOfTheDayPill` : `Cordes : 2×35m + 1×35m secours (Statique) · Néoprène 5mm · Couteau + Sifflet`
    - `SessionPrimaryKpis` : `Approche 35' · Descente 3h00 · Retour 15' · Alerte Sortie fixée à 16h30`
    - `SafetyRedFlagBanner` : `AUCUN BARRAGE AMONT · Rappel au ras de l'eau débrayable · Sonder 1er saut`
    - `CommunitySpotPulse` : `Hier : Débit idéal · Attention branche au fond de la 2e vasque (ne pas sauter !)`
    - `ShareTrophyCard` : `Canyon du Riou · v4.a3.III · Cmax 28 m · 12 cascades descendues`

---

### `speleologie` — Spéléologie, Gouffres & Exploration Karstique (FFS / SSF)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Cavité horizontale / initiation, **Gouffre vertical sur corde (`SRT — Single Rope Technique`)**, Traversée souterraine A → B, Siphon / Plongée souterraine.
   - **Jargon authentique** : **Progression sur corde fixe unique (`corde statique EN 1891` `8,5 à 10,5 mm`, fractionnements / *rebelays*, déviations pour zéro frottement sur la roche !)**, *descendeur à poulies fixes (`Simple / Stop`)*, *bloqueur ventral (`Croll`) + poignée (`Basic / Ascension`) + bloqueur de pied (`Pantin`)*, *étroiture / chatière / méandre*, *puits (`P45` = puits vertical de 45 m)*, *voûte mouillante / siphon*, **Point Chaud** (abri survie couverture + bougie chauffe-plat/réchaud pour attendre hors courant d'air par `6–11 °C` constants !), **L'Heure d'Alerte SSF laissée en surface** (sacrée entre toutes !).
   - **Faux-pas d'amateur ABSURDE à bannir absolument** : Essayer de démarrer un tracker GPS sous `300 mètres` de calcaire (`UNDERGROUND_NO_GPS` absolu !), ou négliger la pluie tombée **36 heures avant** sur le massif karstique qui met soudainement en charge les galeries profondes !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Outils existants (*Grottocenter* open-data Wikicaves, *TopoDroid* pour les topographes laser DistoX)** : Grottocenter est une mine d'or open-data mondiale des entrées de cavités, mais sans **gardien d'alerte automatique vers les proches en surface** ni **calculateur de mise en charge hydrologique karstique** !
   - **Killer Feature LKDV `0 €`** :
     1. **Gardien Automatique « Heure d'Alerte Surface SSF »** : avant de descendre sous terre (où le réseau passe à `0`), l'équipe enregistre dans LKDV (côté serveur !) la cavité exacte, la fiche d'équipement, l'effectif et **l'Heure Limite de Sortie** ; si l'équipe ne valide pas son bouton `Sortis sains et saufs` au retour au parking, LKDV notifie immédiatement le contact de confiance en surface avec le numéro gratuit **Spéléo Secours Français (`0 800 121 123`)** et les coordonnées exactes du gouffre !
     2. **Feuille d'Équipement (*Rigging Topo*) Offline + Calculateur d'Infiltration Karstique (`pluie 72h + fonte neige plateau`)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Hydrologie Karstique Critique (`Cavité Sèche Fossile` vs `Réseau Actif / Semi-Actif — Risque Siphonage Mortel`)** :
     Dans un réseau actif (rivière souterraine ou collecteur : ex. Gouffre Berger, Traversée Dent de Crolles, Bournillon, Hölloch), une pluie ou fonte de neige sur le plateau met parfois **`6 à 24 heures` à traverser le calcaire** et noie soudainement une étroiture basse derrière l'équipe, la bloquant pendant 4 jours sous terre ! LKDV analyse `past_days=5` + `forecast_days=2` + `snowmelt` Open-Meteo sur tout le plateau supérieur !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Mise en charge d'une voûte mouillante**, **épuisement / hypothermie suspendu sur corde sous un puits arrosé (`Syndrome du harnais / Suspension trauma` en `15 minutes` d'immobilité inerte dans le baudrier !)**, **poches de $\text{CO}_2$ (`grisou karstique / air vicié > 2–3 %` dans les basses galeries aveugles l'été : test du briquet qui ne s'allume plus = demi-tour immédiat !)**, et **dérangement mortel des Chauves-souris en hibernation (novembre–mars : réveiller un chiroptère lui brûle ses réserves de graisse de tout l'hiver et le condamne à mort !)**.
   - **Secours spécialisé** : En France, **Spéléo Secours Français (SSF : `0 800 121 123` 24h/24 + `112`)** — ne jamais improviser un secours souterrain non spécialisé !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `UNDERGROUND_NO_GPS`.
   - **Contraintes extrêmes** : GPS `OFF` dès le porche d'entrée (après capture du point exact de l'entrée pour ne pas perdre 2h à trouver un trou de `80 cm` dans le lapiaz boisé !), téléphone protégé de l'argile liquide abrasive et des chocs en boîte rigide type Peli/Otterbox sous la combinaison PVC/Cordura, mode sombre/faible luminosité économe pour lire la **fiche d'équipement des puits (`C45, A2, 6 amarrages spits M8`)** !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Profondeur / Dénivelé de la cavité (ex. -340 m / +120 m)` · `Temps passé sous terre (TPST en heures:min)` · `Compte à rebours avant Heure d'Alerte Surface`.
   - **Métriques expertes post-session** : **TPST** (*Temps Passé Sous Terre* — LA métrique universelle de tout carnet de spéléologue FFS !), rôle tenu (*Équipement tête de puits / Déséquipement kit / Topographie*), nombre de kits portés.
   - **Métriques INTERDITES** : Vitesse `km/h`, allure `min/km` ou distance GPS sous terre !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Localisation millimétrique du porche d'entrée en surface** : `` `natural=cave_entrance|sinkhole` ``, `` `cave:ref=*` ``, données ouvertes **Grottocenter (CC BY-SA)**, pistes forestières d'approche et résurgences associées `` `natural=spring` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Spéléo (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Casque à **double éclairage étanche IP68 (`Scurion / Stoots / Petzl Duo` + frontale de secours complète + accus 18650 chargés : 3 sources lumineuses indépendantes par personne = règle absolue !)**, baudrier spéléo bas (point d'attache *maillon rapide demi-rond* le plus bas possible pour le rendement du Croll !), Croll + Poignée + Pantin + Descendeur + double longe dynamique, combinaison Cordura/TPU + sous-combinaison polaire, bottes caoutchouc adhérisées, **trousse à spits / clé de `13 mm` pour plaquettes + maillons**, couverture survie + bougie **Point Chaud** ! Lavage à l'eau claire des cordes boueuses (les micro-cristaux d'argile scient l'âme polyamide de l'intérieur et divisent par 3 la durée de vie des bloqueurs !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Rivière basse / Siphon désamorcé* · *⚠️ Actif en crue / Voûte mouillante fermée* · *Amarrages broches inox neuf / Spit HS en tête du P25* · *⚠️ Colonie Chauves-souris en hibernation (NE PAS ENTRER)*.
   - **Règles Compas** : Grands karsts mondiaux (Vercors, Chartreuse, Pierre Saint-Martin, Ardèche, Causses, Picos de Europa, Slovénie Škocjan/Postojna, Mulu, Cénotes Yucatán).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Plateau Sec depuis 6j (Étiage) · 0 pluie prévue 48h · Hors Hibernation`
    - `LiveEyePreview` : `GPS Porche d'Entrée exact + Coupe & Fiche d'Équipement des Puits Offline`
    - `GearOfTheDayPill` : `Cordes : C60 + 2×C35 · Clé de 13 + 8 Plaquettes · 3 Lampes + Point Chaud`
    - `SessionPrimaryKpis` : `Mode Souterrain (GPS Off) · TPST : 06h40 · Alerte Surface fixée à 21h00`
    - `SafetyRedFlagBanner` : `Veille Surface SSF (0 800 121 123) active · Valider sortie au parking !`
    - `CommunitySpotPulse` : `Collecteur très bas · Fractionnement P32 rééquipé sur broches inox`
    - `ShareTrophyCard` : `Gouffre · Cote -315 m · TPST : 07h25 · Équipement / Déséquipement complet`
