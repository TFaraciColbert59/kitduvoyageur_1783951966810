# Escouade 05 — Eau Calme, Eau Vive, Voile & Monde Sous-Marin (`05-water-paddle-sail-underwater.md`)

> **Couverture** : 13 activités canoniques (`kayak_sea_lake`, `kayak_whitewater`, `packraft`, `canoe_bivouac`, `stand_up_paddle`, `rowing_outdoor`, `indoor_rowing`, `sailing`, `swim_pool`, `swim_open_water`, `ice_cold_swimming`, `scuba_diving`, `freediving_snorkeling_spear`).
> **Sources d'infiltration croisées** : Forums *Hisse Et Oh*, *EauxVives.org*, `r/Kayaking`, `r/packrafting`, `r/Rowing`, `r/Swimming`, `r/OpenWaterSwimming`, `r/scuba`, `r/freediving`, algorithme de décompression Bühlmann `ZHL-16C + Gradient Factors`, logiciel open-source *Subsurface* (Linus Torvalds), règles International Ice Swimming Association (IISA), Division 240 maritime française, avis 1★–3★ Navily / Savvy Navvy / RiverApp / SwimSmooth / Garmin Dive.

---

### `kayak_sea_lake` — Kayak de Mer & Grands Lacs

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Randonnée côtière journée, expédition mer/archipels en autonomie dans les caissons étanches (`Bretagne, Lofoten, Sardaigne, Johnstone Strait`), *Surfski* hauturier downwind, grands lacs alpins.
   - **Jargon authentique** : *Jupe néoprène (`spraydeck`) + Hiloire*, *Esquimautage (`roll`)* vs *rembarquement *paddle float* (flotteur de pagaie)*, *ligne de vie périphérique*, *dérive rétractable (`skeg`) vs gouvernail*, *règle des douzièmes* (courant de marée maximal aux heures `3` et `4` !), *vent contre courant = mer cassante (clapot pyramidal dangereux dans les raz : Raz de Sein, Golfe du Morbihan !)*, *Division 240 (`< 2 milles` d'un abri vs `2 à 6 milles`)*, *alignement / bac (ferry glide)* face au courant traversier.
   - **Faux-pas d'amateur à bannir** : Calculer un temps de traversée entre une île et le continent à `3,5 nœuds` constants sans intégrer le **vecteur courant de marée** (un courant de `4 nœuds` au Goulet de Brest ou à Quiberon fait littéralement **reculer** un kayakiste !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Navionics Boating** (`~50 €/an`), **Savvy Navvy** (`~80 €/an`, orienté voiliers à quille et non kayaks rasant les cailloux avec `15 cm` de tirant d'eau !).
   - **Killer Feature LKDV `0 €`** : **Planificateur de Renverse & Dérive Kayak** croisant la **Règle des Douzièmes locale + Vent contre Courant** (alerte rouge immédiate sur les passes où le vent s'oppose au jusant/flot !) + carte de toutes les **cales et plages d'atterrissage d'abri tous les `2 milles` réglementaires** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Kayak Mer (`1 à 5★`)** : Vent `< 12 nds` (`Force 3 Beaufort` max débutant, `Force 4–5` pagayeur mer confirmé), détection du piège **Vent opposé au Courant ($\Delta\theta \in [135°, 225°]$ avec courant `> 1,5 nds` : double la cambrure des vagues !)**, visibilité brouillard de mer (`visibility > 2 000 m`), et température d'eau (`choc froid < 15 °C`).
   - **Sources `0 €`** : Open-Meteo Marine (`wave_height`, `wave_period`, `ocean_current_velocity`, `sea_surface_temperature`), moteur harmonique marées local, bouées CANDHIS/NOAA, webcams ports/phares.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Choc thermique (*Cold Water Shock* : réflexe inspiratoire involontaire sous l'eau dans la 1re minute sous `15 °C` !)** → on s'habille **toujours pour la température de l'EAU, jamais pour celle de l'AIR** (par `22 °C` d'air en avril mais `11 °C` d'eau en Manche, un chavirage sans néoprène/combinaison sèche tue en `20 minutes` !).
   - **Interdiction légale de naviguer de nuit en kayak non immatriculé `> 2 milles`** et respect absolu d'une distance de **`> 100 m` des colonies d'oiseaux marins et reposoirs de phoques** (chavirage de panique des phoques sur leurs petits). Secours : **`196` CROSS** + VHF portable étanche `ASN Canal 16` !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` dans une pochette étanche `IPX8` clipsée sur les élastiques du pont avant (jamais libre !), tactile utilisable mouillé ou lecture passive grand contraste + montre poignet.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse fond SOG (Nœuds & km/h)` · `Cap suivi COG vs Dérive latérale (°)` · `Heure de Renverse de Marée (PM/BM)`.
   - **Métriques expertes post-session** : Distance en **Milles Nautiques (`NM`) et `km`**, cadence de coups de pagaie (`spm`), gain/perte net lié au courant sur la sortie.
   - **Métriques INTERDITES** : `D+ / D-` sur la mer !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OpenSeaMap & OSM exacts** : `` `seamark:type=beacon_cardinal|beacon_lateral|buoy_lateral|light_major|rock|wreck|Restricted_area` ``, `` `leisure=slipway` ``, `` `natural=beach|coastline|bay|strait` ``, `` `man_made=lighthouse` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist Division 240 Kayak (`LKDV_GEAR_TAXONOMY`)** : Kayak ponté `>= 4,0 m` homologué (ou SOT autovideur par paire), Gilet d'aide à la flottabilité `50–70 N` porté en permanence (`epiControlMandatory: true`), bout de remorquage *towline* à largage rapide, pompe d'assèchement + écope, pagaie de secours démontable sur le pont avant, moyen lumineux étanche / feux à main, VHF étanche.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Cale accessible à marée basse* · *Clapot cassant dans la passe* · *Phoques présents (garder 100m !)* · *Bivouac côtier abrité*.
   - **Règles Compas** : Caler impérativement l'heure de départ quotidienne sur le **sens favorable du courant de marée** (`+2 nds` gratuits à l'aller, renverse au pique-nique sur l'île, `+2 nds` gratuits au retour !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Mer belle (0,4m) · Vent 8 nds · Flot favorable +1,8 nds jusqu'à 13h40`
    - `LiveEyePreview` : `Carte Balisage OpenSeaMap + Courbe Renverse Marée + Webcam Port`
    - `GearOfTheDayPill` : `Eau 12°C → Long John Néoprène + Coupe-vent étanche · Gilet + VHF Ch.16`
    - `SessionPrimaryKpis` : `Vitesse SOG (3,8 nds) · Renverse dans 02h15 · Abri le plus proche (0,9 NM)`
    - `SafetyRedFlagBanner` : `Attention 15h30 : Jusant contre vent d'Ouest dans la passe (rentrer avant)`
    - `CommunitySpotPulse` : `Cale dégagée d'algues · Plan d'eau lisse · Colonie sternes îlot Nord`
    - `ShareTrophyCard` : `Traversée Archipel · 14,2 NM (26,3 km) · Vmoy 3,9 nds · 0 chavirage`

---

### `kayak_whitewater` — Kayak d'Eau Vive & Rafting (Classes I à VI)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Creeking / Haute rivière* (gorges engagées, seuils/chutes, bateau *Creek* gros volume `300–360 L`), *River Running* (*Half-slice*), *Freestyle / Playboating* (vague/rouleau statique), *Slalom*, **Rafting / Hot-dog**.
   - **Échelle Internationale des Rivières** : **Classe I** (eau mouvante facile) → **Classe II** (veines franches, petits trains de vagues) → **Classe III** (rapides manœuvriers, rouleaux évitables) → **Classe IV** (rapides puissants, reconnaissance obligatoire, passage précis) → **Classe V** (extrême, rappels mortels, engagement total) → **Classe VI** (limite de la navigabilité humaine) + lettre **`X` ou `(5)`** pour un infranchissable (*portage obligatoire*) !
   - **Jargon authentique** : *Embarquement (`Put-in`) & Débarquement (`Take-out`)*, *navette voiture*, *contre-courant (`eddy`) & reprise de contre*, *stop tête*, *bac*, *gîte aval (toujours gîter SON BATEAU VERS LE ROCHER/COURANT pour ne pas se faire retourner par la carre amont !)*, *rappel / drossage / siphon / cravate / arbre en travers (`strainer` = danger mortel n°1 !)*, *corde de sécurité (`throwbag`)*, *nage en position sécurité pieds devant en surface (jamais poser les pieds au fond sous le courant : coincement de cheville mortel `foot entrapment` !)* !
   - **Faux-pas d'amateur à bannir absolument** : Indiquer qu'une rivière est « Classe III » sans lier **le niveau d'eau temps réel en $\text{m}^3/\text{s}$ ou cm à l'échelle** ! Une gorge Classe III à `12 m³/s` devient un gratte-cailloux impraticable à `3 m³/s` et un **piège mortel Classe V+ en crue à `60 m³/s`** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **RiverApp** (référence eau vive, mais **calibres Mini/Optimum/Maxi et prévisions de débit verrouillés derrière l'abonnement RiverApp Pro** !), *EauxVives.org* (base précieuse mais vieillissante sur mobile).
   - **Killer Feature LKDV `0 €`** : **Jauge Temps Réel Gratuite « Bas / Moyen / Haut / Crue »** branchée sur **Hub'Eau Vigicrues (FR), OFEV (CH), USGS (US) et Open-Meteo Flood GloFAS (Monde)**, couplée au **planificateur double-trace de Navette (Route voiture/vélo A↔B + Descente rivière A→B)** et aux alertes **Arbres en travers (`strainers`)** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Calibrage Hydrologique du Tronçon (`Sec / Gratte-cailloux / Optimal 5★ / Gros Volume / Crue Interdite`)** :
     Compare le débit temps réel $Q(t)$ ($\text{m}^3/\text{s}$) de la station hydrométrique de référence aux seuils $[Q_{\text{min}}, Q_{\text{opt}}, Q_{\text{max}}]$ du parcours ET vérifie la **dérivée horaire $\Delta Q / \Delta t$** (si l'orage ou la fonte des neiges en amont fait grimper l'échelle de `+20 cm/h`, alerte crue en cours !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Seuils artificiels / Barrages à rappel noyé (*Low-head dams / Weirs* : « The Drowning Machine »)** : un petit barrage bétonné lisse de `1 m` de haut crée un rouleau hydraulique recirculant parfait dont même un champion olympique ne sort pas vivant → **portage systématique signalé en rouge sur tout `waterway=weir|dam`** !
   - **Arbres couchés en travers (`Strainers`)** : l'eau traverse les branches et plaque le kayakiste comme une passoire.
   - **Coincement de pied (`Foot entrapment`)** : interdiction absolue de se mettre debout dans un courant arrivant au-dessus du genou ! Secours : `112` + groupe minimum de **3 bateaux** (règle d'or sécurité eau vive).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `POCKET_VOICE_LOCKSCREEN` scellé en pochette étanche **DANS la poche pectorale du gilet de sauvetage** (règle vitale : **ne jamais laisser son téléphone uniquement dans le bateau** ! Si tu nages et que ton kayak part sans toi dans les gorges du Verdon ou de l'Ardèche, ton seul moyen d'appeler les secours doit être **sur ton corps** !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Débit station au départ (ex. 18,4 m³/s — Niveau Moyen)` · `Distance avant le prochain Rapide clé / Barrage à porter` · `Reste jusqu'au Débarquement (Take-out)`.
   - **Métriques expertes post-session** : Pente moyenne de la rivière en **`m/km` (`‰`)** (ex. `15 m/km` = torrent soutenu !), classe internationale cotée avec le débit exact archivé automatiquement dans le Carnet !
   - **Métriques INTERDITES** : Compter le trajet retour en voiture de la navette dans la descente kayak (`auto_crop_vehicle` indispensable !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags Whitewater OSM exacts** : `` `waterway=river|stream` ``, `` `whitewater:section_grade=1..6` ``, `` `whitewater=put_in|egress|rapid|hazard|portage_way` ``, `` `whitewater:rapid_grade=*` ``, **détection rouge automatique** de `` `waterway=weir|dam` `` !

8. **Matériel, Quiver & Usure Intelligente** :
   - **EPI Eau Vive (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** : Casque eau vive certifié **CE EN 1385** (jamais un casque vélo trop aéré sur les tempes/nuque !), gilet haute flottabilité `70 N` à **sangle pectorale de largage rapide (harnais de remorquage *quick-release*)** + couteau coupe-sangle accessible d'une main + **corde à lancer `15–20 m` flottante** + chaussons néoprène à semelle adhérente (pour les portages sur rochers glissants).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Crucial en eau vive !)** : *⚠️ ARBRE EN TRAVERS (indiquer rive G/D !)* · *Niveau d'eau idéal* · *Portage barrage dégagé* · *Lâcher d'eau en cours*.
   - **Règles Compas** : Saisonnalité hydrologique stricte (Cévennes/Corse = pluies automne/printemps ; Alpes = fonte mai–juillet ; rivières sur lâcher EDF = créneaux précis).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Niveau Moyen Optimal · 22,5 m³/s (Stable) · Classe III-IV (12‰)`
    - `LiveEyePreview` : `Courbe Vigicrues/Hub'Eau 72h + Carte Put-in / Rapides / Barrages`
    - `GearOfTheDayPill` : `Casque EN1385 + Gilet Harnais + Couteau + Corde 20m + Combi sèche`
    - `SessionPrimaryKpis` : `Reste Take-out (6,4 km) · Seuil à porter à 850m · Pente moy 11 m/km`
    - `SafetyRedFlagBanner` : `ALERTE ARBRE signalé km 4,1 (Passer rive droite) · Seuil béton km 7,0`
    - `CommunitySpotPulse` : `Échelle visuelle pont : 115 cm · Eau claire · Navette vélo 25 min`
    - `ShareTrophyCard` : `Haute-Rivière Cl. IV · 11,2 km (-134 m / 12‰) @ 22,5 m³/s`

---

### `packraft` — Packraft (Aventure Hybride Marche Montagne + Descente Rivière)

1. **Culture, Codes & Jargon d'Initié** :
   - **L'art ultime de la liberté amphibie (`r/packrafting`)** : Un kayak gonflable ultra-robuste en **TPU `210D/420D` pesant seulement `1,8 à 3,5 kg`** (type Alpacka Raft / MRS / Kokopelli) roulé dans le sac à dos avec une pagaie démontable en `4 brins` : on remonte une vallée sauvage ou un col à pied sur `20 km`, on gonfle le bateau en `4 minutes` au lac glaciaire, et on redescend `35 km` par la rivière sans jamais avoir besoin de 2 voitures de navette !
   - **Jargon authentique** : *Bikerafting* (vélo démonté sanglé sur l'étrave du packraft !), *zip étanche Tizip / TiZip MasterSeal* (permet de ranger tout son bivouac et son sac à dos **À L'INTÉRIEUR des boudins gonflés** du bateau pour abaisser le centre de gravité !), *sac de gonflage (`inflation bag`)*, *transition Terre ↔ Eau*.
   - **Faux-pas d'amateur à bannir** : Obliger le pratiquant à couper son activité randonnée et en recréer une deuxième en kayak ! Toute la beauté d'une boucle Packraft est **l'itinéraire multimodal continu Sentier + Rivière** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Vide total sur le marché mondial** : Aucun planificateur grand public (ni Komoot, ni AllTrails, ni Strava, ni RiverApp) ne permet de tracer **une boucle fermée unique dont la moitié aller emprunte les sentiers pédestres (`highway=path`) et la moitié retour descend le cours d'eau (`waterway=river`)** !
   - **Killer Feature LKDV `0 €` (Exclusivité mondiale !)** : **Routage Hybride Amphibie « Sentier + Rivière » dans Compas & Explorer** permettant de poser un point de transition `Gonflage (Put-in)` et un point `Dégonflage (Take-out)` pour boucler des aventures sans voiture !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Double validation Terre + Eau (`1 à 5★`)** : Vérifie simultanément la météo montagne du col d'approche ET le débit navigable (`river_discharge` Hub'Eau / GloFAS) de la rivière de retour + vent de face sur les lacs traversés (un packraft très léger sans quille a beaucoup de fardage au vent !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Contraction thermique de l'air des boudins (`Loi des gaz parfaits $PV = nRT$`)** : on gonfle au soleil à `25 °C` avec son souffle chaud, on pose le packraft sur une rivière de fonte glaciaire à **`4 °C`** → la pression chute de **`15 %` en 3 minutes**, rendant le bateau mou et pliable dans le premier rapide ! **Règle d'initié obligatoire : regonfler à bloc après `3 minutes` sur l'eau froide !**
   - **Sable ou sapin dans le zip étanche Tizip** = noyade du bateau et du duvet stocké dans les boudins !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` + `POCKET_VOICE_LOCKSCREEN` avec bouton **`Transition Terre ↔ Eau` en 1 tap** (change automatiquement les KPIs de `min/km & D+` en `km/h eau & rapides` sans couper la session !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Segment actif (Marche vs Navigation)` · `Distance & Temps restant vers Transition / Bivouac` · `Débit rivière aval`.
   - **Métriques expertes post-session** : Décomposition bi-modale sur la carte (Tracé **Vert forêt = Marche avec bateau sur le dos** ; Tracé **Bleu torrent = Descente pagayée**), gain de temps par rapport au retour à pied.
   - **Métriques INTERDITES** : Signaler la section rivière à `14 km/h` comme une « triche course à pied ».

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Graphe combiné** : Connexion topologique entre `` `highway=path|track` `` et `` `waterway=river` `` aux points d'accès berges doux (pente DEM berge `< 25°`, hors gorges verticales infranchissables `` `natural=cliff` `` !), `` `whitewater:section_grade=1..3` ``, `` `waterway=weir|dam` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Packraft (`LKDV_GEAR_TAXONOMY`)** : Packraft TPU (`packraft_ultraleger` à ajouter au Chantier 2), pagaie carbone `4 brins`, gilet gonflable/mousse ultraléger certifié, **graisse silicone dédiée au zip Tizip** (rappel avant chaque sortie !), patchs **Tyvek + colle Aquasure / alcool isopropylique** (réparation terrain d'une déchirure rocher en 10 min !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Berge d'embarquement facile* · *Assez d'eau pour flotter sans gratter* · *Arbre/barrage à porter facile à pied* · *Réglementation navigation parc OK*.
   - **Règles Compas** : Identifier les parcs où la navigation est autorisée vs interdite (ex. certains lacs de cœurs de Parcs Nationaux français interdisent toute embarcation gonflable !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Boucle Amphibie OK · Marche 11 km (+680m) → Rivière Cl.II 16 km (14 m³/s)`
    - `LiveEyePreview` : `Carte Bi-Modale (Sentier + Rivière) + Point de Gonflage optimal`
    - `GearOfTheDayPill` : `Packraft 2,6 kg + Pagaie 4 brins + Graisse Tizip + Kit Tyvek/Aquasure`
    - `SessionPrimaryKpis` : `Mode actif (Marche / Eau) · Prochaine transition · Reste boucle`
    - `SafetyRedFlagBanner` : `Rappel Eau 6°C : Regonfler les boudins après 3 min de refroidissement !`
    - `CommunitySpotPulse` : `Niveau d'eau top · Berge gravier parfaite km 11 · Zéro arbre`
    - `ShareTrophyCard` : `Boucle Packraft · 11,4 km à pied (+680m) + 16,8 km sur l'eau · 0 voiture`

---

### `canoe_bivouac` — Canoë-Camping & Descente de Rivière Itinérante

1. **Culture, Codes & Jargon d'Initié** :
   - **Esprit (*Allier, Loire sauvage, Dordogne, Tarn, Ardèche, Algonquin, Yukon*)** : Voyage lent au fil de l'eau en canoë ouvert (*Open Canoe* canadien `15–17 pieds`) sur `2 à 15 jours` avec bidons/sacs étanches sanglés au plat-bord et bivouac sur les îles de sable ou berges.
   - **Jargon authentique** : *Équipier avant (`Bow`) & Barreur arrière (`Stern`)*, *Coup en J (`J-stroke`)* ou *appel débordé* pour filer droit sans changer sa pagaie simple de côté !, *cordelle (`lining`)* pour descendre un seuil à pied depuis la berge avec deux cordes de `15 m` attachées aux pointes, *passe à canoës / glissière*, *bidon étanche `55 L`*, *îlot de nidification sternes*.
   - **Faux-pas d'amateur à bannir** : Envoyer camper sur une **île de galets basse quand un orage tombe à `40 km` en amont** (l'eau monte de `1,50 m` à `02h00` du matin sous un ciel localement étoilé et emporte tentes et canoës !) ou sur une **île protégée de nidification des Sternes naines et Gravelots (avril–août sur la Loire/Allier)** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations** : Guides PDF figés des loueurs ; aucune app ne combine **Vigicrues amont + Glissières/Portages barrages + Îles interdites arrêté biotope Sternes + Ravitaillement villages à `< 500 m` à pied de la berge** !
   - **Killer Feature LKDV `0 €`** : **Alerte Crue Nocturne Amont (« Garde-Bivouac Berge »)** surveillant la station hydrométrique située `30–60 km` en amont + **Carte des Passes à Canoës vs Portages Chariot** + **Zones Arrêtés Biotope Oiseaux de Grèves** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Descente Douce (`1 à 5★`)** : Vent de face dans la vallée fluviale (`> 20 km/h` sur la Loire large transforme un canoë ouvert à franc-bord haut en voile ingouvernable !), débit ni en étiage sévère ni en crue trouble, et absence d'orage sur le bassin versant amont.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Montée des eaux nocturne différée**, **seuils de moulins à rappel** (toujours reconnaître du haut de la berge si la passe à canoës n'est pas clairement balisée !), **attacher le canoë à un arbre haut le soir** (jamais juste tiré de `50 cm` sur le sable), et **interdiction stricte des feux de bois sauvages en été / protection des sternes**.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` (téléphone au sec dans pochette étanche attachée au gilet ou au banc, recharge solaire sur le dessus des bidons pendant la journée !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Km fluviaux jusqu'au Bivouac/Camping` · `Prochain Barrage (Passe glissière vs Portage G/D)` · `Point d'eau potable village à pied`.
   - **Métriques expertes post-session** : Étapes fluviales `J1..Jn` (typiquement `18 à 30 km/jour`), espèces de rivière observées au Pokédex (*Castor, Martin-pêcheur, Balbuzard, Héron*).
   - **Métriques INTERDITES** : `D+` ou allure course.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `waterway=river|canal|canoe_pass|weir|dam|lock_gate` ``, `` `whitewater=portage_way|egress` ``, `` `amenity=drinking_water` `` dans un buffer de `600 m` des berges, `` `boundary=protected_area` `` (arrêtés de protection de biotope îles ligériennes).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Canoë-Bivouac (`LKDV_GEAR_TAXONOMY`)** : Bidons étanches sanglés (avec réserve de flottabilité !), **chariot pliable à roues larges** si portages longs (canaux/barrages), **deux cordes de pointe flottantes de `10–15 m`** (cordelle + amarrage nuit), chaussures d'eau fermées obligatoires (verre brisé/moules coupantes au fond), crème solaire réverbération eau + chapeau large bord.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Passe à canoë praticable* · *Banc de sable émergé (hors biotope)* · *Gravier trop bas (faut tirer le bateau)* · *Robinet eau potable près du pont*.
   - **Règles Compas Voyage** : `dayKm: [15, 22, 32]`, retour au point de départ en **train TER longeant la vallée fluviale** (Loire, Allier, Dordogne, Tarn ont presque toutes une ligne ferroviaire parallèle !) ou navette locale.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Fil de l'eau paisible · Vent faible 7 km/h · Station amont stable`
    - `LiveEyePreview` : `Carte Fluviale : 2 Glissières OK · 1 Portage rive D (80m) · Eau village`
    - `GearOfTheDayPill` : `Bidons sanglés + Cordes d'amarrage 15m + Chaussures d'eau + Chapeau UV`
    - `SessionPrimaryKpis` : `Vers Bivouac (11,4 km) · Prochain Seuil (2,3 km : Glissière centre)`
    - `SafetyRedFlagBanner` : `Îlot km 9 interdit (Nidification Sternes) · Amarrer le canoë haut ce soir`
    - `CommunitySpotPulse` : `Passe du moulin fluide · Fontaine sous l'église à 200m de la cale`
    - `ShareTrophyCard` : `Descente Sauvage 4 jours · 86 km au fil de l'eau · Castor & Balbuzard vus`

---

### `stand_up_paddle` — Stand-Up Paddle (Balade, Touring & SUP Race)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Balade côtière/criques (*All-round `10'0–10'8`* gonflable ou rigide), *Touring / Expédition* (`11'6–12'6` étrave pointue), **SUP Race** (`14'0 × 21"–24"` carbone ultra-étroit : *Beach Race, Technical Race, Longue Distance*), *SUP Yoga*.
   - **Jargon authentique** : *Leash cheville ou genou torsadé (`coiled leash` en eau plate/mer, MAIS **leash ceinture à largage rapide obligatoire si rivière à courant** pour ne jamais rester retenu sous un arbre/pont !)*, *pression `15 à 20 PSI`* (gonflable *Dropstitch* : à `10 PSI` la planche plie en banane et n'avance pas !), *changement de main tous les `6–12 coups`*, *prise en T (`T-grip`)*, *drafting* (suivre le sillage en SUP Race = `-25 %` d'effort !), *buoy turn / pivot turn* (reculer sur le *kickpad* arrière pour lever le nez et tourner sur place !).
   - **Faux-pas d'amateur à bannir absolument** : Sous-estimer le **vent de terre (*offshore*) sur un SUP gonflable** ! Debout à `1,80 m` de haut sur une planche épaisse de `15 cm` posée sur l'eau, le pagayeur est une **voile humaine** : dès **`12 à 15 nœuds` de vent de terre (ex. Tramontane/Mistral en Méditerranée par grand soleil trompeur !)**, un débutant même sportif ne peut plus rentrer à la plage même à genoux ! (1re cause d'interventions SNSM l'été en France !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Paddle Logger** (abonnement payant sur iOS pour les cartes/sécurité), **Strava** (aucune alerte vent de terre ni calcul de longueur de pagaie/PSI).
   - **Killer Feature LKDV `0 €`** : **Bouclier Anti-Dérive Offshore SUP** (alerte rouge dès vent de terre `> 10–12 nds` !) + **Règle d'Or « Toujours partir FACE au vent/courant à l'aller pour rentrer poussé au retour »** tracée directement en flèche sur le plan d'eau !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score SUP Glassy (`1 à 5★`)** :
     - **`5★ Miroir (Glassy)`** : Vent **`< 6 nds`**, clapot `< 0,25 m` (créneau magique `06h30–09h30` avant que la brise thermique marine ne se lève à `11h` !).
     - **`3★`** : `7–11 nds` side-shore.
     - **`1★ Danger dérive / Lutte`** : `> 14 nds` (ou `> 10 nds` offshore pur pour loisir !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Dérive au large par vent de terre**, **noyade par leash cheville fixe sur rivière** (utiliser *Quick-Release Waist Belt* dès qu'il y a du courant !), **explosion de chambre / délaminage colle** d'un SUP gonflable laissé à `18 PSI` en plein soleil sur le sable brûlant à midi (dégonfler à `10 PSI` pendant la pause déjeuner !), et **limite légale française des `300 m` pour tout SUP gonflable `< 3,50 m` à une seule chambre à air** (seuls les SUP rigides `> 3,50 m` ou gonflables **double chambre** équipés Division 240 ont le droit d'aller jusqu'à `2 milles` !). Secours : `196` CROSS.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `WATCH_FIRST_NO_PHONE` + téléphone en pochette étanche sécurisée dans le gilet (indispensable pour appeler le `196` en cas de dérive !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (km/h & Nœuds)` · `Cadence de coups de pagaie (spm)` · `Distance par coup de pagaie ("Distance per Stroke" en m — juge de paix technique !)`.
   - **Métriques expertes post-session** : Symétrie et efficacité de glisse, alerte de levée de brise thermique si la vitesse retour chute anormalement.
   - **Métriques INTERDITES** : `D+` ou pas de marche.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `natural=bay|beach|cave_entrance` `` (grottes marines accessibles uniquement en SUP/kayak par mer calme !), `` `leisure=slipway` ``, `` `seamark:type=swimming_zone|rock` ``, herbiers de posidonie limpides pour voir les fonds comme à travers une vitre !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Réglage Pagaie & Pression (`LKDV_GEAR_TAXONOMY`)** : Longueur de pagaie automatique selon sous-discipline : **`Taille + 15 à 20 cm` en Balade**, **`Taille + 10 à 15 cm` en SUP Race**, **`Taille + 5 à 10 cm` en SUP Surf** ! Rappel **pression `15–18 PSI`** avant mise à l'eau, resserrage clé de valve tous les 6 mois, et dégonflage partiel au soleil.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Plan d'eau miroir (Glassy !)* · *Eau cristalline (visibilité fond 10m)* · *Thermique qui se lève (clapot)* · *Méduses*.
   - **Règles Compas** : Programmer systématiquement les sorties SUP sur le **créneau matinal `07h–10h` ou coup du soir `18h30–coucher`** avant/après le thermique de mi-journée !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Miroir Glassy jusqu'à 10h30 (Vent 4 nds → Thermique 13 nds à 11h30)`
    - `LiveEyePreview` : `Sens conseillé : Partir vers l'Est d'abord · Webcam Crique`
    - `GearOfTheDayPill` : `Gonflage 16 PSI · Pagaie réglée 193 cm · Leash + Gilet 50N + Tel étanche`
    - `SessionPrimaryKpis` : `Vitesse (7,4 km/h) · Cadence (46 spm) · Glisse/coup (2,68 m)`
    - `SafetyRedFlagBanner` : `SUP simple chambre = Limite légale 300m · Dégonfler à l'ombre à midi`
    - `CommunitySpotPulse` : `Lisse comme de l'huile · Eau translucide · Pas de méduses`
    - `ShareTrophyCard` : `SUP Criques à l'aube · 8,6 km · Glisse moy 2,7 m/coup · Eau cristal`

---

### `rowing_outdoor` — Aviron Outdoor (Bassin, Rivière & Aviron de Mer)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Couple (*Sculling* : 2 rames : *Skiff `1x`, Double `2x`, Quatre `4x`*) vs Pointe (*Sweep* : 1 aviron : `2-`, `4-`, **Huit barré `8+`**), bassin olympique `2 000 m` vs **Aviron de Mer (*Coastal Rowing / Beach Sprint* olympique LA 2028 !)**.
   - **Unité sacrée universelle (`r/Rowing`)** : **L'allure aux `500 mètres` (`/500m`, ex. `1:52.4 /500m`)** couplée à la **Cadence (`coups/min` ou `s/m` : `18–22 spm` en endurance *B1/UT2*, `32–40+ spm` en course `2 000 m`)** !
   - **Jargon authentique** : *On rame DOS À LA MARCHE (sans rétroviseur, on se retourne tous les 5–7 coups ou on suit un alignement arrière !)*, *pelle / coulisse / dame de nage / fausse pelle (crab)*, *ratio attaque explosive / retour lent sur la coulisse (`1:2` ou `1:3`)*, *distance par coup (`Check / Boat run`)*.
   - **Faux-pas d'amateur à bannir absolument** : Afficher des `km/h` ou des `min/km` à un rameur d'aviron ! Tout rameur sur Terre raisonne exclusivement en **`/500m` + `spm`** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : Compteur matériel **Nielsen-Kellerman (NK) SpeedCoach GPS** (`~450 à 600 €` la boîte !), apps mobiles CrewNerd (`~50 €/an`).
   - **Killer Feature LKDV `0 €` (« Le SpeedCoach Gratuit Fixé sur la Barre de Pieds »)** : Affichage géant antireflet **`Allure /500m` + `Cadence accéléromètre coque (spm)` + `Distance par coup (m)`** + **Alerte Vocale/Sonore d'Obstacle ou de Pont dans le dos du rameur sans barreur (`Skiff 1x`)** grâce au géorepérage OSM des piles de ponts, bouées et barrages !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Plan d'Eau Aviron (`1 à 5★`)** : Une coque fine olympique de `28 cm` de large n'a que `10 cm` de franc-bord : dès **`> 10–12 nds` de vent dans l'axe du bassin**, les vagues embarquent dans le bateau et coulent un skiff ! Débit rivière (interdiction club fréquente au-delà d'un seuil Vigicrues précis) et brouillard matinal (collision frontale aveugle entre deux bateaux ramant dos à dos !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Collision aveugle avec pile de pont, péniche, nageur ou autre skiff à contre-sens** → respect strict du **plan de circulation du bassin** (souvent montée le long d'une rive, descente le long de l'autre !) + éclairage blanc/rouge à l'aube.
   - **Barrage aval** + chavirage en eau hivernale `< 10 °C` (jamais lâcher sa coque insubmersible !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` fixé par ventouse/support étanche sur le **pontet / planche de pieds (*footstretcher*)** pile dans l'axe naturel du regard du rameur (qui regarde devant lui — donc vers l'arrière du bateau !), captant directement l'accélération longitudinale de la coque à chaque coup de pelle pour mesurer la cadence exacte `0,5 spm` près !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Split /500m (ex. 1:58.5)` · `Cadence (20 spm)` · `Distance par coup (ex. 11,4 m)`.
   - **Métriques expertes post-session** : Courbe d'accélération de coque intra-coup (*Boat check* au passage des mains avant l'attaque), correction courant aller vs retour sur rivière, splits sur `500 m / 1 000 m / 2 000 m`.
   - **Métriques INTERDITES** : `min/km` ou `D+`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `club=sport` `` + `` `sport=rowing` ``, `` `waterway=river|canal|weir|dam|lock_gate` ``, `` `man_made=bridge` `` + `` `seamark:type=bridge` `` (piles de ponts pour alerte collision arrière à `100 m` !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Réglages millimétrés de Rigger (`LKDV_GEAR_TAXONOMY`)** : Mémoriser ses cotes personnelles de réglage (*Entraxe / Span, Levier intérieur / Inboard, Longueur totale pelle, Hauteur dames de nage, Pitch `4°`*) pour régler un bateau de club en 2 minutes !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Bassin miroir (0 clapot)* · *Tronc flottant dérivant (danger coque carbone !)* · *Drapeau rouge débit club* · *Péniches / Régate en cours*.
   - **Règles Compas** : Randonnées d'aviron (*Rando-Aviron FFA* : Venise *Vogalonga*, Loch Ness, Canal du Midi, Lagunes).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Bassin Miroir (Vent 3 km/h · Débit bas · Visibilité 10 km)`
    - `LiveEyePreview` : `Plan de circulation Rive D/G + Débit station + Webcam Ponton`
    - `GearOfTheDayPill` : `Skiff 1x (Entraxe 159,5 cm · Pelle 288 / 88) · Pochette Footstretcher`
    - `SessionPrimaryKpis` : `Allure (1:56.2 /500m) · Cadence (21 spm) · Glisse/coup (12,3 m)`
    - `SafetyRedFlagBanner` : `Alerte sonore active : Pile du Pont Neuf à 120 m dans votre dos !`
    - `CommunitySpotPulse` : `Plan d'eau d'huile à 07h30 · Attention branche rive gauche km 3`
    - `ShareTrophyCard` : `Sortie B1 Skiff · 16,0 km · Moy 1:57.8 /500m @ 20 spm (12,7 m/coup)`

---

### `indoor_rowing` — Rameur / Ergomètre Connecté (Concept2 PM5 & FTMS `/500m`)

1. **Culture, Codes & Jargon d'Initié** :
   - **La référence mondiale unique (`r/Rowing`)** : L'ergomètre **Concept2 RowErg (moniteur PM5)** — le seul appareil indoor au monde où un score réalisé dans un garage en Norvège est officiellement homologué face à un champion olympique en Nouvelle-Zélande !
   - **Formule physique officielle Concept2 (Pace ↔ Watts)** :
     $$\text{Watts} = \frac{2,80}{\text{pace}^3} \quad \Longleftrightarrow \quad \text{Split (/500m en s)} = 500 \times \left(\frac{2,80}{\text{Watts}}\right)^{1/3}$$
     *(Ex. `2:00.0 /500m` = exactement **`202,5 W`** ; `1:45.0 /500m` = `302,2 W` ; passer sous `7:00` puis `6:20` au **test mythique du `2k` (`2 000 m`)** !)*
   - **Jargon authentique** : *Drag Factor* (facteur de résistance aérodynamique réel mesuré par la décélération du volant : **`110–115` femmes / poids légers, `120–130` hommes toutes catégories** — JAMAIS « je rame sur le cran 10 du volet », erreur n°1 des débutants CrossFit qui se cassent les lombaires sur un volet encrassé ou trop lourd !), *Force Curve* (courbe de force en cloche lisse vs double bosse jambe/dos décousue), *Steady State UT2*.
   - **Faux-pas d'amateur à bannir** : Demander le « cran 1 à 10 » au lieu du **Drag Factor**, ou convertir les mètres ergomètre avec une formule vélo fantaisiste au lieu de la loi cubique exacte $2,80 / v^3$ !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **ErgData** (fonctionnel mais austère et isolé du reste de l'entraînement outdoor), **EXR** (`~12 €/mois`).
   - **Killer Feature LKDV `0 €`** : Connexion directe **BLE FTMS `0x1826` Rowing Machine Data (`0x2AD1`) / PM5** affichant la **Courbe de Force coup par coup**, la vérification du **Drag Factor sain (`115–130`)**, et l'intégration directe de la séance dans la charge aérobie globale (`Banister CTL/ATL`) du coureur/rameur/montagnard !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Check pré-séance en 5 secondes** : Vérifier le **Drag Factor** réel (poussière dans la cage du volant fausse le cran !), hydratation et ventilation pièce.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Hernie discale L4-L5 / lombalgie aiguë** causée par un *Drag Factor* réglé à `200` (cran 10) avec ouverture prématurée du dos avant la poussée des jambes (*séquence sacrée : Jambes → Dos → Bras à l'aller ; Bras → Dos → Jambes au retour !*).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` posé directement dans le berceau smartphone intégré au-dessus du moniteur PM5 ! (`gpsRequired: false`, `indoor=yes`).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Split /500m & Watts ($2,80/v^3$)` · `Cadence (spm)` · `Mètres restants / Temps bloc & FC`.
   - **Métriques expertes post-session** : *Drive Length* (longueur de tirage en m), *Drive to Recovery Ratio*, records certifiés sur distances officielles (`500 m`, `1 000 m`, **`2 000 m`**, `5 000 m`, `6 000 m`, `30 min`, `Half-Marathon 21 097 m`).
   - **Métriques INTERDITES** : `min/km` ou trace GPS.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Usage** : Localisation de box/clubs équipés Concept2 en voyage (`` `leisure=fitness_centre` ``, `` `indoor=yes` ``) + défi virtuel traversée de la Manche (`34 000 m`) cumulée en club !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Entretien Ergo (`LKDV_GEAR_TAXONOMY`)** : Huilage de la chaîne nickelée à l'huile minérale légère toutes les `50 heures` (`~500–600 km`), dépoussiérage grille volant, chaussures plates stables (pas de semelles running maximalistes molles de `40 mm` qui absorbent la poussée sur la planche de pieds !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Séance UT2 2×20 min* · *Test 2 000 m RP !* · *Intervalles 8×500m* · *Défi mètres d'hiver Club*.
   - **Règles Compas** : Séance reine de maintien cardio zéro impact articulaire en cas de blessure course à pied ou tempête dehors.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Connecté BLE FTMS / PM5 · Drag Factor optimal : 122`
    - `LiveEyePreview` : `Courbe de Force temps réel + Séquence 4×2000m r=2'`
    - `GearOfTheDayPill` : `Chaussures semelle plate · Serviette rail · Bidon 750ml`
    - `SessionPrimaryKpis` : `Split (1:54.0 /500m · 236 W) · Cadence (22 spm) · FC (148 bpm)`
    - `SafetyRedFlagBanner` : `Alerte Drag Factor >145 détecté : baisser le volet à ~4-5 (protection dos)`
    - `CommunitySpotPulse` : `Classement Club 2k & Défi Hiver actifs`
    - `ShareTrophyCard` : `10 000 m Rameur · 38'12.4" (1:54.6 /500m · 232 W moy) @ 21 spm`

---

### `sailing` — Voile Légère, Catamaran & Croisière Habitable (Mouillages)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Voile légère (*Dériveur Laser/ILCA, 470, Catamaran de sport Hobie/Nacra*), Croisière côtière & hauturière sur voilier habitable monocoque/catamaran (*mouillages forains*).
   - **Jargon authentique** : *Allures (Près serré ~40–45° du vent réel, Bon plein, Travers, Grand largue, Vent arrière)*, *VMG (`Velocity Made Good` vers la bouée au vent ou vers le waypoint !)*, *Polaires de vitesse du bateau*, *Prendre 1 / 2 / 3 ris*, *Empannage (`gybe` — attention à la bôme !) vs Virement de bord (`tack`)*, *Mouillage : nature du fond (Sable = tenue ancre `5★` ; Vase molle ou Herbier de Posidonie = ça chasse ET interdit écologique ; Roche = risque d'orins/ancre coincée !)*, *Longueur de chaîne mouillée (`3 à 5× la hauteur d'eau PM + franc-bord` par beau temps, `5 à 7×` dès `> 20 nds` !)*, *cercle d'évitage & alarme de mouillage*.
   - **Faux-pas d'amateur à bannir absolument** : Tracer une route droite face au vent à un voilier (zone morte d'angle mort $\pm 42°$ : il faut tirer des bords !) ou oublier le **tirant d'eau de la quille** à marée basse !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (*Hisse Et Oh*, `r/sailing`)** : **Navily Premium** (`~20 €/an` pour la prévision de tenue de mouillage à 72h et filtres hors-ligne), **Savvy Navvy** (`~80–130 €/an`, critiqué pour son routage boîte noire et son alarme de mouillage parfois tuée en arrière-plan), **Navionics** (`~50 €/an`).
   - **Killer Feature LKDV `0 €` (« Navily-Killer + Alarme de Mouillage Fiable Gratuit »)** :
     1. **Score de Protection des Mouillages Nuit `1 à 5★` calculé physiquement sur `360°`** : raycasting côtier OSM vérifiant si la crique est fermée face au **vent de la nuit ET à la houle résiduelle qui contourne les caps (réfraction)** !
     2. **Alarme de Chasse au Mouillage Offline native Capacitor** (rayon du cercle d'évitage calculé depuis `longueur de chaîne + profondeur`, alarme sirène même écran éteint !).
     3. **Carte des Herbiers de Posidonie protégés (Méditerranée : application Donia / arrêtés préfectoraux)** pour ne jamais jeter l'ancre sur un herbier millénaire (amende jusqu'à `150 000 €` pour gros yachts et saisie !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice Navigation & Mouillage (`1 à 5★`)** : Échelle de Beaufort (`Force 3–5` = `10–20 nds` plaisir optimal ; `Force 7+ > 28 nds` ou avis de Grand Frais = rester au port / prendre 2 ris + trinquette), bascule de vent à `02h00` du matin transformant un mouillage abrité en côte sous le vent dangereuse (*Lee shore* !), et hauteur d'eau minimale sous quille (*Pied de pilote*).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Homme à la mer (`MOB — Man Overboard`)** : **Bouton Rouge Géant `MOB` en 1 tap** enregistrant instantanément le point GPS exact de chute et guidant le bateau en cap + distance retour vers la personne dans l'eau !
   - **Choc de bôme sur empannage involontaire** (retenue de bôme / *preventer*), **grain blanc / orage**, et **arrachage des herbiers de Posidonie** (mouiller uniquement sur taches de sable clair ou coffres écologiques !). Secours : **Canal VHF `16` ASN** + **`196` CROSS**.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` à la table à cartes / barre en coque étanche + `ITINERANT_BASECAMP` la nuit en veille d'alarme de mouillage.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `SOG (Nœuds)` · `VMG vers Waypoint / au Vent (Nœuds)` · `Cap COG (°) & Heure marée/renverse`.
   - **Métriques expertes post-session** : Journal de bord maritime réglementaire horodaté (météo, voilure portée, heures moteur vs voile), polaire réelle observée du bateau (`Vitesse = f(TWA, TWS)`), milles nautiques cumulés sur le passeport marin.
   - **Métriques INTERDITES** : `km/h` en unité primaire (toujours **Nœuds `nds` + Milles `NM`** !) ou `D+`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OpenSeaMap exacts** : `` `seamark:type=anchorage|harbour|mooring|buoy_cardinal|buoy_lateral|light_major|light_minor|rock|wreck|cable_submarine|marine_farm` ``, `` `seamark:anchorage:category=*` ``, `` `waterway=fuel` `` (stations gasoil port), VHF capitainerie. *(Note légale explicite affichée : aide à la préparation et au mouillage — ne remplace pas les cartes officielles SHOM à jour exigées par la Division 240 au-delà de 2/6 milles).*

8. **Matériel, Quiver & Usure Intelligente** :
   - **Sécurité Hauturière & Armement (`LKDV_GEAR_TAXONOMY`)** : Gilets autogonflants `150–170 N` avec harnais longe + **date de péremption de la cartouche `CO2` et de la pastille de sel hydrosoluble UML** (`alerte annuelle critique !`), dates de péremption des **fusées parachutes / feux à main** et révision du **radeau de survie BIB**, balise **EPIRB / PLB**.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap au mouillage** : *Bonne tenue sable (Ancre plantée 1er coup)* · *Houle rouleuse qui rentre* · *Bouées d'amarrage dispo* · *Méduses dans la crique*.
   - **Règles Compas Croisière** : Étapes de `15 à 35 NM/jour` (`4–7h` à `5,5 nds`), sélection automatique de la crique de ce soir **abritée du vent prévu à `03h00` du matin** !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Mouillage 5★ Nuit Calme · Abrité Vent NNW 14 nds · Fond Sable 6m`
    - `LiveEyePreview` : `Rose de Protection 360° de la Crique + Herbiers Posidonie + Marée`
    - `GearOfTheDayPill` : `Mouiller 28m de chaîne (4,5×) · Gilets 150N (Pastilles OK) · 1 Ris à 18 nds`
    - `SessionPrimaryKpis` : `SOG (6,2 nds) · VMG (4,9 nds) · Bouton MOB 1-tap + Alarme Mouillage`
    - `SafetyRedFlagBanner` : `Bascule vent Est prévue demain 07h → Déplacer mouillage avant l'aube`
    - `CommunitySpotPulse` : `4 voiliers au mouillage · Sable franc · Eau à 23°C sans méduses`
    - `ShareTrophyCard` : `Navigation Croisière · 28,4 NM (88% sous voiles) · Vmax 8,7 nds`

---

### `swim_pool` — Natation en Piscine (Bassins 25 m, 50 m & Nordique)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Crawl, Brasse, Dos crawlé, Papillon, 4 Nages (`IM`), éducatifs techniques, séries de vitesse critique (**CSS — Critical Swim Speed**, le seuil lactique du nageur !).
   - **Unité sacrée** : **Allure aux `100 mètres` (`/100m`, ex. `1:32 /100m`)** + **Départ au chrono mural (*Send-off / Interval*, ex. `10×100m départ 1'45"`)** + **SWOLF (`Temps de la longueur en s + Nombre de coups de bras` : plus bas = plus efficient, ex. `< 35–40` en bassin 25 m)** !
   - **Jargon authentique** : *Bassin petit bain (`25 m`) vs grand bain olympique (`50 m` — environ `+2 à +4 s/100m` car moitié moins de coulées de virages !)* vs *25 yards (`SCY` USA)*, *virage culbute (`flip turn`)*, *coulée ondulations*, *pull-buoy + plaquettes* (les jambes sans battement ne font pas tourner le gyroscope de certaines montres en éducatif battements planche `Kick` !).
   - **Faux-pas d'amateur à bannir absolument** : Allumer le GPS dans une piscine couverte (erreur catastrophique !) ou perdre les mètres faits en **battements de jambes avec planche (*Kickboard*)** où les poignets ne bougent pas !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/Swimming`)** : **MySwimPro** (`~120–180 €/an` — prix exorbitant détesté des nageurs juste pour envoyer une séance à sa montre !), **SwimSmooth Guru** (payant), erreurs de comptage de longueurs quand un nageur lent devant oblige à freiner au milieu de la ligne d'eau !
   - **Killer Feature LKDV `0 €`** : **Constructeur et Exportateur Gratuit de Séances Piscine (`Échauffement + Éducatifs + Corps de séance départ X'XX + Souple` + mode `Drill Log` jambes planche)** + **Test & Calculateur CSS gratuit** ($V_{\text{CSS}} = \frac{400 - 200}{T_{400} - T_{200}}$) + **Horaires temps réel des lignes nageurs publiques** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Disponibilité Bassin (`1 à 5★`)** : Le cauchemar n°1 du nageur urbain n'est pas la météo (sauf bassin nordique extérieur chauffé `27 °C` sous le soleil !), c'est d'arriver à la piscine et découvrir qu'elle est **réquisitionnée par les scolaires ou l'aquagym avec 8 personnes par ligne d'eau** ! Horaires publics OSM + affluence communautaire par créneau.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **INTERDICTION VITALE D'APnée HYPOXIQUE PROLONGÉE SEUL OU APRÈS HYPERVENTILATION EN LIGNE NAGEUR (*Shallow Water Blackout*)** : cause n°1 de noyade mortelle de très bons nageurs athlétiques au fond d'une piscine surveillée sans un bruit !
   - **Épaule du nageur (conflit sous-acromial)** en abusant de grandes plaquettes (*paddles*) avec entrée du pouce en rotation interne.
   - **Règles locales françaises** : **bonnet de bain obligatoire + short de bain large interdit (boxer/maillot moulant uniquement)** dans `95 %` des piscines françaises (piège numéro 1 pour les voyageurs étrangers !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` (téléphone enfermé au casier vestiaire ; détection accéléromètre + gyroscope des poussées au mur à chaque virage `25 m / 50 m` + reconnaissance du type de nage `Crawl / Dos / Brasse / Pap` via HealthKit `HKMetadataKeyLapLength` & `HKMetadataKeySWOLFScore`, ou saisie rapide de ses séries au vestiaire).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance totale (m) & Longueurs` · `Allure moyenne (/100m)` · `Score SWOLF & CSS`.
   - **Formule exacte CSS (Critical Swim Speed)** : Sur test `400 m` à fond suivi après repos d'un `200 m` à fond :
     $$\text{Allure CSS (/100m en s)} = \frac{T_{400\text{ (s)}} - T_{200\text{ (s)}}}{2}$$
     *(Donne instantanément au dixième de seconde près l'allure seuil de ses séries de `10×100 m` !)*
   - **Métriques INTERDITES** : GPS actif, `D+`, ou `km/h`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `leisure=swimming_pool|sports_centre` `` + `` `sport=swimming` ``, `` `length=25|50|33.3` ``, `` `indoor=yes|no` `` (bassins nordiques plein air `50 m` chauffés toute l'année !), `` `opening_hours=*` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Sac Piscine (`LKDV_GEAR_TAXONOMY`)** : Lunettes antibuée (verres clairs indoor vs verres fumés/miroir bassin nordique extérieur !), bonnet silicone, maillot **100 % PBT / Polyester résistant au chlore** (un Lycra/Élasthanne classique se détend et devient transparent en `25 séances` d'eau chlorée !), pull-buoy, petites plaquettes doigts, planche, spray antibuée / bouchons d'oreilles.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Lignes fluides (<= 3 nageurs/ligne)* · *Bondé (heures de pointe)* · *Bassin 50m configuré en 2×25m aujourd'hui !* · *Bonnet & Boxer stricts*.
   - **Règles Compas Voyage** : Indiquer aux triathlètes/nageurs en voyage les bassins `50 m` publics accessibles au ticket unitaire et la règle locale du maillot/bonnet !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Bassin Olympique 50m Ouvert · Créneau fluide (12h-14h) · Eau 27°C`
    - `LiveEyePreview` : `Séance du jour : 3 200 m (Corps : 10×100m @ CSS 1:34 départ 1:50)`
    - `GearOfTheDayPill` : `Maillot PBT anti-chlore + Bonnet + Lunettes + Pull-buoy/Plaquettes`
    - `SessionPrimaryKpis` : `Mode Montre (50m) : Distance (3 200m) · Allure (1:36/100m) · SWOLF 38`
    - `SafetyRedFlagBanner` : `Zéro apnée hypoxique solitaire · France : Boxer moulant + Bonnet requis`
    - `CommunitySpotPulse` : `En 50m intégral ce midi · 3 par ligne · Douches chaudes OK`
    - `ShareTrophyCard` : `3 200 m Piscine (50m) · Moy 1:35/100m · SWOLF moy 37 · CSS 1:32`

---

### `swim_open_water` — Natation en Eau Libre (Mer, Lacs & Swimathons)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Traversées de lacs/baies (*Défi de Monte-Cristo, Traversée du Lac d'Annecy, Oceanman*), entraînement triathlon eau libre, nage côtière le long des bouées des `300 m`.
   - **Jargon authentique** : *Sighting (« Visée crocodile » : sortir juste les yeux devant la vague tous les `6–10 coups` sans lever le menton haut qui fait couler les jambes !)*, *bouée de sécurité orange fluo attachée à la taille (`tow float`)*, *respiration bilatérale (ou côté opposé au clapot/soleil rasant !)*, *drafting aux pieds ou à la hanche*, *combinaison néoprène nage (`épaules souples Yamamoto #39/#40 1,5 mm` — RIEN À VOIR avec une combi de surf `4/3` qui tétanise les deltoïdes en 200 m de crawl !)*, *vaseline / crème anti-frottements cou* (*neck chafing* à sang dans l'eau salée !).
   - **Faux-pas d'amateur à bannir absolument** : Conseiller une combinaison de surf pour nager `3 km` en crawl, ou ignorer que la puce GPS d'une montre au poignet **perd les satellites à chaque fois que la main plonge sous l'eau** si elle n'utilise pas un algorithme de réacquisition aérienne Eau Libre dédié !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations (`r/OpenWaterSwimming`)** : Traces GPS en dents de scie surestimant la distance de `+20 %` sur les apps génériques ; aucune app unique ne rassemble **Température de l'eau + Qualité bactériologique officielle EEA (`E. coli`) + Méduses + Clapot de vent + Trafic bateaux** !
   - **Killer Feature LKDV `0 €`** : **Check complet « Eau Propre & Sans Méduses »** croisant l'API européenne **EEA Bathing Water Quality** + `sea_surface_temperature` Open-Meteo + alertes pluie d'orage récente (`< 24h` près d'un exutoire = risque pollution entérocoques !) + signalements communautaires de **Méduses Pelagia / Physalies**, et **astuce précision GPS 100 % parfaite : glisser le téléphone ou la montre DANS la bouée sèche flottante hors de l'eau** (trace lisse au mètre près !) !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Règles Réglementaires FINA / World Triathlon Température Eau → Néoprène** :
     - `< 14 °C` : Bascule en protocole *Eau Froide* (`ice_cold_swimming`).
     - `14,0 – 15,9 °C` : **Combinaison néoprène OBLIGATOIRE**.
     - `16,0 – 21,9 °C` : Combinaison autorisée & idéale (`5★`).
     - `> 24,5 °C` : Combinaison **interdite en course** (risque d'hyperthermie dans le néoprène !).
     - Clapot `wind_wave_height < 0,4 m` pour une nage plaisir fluide.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Collision avec bateau à moteur / jet-ski qui ne voit pas un bonnet sombre dans le clapot à contre-jour** : **Bonnet fluo (orange/rose/jaune vif, JAMAIS bleu/noir/blanc écume !) + Bouée de nage orange vif obligatoires** hors chenal protégé, et ne jamais couper à travers un chenal traversier de bateaux/ports !
   - **Œdème pulmonaire d'immersion (SIPE)** en partant trop fort en eau fraîche avec combinaison trop serrée au thorax. Secours : `196` CROSS / `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` (montre mode *Open Water Swim* au poignet) OU **Mode « Dans la Bouée Flottante »** (`POCKET_VOICE_LOCKSCREEN` dans le compartiment sec de la bouée *tow-float* qui reste **100 % au-dessus de la surface de l'eau**, offrant une trace GPS continue chirurgicale ET un Live Tracking de sécurité pour les proches à la plage !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Distance nette (m)` · `Allure (/100m)` · `Indice de rectitude ("Straightness %" = Vol d'oiseau entre bouées ÷ Distance zigzaguée !)`.
   - **Métriques expertes post-session** : *Indice de Visée (Sighting Efficiency)* : si le nageur a nagé `1 680 m` pour relier deux caps distants de `1 500 m` (`+12 %` de dérive/zigzag), LKDV lui montre visuellement où le courant ou sa respiration unilatérale l'a déporté !
   - **Métriques INTERDITES** : `D+` ou `min/km`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `seamark:type=swimming_zone|buoy_special_purpose|recommended_track` `` (lignes de bouées des 300 m et couloirs de nage balisés permanents type Marseille Catalans, Barcelone *Vies Braves*, Annecy, Genève !), `` `amenity=shower|drinking_water` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Eau Libre (`LKDV_GEAR_TAXONOMY`)** : Combinaison **spécifique natation néoprène lisse SCS** (`combinaison_natation_eau_libre` distincte de surf : fragile aux ongles → gants coton d'enfilage !), **bouée de sécurité sèche `15–28 L`**, lunettes grand champ polarisées/miroir (soleil rasant à la surface), stick **anti-frottement lanoline/vaseline nuque & aisselles** (jamais d'huile minérale/vaseline pétrole pure sur le col néoprène Yamamoto qu'elle dissout → utiliser un stick silicone/lanoline compatible néoprène !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Zéro méduse vu ce matin !* · *⚠️ Banc de méduses (Pelagia)* · *Eau claire & calme* · *Courant latéral sensible*.
   - **Règles Compas** : Repérer les parcours d'eau libre permanents balisés (*Vies Braves* Costa Brava, anses abritées, lacs alpins purs).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Eau 19,5°C · Qualité EEA "Excellente" · Clapot 0,15m · 0 Méduse`
    - `LiveEyePreview` : `Couloir des bouées 300m + Sens du courant + Webcam Anse`
    - `GearOfTheDayPill` : `Combi Nage souple + Bouée fluo (glisser tel dedans = GPS parfait !) + Stick cou`
    - `SessionPrimaryKpis` : `Distance (2 450 m) · Allure (1:41/100m) · Rectitude visée (96%)`
    - `SafetyRedFlagBanner` : `Bonnet vif + Bouée obligatoires hors zone surveillée · Éviter chenal port`
    - `CommunitySpotPulse` : `Aucune méduse à 08h30 · Visibilité sous l'eau 8m · Douche plage OK`
    - `ShareTrophyCard` : `Traversée Baie · 2 450 m · 1:41/100m · Rectitude 96% · Eau 19,5°C`

---

### `ice_cold_swimming` — Nage en Eau Froide, Eau Glacée & Bain Hivernal (IISA)

1. **Culture, Codes & Jargon d'Initié** :
   - **Catégories officielles IISA / IWSA** : *Eau fraîche* (`10–15 °C`), *Eau très froide* (`5–9,9 °C`), et **Ice Swimming officiel (`< 5,0 °C`, dont *Ice Mile* = `1 609 m` sous `5 °C` uniquement en maillot standard, bonnet simple et lunettes — ZÉRO néoprène !)**, plus les bains d'immersion hivernale nordiques (*Avanto* finlandais, *Wim Hof / Winter dipping*).
   - **Jargon authentique** : *Cold Shock Response* (`60–90 premières secondes` : calmer sa respiration par de longues expirations avant de mettre la tête sous l'eau !), **Afterdrop** (chute différée de la température centrale `10 à 30 minutes APRÈS` être sorti de l'eau !), *Claw hands* (doigts raides en griffe : s'habiller avec des vêtements amples sans boutons ni lacets !), *Shivering thermogenesis* (frisson salvateur), *gâteau + tisane tiède sucrée*.
   - **Faux-pas d'amateur MORTEL à bannir absolument** : **Conseiller « une bonne douche bien chaude tout de suite en sortant » !** Une douche brûlante sur une peau glacée provoque une **vasodilatation périphérique brutale** : tout le sang glacé stagné dans les membres fonce d'un coup vers le cœur (aggravation massive de l'*Afterdrop* → chute de tension, syncope dans la douche et fibrillation ventriculaire !). On se réchauffe **de l'intérieur vers l'extérieur, au sec dans des couches chaudes** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Vide d'outil de sécurité physiologique dédié** : Les apps de natation classiques traitent un bain de `4 minutes` à `3,5 °C` comme « une séance ratée de 120 mètres » au lieu d'y voir une exposition physiologique intense nécessitant un chronomètre de sécurité et un protocole post-bain !
   - **Killer Feature LKDV `0 €`** : **Calculateur de Plafond Temporel Sécuritaire (« Règle 1 Minute par °C » ajustée à l'acclimatation personnelle)** + **Timer de Surveillance Post-Bain « Garde Afterdrop 30 min »** guidant étape par étape le rhabillage et le réchauffement !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Durée Max de Sécurité** :
     $$t_{\text{max (min)}} = \min\Bigl(T_{\text{eau (°C)}} \times k_{\text{acclim}},\; t_{\text{plafond}}\Bigr) \quad \text{où } k_{\text{acclim}} \in [0,5\text{ (débutant)},\; 1,0\text{ (acclimaté régulier)}]$$
     *(Ex. Eau à `4 °C` : `2 min` débutant acclimaté progressif, `4 min` nageur d'hiver aguerri — hors athlètes Ice Mile encadrés médicalement avec ECG préalable !)* + Calcul du **Windchill à la sortie de l'eau** (sortir mouillé par `2 °C` et `35 km/h` de bise = `-6 °C` ressenti qui gèle les doigts en 40 secondes !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Ne JAMAIS se baigner en eau glacée seul**, **ne JAMAIS plonger la tête la première** (entrée progressive jusqu'à maîtrise du réflexe d'halètement), **ne JAMAIS nager sous la glace d'un lac gelé** (perte d'orientation du trou de sortie = noyade garantie en 60 s !), **zéro alcool** (vasodilatateur trompeur), et **zéro douche chaude immédiate**. Secours : `112`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` dans l'eau + **Interface « Mains Engourdies (Claw Hands) »** sur le téléphone resté au sec dans le sac : **1 seul bouton géant plein écran `SORTI DE L'EAU` activable avec le poignet ou l'avant-bras** quand les doigts gelés ne peuvent plus taper un petit bouton !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Température de l'eau (°C — thermomètre manuel ou sonde montre)` · `Durée d'immersion (min:sec)` · `Degré-minutes & Timer Afterdrop post-sortie`.
   - **Métriques expertes post-session** : Courbe d'acclimatation saisonnière automne → hiver (fréquence hebdomadaire pour conserver la réponse brune thermogénique sans coupure > 10 jours), FC de récupération.
   - **Métriques INTERDITES** : Juger la séance au nombre de kilomètres parcourus !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : Entrées d'eau à pente douce ou échelle solide `` `leisure=bathing_place|swimming_area` ``, `` `amenity=sauna|shelter` `` (cabanes à l'abri du vent pour se changer au sec !), absence de courant fort ou de berge vaseuse glissante.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Survie Confort Eau Glacée (`LKDV_GEAR_TAXONOMY`)** : **Poncho/peignoir polaire imperméable coupe-vent type *Dryrobe*** (à enfiler en 3 secondes sans fermeture fine), **tapis isolant mousse sous les pieds nus** sur la neige/cailloux glacés en se changeant !, bonnet en laine sec immédiat, **thermos de boisson chaude sucrée** (préparée AVANT d'entrer dans l'eau car impossible de dévisser un bouchon serré avec les doigts gourds !), chaussons/gants néoprène `3–5 mm` (en pratique loisir hors règle IISA pure), thermomètre flottant à ficelle.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *T° eau mesurée au thermomètre (ex. 4,8°C)* · *Trou dans la glace ouvert / Échelle dégivrée* · *Spot abrité du vent pour se changer* · *Groupe bain du matin présent*.
   - **Règles Compas** : Spots mythiques nordiques et alpins (lacs finlandais/norvégiens *Avanto*, Léman Bains des Pâquis, Serpentine Londres, plages bretonnes/irlandaises).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Eau 5,2°C · Air 3°C (Sans vent : 5★ pour se changer) · Plafond conseillé 5 min`
    - `LiveEyePreview` : `Relevé T° Eau + Checklist Préparation Vêtements Empilés dans l'Ordre`
    - `GearOfTheDayPill` : `Tapis mousse pieds + Bonnet laine + Dryrobe ouvert prêt + Thermos sucré`
    - `SessionPrimaryKpis` : `Durée Bain (04:30) · T° Eau (5,2°C) · Timer Réchauffement Afterdrop`
    - `SafetyRedFlagBanner` : `JAMAIS SEUL · Entrée calme sans plonger · PAS DE DOUCHE CHAUDE IMMÉDIATE`
    - `CommunitySpotPulse` : `Mesuré 5,2°C à 08h00 · Échelle non gelée · Groupe Club dimanche 9h30`
    - `ShareTrophyCard` : `Bain d'Hiver · 4 min 30 s dans une eau à 5,2°C · 14e bain de la saison`

---

### `scuba_diving` — Plongée Bouteille (Exploration, Nitrox, Épaves & Tech)

*(Scindé proprement de `diving_freediving`, avec maintien de l'alias rétrocompatible `diving_freediving`.)*

1. **Culture, Codes & Jargon d'Initié** :
   - **Certifications mondiales** : **FFESSM / CMAS (`PE20, PA20/N2, PA40, N3/PA60, N4`)**, **PADI / SSI (`Open Water 18m, Advanced 30m, Deep 40m, Rescue, Divemaster`)**, **GUE / TDI** (Tech Trimix / Sidemount / Recycleur CCR).
   - **Jargon authentique** : *Profondeur max (`m`) & Temps fond (`min`)*, *Courbe de sécurité (`NDL — No-Decompression Limit`)* vs *Paliers obligatoires (`3m / 6m / 9m`)* + *Palier de sécurité `3 min à 5 m`*, **Algorithme Bühlmann `ZHL-16C` + Gradient Factors (`GF 30/70` ou `GF 40/85`)**, **Nitrox `EAN32 / EAN36`** + **MOD** (*Maximum Operating Depth* à $PpO_2 = 1,4\text{ bar}$, ex. `33,7 m` max à l'EAN32 — au-delà : crise hyperoxique convulsive sous l'eau = noyade immédiate !), **SAC / RMV** (*Surface Air Consumption* en **`L/min`**, typiquement `12–18 L/min` calme), *lestage kg*, *intervalle de surface* & **Temps d'interdiction d'avion / col montagne (`No-Fly Time : 12h plongée simple, 18–24h plongées successives/déco` DAN !)** !
   - **Faux-pas d'amateur CRIMINEL à bannir absolument** : Prétendre transformer un smartphone en ordinateur de décompression principal (sauf coque certifiée type Oceanic+ et toujours en backup !) ou oublier l'alerte **`NO-FLY / NO-ALTITUDE > 600 m`** dans Compas quand le plongeur reprend la route d'un col alpin ou un vol retour le lendemain matin !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations (`r/scuba`)** : **Subsurface** (le chef-d'œuvre open-source créé par Linus Torvalds : moteur parfait mais interface très ingénieur, séparée du reste de ses voyages et de l'observation des poissons), **SSI / PADI App** (silos propriétaires lents poussant leurs cartes payantes), **Garmin Dive / Shearwater Cloud** (isolés par marque).
   - **Killer Feature LKDV `0 €`** : **Carnet de Plongée Universel Compatible Import `.UDDF / .FIT / Subsurface XML` (Shearwater, Suunto, Mares, Aqualung, Garmin, Apple Watch Ultra)** relié directement :
     1. Au **Pokédex Marin LKDV** (`iNaturalist / GBIF` : cocher mérou, nudibranche, raie manta, murène vus sur le site !),
     2. Au **Calculateur Nitrox MOD & Consommation SAC (`L/min`)**,
     3. Au **Garde-Fou Automatique `No-Fly / Col Montagne 24h` dans Compas** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule exacte Nitrox MOD ($PpO_2 \le 1,4\text{ bar}$ exploration / $1,6\text{ bar}$ déco)** :
     $$\text{MOD (m)} = 10 \times \left(\frac{PpO_{2,\text{max}}}{FO_2} - 1\right) \quad (\text{ex. } FO_2 = 0,32,\; PpO_2 = 1,4 \implies \mathbf{33,7\text{ m max}})$$
   - **Conditions Site (`1 à 5★`)** : Houle au mouillage du bateau (`< 0,8 m` pour remonter à l'échelle perroquet avec `25 kg` de bloc sur le dos sans se faire assommer !), courant de marée (**étale de pleine mer ou basse mer indispensable** sur épaves de Manche/Bretagne !), et turbidité post-pluie/houle (visibilité sous-marine).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Surpression pulmonaire** (ne JAMAIS bloquer sa respiration en remontant !), **Accident de Désaturation (ADD)** : remontée `<= 10 m/min`, hydratation, pas d'effort violent ni d'apnée dans les `6h` APRES une plongée bouteille, et **No-Fly / No-Mountain Pass `18–24h`** !
   - **Localisation hors-ligne du Caisson Hyperbare le plus proche + Oxygénothérapie normobare `15 L/min` + Canal VHF `16` / CROSS `196` / DAN Urgence**.
   - **Éthique récifale** : flottabilité neutre (*trim* horizontal sans labourer les gorgones/coraux avec les palmes) + crème solaire minérale sans oxybenzone.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` (ordinateur de plongée dédié au poignet — Shearwater Perdix/Teric, Garmin Descent, Suunto, AW Ultra — synchronisé en BLE/import au bateau, avec tampon/signature numérique du binôme ou directeur de plongée DP dans le Carnet !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (Carnet & Courbe)** : `Profondeur Max (m) & Temps total (min)` · `Consommation SAC / RMV (L/min)` · `Gaz respiré (Air / EAN32) & Paliers effectués`.
   - **Formule exacte Consommation Surface `SAC / RMV`** :
     $$\text{RMV (L/min)} = \frac{(P_{\text{début}} - P_{\text{fin}}) \times V_{\text{bloc (L)}}}{t_{\text{min}} \times \left(\frac{\overline{D}_{\text{moy (m)}}}{10} + 1\right)}$$
     *(Permet au plongeur de suivre ses progrès de calme et de palmage d'année en année, quel que soit le bloc `12 L` acier ou `S80 11,1 L` alu loué en voyage !)*
   - **Métriques INTERDITES** : Distance GPS parcourue sous l'eau (les ondes radio GPS `1,5 GHz` sont stoppées par **`5 centimètres` d'eau salée** ! Seuls le point GPS de mise à l'eau *Entry* et de sortie *Exit* existent !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM & OpenSeaMap exacts** : `` `sport=scuba_diving` ``, `` `scuba_diving:type=wreck|reef|wall|cave|shore` ``, `` `seamark:type=wreck|rock|marine_reserve` ``, `` `shop=scuba_diving` `` (gonflage air/nitrox), `` `healthcare:speciality=hyperbaric_medicine` `` / hôpitaux caissons.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Révisions Réglementaires Vitales (`LKDV_GEAR_TAXONOMY`, `epiControlMandatory: true`)** :
     - **Détendeur (`1er + 2e étage + Octopus`)** : alerte révision tous les **`2 ans` ou `100 plongées`** !
     - **Bloc personnel** : inspection visuelle TIV annuelle + réépreuve hydraulique légale.
     - **Aide-mémoire Lestage par Configuration** (ex. *« Mer Rouge Alu S80 + 5mm = 6 kg ; Méditerranée Acier 15L + Humide 7mm = 5 kg ; Étanche trilaminée = 10 kg »* — l'info que TOUS les plongeurs oublient d'un voyage à l'autre !).
     - **Règle cabine avion (`cabinAllowed`)** : Ordinateur + Phare plongée Li-Ion (`sécurité interrupteur verrouillé`) **en cabine uniquement** ; Couteau/cisaille en **soute uniquement**.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap retour bateau** : *Visibilité (>20m / 10m / <5m)* · *Thermocline (ex. 16°C à -22m)* · *Courant sur le sec* · *Espèce majeure vue (Pokédex)*.
   - **Règles Compas Dive Trip** : **Bloquer automatiquement toute étape avion ou passage de col `> 800 m` dans les `24 heures` suivant la dernière plongée prévue du séjour** (journée tampon terrestre obligatoire la veille du vol retour !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Étale PM 10h45 · Houle 0,3m · EAN32 MOD = 33,7 m (PpO2 1.4)`
    - `LiveEyePreview` : `Profil de l'Épave (-18 à -34 m) + Courbe Étale de Marée + Espèces site`
    - `GearOfTheDayPill` : `Mémo Lestage : 15L Acier + Semi-étanche 7mm = 6 kg · Parachute palier`
    - `SessionPrimaryKpis` : `Import Ordi : Max 32,4 m · 46 min · RMV 13,8 L/min · Palier 5m OK`
    - `SafetyRedFlagBanner` : `COMPTEUR NO-FLY ACTIF : Vol / Col >800m interdit pendant encore 19h20`
    - `CommunitySpotPulse` : `Visibilité 18m · Thermocline 15°C à -24m · 3 Mérous bruns au sec`
    - `ShareTrophyCard` : `Plongée #142 · Épave Le Donator · -32,4 m / 46 min · RMV 13,8 L/min`

---

### `freediving_snorkeling_spear` — Apnée, Snorkeling Récifs & Chasse Sous-Marine

1. **Culture, Codes & Jargon d'Initié** :
   - **3 univers frères sans bouteille** :
     1. **Apnée sportive (AIDA / CMAS)** : Poids constant (`CWT / Bi-palmes CWTB`), Immersion libre sur câble (`FIM`), Sans palmes (`CNF`), Statique (`STA`) & Dynamique (`DYN`), *compensation Frenzel / Mouthfill*.
     2. **Randonnée palmée / Snorkeling récifs** : Exploration surface PMT (*Palmes-Masque-Tuba*) et Pokédex corallien/méditerranéen.
     3. **Chasse sous-marine (*Spearfishing*, FCSMP / FNPSA)** : *Agachon* (immobile caché au fond), *Indienne*, *Coulée*, *À trou*.
   - **Règle n°1 sacrée mondiale de l'apnée** : **« NEVER DIVE ALONE — ONE UP, ONE DOWN »** (un apnéiste descend, le binôme reste en surface les yeux rivés sur lui et l'accueille dans les **30 secondes critiques post-émersion** où survient `90 %` des syncopes hypoxiques *Samba / Blackout* !).
   - **Faux-pas d'amateur à bannir** : Encourager l'hyperventilation forcée avant une apnée (qui fait chuter le $\text{CO}_2$ déclencheur de l'envie de respirer sans ajouter 1 % d'$\text{O}_2$, provoquant la syncope sans aucun signe d'alerte !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : Apps de tables **STAmina** payantes, réglementations de chasse sous-marine (zones interdites, jachères hivernales mérou/corb/homard/bar, mailles légales de capture en cm) dispersées dans des dizaines d'arrêtés préfectoraux illisibles !
   - **Killer Feature LKDV `0 €`** :
     1. **Générateur Vocal Gratuit de Tables $\text{CO}_2$ (réduction repos) & $\text{O}_2$ (allongement apnée)** à sec pour s'entraîner sur son canapé (strictement à sec hors de l'eau en solo !).
     2. **Mode Snorkeling Pokédex Marin** (espèces probables sur la crique à `0–5 m` via `iNaturalist`).
     3. **Réglette Légale & Éthique Chasse Sous-Marine** : réserves marines interdites sur la carte + mailles minimales officielles + moratoires espèces protégées (**Mérou brun, Corb, Grande Nacre, Dattes de mer : interdiction stricte !**) + rappel **bouée à pavillon Croix de Saint-André / Alpha obligatoire** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Indice Eau Cristalline (`1 à 5★`)** : Absence de houle de bord sur les rochers (`< 0,5 m`), absence de crue boueuse d'embouchure les 48h précédentes, soleil haut pénétrant l'eau (`10h–15h`) et faible courant.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Syncope de remontée dans les `7 derniers mètres` (*Shallow Water Blackout*)** due à la chute par deux de la pression partielle alvéolaire d'$O_2$ entre `-10 m` ($2\text{ bar}$) et la surface ($1\text{ bar}$) + **Surlestage mortel** (l'apnéiste doit être **positivement flottant dans les `10 premiers mètres`** afin de remonter passivement vers l'air s'il perd connaissance vers la surface ! Ceinture caoutchouc à boucle largable Marseille obligatoire + **tuba retiré de la bouche avant la descente** pour ne pas créer de voie d'eau vers les poumons en cas de syncope !).
   - **Hélice de bateau hors-bord** : bouée de signalisation rouge à pavillon visible à `300 m` obligatoire en France (plus marquage de coupe de la nageoire caudale inférieure des prises contre la revente illégale + **interdiction absolue du fusil avec bouteille et de la chasse de nuit** !). Secours : `196` CROSS.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` (montre apnée *Freedive mode* sampling `1 s` : nombre de descentes, profondeur max, durée d'apnée vs **ratio de récupération surface `>= 2× à 3× le temps d'apnée`** pour prévenir les accidents de décompression de l'apnéiste type *Taravana* !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Nombre d'apnées` · `Apnée max (Profondeur m & Durée min:sec)` · `Respect du Ratio de Récupération Surface (ex. >= 3× temps fond)`.
   - **Alarme vitale anti-Taravana** : En chasse ou apnée répétée `> 15–20 m`, si l'intervalle de surface est `< 2× temps d'immersion` (ou `< Profondeur / 5` en minutes au-delà de `30 m`), l'analyse signale le risque neurologique de **Taravana** !
   - **Métriques INTERDITES** : Inciter aux records d'apnée en piscine ou en mer sans binôme certifié coché au préalable.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `seamark:type=marine_reserve|restricted_area|rock|wreck` ``, `` `natural=reef|cape|bay` ``, sentiers sous-marins balisés (`` `route=canoe` `` / bouées pédagogiques Parcs Marins).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement Apnée/Chasse (`LKDV_GEAR_TAXONOMY`)** : Combinaison **néoprène refendu intérieur (*Open-cell*) deux-pièces sans zip** (`3 mm`, `5 mm`, `7 mm` — s'enfile à l'eau savonneuse tiède !), masque petit volume interne, ceinture marseillaise élastique caoutchouc, palmes longues carbone/fibre, **longe (*lanyard*) câble en apnée verticale**, planche/bouée pavillon + dague sécurité coupe-fil. Contrôle d'usure des **sandows caoutchouc et obus Dyneema** d'arbalète (un obus usé qui lâche à l'armement tranche les doigts !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Visibilité cristal (>15m)* · *Eau laiteuse / Thermocline haute* · *Trafic bateaux rapide (rester groupés bouée)* · *Observation Tortue / Raie / Poulpe (Pokédex)*.
   - **Règles Compas** : Flouter les pierres secrètes des chasseurs/apnéistes (`250–500 m`) tout en partageant la visibilité générale de la baie et les espèces protégées au Pokédex !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Eau claire · Houle 0,2m · Hors Réserve Marine vérifié · Eau 21°C`
    - `LiveEyePreview` : `Limites exactes Zone Interdite Parc Marin + Visibilité signalée`
    - `GearOfTheDayPill` : `Refendu 5mm + Lestage neutre à -10m (4 kg) + Bouée Pavillon + Binôme`
    - `SessionPrimaryKpis` : `34 Apnées · Max -18,4 m (1'42") · Récup surface respectée (moy 3,4×)`
    - `SafetyRedFlagBanner` : `JAMAIS SEUL (One Up, One Down) · Retirer tuba sous l'eau · Zéro hyperventilation`
    - `CommunitySpotPulse` : `Visi 15m sur le tombant · Zéro méduse · Banc de sars & poulpe`
    - `ShareTrophyCard` : `Session Apnée & Récif · 34 descentes (Max -18,4 m) · 6 espèces Pokédex`
