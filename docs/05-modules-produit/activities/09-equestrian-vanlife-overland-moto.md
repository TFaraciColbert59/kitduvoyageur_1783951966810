# Escouade 09 — Cheval, Vanlife, Overlanding & Route Mythique (`09-equestrian-vanlife-overland-moto.md`)

> **Couverture** : 5 activités canoniques (`equestrian_trail`, `vanlife_camper`, `overlanding_4x4`, `moto_trail_adv`, `roadtrip_scenic`).
> **Sources d'infiltration croisées** : FFE Tourisme Équestre (*GeoCheval*), `r/Equestrian`, `r/vandwellers`, `r/overlanding`, *Casa-Trotter*, *Trans Euro Trail (TET)*, `r/DualSport`, avis 1★–3★ Park4Night / iOverlander / Equilab / OsmAnd / Calimoto, Code de l'Environnement français Art. L362-1 (circulation motorisée sur pistes).

---

### `equestrian_trail` — Randonnée Équestre, Trec & Endurance (Cheval)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Balade extérieure, **Grande randonnée équestre itinérante** (*Route d'Artagnan, Chemins de Transhumance*), **TREC** (*Techniques de Randonnée Équestre de Compétition* : POR parcours d'orientation et de régularité à vitesses imposées !), **Endurance équestre (`20 à 160 km` type Florac : contrôle vétérinaire *Vet-Gate* éliminatoire si FC du cheval `> 64 bpm` dans les 20 minutes suivant l'arrivée !)**.
   - **Les 3 Allures fondamentales (détectables à l'accéléromètre/vitesse !)** : **Pas** (`~5–7 km/h`, 4 temps), **Trot** (`~12–16 km/h`, 2 temps diagonaux — *trot enlevé* en changeant de diagonal !), **Galop** (`~20–30+ km/h`, 3 temps asymétrique *pied gauche vs pied droit* — équilibrer les deux mains pour ne pas asymétriser le dos du cheval !).
   - **Faux-pas d'amateur CATASTROPHIQUE à bannir absolument** : Router un cavalier sur un sentier pédestre comportant **un tourniquet anti-moto, une chicane étroite, des marches rocheuses, un pont métallique grillagé ajouré ou un passage canadien (`cattle_grid` qui brise net les canons d'un cheval !)** ! Un randonneur enjambe une barrière ; **un cheval de `550 kg` fait demi-tour sur `10 km`** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/Equestrian`)** : **Equilab** (`~80–100 €/an` rien que pour la sécurité live et la répartition avancée des allures !), **GeoCheval** (vieillissant) ; aucune app généraliste (AllTrails / Komoot) ne filtre les **obstacles infranchissables aux chevaux**, les **abreuvoirs** ni les **gîtes d'étape avec pré/paddock clôturé pour la nuit** !
   - **Killer Feature LKDV `0 €` (« Equilab Pro + Routage 100 % Franchissable à Cheval Gratuit »)** :
     1. **Détecteur Automatique des 3 Allures (`Pas / Trot / Galop` + Temps d'arrêt broutage)** gratuit par fusion GPS + cadence verticale IMU !
     2. **Routage Certifié « Zéro Chicane / Zéro Grille Canadienne / Largeur & Hauteur Cavalier `>= 3,0 m` »** (attention aux branches basses et tunnels `< 2,80 m` quand on culmine à `2,60 m` en selle !).
     3. **Détection de Chute Cavalier Immobile** (le cheval affolé rentre souvent au galop vers l'écurie pendant que le cavalier gît inconscient dans le bois → l'alerte suit le **téléphone porté SUR le cavalier**, jamais dans les fontes de la selle !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice Bien-Être Équin (`1 à 5★`)** : Chaleur humide (un cheval de `500 kg` a un ratio surface/masse défavorable et dissipe la chaleur 3× moins vite qu'un humain → index `T_°C + HR_%` critique au-delà de `28 °C` humide + pullulation estivale des **taons/mouches plates** en sous-bois humide sans vent !), sol gelé glissant pour des fers acier sans crampons (*pins tungstène*) ou caillouteux abrasif pour chevaux pieds nus (*hipposandales* requises !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Téléphone rangé dans les sacoches de selle au lieu du gilet du cavalier** (**Règle d'or absolue rappelée au lancement** : en cas de chute, le cheval s'enfuit avec les sacoches et laisse le blessé sans secours !).
   - **Grilles canadiennes (`barrier=cattle_grid`), fils barbelés rouillés au sol, ruches à proximité d'attache**, **coliques d'abreuvement glacé massif** si cheval en sueur, et **chasse en battue**. Bombe homologuée **VG1 / EN 1384:2023** + gilet airbag équestre (cartouche CO2). Secours : `112` + vétérinaire équin de garde.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` **zippé sur le torse du cavalier** (deux mains tenues sur les rênes ; guidage vocal doux — ou oreillette unique pour garder l'ouïe ouverte aux motos/VTT/chiens arrivant par derrière qui peuvent faire faire un écart brutal au cheval !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Répartition % Temps (Pas / Trot / Galop)` · `Distance & Prochain Gué / Abreuvoir` · `Vitesse moyenne (TREC / Endurance)`.
   - **Métriques expertes post-session** : Équilibre du travail à main gauche vs main droite sur carrière/piste, suivi de ferrure par cheval (`alerte maréchal-ferrant toutes les 6 semaines` ou parage pieds nus / usure hipposandales !), récupération FC équine au *Vet-Gate*.
   - **Métriques INTERDITES** : Attribuer les kilomètres au galop aux calories de course à pied du cavalier !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM Équestres exacts** : `` `route=horse` `` (Waymarked Riding : réseaux CDTE/CRTE !), `` `highway=bridleway|track` ``, `` `horse=yes|designated` ``, **exclusion vitale** de `` `horse=no` ``, `` `barrier=cattle_grid|kissing_gate|stile|turnstile` ``, `` `maxheight<3.0` `` ; services : `` `waterway=ford` `` (gués pour boire et rafraîchir les tendons !), `` `tourism=alpine_hut|camp_site|guest_house` `` (`horse=yes` / barre d'attache / paddock).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Trousse Cavalier Randonneur (`LKDV_GEAR_TAXONOMY`)** : Bombe + gilet airbag, **1 fer de secours ou 1 hipposandale de dépannage (*boot* en cas de déferrage à `20 km` du van !) + pince/cure-pied**, longe d'attache + licol sous le filet, fil de clôture électrique portable de bivouac équestre (*paddock ruban léger*), répulsif taons naturel.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Barrière ouvrable à cheval (loquet haut)* · *⚠️ Chicanes / Arbre couché infranchissable cheval* · *Bon terrain de galop herbeux* · *Gué / Abreuvoir accessible*.
   - **Règles Compas Rando Équestre** : Étapes de **`22 à 35 km/jour`** (`dayKm: [18, 26, 38]`), arrêt impératif chaque soir dans un **gîte équestre disposant d'herbe/foin et d'eau (> 30–50 L/nuit par cheval !)** + emplacement parking camion/van porte-chevaux au départ !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Certifié Cheval (0 grille / 0 chicane) · Sol souple · 17°C sans taons`
    - `LiveEyePreview` : `Tracé Bridleway + 2 Gués (Tendons/Eau) + Parking Van Camion large`
    - `GearOfTheDayPill` : `Téléphone SUR LE CAVALIER (pas en sacoche !) · Cure-pied + Boot secours`
    - `SessionPrimaryKpis` : `Pas 58% · Trot 29% · Galop 13% · Reste 8,4 km (Gué à 1,9 km)`
    - `SafetyRedFlagBanner` : `Alerte chute active sur le cavalier · Pont route D14 : passage au pas`
    - `CommunitySpotPulse` : `Allée cavalière fauchée · Loquet barrière km 6 fonctionnel`
    - `ShareTrophyCard` : `Rando Équestre avec [Nom Cheval] · 26,4 km · 58% Pas / 29% Trot / 13% Galop`

---

### `vanlife_camper` — Vanlife, Fourgon Aménagé (`H2/H3`) & Camping-Car

1. **Culture, Codes & Jargon d'Initié** :
   - **Gabarits décisifs** : **Van toit relevable `< 2,00 m`** (type VW California / Trafic `H1` : passe *presque* sous les barres `2,00 m`, attention galerie solaire `+8 cm` !) vs **Fourgon aménagé `L2H2 / L3H2` (`2,60–2,85 m`)** vs **Camping-car Capucine / Poids lourd (`> 3,10 m`, `> 3,5 t`)**.
   - **Jargon authentique** : *Spot dodo nature vs Aire CC*, *Barre de hauteur (`1,90 m / 2,00 m / 2,10 m`)*, *Cales de mise à niveau (`leveling wedges`)*, *Eaux propres / Eaux grises (vaisselle/douche : ne JAMAIS vidanger dans la nature !) / Eaux noires (cassette WC chimique — ou toilettes sèches à séparation !)*, *Autonomie électrique `Ah LiFePO4` + solaire `MPPT` + chargeur `DC-DC` alternateur*, *Chauffage stationnaire gasoil (`Webasto / Autoterm` — mode haute altitude au-dessus de `1 500 m` sinon encrassement suie !)*, *Respect strict : « Arriver tard, repartir tôt, zéro table/auvent déballé sur voie publique »* (distinction légale en France entre **stationner = légal** et **camper avec cales/chaises dehors = verbalisable** !).
   - **Faux-pas d'amateur à bannir absolument** :
     1. **« Brûler » un spot sauvage fragile** en publiant ses coordonnées GPS exactes à 500 000 personnes comme Park4Night, ce qui amène 30 camions le week-end suivant, des papiers toilettes dans les buissons et **une barre de hauteur à `1,90 m` posée par le maire le mois d'après** !
     2. Guider un fourgon de `2,75 m` vers un parking de départ de rando barré à **`2,00 m`** ou sous un pont SNCF bas (`maxheight=2.4`) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/vandwellers`, forums Fourgon-Plaisir)** : **Park4Night** (`~10 €/an` pour hors-ligne et filtres hauteur/services, truffé de spots désormais interdits ou bondés à cause du *spot burning*), **iOverlander** (lent, orienté tour du monde Amériques/Afrique mais pauvre sur services européens fins), **Caramaps**.
   - **Killer Feature LKDV `0 €` (« L'Anti-Park4Night Éthique + Outil Suisse du Vanlifer »)** :
     1. **Routage & Filtrage Strict par Hauteur / Poids / Longueur exacts du véhicule (`maxheight`, `maxweight`, `maxwidth` OSM)** !
     2. **Niveau à Bulle Inclinomètre Physique Intégré (`DeviceOrientation` pitch/roll + empattement cm du van)** : pose ton téléphone sur le plan de travail en arrivant de nuit, LKDV affiche en direct **`« Roue AV Gauche : monter de +6 cm (2e cran de cale) · Roue AV Droite : +2 cm »`** pour dormir parfaitement à `0,0°` la tête pas en bas et le frigo droit !
     3. **Calculateur d'Ensoleillement Solaire & Ombre d'Été du Spot (Raycasting MNT 3D)** : l'hiver, dit combien de `Wh` tes panneaux solaires recevront demain matin sur ce spot ; l'été par canicule, trouve le spot à l'ombre du relief dès `07h00` !
     4. **Protection Anti-Surpopulation** : jauge de capacité douce et floutage des pépites sauvages hors aires officielles !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Nuit Van (`1 à 5★`)** : Pente du terrain (`< 3°` calable facilement = `5★` ; `> 8°` = impossible à mettre de niveau même sur cales hautes !), rafales nocturnes sur cap côtier/col (`> 65 km/h` secoue toute la caisse et arrache un toit relevable toile !), légalité nocturne (**Parcs Nationaux, littoral Loi Littorale / Costas Espagne : amende lourde si toit relevé ou cales sorties !**), et éloignement du bruit routier (`distance highway=trunk/motorway > 800 m`).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Intoxication mortelle au Monoxyde de Carbone (`CO`) & Gaz Propane/Butane** : ne jamais chauffer toute la nuit avec un réchaud de cuisine gaz sans évacuation étanche → détecteur `CO` pile vérifiée + aération lanterneau permanente !
   - **Enlisement train avant (`Traction 2WD` Ducato/Trafic lourd de `3,3 t`)** sur herbe mouillée par la rosée du matin : toujours se garer **nez prêt à repartir vers le chemin dur en légère descente** !
   - **Gel de la cuve d'eau propre / chauffe-eau Truma Boiler** (`soupape FrostControl s'ouvre automatiquement vers +3 °C` et vide 100 L d'eau par terre la nuit si non chauffé !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` + `LIVE_PHONE_HUD` CarPlay / tableau de bord en liaison routière, basculant en **Cockpit Bivouac (Niveau à bulle + Bilan Solaire + Météo Nuit + Départ Rando du lendemain à pied depuis la porte latérale !)** une fois le frein à main tiré !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Autonomie Eau & Batterie estimée (jours)` · `Inclinaison Pitch/Roll (° → cm par roue)` · `Prochaine borne Eau potable / Vidange gratuite`.
   - **Métriques expertes post-session** : Coût réel du roadtrip (`€/nuit` : `0 €` spot nature vs aire + gazoil + péages via moteur budget Compas), carte des nuits du voyage reliée aux randos/surfs faits directement depuis chaque spot !
   - **Métriques INTERDITES** : Compter les trajets camion dans les statistiques sportives pédestres.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM vitaux** : `` `maxheight=*` `` (alerte rouge si `< Hauteur_Van + 0,15 m` !), `` `barrier=height_restrictor` ``, `` `tourism=caravan_site|camp_site` ``, `` `amenity=sanitary_dump_station|drinking_water|toilets|shower|Compressed_air` ``, `` `water_point=yes` ``, `` `laundry` `` (laveries automatiques supermarchés !), `` `LPG=yes` `` (`fuel:lpg=yes` pour recharger le GPL cuisine/chauffage en Europe !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Fiche Véhicule & Équipement (`LKDV_GEAR_TAXONOMY` section `vanlife_roadtrip`)** : Mémorisation permanente en 1 clic des dimensions exactes du van (**`Hauteur 2,68 m · Longueur 5,99 m · Largeur 2,05 m · PTAC 3,5 t`** — affichées en gros bandeau en haut de l'écran avant chaque tunnel/péage/ferry !), cales de niveau, plaques de désensablage légères, tuyau alimentaire + jeu d'adaptateurs robinets européens (*voleur d'eau + raccords Gardena M15/M22/3/4"*), chaînes neige / pneus `3PMSF` obligatoires Loi Montagne (`1er nov – 31 mars`) !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Aucune barre de hauteur (accès H2 OK)* · *⚠️ Nouvelle barre 2,0m / Arrêté interdit nuit !* · *Robinet d'eau ouvert (hors gel)* · *Terrain plat & calme*.
   - **Règles Compas Vanlife** : `dayKm: [60, 130, 220]` par les petites routes panoramiques sans péage classe 2 coûteux, en posant le van directement au départ de la rando ou face au spot de surf de `07h00` du matin !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Accès H2 (Aucune barre) · Pente 1,5° · Calme (Route >1,2 km) · Nuit +6°C`
    - `LiveEyePreview` : `Niveau à Bulle 4 Roues (AV-G +3cm) + Soleil Panneaux demain dès 08h15`
    - `GearOfTheDayPill` : `Gabarit affiché : 2,68m × 5,99m · Borne Eau + Vidange gratuite à 4 km`
    - `SessionPrimaryKpis` : `Niveau 0,1° OK · Gain Solaire prévu +480 Wh · Départ Rando à 50 m`
    - `SafetyRedFlagBanner` : `Alerte Gel +1°C cette nuit : Allumer chauffage doux (Protection FrostControl)`
    - `CommunitySpotPulse` : `2 vans présents · Propre (zéro trace) · Robinet mairie hors-gel actif`
    - `ShareTrophyCard` : `Roadtrip Van · 12 nuits (10 à 0 €) · 1 420 km sans péage · 8 randos/sessions`

---

### `overlanding_4x4` — Raid 4×4, Pistes Tout-Terrain & Overlanding Autonome

1. **Culture, Codes & Jargon d'Initié** :
   - **Esprit (*Casa-Trotter*, pistes alpines *Route des Grandes Alpes Offroad / Parpaillon / Assietta / Sommeiller*, Maroc, Islande pistes **`F-Roads`**, Namibie, Outback)** : Voyage d'exploration au long cours sur pistes non goudronnées légales en véhicule 4×4 aménagé (cellule pick-up, tente de toit, Defender/Hilux/Land Cruiser).
   - **Jargon authentique** : *Boîte courte (`4L — Low Range`) + Blocage de différentiel central/arrière*, *Dégonflage des pneus (`Air down` : `1,8 bar` piste rocailleuse pour ne pas crever les flancs `AT/MT`, **`0,8 à 1,2 bar` dans le sable/erg** pour tripler l'empreinte chenille + **compresseur 12V obligatoire** pour regonfler avant le goudron !)*, *Croisement de ponts*, *Passage de gué (`hauteur d'admission d'air / Snorkel` + sonder à pied le fond et le courant avant d'engager le capot !)*, *Plaques `Maxtrax` + Sangle cinétique (`Kinetic rope`) + Manilles souples Dyneema (jamais de boule d'attelage pour tracter un 4×4 planté : une boule arrachée traverse le pare-brise comme un boulet de canon mortel !)*, *Panneau **B0** (cercle rouge fond blanc = piste strictement interdite à tout véhicule à moteur !)* !
   - **Faux-pas d'amateur ILLÉGAL à bannir absolument** : Router un 4×4 sur un chemin forestier fermé à la circulation publique (en France, **Article L362-1 du Code de l'Environnement / Loi Lalonde** : hors voies ouvertes à la circulation publique carrossables, le hors-piste motorisé est un délit lourdement puni de `1 500 €` d'amende + immobilisation du véhicule ; en Espagne *Ley de Montes* ; en Islande **le hors-piste sur mousse volcanique détruit le sol pour 100 ans et coûte `> 3 000 €` d'amende immédiate** !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/overlanding`)** : **Gaia GPS** (racheté par Outside : prix triplé à `~60–90 €/an` + connexion cloud forcée qui a bloqué des expéditeurs hors réseau au milieu du désert !), **Wikiloc** (traces publiques incluant parfois de vieilles pistes désormais interdites par un arrêté B0 !), **onX Offroad** (`US uniquement`, payant).
   - **Killer Feature LKDV `0 €` (« Gaia GPS Gratuit 100 % Offline Garanti Sans Verrou Réseau + Filtre Légalité Pistes »)** :
     1. **Ouverture instantanée 100 % hors-ligne même après 30 jours sans aucune connexion Internet** (zéro check d'abonnement serveur en plein Sahara ou Hautes Terres d'Islande !).
     2. **Vérificateur de Légalité Motorisée OSM (`motor_vehicle=yes|unclassified` vs `motor_vehicle=no|forestry|agricultural`)** + statut d'ouverture saisonnière des pistes mythiques (*F-Roads Vegagerðin Islande*, jours sans moteurs *Assietta* Italie !).
     3. **Calculateur d'Autonomie Carburant Piste (`Consommation sable/courte = ×1,8 à ×2,5` vs route !)** jusqu'à la prochaine vraie station-service !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Piste & Gués (`1 à 5★`)** : En Islande (`F208 / F88 Askja / Þórsmörk F249 Krossá`) ou dans les oueds marocains, **le débit glaciaire double à `16h00` par fonte d'après-midi ou orage amont** ! Règle d'or LKDV : **traverser les gués glaciaires à l'aube (`06h–09h` niveau au plus bas !)** et vérifier `river_discharge` Open-Meteo Flood / Vegagerðin !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Noyade moteur (*Hydrolock*) et retournement du 4×4 emporté dans un gué glaciaire** (`60 cm` d'eau courante à `2,5 m/s` soulève et déplace un 4×4 de `2,5 tonnes` !), **dévers latéral excessif (`Rollover > 25–30°` avec tente de toit lourde perchée à `2,20 m` qui remonte dangereusement le centre de gravité !)**, **panne mécanique solitaire dans l'erg sans eau (`réserve vitale 5 L / pers / jour + 20 L tampon`)**, et **ancrage de treuil/sangle sur boule d'attelage** (interdit mortel !). Secours : Balise satellite Iridium / SOS Apple Satellite + `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` sur bras rigide tableau de bord (`offlineTilePreloadRadiusKm: 100`, clinomètre temps réel **Roulis latéral Roll° & Tangage Pitch°** affiché dans un coin de la carte 3D !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Rayon Carburant corrigé piste vs Prochaine Station (km)` · `Inclinomètre Roulis / Tangage (°)` · `Trace Offline + Waypoints Bivouac/Gués`.
   - **Métriques expertes post-session** : `% Piste vs Goudron`, altitude max franchie (ex. Col du Sommeiller `3 009 m`), journal mécanique d'expédition.
   - **Métriques INTERDITES** : Recalcul automatique qui quitte la piste GPX pour ramener sur l'autoroute à `80 km` de là !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `highway=track|unclassified` `` **UNIQUEMENT SI** `` `motor_vehicle!=no` `` et `` `access!=private|forestry|agricultural` ``, `` `tracktype=grade2|grade3|grade4|grade5` ``, `` `smoothness=bad|very_bad|horrible` `` (indique qu'une garde au sol 4×4 + pneus AT est obligatoire !), `` `waterway=ford` `` (`depth=*`), `` `amenity=fuel|drinking_water` ``, `` `mountain_pass=yes` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement Raid (`LKDV_GEAR_TAXONOMY`)** : Pneus **All-Terrain (`BFGoodrich KO2/KO3` flancs renforcés)** + vraie roue de secours identique + **kit mèches poids lourd + compresseur `>= 150 L/min` + dégonfleur manomètre précis**, pelle métal, plaques *Maxtrax*, sangle cinétique + **2 manilles souples UHMWPE**, jerricans homologués + entonnoir filtre séparateur eau/gasoil (pour le gasoil de bidon isolé !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Piste ouverte & légale (Pas de B0)* · *⚠️ Éboulement / Névé bloque le col* · *⚠️ Gué profond (>60cm / courant fort)* · *Piste ravinée (4L + garde au sol haute requise)*.
   - **Règles Compas Overlanding** : Calculer les étapes en **heures de piste (`15 à 25 km/h` de moyenne sur piste cassante = `80 à 140 km/jour` max !)** et jamais en vitesse routière !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Piste Légale Ouverte · Névés fondus · Gué Krossá bas à 07h30 (45 cm)`
    - `LiveEyePreview` : `Carte Satellite/Topo Offline + Clinomètre Roll/Pitch + Stations Carburant`
    - `GearOfTheDayPill` : `Dégonfler à 1,7 bar (Rocaille) · Compresseur + Manilles souples · +20L Eau`
    - `SessionPrimaryKpis` : `Prochaine Station (164 km) · Roulis 8° (Sûr) · Reste Piste 52 km (~2h45)`
    - `SafetyRedFlagBanner` : `ZÉRO HORS-PISTE (Loi Lalonde / Mousse Islande) · Sonder le gué à pied en 4L`
    - `CommunitySpotPulse` : `Hier : Tunnel/Col franchissable sans neige · Attention marche rocheuse km 18`
    - `ShareTrophyCard` : `Traversée Piste Alpine · 118 km (78% Offroad légal) · Sommet 2 802 m`

---

### `moto_trail_adv` — Moto Trail / Adventure (`TET`) & Roadtrip Moto Sinueux

1. **Culture, Codes & Jargon d'Initié** :
   - **2 plaisirs cousins** :
     1. **Moto Trail / Adventure Offroad (*Trans Euro Trail — TET* : `80 000 km` de traces légales en Europe !)** : différence vitale entre un **Gros Trail bicylindre (`210–260 kg` : BMW GS 1250/1300, Africa Twin, Ténéré 700)** et un **Trail Léger / Enduro homologué (`110–145 kg` : CRF 300L, KTM 690 / EXC)** !
     2. **Roadtrip Moto Route Sinueuse** : chercher le maximum de virolos (*virages en épingle, gorges, cols*) et `0 %` d'autoroute carrée qui use le pneu au centre !
   - **Jargon authentique** : *Conduite debout sur les repose-pieds crantés*, *Pneus `50/50` ou `80/20` tétines*, *Relever une moto de `240 kg` dans la boue (impossible seul au 4e relevage dans une pente grasse !)*, *Autonomie réservoir (`180 à 350 km` : l'angoisse de la panne sèche le dimanche soir en Lozère !)*, *Gravillons de ressuage bitume noir brillant en été / bandes blanches mouillées / gasoil dans les ronds-points* !
   - **Faux-pas d'amateur DÉTESTÉ sur `r/DualSport` & TET** :
     1. **Le recalcul automatique stupide façon OsmAnd/Google Maps** qui détruit toute la trace GPX officielle du TET pour te renvoyer sur la route nationale dès que tu fais un détour de `50 m` pour faire le plein !
     2. Envoyer un pilote solo en **Gros Trail de `250 kg` pneus mixtes sous la pluie dans un pierrier boueux pensé pour une Enduro de `115 kg`** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Calimoto** (`~60–70 €/an` rien que pour débloquer les cartes hors d'un seul département pour les routes sinueuses !), **OsmAnd** (usine à gaz d'options où les motards s'arrachent les cheveux pour afficher une trace GPX sans recalcul destructeur), **DMD2** (Android payant).
   - **Killer Feature LKDV `0 €` (« Calimoto + Lecteur GPX TET Pur Sans Recalcul Destructeur, 100 % Gratuit »)** :
     1. **Algorithme Gratuit « Score de Sinuosité Moto (`Tortuosité` $\tau = L_{\text{réelle}} / L_{\text{vol\_oiseau}} + \sum |\Delta\theta|/\text{km}$) »** pour générer des boucles 100 % virolos ailleurs que sur les nationales droites !
     2. **Mode Suivi de Trace TET « Fil d'Ariane Pur »** : affiche la trace GPX en trait ultra-lisible + flèche de retour au tracé **SANS jamais écraser ni recalculer la trace** + utilisable avec **gants moto** !
     3. **Filtre Pluie + Poids Moto (« Big Bike `> 200 kg` Safe » vs « Light Enduro Only »)** croisant `tracktype/mtb:scale` et l'humidité du sol `soil_moisture_0_to_7cm` !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Alerte Adhérence Moto (`1 à 5★`)** :
     - Sur piste TET argileuse/calcaire : sec = `5★ Big Bike OK` ; après `15 mm` de pluie (`soil_moisture > 0,38`) = **2★ Savonnette pour >200 kg sans pneus tétines extrêmes (risque de blocage au fond d'une combe impossible à remonter seul !)**.
     - Sur route : **Première pluie fine après 15 jours secs = verglas d'hydrocarbures moussants** dans les ronds-points et épingles ! + Radar pluie 15 min visière.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Jambe coincée / fracturée sous la moto de `230 kg` en solo hors réseau** : **Bottes hautes rigides articulées Enduro/Adventure (norme EN 13634 niveau 2) obligatoires** en offroad (les demi-bottes souples route plient net sous les repose-pieds métal !) + sacoches souples (*Soft luggage* type Mosko/Enduristan) plutôt que valises aluminium rigides qui cassent le tibia en posant le pied en ornière !
   - **Code de conduite sacré du TET** : ralentir à **`15 km/h` moteur bas régime et couper/saluer devant tout randonneur, cheval ou troupeau** (le bruit des pots déchicanés fait fermer définitivement les pistes à tout le monde !). Secours : détection de crash haute décélération + `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` en orientation portrait/paysage haute tour rallye avec **amortisseur de vibrations obligatoire** (les monocylindres/bicylindres détruisent l'autofocus iPhone en 1h sans module * Anti-Vibration*), **mode Verrouillage Pluie Écran (évite que les gouttes d'eau sur l'écran ne cliquent partout !)** et boutons latéraux `Zoom + / -` géants cliquables avec de gros gants cuir !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Trace GPX / Virages serrés devant` · `Distance Prochaine Station Essence 24/24 (km)` · `ETA avant Nuit`.
   - **Métriques expertes post-session** : Score de Sinuosité du roadtrip (`virages / 100 km`), `% Piste vs Route`, carnet d'entretien chaîne/pneus moto.
   - **Métriques INTERDITES** : Toute confusion avec du vélo ou de la course dans les classements sportifs !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : Calcul géométrique de courbure sur `` `highway=secondary|tertiary|unclassified` `` (`surface=asphalt`), pistes légales `` `highway=track` `` (`motor_vehicle!=no`), `` `amenity=fuel` `` (`payment:cards=yes`, `opening_hours=24/7` — vital pour les réservoirs de `12 L` !), `` `mountain_pass=yes` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Motard Trail (`LKDV_GEAR_TAXONOMY`)** : Casque homologué **ECE 22.06**, gilet Airbag moto électronique/filaire, bottes rigides TT, **chambres à air renforcées `4 mm` + démonte-pneus ou mèches Tubeless + mini-compresseur**, sangle de traction avant/arrière (pour sortir la roue avant d'un bourbier à deux !), graissage chaîne toutes les `500 km` (ou après chaque journée pluie/poussière).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Passe en Gros Trail (>200 kg) au sec !* · *⚠️ Trop engagé / Bourbier (Enduro légère ou duo uniquement)* · *⚠️ Gravillons frais en virage !* · *Nouveau panneau B0 (Contournement route requis)*.
   - **Règles Compas Moto** : Route sinueuse `220–350 km/j`, TET mixte `140–220 km/j`, ravitaillement essence garanti tous les `160 km` max !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Sec : Compatible Gros Trail >200kg · Score Virolos 94/100 · Cols ouverts`
    - `LiveEyePreview` : `Trace TET Pure (Zéro recalcul forcé) + Essence 24/7 tous les 95 km`
    - `GearOfTheDayPill` : `Bottes rigides TT + Sacoches souples + Support Anti-Vibration + Kit mèche`
    - `SessionPrimaryKpis` : `Trace & Épingles · Essence à 42 km · Mode Écran Pluie/Gants actif`
    - `SafetyRedFlagBanner` : `Ralentir 15 km/h croisement chevaux/randonneurs · Gravillons signalés D996`
    - `CommunitySpotPulse` : `Section Cévennes sèche, passe nickel en T7 · Station village CB 24/24 OK`
    - `ShareTrophyCard` : `Étape Moto Adventure · 215 km (54% Piste légale · 380 virages) · 3 Cols`

---

### `roadtrip_scenic` — Roadtrip Panoramique, Routes Mythiques, VE & Trains de Légende

1. **Culture, Codes & Jargon d'Initié** :
   - **L'aventure accessible à tous les âges et tous les voyageurs** : *Route des Grandes Alpes, Ring Road Islande N°1, Lofoten E10, Cabot Trail, Icefields Parkway, NC500 Écosse, Route Napoléon*, et **Grands Trains Panoramiques sans voiture (*Bernina Express, Glacier Express, Flåmsbana,Ligne des Hirondelles / Train Jaune Cerdagne*)** !
   - **Jargon authentique** : *Belvédère / Pull-out photo sécurisé*, *Heure dorée au col*, *Ouverture hivernale des cols*, *Planification recharge Véhicule Électrique (`VE` : bornes rapides `DC CCS >= 150 kW` + **régénération gratuite de `+8 à +15 %` de batterie dans la descente d'un grand col alpin** — attention à ne jamais charger à `100 %` tout en haut d'un col sinon plus de frein régénératif et surchauffe des disques de frein !)*, *pépites locales (`Discovery` : cascades à 10 min à pied, sources chaudes, fromageries d'alpage)*.
   - **Faux-pas d'amateur à bannir** : Utiliser un routage « Le plus rapide » qui envoie le voyageur dans le **Tunnel du Fréjus ou l'autoroute A43** au lieu de lui faire franchir le **Col de l'Iseran (`2 764 m`) et le Galibier** ouverts sous le soleil !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Roadtrippers** (devenu payant `~35–60 $/an` au-delà de 3 étapes et centré USA !), **Waze / Google Maps** (obsédés par gagner 4 minutes via une rocade industrielle moche, incapables de composer une journée « Beauté + Micro-balades + Baignade + Producteur local »), **ABRP** (excellent pour VE mais zéro dimension touristique/nature).
   - **Killer Feature LKDV `0 €` (« Roadtrippers Illimité Gratuit × Micro-Aventures LKDV »)** : **Compas Roadtrip Scénique `1 → 365 jours`** reliant les plus belles routes panoramiques ouvertes aux **pépites `Discovery` à `< 20 min` à pied de la route** (cascades, belvédères, sources chaudes, villages classés), avec **gestion native Train Panoramique (`transitousClient.ts`)** ou **budget carburant/péages/recharge VE** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Statut Cols & Météo Scénique (`1 à 5★`)** : Rien n'est plus frustrant que de monter `1h30` en lacets jusqu'au Stelvio ou à Trollstigen pour voir un mur de brouillard gris à `10 mètres` (`cloud_cover` à l'altitude du col !) — LKDV affiche en direct **les Webcams des Cols + la fenêtre d'éclaircie** pour inverser l'ordre des visites si besoin ! En Islande l'hiver : vent `> 20–25 m/s` sur la Route 1 sous le Vatnajökull = risque d'arrachement des portières de voiture de location (non couvert par les assurances islandaises : alerte célèbre locale *Hold your doors facing the wind* !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Surchauffe et perte totale des freins (*Brake fade*) en descendant un col de `1 500 m D-` pied sur la pédale de frein en boîte auto `D`** → rappeler l'usage du **frein moteur (mode manuel `L / B / palettes 2e-3e`)** !
   - **Stationnement sauvage dangereux au milieu d'un virage sans visibilité pour prendre une photo** (utiliser uniquement les belvédères `tourism=viewpoint` / `highway=rest_area`).
   - **Équipements hivernaux obligatoires (Loi Montagne pneus `3PMSF` ou chaînes)** sur routes de montagne du `1er nov au 31 mars`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` (le téléphone sert de copilote d'étapes et de **Carnet de Voyage automatique** regroupant sur la carte Globe Monde tous les arrêts photos, micro-marches et nuits du périple, sans drainer la batterie puisqu'il charge dans l'habitacle ou le train !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Prochain Arrêt Pépite (ex. Cascade secrète à 18 min + 10 min à pied)` · `Temps de conduite raisonnable du jour (idéal <= 3h30 !)` · `Budget & Météo Étape`.
   - **Métriques expertes post-session** : **Carnet Narratif & Carte Animée 3D** du roadtrip/rail-trip, cols mythiques franchis, pays/régions découverts, bilan carbone (bonus Train panoramique !).
   - **Métriques INTERDITES** : Faire croire que `400 km` de voiture comptent dans l'indice de forme physique `CTL` de l'utilisateur !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `scenic=yes` ``, `` `tourism=viewpoint|attraction|waterfall` ``, `` `mountain_pass=yes` ``, `` `railway=rail|narrow_gauge` `` (`scenic=yes`), `` `amenity=charging_station` `` (`socket:type2_combo=*`, puissance `kW`), webcams routières institutionnelles (`Vegvesen / Digitraffic / Caltrans / Windy`).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Sac de Jour « Prêt dans le Coffre » (`LKDV_GEAR_TAXONOMY`)** : Toujours garder accessible en haut du coffre un petit sac `15 L` avec coupe-vent, gourdes, bonnes chaussures et maillot/serviette microfibre (pour ne jamais rater une cascade ou une source chaude imprévue !), plus gilet jaune/triangle, câble `Type 2` VE ou chaînes hiver.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Col ouvert & vue grandiose dégagée !* · *Col dans le brouillard épais* · *Parking belvédère complet dès 10h (venir à 8h)* · *Borne recharge rapide libre*.
   - **Règles Compas Roadtrip** : Règle d'or anti-épuisement : **plafonner le temps de volant pur à `2h30–3h30/jour` max** pour passer `70 %` de la journée dehors à vivre les étapes plutôt qu'enfermé derrière un pare-brise !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Route des Crêtes dégagée · 4 Pépites sur 135 km (2h40 de route)`
    - `LiveEyePreview` : `Webcams des 2 Cols en direct + Cascade à 8 min à pied du parking km 42`
    - `GearOfTheDayPill` : `Sac d'appoint Coffre (Coupe-vent + Maillot source + Eau) · VE : ne charger qu'à 85% avant descente !`
    - `SessionPrimaryKpis` : `Prochain Arrêt : Belvédère (14 km) · Reste étape : 1h50 · Budget jour OK`
    - `SafetyRedFlagBanner` : `Descente longue 14 km @ 8% : utiliser le frein moteur (Mode B / 2e)`
    - `CommunitySpotPulse` : `Vue Mont-Blanc limpide au col · Fromagerie d'alpage ouverte km 51`
    - `ShareTrophyCard` : `Roadtrip Panoramique · 6 jours · 780 km de petites routes · 14 Pépites vécues`
