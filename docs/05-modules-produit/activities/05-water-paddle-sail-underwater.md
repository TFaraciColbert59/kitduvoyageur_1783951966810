# 05 · Pagaie, voile, nage et immersion

Marchés et prix relevés le 3 décembre 2026. Les trois irritants de chaque fiche sont des témoignages identifiables, parfois sur des versions antérieures. L’échantillon ne mesure pas leur fréquence. Les indices LKDV proposés ici servent à comparer des créneaux dans une pratique et une enveloppe déjà définies. Une fermeture, une alerte applicable ou une condition de sécurité non renseignée prime sur toute note. Pour chaque observation, afficher source, lieu, heure UTC et vieillissement. Voir les [licences, limites et replis par pays](00-open-data-zero-euro-catalog.md). Pour OSM, interroger les tags dans une emprise locale, par exemple `[out:json][timeout:15];nwr["natural"="beach"]({{bbox}});out center;` dans Overpass Turbo. Respecter les quotas ou lire un extrait local.

**Choisir le bon référentiel.** Un débit en m³/s s’applique à une station et à un tronçon. Une cote en mètres dépend de son zéro. Une hauteur d’eau prédite au port ne donne pas l’heure de l’étale du courant dans la passe. Les modèles mondiaux donnent du contexte au large ; les sondes, crues, lâchers, fermetures et consignes sanitaires exigent une source locale. Pour les sources terrestres, couvertures et secours, voir aussi [Hub’Eau](https://hubeau.eaufrance.fr/page/api-hydrometrie), [NOAA](https://api.tidesandcurrents.noaa.gov/api/prod/) et [112 dans l’UE](https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm).

<a id="kayak_sea_lake"></a>

### `kayak_sea_lake` — Kayak de mer et de lac

1. **Culture, Codes & Jargon d’Initié** — Kayak ponté avec caissons, kayak sit-on-top et biplace. Distinguer cap à la boussole et route fond COG, vitesse surface et SOG. Le fetch est la distance d’eau libre où le vent forme les vagues. Renverse du courant et pleine mer ne sont pas synonymes. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [Échange entre kayakistes sur les marées](https://www.ukriversguidebook.co.uk/forum/viewtopic.php?t=94082).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Afficher le courant au passage exposé, puis remettre au proche une fiche autonome de retour avec heures locales et point de rendez-vous.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Calculer v_fond projetée=v_surface estimée + courant projeté sur la direction du tronçon (en kn, 1 NM=1 852 m). Pour la traversée, construire la somme vectorielle complète. Durée=d/v_fond si positive. Indice temps=100×min(1,temps disponible/temps de route avec pauses). Si retour non calculable, courant traversier supérieur à la capacité renseignée, rive de repli fermée ou groupe hors enveloppe : bloquer la suggestion. Lac : absence de marée, prendre vent + fetch et sortie sous le vent. Consulter `currents_predictions`, mesure, bouée, webcam du port. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Vent contre courant aux caps, clapot court, hypothermie après dessalage, visibilité faible d’un kayak pour les navires. Donner plan de route à terre et observer les fermetures de colonies. France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `POCKET_VOICE_LOCKSCREEN`. Téléphone étanche accessible sur soi en conditions compatibles ; un téléphone dans un caisson fermé ne sert pas au dessalage. Boussole de pont et carte hors ligne, balises vocales discrètes au repos.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **SOG en kn, écart à la route en m, heure prévue au prochain abri.** Dérive latérale = composante de la vitesse perpendiculaire au trajet. Après session, partager temps pagayé/temps à terre et comparer passage réel à l’heure de courant prévu. Aucune conversion automatique SOG→vitesse de pagayage.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Caps, anse de repli, laminaires, ferries, côte d’accostage. `leisure=slipway`, `seamark:type=harbour`, `natural=beach` ; topographie et bathymétrie locales séparées. Exclure les débarquements interdits.

8. **Matériel, Quiver & Usure Intelligente** — Si risque d’immersion froide, consulter tenue d’immersion et gilet adaptés au milieu, vérifier accès aux moyens d’alerte, caissons, pagaie de secours et matériel de vidage. Contrôle des trappes/jupes avant départ ; tracer dommages après choc.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Clapot au cap / Courant contraire / Cale ouverte / Brouillard. Comparer heures de passage dans les deux sens et arrêt du plus lent. Prévoir taxi ou remorque si groupe termine en B, pas de traversée imposée par la réservation.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge de temps au cap
   - `LiveEyePreview` → bouée + station de courant
   - `GearOfTheDayPill` → gilet et tenue d’immersion
   - `SessionPrimaryKpis` → SOG · écart · ETA abri
   - `SafetyRedFlagBanner` → retour contre courant impossible
   - `CommunitySpotPulse` → clapot, cale, brouillard
   - `ShareTrophyCard` → traversée en milles nautiques

<a id="kayak_whitewater"></a>

### `kayak_whitewater` — Kayak d’eau vive et rafting

1. **Culture, Codes & Jargon d’Initié** — Bac, stop dans un contre, reprise, veine, rouleau, rappel, siphon, arbre en travers. Classes I à VI et subdivisions de V selon American Whitewater ; une difficulté ponctuelle et l’engagement continu sont deux axes distincts. En raft, la composition de l’équipage et le guide changent la lecture. [American Whitewater, échelle internationale I–VI](https://www.americanwhitewater.org/explore/safety/international-scale-of-river-difficulty/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Associer le limnigraphe exact et les obstacles déclarés à une section nommée, avec embarquement, débarquement et navette hors ligne.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Lire la station rattachée au topo : Hub’Eau `code_station`, `grandeur_hydro=Q`, `resultat_obs`, `date_obs`, convertir les L/s en m³/s (/1000). USGS débit 00060 en ft³/s (×0,02831685 en m³/s). Filtre = Q_min≤Q≤Q_max du topo à cette station + absence de lâcher imprévu + dernière mesure valide + reconnaissance du passage modifié. Afficher la progression dans la fenêtre en %=100×(Q−Qmin)/(Qmax−Qmin) avec sens de variation ; 100 % ne vaut pas « meilleur ». Hors couverture, repère de rive local documenté, autrement inconnu. [Hub’Eau, hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie) · [USGS, paramètres des stations](https://waterservices.resolve.usgs.gov/docs/dv-service/daily-values-service-details/) · [Ministère, lâchers et eau vive](https://www.mer.gouv.fr/gestes-et-conseils-pour-les-loisirs-nautiques-en-eau-douce).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Rappel de déversoir, branche qui filtre l’eau, pied coincé dans un bloc, lâcher en amont et étage de bassin mal sélectionné. Ne jamais présenter un déversoir comme franchissable par défaut. Toute obstruction récente ou fermeture suspend le routage du tronçon. [American Whitewater, échelle internationale I–VI](https://www.americanwhitewater.org/explore/safety/international-scale-of-river-difficulty/). En France et dans l’UE, 112. Donner rive, accès routier, dernier point vu et nombre de personnes. Ailleurs charger le numéro local hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `POCKET_VOICE_LOCKSCREEN`. Écran au sec dans un contenant adapté, consignes consultées aux contres ou en portage. La reconnaissance à pied crée un segment distinct.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Débit de référence, temps jusqu’au débarquement, passages portés.** Journal par rapide, débit et cote ; pente moyenne de section=100×perte altitude/longueur horizontale si topo fiable. Ne pas dériver une classe de la pente ou du débit. Exclure FC comme mesure du risque hydraulique.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte de section orientée aval, rive gauche/droite dans le sens du courant. `waterway=rapids`, `waterway=weir`, `waterway=dam`, `leisure=slipway`. Projeter zone d’échappatoire hors du courant avec accès autorisé.

8. **Matériel, Quiver & Usure Intelligente** — Casque et gilet conçus pour l’eau vive, rien de libre pouvant accrocher. Si choc de casque ou gilet endommagé, isoler pour contrôle fabricant. Sac de sécurité pour équipe formée ; distinct de la longe ou du leash de lac. Usure en impacts et inspections, fond et tubes de raft en abrasions.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Arbre en travers / Niveau monte / Portage ouvert / Accès condamné. Faire confirmer navette à l’arrivée et heure de lâcher ; conserver du temps de reconnaissance et portage pour chaque passage au-delà de l’expérience du groupe.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Q et tendance du tronçon
   - `LiveEyePreview` → limnigraphe + observation amont
   - `GearOfTheDayPill` → casque et gilet eau vive
   - `SessionPrimaryKpis` → débit · ETA sortie · portages
   - `SafetyRedFlagBanner` → siphon, rappel ou obstacle nouveau
   - `CommunitySpotPulse` → embâcle et sentier de portage
   - `ShareTrophyCard` → sections naviguées et portées

<a id="packraft"></a>

### `packraft` — Packraft, itinérance marche–rivière

1. **Culture, Codes & Jargon d’Initié** — Le portage fait partie du voyage : mise à l’eau, transition de gonflage, débarquement, dégonflage puis retour sur sentier. Distinguer version pontée, auto-videuse et eau calme, charge utile et masse du bateau plié. La classe de rivière reste attachée au tronçon. [American Packrafting Association, code de sécurité](https://www.packraft.org/pages/education/packraft-safety-code) · [American Whitewater, échelle internationale I–VI](https://www.americanwhitewater.org/explore/safety/international-scale-of-river-difficulty/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Une trace et un horaire départ/arrivée séparant portage, temps de transition et phase nautique, avec option marche intégrale.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Budget journalier T=Σ d_marche/v_marche chargée + Σ d_eau/v_fond locale + temps de gonflage/portages/arrêts. Score marge=100×(T_jour−T)/T_jour, négatif si trop long. Débit hors intervalle local ou non mesuré, charge supérieure à la notice ou sortie absente → proposer variante à pied. Vérifier Q et tendance, pluies amont, route de sortie, temps de jour. [Hub’Eau, hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie) · [American Packrafting Association, code de sécurité](https://www.packraft.org/pages/education/packraft-safety-code).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — La faible masse rend l’embarcation sensible au vent. Charge mal fixée, fermeture de caisson, crue entre approche et embarquement, absence de sortie avant un obstacle. Vérifier à nouveau la rivière à la mise à l’eau. En France et dans l’UE, 112. Donner rive, accès routier, dernier point vu et nombre de personnes. Ailleurs charger le numéro local hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `ITINERANT_BASECAMP`. Écran poche sur sentier puis protégé sur la rivière. Boutons « gonflage » et « débarqué » au sec, plan A/B sur carte papier ou locale.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps de portage, temps sur l’eau, marge de jour.** Affecter GNSS à des modes avec événements manuels et suggestion par proximité de la rive. Compter le D+ de marche séparément. Ne pas classer tout le circuit en kilomètres de kayak.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Superposer sentiers, profils de charge, accès à l’eau et replis avant obstacles. `highway=path`, `waterway=river`, `canoe=portage` si renseigné. Une rive privée ne devient pas un accès par proximité géométrique.

8. **Matériel, Quiver & Usure Intelligente** — Peser charge embarquée réelle, comparer au modèle `embarcation_pagaie_packraft`, adapter thermique à immersion et non à marche chaude. Lister pagaie démontable, gilet et kit réparation compatible tissu/valve. Contrôler coutures après raclage, zip selon notice.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Gonflage possible / Débarquement invisible / Rive privée / Eau trouble en hausse. Simuler portage aux deux extrémités, accès transports avec sac mouillé, séchage et heure de dernier bus. Réserver une seconde sortie amont de l’obstacle.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge de jour marche + eau
   - `LiveEyePreview` → Q et photo de mise à l’eau
   - `GearOfTheDayPill` → embarcation et charge vérifiées
   - `SessionPrimaryKpis` → portage · eau · lumière
   - `SafetyRedFlagBanner` → sortie introuvable
   - `CommunitySpotPulse` → état des transitions
   - `ShareTrophyCard` → itinérance en deux modes

<a id="canoe_bivouac"></a>

### `canoe_bivouac` — Canoë-camping, lacs et rivières en autonomie

1. **Culture, Codes & Jargon d’Initié** — Canot ouvert en tandem, équipier d’étrave et barreur arrière. Un portage simple, double ou triple change les kilomètres réellement parcourus. Le fetch d’un grand lac compte davantage que son seul périmètre. Une île de graviers n’est pas automatiquement un bivouac. [Parcs Canada, pagayer à Kejimkujik](https://parks.canada.ca/pn-np/ns/kejimkujik/securite-safety/pagayer-paddling).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Afficher le temps de portage chargé et le dernier camp autorisé avant la traversée exposée.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Pour p transports en relais le long d’un portage de longueur L, distance à pied=(2p−1)L par personne réalisant tous les retours. Exemple p=2, L=1,2 km → 3,6 km. Tétape=temps d’eau + temps de portage chargé/vide mesurés + pauses. Fenêtre restante < Tétape ou camp non disponible → raccourcir. Croiser vent de lac, niveau, disponibilité et règlement du parc. En rivière surveiller Q. [Parcs Canada, pagayer à Kejimkujik](https://parks.canada.ca/pn-np/ns/kejimkujik/securite-safety/pagayer-paddling) · [Hub’Eau, hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Vent de travers sur eau libre, eau froide, île inondable la nuit, bois noyé, contamination interbassins. Choisir camp autorisé au-dessus des niveaux attendus et vérifier nettoyage/séchage ou inspection obligatoire locale. [Parcs Canada, pagayer à Kejimkujik](https://parks.canada.ca/pn-np/ns/kejimkujik/securite-safety/pagayer-paddling). En France et dans l’UE, 112. Donner rive, accès routier, dernier point vu et nombre de personnes. Ailleurs charger le numéro local hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `ITINERANT_BASECAMP`. Dans le bidon étanche sur l’eau, carte papier à portée et moyen d’alerte sur soi. Synchronisation des étapes au camp, batterie réservée au trajet restant.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps avant camp, kilomètres de portage réellement marchés, volume de charge.** Mesurer vitesse d’eau avec équipage chargé, la médiane des étapes similaires donne l’estimation du lendemain. Séparer portages et haltes ; vitesse moyenne globale et D+ du lac masqués.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte des portages et camps officiels, rives exposées selon vent, points de ravitaillement. `tourism=camp_site`, `highway=path`, `waterway=weir`. La présence du tag camping ne réserve pas un emplacement.

8. **Matériel, Quiver & Usure Intelligente** — Deux gilets pour deux occupants, bidons/Sacs arrimés selon milieu sans boucles exposées. Si p>1, répartir les sacs en charges portables et garder eau/abri accessibles au premier trajet. Inspection des pointes, siège, pagaie de rechange, bandes d’étrave après portage.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Camp occupé / Portage boueux / Lac moutonne / Eau potable fermée. Limiter l’étape à la vitesse chargée réelle, prévoir journée de vent et portage avant barrage. Saisir règles feu, quotas de parc, retour du loueur et place du canoë sur remorque.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → étape faisable avant camp
   - `LiveEyePreview` → vent lac et niveau
   - `GearOfTheDayPill` → bidons et gilets équipage
   - `SessionPrimaryKpis` → ETA camp · portage · volume
   - `SafetyRedFlagBanner` → camp inondable ou fermé
   - `CommunitySpotPulse` → occupation et portages
   - `ShareTrophyCard` → journal du camp et de l’étape

<a id="stand_up_paddle"></a>

### `stand_up_paddle` — Stand-up paddle de randonnée et de course

1. **Culture, Codes & Jargon d’Initié** — All-round, touring, 14 pieds de race, beach race avec virages de bouées. Cadence d’un seul pagayeur qui change de côté, rapport longueur/largeur, tenue de cap et row (écart latéral). Une planche gonflable peut être une planche de course. [Starboard, caractéristiques et pression](https://star-board.com/pages/frequently-asked-questions-sup).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Conseil de leash par milieu et sortie de repli sous le vent, avec chronos de bouées en course.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Calculer temps aller-retour à partir des vitesses du pratiquant au vent et sous le vent. Score=100×min(1,fenêtre/temps prévu). En parallèle, bloquer la suggestion si dérive vers le large sans repli, débit non reconnu ou absence de l’équipement du milieu. Vent `wind_speed_10m` et rafales, marégraphe/limnigraphe, station locale, contrôle visuel des moutons. [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml) · [Hub’Eau, hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Un leash cheville/piéd accroché en rivière peut maintenir le pagayeur sous l’eau. Choix du leash selon courant, obstacles et compétence ; une ceinture à largage rapide requiert formation et vérification, certains sites imposent de naviguer sans leash. Bouée de flottabilité adaptée. [Paddle UK, choix selon milieu](https://paddleuk.org.uk/wp-content/uploads/shared-files/british-canoeing-central-documents/Information-Sheet-2020-SUP-Safety-Choosing-the-right-leash.pdf). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. La pagaie occupe les deux mains, téléphone de secours étanche accessible sur la personne. Pas de suivi d’écran debout dans le clapot.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Cadence (coups/min), temps par bouée, vitesse fond.** Distance par coup=d/n_coups dans un tronçon sans dérive significative ; signaler courant si on ne l’a pas retiré. En balade remplacer les splits de course par le temps vers la rive. Exclure D+ du plan d’eau.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — En balade afficher rive sous le vent, zones interdites et accès autorisés. `leisure=slipway`, `waterway=weir`, `natural=beach`. Parcours race à bouées temporaires fourni par l’organisateur.

8. **Matériel, Quiver & Usure Intelligente** — Une planche Starboard concernée par sa FAQ indique 15–18 PSI ; lire la valeur de la plaque pour chaque autre modèle. Adapter fixation/pagaie à stabilité, bateau et milieu. Inspecter valve, boîtier de dérive, collages et leash après traction anormale. [Notice Starboard](https://star-board.com/pages/frequently-asked-questions-sup).

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Vent de terre / Clapot de bateaux / Végétation accrochante / Accès libre. Prévoir circuit avec retour au vent vérifié et observer la direction réelle au départ. Gonflable en sac et rigide de 14 pieds demandent deux solutions de transfert distinctes.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge retour et dérive
   - `LiveEyePreview` → balise et vue du plan d’eau
   - `GearOfTheDayPill` → gilet et attache adaptés
   - `SessionPrimaryKpis` → cadence · temps bouée · vitesse fond
   - `SafetyRedFlagBanner` → attache inadaptée au courant
   - `CommunitySpotPulse` → vent et accès
   - `ShareTrophyCard` → parcours et coups de pagaie

<a id="rowing_outdoor"></a>

### `rowing_outdoor` — Aviron de couple, de pointe et de mer

1. **Culture, Codes & Jargon d’Initié** — En couple, deux avirons par rameur (1x, 2x, 4x). En pointe, un aviron par personne (2−, 4−, 8+). Le + indique un barreur. Différencier bassin de ligne, tête de rivière au temps et coastal/beach sprint avec départ à terre. Faux-pas : traiter le coup comme deux coups en couple. [British Rowing, RowSafe](https://www.britishrowing.org/wp-content/uploads/2024/06/British_Rowing_2024_RowSafe.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — CrewNerd. Accès 1,99 $/mois, 15,99 $/an ou 49,99 $ à vie. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — split 500 m instable (2★, 05-03-26, 13816863535), acquisition GNSS quasi absente pendant une séance (1★, 27-11-25, 13448339497), écran d’accueil trop peu configurable (1★, 04-03-25, 12381448796). [Fiche et achats intégrés](https://apps.apple.com/us/app/id307935199) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=307935199/sortby=mostrecent/json). **Bascule LKDV.** Garder le split lisible lorsqu’un virage ou le courant modifie brutalement la vitesse et séparer les deux bords du bassin.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Choisir programme club : autorisation du responsable, sens de circulation, visibilité acceptable, courant/vent dans les limites écrites pour le bateau et l’équipage. Indice pratique=25×nombre de ces 4 points confirmés, et afficher « briefing incomplet » tant que le total <100. Une fermeture bloque indépendamment. Mer : hauteur/période au débarquement et heure de marée ; rivière : station Q et repère au ponton. [Hub’Eau, hydrométrie](https://hubeau.eaufrance.fr/page/api-hydrometrie) · [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Le rameur tourne le dos au déplacement : collision avec ponton, pile, trafic. Les talons des chaussures doivent se libérer au chavirage. Inspecter les retenues sur chaque poste avant mise à l’eau. [Alerte retenues de talon](https://www.britishrowing.org/wp-content/uploads/2022/05/Safety-Alert-Heel-Restraints.pdf). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `LIVE_PHONE_HUD`. Console fixée au bateau et lisible depuis la coulisse, protections anti-chute, consultation sans lâcher les avirons. Ramure de mer : priorité à la veille du barreur.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Cadence en coups/min, temps aux 500 m, distance par coup.** Δt500=500/v_fond(m/s). Mètres/coup=60v/cadence. Après, comparer deux manches inversées ou courant mesuré, en indiquant vent et équipage. Exclure les watts calculés avec la loi du RowErg sur eau réelle.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Bassin, sens de circulation, arches du pont, chenal commercial et pontons. `sport=rowing`, `man_made=pier`, `waterway=river`. Référentiel mer : marée et marques de parcours temporaire du club.

8. **Matériel, Quiver & Usure Intelligente** — Si nouvelle coque de club, restaurer entraxe, inboard et hauteurs réellement enregistrés pour l’équipage. Compter km coque et heures de coulisse, rechercher jeux de dames de nage après choc. Retenue endommagée → embarcation indisponible.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Bassin encombré / Débris flottants / Ponton glissant / Couloir fermé. Planifier autour du créneau du club, de la présence du barreur, des sens de circulation et du chariot de mise à l’eau. Réserver rack ou remorque pour la coque la plus longue.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → briefing de bassin renseigné
   - `LiveEyePreview` → mesure de débit et vue du ponton
   - `GearOfTheDayPill` → réglage coque et retenues
   - `SessionPrimaryKpis` → cadence · split 500 · m/coup
   - `SafetyRedFlagBanner` → trafic ou retenue défectueuse
   - `CommunitySpotPulse` → couloirs et débris
   - `ShareTrophyCard` → 500 m contextualisé par courant

<a id="indoor_rowing"></a>

### `indoor_rowing` — Ergomètre d’aviron, RowErg et rameur FTMS

1. **Culture, Codes & Jargon d’Initié** — Split en min:s/500 m, stroke rate en coups/min, damper et drag factor différents. Le volet règle l’arrivée d’air, le moniteur estime le ralentissement du volant. Un même chiffre de volet sur deux machines ne garantit pas la même résistance. [Concept2, calcul de l’allure](https://www.concept2.com/training/pace-calculator).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — ErgData. Application Concept2 gratuite. Le verrou est la compatibilité avec le moniteur et son protocole. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — intervalles trop longs à programmer (1★, 02-11-26, 14741885846), dialogue FC bloquant l’affichage en plein effort (2★, 18-10-26, 14683317337), retour au menu entre deux séances historiques (2★, 15-09-26, 14554636189). [Fiche et achats intégrés](https://apps.apple.com/us/app/id561716382) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=561716382/sortby=mostrecent/json). **Bascule LKDV.** Session locale sans compte, compatible aussi avec un rameur Rower Data. Signaler chaque champ absent plutôt que le remplir par un zéro.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Disponibilité technique=25×(machine sélectionnée + métrique de cadence reçue + split ou puissance reçu + plan d’intervalle chargé), booléens 0/1. Deux notifications manquées de suite déclenchent un état de liaison à confirmer selon fréquence négociée. Repli universel : temps et distance saisis sur le moniteur. Un PM5 peut utiliser le protocole Concept2, vérifier ses services BLE ; FTMS 0x1826 et Rower Data 0x2AD1 si exposés. Météo, webcam et marée sans pertinence en salle. [Bluetooth SIG](https://www.bluetooth.com/wp-content/uploads/Files/Specification/HTML/Assigned_Numbers/out/en/index-en.html) · [ErgData](https://www.concept2.com/ergdata).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Assurer stabilité de la machine, liberté du siège, pieds correctement ajustés et surface dégagée à l’arrière. Malaise ou douleur inhabituelle : interrompre, appeler le personnel et les secours adaptés. En France et dans l’UE, 112. Donner rive, accès routier, dernier point vu et nombre de personnes. Ailleurs charger le numéro local hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `STATIONARY_SPOT_LOGGER`. Téléphone sur support proche du moniteur, liaison BLE sans dépendance au GPS. Départ/reprise via console ; ne pas effacer l’intervalle pendant une panne de connexion.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Split/500 m, cadence, puissance.** Sur RowErg Concept2 P=2,8/(t500/500)³, temps en s. À 2:00/500 m, environ 203 W. Comparer les moyennes pondérées par durée de travail, isoler les récupérations. Algorithme propriétaire d’une autre marque → conserver ses watts natifs. Exclure D+, allure GPS et équivalence vitesse de coque. [Formule Concept2](https://www.concept2.com/training/pace-calculator).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Mode `N/A_INDOOR`. Une carte trouve la salle par `leisure=fitness_centre`, `indoor=yes` ; elle ne fabrique pas une trace pour un 2 000 m sur machine.

8. **Matériel, Quiver & Usure Intelligente** — Récupérer drag factor du PM s’il est diffusé. Enregistrer heures par machine, entretien de chaîne, rail, visserie selon son programme constructeur. Un rameur magnétique et un rameur à air ont des révisions différentes.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — PM disponible / BLE en panne / Rail à nettoyer / Salle complète. Planifier durée travail + toutes les récupérations + installation avant fermeture. En déplacement, rechercher la vraie marque du rameur avant de comparer un record.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → liaison et intervalles prêts
   - `LiveEyePreview` → diagnostic BLE du moniteur
   - `GearOfTheDayPill` → rameur et drag factor
   - `SessionPrimaryKpis` → split · cadence · watts
   - `SafetyRedFlagBanner` → machine instable ou siège bloqué
   - `CommunitySpotPulse` → disponibilité et état du rail
   - `ShareTrophyCard` → temps vérifié avec modèle de machine

<a id="sailing"></a>

### `sailing` — Voile légère, catamaran, croisière et mouillages

1. **Culture, Codes & Jargon d’Initié** — Dériveur, catamaran léger et croiseur habitable ne partagent ni tirant d’eau, ni autonomie. Près, travers, largue ; le vent apparent résulte de la différence vectorielle entre vent et vitesse du bateau dans le même référentiel. SOG/COG au fond, STW dans l’eau. VMG au vent ou vers la marque : préciser l’axe. Au mouillage, évitage et qualité de tenue priment sur les étoiles du port. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Navily. Le store FR affiche Premium 30 jours à 19,99 €. Les prévisions de protection au mouillage, les filtres et le mode hors connexion figurent dans [Navily Premium](https://www.navily.com/navily-premium). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — supplément constaté à la réservation (2★, 02-09-26, 14501232286), difficulté à faire rectifier une information de port (1★, 22-07-26, 14334475477), lenteur du fond de carte (2★, 30-05-26, 14123901612). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id881103205) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=881103205/sortby=mostrecent/json). **Bascule LKDV.** Conserver les fiches de mouillage hors ligne et présenter exposition, hauteur au plus bas et sens de rotation attendu du vent avec leurs sources.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Pour une crique, UKC estimée=sonde carte + hauteur prévue au même datum − tirant d’eau. Le chef de bord fixe marge, incertitude et distance aux dangers pour le bateau, la houle et la période. Si UKC ≤ marge ou fond non identifié ou arrêté de mouillage : écarter. Indice confort=100×(heures de nuit dans un secteur abrité renseigné/heures de nuit), avec drapeau de changement de vent. Dériveur : vérifier retour à la cale dans le créneau du club. NOAA `water_level`, `predictions`, `currents_predictions`, cartes à jour, avis aux navigateurs et caméra du port. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [Prévisions et limites NOAA](https://marinenavigation.noaa.gov/forecasts.html).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Renverse du vent et évitage sur voisin, chaîne sur herbier, marée qui découvre la cale, zone réglementée, homme à la mer et hélice. Cercle d’alarme du téléphone = signal de déplacement à confirmer, pas preuve de bonne tenue. Consulter réglementation de l’herbier et zones de mouillage organisé. France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `LIVE_PHONE_HUD`. Console étanche utilisable au mouillage ou par équipier, écran limité la nuit. En dériveur poches fermées et montre, aucun toucher pendant virement. Carte et moyens nautiques du bord restent autonomes.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **SOG (kn), VMG vers waypoint (kn), garde sous quille estimée (m).** VMG=SOG×cos(COG−relèvement waypoint), signée ; différencier le long trajet d’un bord de l’approche nette. En croisière après session comparer route prévue/route fond et durée au mouillage ; en dériveur, temps par bord. Exclure D+ et « autonomie réelle » déduite du téléphone.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — ENC officielles et restrictions de mouillage, sondes et datum lisibles à l’échelle de levé. `seamark:type=anchorage`, `leisure=marina`, `leisure=slipway`. OSM localise les services ; consulter instructions du port et cartes du bord pour la navigation.

8. **Matériel, Quiver & Usure Intelligente** — Selon tirant d’eau et type de fond, valider avec le bord l’ensemble chaîne, ancre et marge d’évitage. Contrôler gilet, gonfleur/cartouche selon notice, VHF et batterie. Dériveur : bout de remorquage et système de flottabilité selon la classe. Suivre heures de moteur et sollicitations du gréement séparées.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Mouillage rouleur / Bouée indisponible / Cale découverte / Vent tourne. Journal de quart, autonomie d’eau et date d’arrivée au port ; pour une traversée A→B vérifier marée de la passe à l’heure estimée et place de port réellement confirmée. Un retour de régate compte aussi le dérigage.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → heures abritées et marge UKC
   - `LiveEyePreview` → marégraphe, vent et avis portuaires
   - `GearOfTheDayPill` → mouillage et gilets
   - `SessionPrimaryKpis` → SOG · VMG · garde sous quille
   - `SafetyRedFlagBanner` → sondes/datum incompatibles
   - `CommunitySpotPulse` → bouées et mouillage rouleur
   - `ShareTrophyCard` → milles utiles vers l’escale

<a id="swim_pool"></a>

### `swim_pool` — Natation en piscine, bassin court et grand bassin

1. **Culture, Codes & Jargon d’Initié** — Petit bassin 25 m, grand bassin 50 m, 25 yd aux États-Unis. Une longueur est un aller ; un 100 m en 25 m fait 4 longueurs. Crawl, dos, brasse, papillon, éducatif et 4 nages. Départ « tous les 1:45 » = send-off incluant la récupération. Le CSS est une estimation par tests, pas un dosage médical. [World Aquatics, règlement 2026](https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — MySwimPro. Les achats Coach incluent 99 $ et 179,99 $ sur le store US selon l’offre, dont la période n’est pas précisée dans ces lignes. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — pertes à la synchronisation montre-téléphone (2★, 25-11-26, 14834740495), fin d’enregistrement en cours de séance (1★, 06-09-26, 14518842315), historique devenu inaccessible sans payer selon une nageuse ou un nageur (1★, 14-08-26, 14427802338). [Fiche et achats intégrés](https://apps.apple.com/us/app/id994386450) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=994386450/sortby=mostrecent/json). **Bascule LKDV.** Compter longueurs au mur, corriger une série de jambes et exporter le carnet même après désabonnement d’un service externe.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Score de faisabilité du programme=100×min(1,minutes de ligne disponibles/minutes requises). Piscine fermée ou absence de surveillance requise → créneau écarté. Vérifier longueur/unité, horaires municipaux, fermeture exceptionnelle et ligne réservée ; le dernier affichage à l’accueil prime sur l’horaire OSM. Aucun flux météo nécessaire. Repli hors connexion : longueur et séance saisies par le nageur.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Collision au départ plongé, ligne saturée, apnée compétitive en accès libre, malaise non vu entre deux longueurs. Suivre le règlement du bassin, appeler le maître-nageur. En urgence en UE, 112 ; partager adresse de la piscine et accès du bassin. [DAN, risques de plongée et de snorkeling](https://dan.org/health-medicine/travelers-medical-guide/travel-related-injuries/water-related-injuries-snorkeling-and-scuba-diving/).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Téléphone au casier. Paramétrer 25 m/50 m/25 yd sur le bord, verrouillage eau, lap au mur. En compétition vérifier si port de montre autorisé par le règlement de l’épreuve.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Allure /100 m ou /100 yd, longueurs, temps de récupération.** Distance=n×longueur ; détecter le virage par décélération, rotation puis poussée IMU. SWOLF=temps en s + mouvements comptés sur une longueur ; distinguer comptage bras/cycles, longueur et nage. Corriger éducatifs, pauses au milieu et changement de bassin ; aucune trace GPS à l’intérieur. [Étude de validité sur montres](https://pubmed.ncbi.nlm.nih.gov/39066072/).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte des équipements et entrée accessible : `leisure=swimming_pool`, `sport=swimming`, `wheelchair=yes`. Vérifier longueur et ouverture auprès de la piscine. Le nombre de lignes libres varie pendant l’entraînement.

8. **Matériel, Quiver & Usure Intelligente** — Choisir verres clairs en intérieur sombre, teintés si bassin extérieur très lumineux. Inspecter joint et élastique, rincer après chlore. Réserver palettes et plaquettes aux séances qui les autorisent, noter taille et type sans comptabiliser leur usage en kilomètres de course.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Ligne rapide pleine / Grand bassin fermé / Palmes autorisées / Horloge en panne. Allouer échauffement, séries, récupération, vestiaire et fermeture. Réserver ligne selon club et horaires publics du pays ; 25 yd ne devient pas 25 m au retour du voyage.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → minutes de ligne disponibles
   - `LiveEyePreview` → horaire et statut du bassin
   - `GearOfTheDayPill` → lunettes et matériel autorisé
   - `SessionPrimaryKpis` → allure/100 · longueurs · récup
   - `SafetyRedFlagBanner` → absence de surveillance requise
   - `CommunitySpotPulse` → occupation des lignes
   - `ShareTrophyCard` → série corrigée et longueur exacte

<a id="swim_open_water"></a>

### `swim_open_water` — Natation en eau libre, lac et mer

1. **Culture, Codes & Jargon d’Initié** — Boucle balisée, traversée, drafting et sighting (lever les yeux pour viser l’amer). Une distance à la bouée et la trajectoire effectivement nagée diffèrent. Fixer la convention de cadence : mouvements de bras individuels ou cycles bilatéraux. En épreuve, appliquer le règlement et la température mesurée du jour. [World Aquatics, règlement 2026](https://resources.fina.org/fina/document/2026/02/18/e6815ecc-06d9-4f0b-98e9-4c441cf5e6a3/2026-02-18_World-Aquatics_CR-Final.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — MySwimPro. Les achats Coach incluent 99 $ et 179,99 $ sur le store US selon l’offre, dont la période n’est pas précisée dans ces lignes. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — pertes à la synchronisation montre-téléphone (2★, 25-11-26, 14834740495), fin d’enregistrement en cours de séance (1★, 06-09-26, 14518842315), historique devenu inaccessible sans payer selon une nageuse ou un nageur (1★, 14-08-26, 14427802338). [Fiche et achats intégrés](https://apps.apple.com/us/app/id994386450) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=994386450/sortby=mostrecent/json). **Bascule LKDV.** Carte de boucle avec deux sorties réellement accessibles, bulletin sanitaire daté et traces GNSS dont les trous restent visibles.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Règle produit=25 points chacun pour zone ouverte, sortie de secours reconnue, accompagnement convenu, conditions dans la plage personnelle documentée. Toute interdiction sanitaire ou alerte météo empêche une proposition même à 75. Horaire courant/marée, température mesurée et vent au bord. L’AEE publie la qualité des sites européens sur des saisons ; demander l’avis sanitaire du jour de l’autorité locale et conserver la date du prélèvement. Hors Europe, consulter le gestionnaire ou afficher « qualité actuelle inconnue ». [AEE, eaux de baignade](https://www.eea.europa.eu/en/topics/in-depth/water/bathing-water) · [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Collision avec bateaux, dérive, surchauffe/froid, orage et contamination parfois invisible. La bouée de visibilité n’est ni gilet homologué ni accompagnateur. Ne pas publier les accès à une roselière protégée. France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Montre en surface de façon intermittente ; en brasse l’antenne peut rester immergée. Téléphone au sec à terre ou contenu fermé avec équipe, aucun tactile à la nage.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps d’eau, allure par tronçon validé, cadence bras/min.** Écart trajet=100×(D_GNSS−D_tracé)/D_tracé, interprétable seulement si les points valides couvrent la majorité de la boucle et que les bouées sont relevées. Ne pas interpoler une longue coupure pour attribuer un record. Exclure SWOLF par « longueur » en lac. [Étude montres/triathlon](https://pubmed.ncbi.nlm.nih.gov/39066072/).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte des zones de baignade, chenaux, prises d’eau, sorties et dernier prélèvement. `leisure=swimming_area`, `natural=beach`, `leisure=marina`. Rejeter une traversée de chenal réglementé par simple tracé direct.

8. **Matériel, Quiver & Usure Intelligente** — Choisir combinaison spécifique natation si autorisée par organisateur et température d’eau ; vérifier amplitude des épaules, fermeture et col. Bonnet visible, lunettes adaptées à la lumière, matériel d’équipe. Contrôler coutures, fuite d’air de la bouée et sangle après session.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Bouée déplacée / Bateaux dans la zone / Eau trouble / Sortie ouverte. Planifier en fonction de la fenêtre sanitaire et de surveillance, du courant au retour et du temps de nage mesuré. Navette et vêtements secs au point d’arrivée pour la traversée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → ouverture et statut sanitaire daté
   - `LiveEyePreview` → dernier prélèvement + bouée
   - `GearOfTheDayPill` → bonnet visible et combinaison autorisée
   - `SessionPrimaryKpis` → temps eau · allure valide · cadence
   - `SafetyRedFlagBanner` → trafic, fermeture ou eau inconnue
   - `CommunitySpotPulse` → bouées, visibilité et sorties
   - `ShareTrophyCard` → boucle et incertitude de distance

<a id="ice_cold_swimming"></a>

### `ice_cold_swimming` — Nage froide, ice swimming et Ice Mile

1. **Culture, Codes & Jargon d’Initié** — Le règlement IISA fixe une température maximale de **5,0 °C inclus** pour une nage Ice reconnue et un protocole de mesure. Ice Mile désigne un mile terrestre d’environ 1 609 m, jamais une cible proposée aux débutants. Une baignade froide de loisir n’est pas une performance homologuée. [IISA, règlement et mesure de température](https://internationaliceswimming.com/wp-content/uploads/2025/12/IISA-Swimming-Rules-and-Regulations-Final-1-Dec-2025.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — MySwimPro. Les achats Coach incluent 99 $ et 179,99 $ sur le store US selon l’offre, dont la période n’est pas précisée dans ces lignes. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — pertes à la synchronisation montre-téléphone (2★, 25-11-26, 14834740495), fin d’enregistrement en cours de séance (1★, 06-09-26, 14518842315), historique devenu inaccessible sans payer selon une nageuse ou un nageur (1★, 14-08-26, 14427802338). [Fiche et achats intégrés](https://apps.apple.com/us/app/id994386450) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=994386450/sortby=mostrecent/json). **Bascule LKDV.** Produire un journal privé d’exposition et d’assistance sans défis de durée, classement de froid ou objectif d’hypoxie.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Score documentaire uniquement=25×nombre de preuves présentes parmi mesure d’eau locale datée, encadrement du site, sortie assistée et lieu abrité de récupération. Seules 4/4 renseignent la logistique ; ne jamais calculer une durée de séjour sûre à partir des °C. Pour une épreuve IISA utiliser la procédure de thermométrie du règlement, pas la température de l’air, d’une montre ou du modèle de lac. Hors réseau, saisie des thermomètres et de l’officiel. [IISA, règlement et mesure de température](https://internationaliceswimming.com/wp-content/uploads/2025/12/IISA-Swimming-Rules-and-Regulations-Final-1-Dec-2025.pdf).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Choc froid à l’entrée, perte de dextérité, incapacité à sortir et poursuite du refroidissement après sortie. L’habituation individuelle est variable. Ne pas entrer seul ; si confusion, difficulté respiratoire ou effondrement, alerter immédiatement l’équipe/les secours. [Étude physiologique de Tipton et coll.](https://pubmed.ncbi.nlm.nih.gov/11072768/). En France et dans l’UE, 112. Donner rive, accès routier, dernier point vu et nombre de personnes. Ailleurs charger le numéro local hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Le bénévole à terre chronomètre entrée et sortie ; pas de manipulation demandée au nageur refroidi. En épreuve de piscine IISA, vérifier l’interdiction des montres. Journal privé après récupération.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Température mesurée, temps entrée–sortie, sortie confirmée par accompagnateur.** Mesurer durée entre événements indépendants et garder précision des sondes. Après sortie, consigner prise en charge observée et heure de fin de supervision selon l’équipe. Pas de « minutes par degré », calories, records de tolérance ni température centrale dérivée de la montre.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Tracer accès sous contrôle, sortie alternative, local chauffé et accès pour ambulance. `leisure=swimming_area`, `amenity=shelter`, `highway=steps`. Une géométrie ne garantit pas accès à travers la glace.

8. **Matériel, Quiver & Usure Intelligente** — Vêtements secs ouverts, abri sans déplacement long, tapis isolant et assistance de sortie. Au loisir, tenue choisie avec encadrement ; au sport homologué appliquer matériel de l’épreuve, y compris les règles spécifiques de sécurité. Gants qui n’accrochent plus à l’échelle ou rambarde glacée → suspendre le créneau.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Sortie glissante / Sonde vérifiée / Abri disponible / Session encadrée fermée. Retenir sessions organisées et durée de surveillance post-sortie prévue par l’équipe. Ne pas enchaîner une immersion avec un transfert immédiatement imposé ; poser la question du transport du nageur et de ses vêtements.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → préparation 0–4 pièces vérifiées
   - `LiveEyePreview` → sondage d’eau officiel daté
   - `GearOfTheDayPill` → vestiaire sec et abri
   - `SessionPrimaryKpis` → T° mesurée · temps · sortie confirmée
   - `SafetyRedFlagBanner` → sortie ou supervision manquante
   - `CommunitySpotPulse` → glace et présence du groupe
   - `ShareTrophyCard` → journal privé sans classement

<a id="scuba_diving"></a>

### `scuba_diving` — Plongée bouteille, carnet loisir et technique

1. **Culture, Codes & Jargon d’Initié** — Palanquée, pression de bloc (bar), temps fond et temps total, surface interval, gaz et paliers consignés par l’ordinateur. Une qualification PADI/SSI, une aptitude française PE/PA et une qualification technique ont des domaines distincts. Garder l’intitulé, l’agence et le cadre local. Le carnet ne convertit pas un brevet en autorisation. [DAN, risques de plongée et de snorkeling](https://dan.org/health-medicine/travelers-medical-guide/travel-related-injuries/water-related-injuries-snorkeling-and-scuba-diving/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Garmin Dive. Carnet gratuit, import automatique réservé aux ordinateurs compatibles. Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — profil de remontée trop peu détaillé (1★, 26-05-26, 14110724982), partage limité à une photo peu informative (3★, 03-02-26, 13709091433), Descent Mk2S non détectée après passage sur iPhone (1★, 08-03-25, 12396703328). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id1461262794) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1461262794/sortby=mostrecent/json). **Bascule LKDV.** Importer le profil brut avec ordinateur, unités et gaz, joindre conditions de site puis exporter le journal à la demande du plongeur.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Pas d’étoiles de sécurité physiologique. Préparation=25×quatre validations de l’encadrant : site et conditions autorisés, binôme affecté, matériel/gaz contrôlés par les responsables, solution de secours identifiée. Inconnu ou fermeture → aucune suggestion. Bouée et courant mesurent la surface, pas la visibilité au fond ; observation du centre, état du mouillage, autorité maritime. Mer hors réseau, bulletin du port et fiche d’urgence. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [DAN, risques de plongée et de snorkeling](https://dan.org/health-medicine/travelers-medical-guide/travel-related-injuries/water-related-injuries-snorkeling-and-scuba-diving/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Accident de décompression, essoufflement, surpression, perte palanquée, trafic surface et altitude après plongée. Appeler immédiatement les secours en cas de symptômes, appliquer le plan de la structure. Délais indicatifs DAN après plongée loisir sans symptôme : ≥12 h après une plongée sans palier, ≥18 h après plongées multiples/jours ; après paliers requis, délai sensiblement plus long, suivre avis adapté et ordinateur. Aucun feu vert de vol délivré par l’app. [DAN, avion après plongée](https://world.dan.org/health-medicine/health-resource/health-safety-guidelines/guidelines-for-flying-after-diving/). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Source au poignet = véritable ordinateur de plongée du profil, ou carnet manuel en surface. Téléphone à bord, synchronisation après l’immersion. GPS uniquement à l’entrée / sortie si effectivement acquis.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps de plongée, profondeur maximale mesurée, gaz et pression restante observée.** Profil post-session en fonction du temps, changements de gaz et paliers **enregistrés**. Une estimation de consommation rétrospective si mono-bloc stable : RMV≈Δp_bloc×volume_bloc/(temps×pression_ambiante_moyenne/pression_surface), avec hypothèses d’unités cohérentes et pression ambiante pondérée par durée. Réservé au débrief sans fournir plan gaz/décompression. [DAN, consommation](https://dan.org/alert-diver/article/estimating-your-air-consumption/). Exclure D+ et route GPS sous l’eau.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte de surface montrant entrée/sortie, bouée, centre et accès secours ; hydrographie autorisée et profondeur référencée. `sport=scuba_diving`, `leisure=marina`, `seamark:type=mooring`. Masquer épave fragile et espèces signalées. Les paliers ne sont jamais dérivés du relief.

8. **Matériel, Quiver & Usure Intelligente** — Associer `kit_pmt_plongee_ordinateur`, modèle et firmware, dernier contrôle, révisions et échéances fabricant/pays pour détendeur et bloc. Si date légale ou révision applicable expirée, isoler le matériel pour le responsable. Ne pas inventer une inspection universelle « 100 plongées ». Protéger piles, lampes et documents pour le transport.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Visibilité faible / Courant fort / Bouée disponible / Site fermé. Réserver structure et documents selon niveau, météo et accès réel. Vérifier itinéraire routier d’altitude et vols avec le centre avant d’insérer l’étape suivante. Sorties non plongées pour l’accompagnant.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → briefing de palanquée vérifié
   - `LiveEyePreview` → capitainerie et observation du centre
   - `GearOfTheDayPill` → ordinateur + matériel contrôlé
   - `SessionPrimaryKpis` → temps · profondeur · gaz
   - `SafetyRedFlagBanner` → symptômes ou accès secours manquant
   - `CommunitySpotPulse` → visibilité, courant, fermeture
   - `ShareTrophyCard` → profil importé sans position sensible

<a id="freediving_snorkeling_spear"></a>

### `freediving_snorkeling_spear` — Apnée, snorkeling récifal et observation des zones de pêche sous-marine

1. **Culture, Codes & Jargon d’Initié** — En apnée sportive, CWT/CWTB (poids constant), CNF (sans palmes), FIM (immersion libre), DYN (dynamique) et STA (statique) s’identifient séparément. PMT de surface et balade récifale ne supposent aucune descente. En pêche de loisir, réserver le carnet aux conditions, réglementation, espèces protégées et zones d’exclusion. [DAN, spécificités de l’apnée](https://world.dan.org/alert-diver/article/freediving-safety-awareness/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Garmin Dive. Carnet gratuit, import automatique réservé aux ordinateurs compatibles. Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — profil de remontée trop peu détaillé (1★, 26-05-26, 14110724982), partage limité à une photo peu informative (3★, 03-02-26, 13709091433), Descent Mk2S non détectée après passage sur iPhone (1★, 08-03-25, 12396703328). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id1461262794) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1461262794/sortby=mostrecent/json). **Bascule LKDV.** Séparer séries apnée mesurées, carnet PMT en surface et vérification réglementaire datée du site. L’export conserve le binôme sans publier un récif.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Indice de préparation=25×(binôme qualifié convenu + sortie libre + conditions confirmées par encadrant + restrictions locales consultées). Absence de binôme pour l’apnée, fermeture ou zone de navigation conflictuelle → aucune suggestion. Comparer courant et heure de renverse au passage, observations de visibilité en mètres et température d’eau ; la turbidité du modèle ne remplace pas l’observation. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [DAN, risques de plongée et de snorkeling](https://dan.org/health-medicine/travelers-medical-guide/travel-related-injuries/water-related-injuries-snorkeling-and-scuba-diving/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Syncope hypoxique possible près de la surface ; hyperventiler réduit le signal d’alerte, ne pas pratiquer l’apnée seul. Aucune incitation à battre son temps, son intervalle ou sa profondeur. Vérifier règles locales de signalisation, réserve, saisons et espèces ; en France consulter le Code rural et les arrêtés maritimes. [Règles françaises](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000029978123/) · [DAN](https://world.dan.org/alert-diver/article/freediving-safety-awareness/). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Ordinateur d’apnée si disponible ; observateur de surface et journal après session. Pour PMT de loisir, noter entrée et sortie depuis la rive ; jamais de navigation sous-marine pilotée par écran.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Nombre d’immersions consignées, profil profondeur–temps, intervalle de surface observé.** Déduire l’intervalle de deux événements de sortie et nouvelle immersion, uniquement si les deux timestamps sont présents. PMT de surface : temps dans l’eau, visibilité et observations ; pas de durée/profondeur simulées. Les alertes et classements d’optimisation de rétention sont exclus.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Récifs, réserves, secteurs de navigation, sorties et signalisation autorisée. `natural=reef`, `boundary=protected_area`, `leisure=swimming_area`. Utiliser périmètres officiels et actualité locale, masquer coordonnées des espèces ou habitats sensibles.

8. **Matériel, Quiver & Usure Intelligente** — Sélection PMT par pointure et température selon notice ; si buée ou fuite, contrôler masque avant départ. Flottabilité/équipement de sécurité décidés avec encadrement, moyen de signalisation selon pays. Inspecter sangle, poche de palme et détérioration après contact rocheux.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Visibilité en baisse / Trafic de bateaux / Récif fermé / Courant traversier. Planifier par marée et restriction d’accès, avec accompagnement et sortie alternative. En voyage, confirmer autorisations et gestionnaire du récif, laisser les observations d’espèces en maille large.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → préparation du binôme et du site
   - `LiveEyePreview` → mesure de courant + observateur
   - `GearOfTheDayPill` → PMT et signalisation requise
   - `SessionPrimaryKpis` → immersions · profil · intervalles
   - `SafetyRedFlagBanner` → binôme absent ou zone fermée
   - `CommunitySpotPulse` → trafic, courant et visibilité
   - `ShareTrophyCard` → carnet privé d’observation

<a id="surfski_ocean_racing"></a>

### `surfski_ocean_racing` — Surfski de mer et Ocean Racing [BONUS_EXPERT]

1. **Culture, Codes & Jargon d’Initié** — Coque ouverte auto-videuse, assise dans un baquet, palonnier au pied, pagaie double. Le surfski relie des runs de houle à la pagaie ; son gouvernail et la capacité de remonter en selle changent le choix du parcours par rapport au kayak ponté. [ICF, règlement Ocean Racing](https://federations.canoeicf.com/sites/default/files/2025_icf_competition_rules_ocean_racing_-_final.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Paddle Logger. Pro existe en plusieurs offres. Sur le store US, un an est affiché notamment à 39,99 $ et le mois à 6,99 $. Le suivi des proches fait partie de la proposition Pro. [Tarifs US](https://apps.apple.com/us/app/id955311911). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — message aux proches non traduit (2★, 26-04-25, 12589606211), capteur Polar Verity Sense inutilisable pour le surfski (3★, 14-07-23, 10140218780), pause introuvable et accès à la FC jugé payant dans cette version (2★, 15-04-23, 9825091616). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id955311911) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=955311911/sortby=mostrecent/json). **Bascule LKDV.** Comparer la navigation au vent arrière et les appuis techniques, afficher le point d’extraction et le statut du gouvernail.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Adéquation de parcours=25 points pour 4 observations documentées : secteur de houle cohérent avec le run, vent dans la plage personnelle, débarquement utilisable à l’arrivée, récupération A–B confirmée. Annuler la suggestion si le groupe ou la remise en selle dans ces conditions ne sont pas validés. Mesurer vent au départ ET à l’aval et lire période/hauteur au large. [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml) · [ICF, règlement Ocean Racing](https://federations.canoeicf.com/sites/default/files/2025_icf_competition_rules_ocean_racing_-_final.pdf).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Un bateau vide peut s’éloigner plus vite que le nageur ; haute mer et courant de rivière exigent des choix d’attaches différents. Appliquer le règlement de l’épreuve, son équipement de flottabilité et de liaison. Perte de gouvernail ou sortie sous le vent impraticable = trajet à revoir. France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Montre ou compteur attaché, téléphone ou radio d’urgence accessible sur soi. L’équipe à terre garde la fiche de dernière position et l’heure de rappel.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Cadence, progression vers B, temps sur runs confirmés.** Isoler les accélérations dans le secteur de propagation et comparer à la cadence. Un gain de vitesse peut aussi provenir du courant : demander confirmation du run. Analyse de continuité=temps validé sur runs/temps pagayé. Exclure élévation de vague estimée par GNSS.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Overlay des bumps, trajectoire côte à côte des équipiers si consentement, caps de dérive, mise à l’eau et sortie aval. `leisure=slipway`, `natural=beach`, `man_made=breakwater`. Sortie de repli accessible avec une longue coque.

8. **Matériel, Quiver & Usure Intelligente** — Si le câble/palonnier n’est pas opérationnel ou si le gilet est détérioré, rendre le ski indisponible. Consigner matériel du baquet, heures de gouvernail, fin de vie des attaches selon notice. Nettoyage des commandes après sel.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Runs connectés / Gouvernail encombré / Débarquement cassant / Navette présente. Réserver véhicule avec berceau de coque et confirmer point B avant A. Compter briefing et regroupement du dernier équipier dans le temps de parcours, prévoir une courte boucle abritée en variante.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → quatre conditions de downwind
   - `LiveEyePreview` → bouée et caméra de la sortie
   - `GearOfTheDayPill` → surfski, gouvernail, gilet
   - `SessionPrimaryKpis` → cadence · progrès · temps sur runs
   - `SafetyRedFlagBanner` → séparation ou issue impraticable
   - `CommunitySpotPulse` → runs et navette
   - `ShareTrophyCard` → continuité des glisses confirmées
