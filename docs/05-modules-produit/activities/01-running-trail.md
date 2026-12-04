# 01 · Course, trail et athlétisme

Les étoiles proposées par LKDV classent l’adéquation au projet personnel. Une fermeture ou un danger constaté prime sur l’indice. Une information critique manquante donne « indéterminé ». Les prévisions GFS sont mondiales à 0,25° et les observations locales ne couvrent que leur station. L’heure de mesure, le fuseau et la distance au parcours accompagnent chaque donnée. Les prix sont ceux des offres consultées le 3 décembre 2026. Les trois témoignages sélectionnés illustrent des difficultés concrètes, sans mesure de fréquence. La consultation des avis Apple peut demander de rechercher l’identifiant cité dans le flux public. Voir le [catalogue des données, licences et modes hors ligne](00-open-data-zero-euro-catalog.md).

<a id="running"></a>

### `running` — Course sur route, du 5 km au marathon

1. **Culture, Codes & Jargon d’Initié** Le meneur d’allure parle en min/km ou min/mi. AS10, AS21 et AS42 désignent des allures propres à une distance. Un negative split compare deux moitiés de même longueur. Pour un semi de 21,0975 km et un marathon de 42,195 km, la distance de l’organisateur prime sur la montre. Une cadence optimale fixe écrase les différences de taille, de vitesse et de foulée. [World Athletics, marathon](https://worldathletics.org/disciplines/roadrunning/marathon)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Runna](https://www.runna.com/pricing) facture son plan complet 119,99 USD/an aux États-Unis. Trois retours du Store US portent sur un plan difficile à reporter dans l’agenda, une charge ressentie comme excessive avant un semi, l’autonomie de la montre jugée insuffisante pour un marathon. LKDV conserve la cible, la séance réellement réalisée et le motif d’adaptation dans un calendrier exportable. Une sortie tranquille peut rester sans cible. [3★ · 2026-12-02 · 14861193542](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json) · [1★ · 2026-12-01 · 14860489863](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json) · [3★ · 2026-11-30 · 14853170396](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de confort pour l’allure choisie, de 1 à 5. Partir de 5, retirer 1 si la température dépasse de 5 °C la référence personnelle des sorties comparables, 1 si la composante de vent contraire dépasse 15 km/h sur plus de la moitié du parcours, 1 si l’AQI US est au moins 101, 1 si deux ravitos prévus sont indisponibles. L’avis sanitaire local prime. GFS fournit TMP à 2 m, UGRD/VGRD à 10 m. Un thermomètre de station et l’indice de la station air la plus proche priment sur la maille. Dans une ville sans indice validé, afficher la lacune. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25) [EPA, niveaux et précautions de l’AQI américain](https://www3.epa.gov/airnow/mobile/AQItable.htm)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une route sèche à l’ombre peut être verglacée sur un pont. Arrêter l’effort en cas de malaise, douleur thoracique ou confusion. En course prévenir le poste médical avec le point kilométrique, le côté de la chaussée et le dossard. En urgence dans l’UE composer le 112. Cacher départ/arrivée proches du domicile, y compris les boucles répétées. [Commission européenne, 112 dans l’UE](https://digital-strategy.ec.europa.eu/en/policies/112)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` en ceinture. La montre vibre à chaque borne, le téléphone annonce le tour à la demande sans couper durablement la musique. Saisie et partage après l’arrêt.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : allure moyenne du tour, distance, écart cumulé à la cible. Après : pace=t_s/d_km, écart au plan=t_réel−d×pace_cible. Le rapport vitesse/FC peut être comparé entre moitiés sur terrain et intensité comparables. L’écart ne diagnostique pas une déshydratation. Écarter les intervalles GNSS invalides sans inventer des records. Bannir calories et D+ comme titres d’une course plate.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte 2D des traversées, éclairage, points d’eau et WC. Chercher `amenity=drinking_water`, `highway=footway`, `surface=asphalt`, `lit=yes`, `amenity=toilets`. Un tag d’éclairage ne garantit pas les horaires. Masquer l’adresse d’hébergement du partage. Extrait de requête sur l’emprise visible : `nwr["amenity"="drinking_water"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si arrivée après crépuscule et chemin non éclairé, emporter une frontale. Si perte d’adhérence ou dommage visible de semelle, inspecter avant départ. Suivre km et surfaces par paire, avec contrôle d’adhérence, amorti ressenti et décollement. Une alerte kilométrique est une invitation à inspecter.

9. **Check-in Communautaire Live & Planification Voyage** Fontaine à sec · Berges inondées · Verglas · Éclairage en panne. En déplacement, composer une boucle depuis un lieu public et proposer le temps disponible, par exemple 45 min à 6 min/km = 7,5 km avant les feux. Pour un marathon, intégrer consigne, heure d’accès au sas et retour en transport.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Allure cible et indice personnel
   - `LiveEyePreview` → Station air et vent datés
   - `GearOfTheDayPill` → Frontale si arrivée de nuit
   - `SessionPrimaryKpis` → Allure tour · distance · écart
   - `SafetyRedFlagBanner` → Alerte locale ou chaussée verglacée
   - `CommunitySpotPulse` → Fontaine, berges, glace ou éclairage
   - `ShareTrophyCard` → Deux moitiés et chrono officiel si disponible

<a id="track_athletics"></a>

### `track_athletics` — Piste de 400 m et fractionné VMA

1. **Culture, Codes & Jargon d’Initié** La lice, le couloir et sa ligne de mesurage comptent davantage que le dessin de l’ovale. Sur piste standard avec lice, mesure à 0,30 m de la bordure pour le couloir 1, à 0,20 m de la ligne intérieure aux autres couloirs. Avec largeur 1,22 m, couloir 2 au départ non décalé ≈407,04 m. Hors standard, saisir la distance mesurée du club. Une série « 6 × 400 r. 100 trot » demande des secondes au passage. [World Athletics, règles techniques 2026, TR14](https://worldathletics.org/download/download?filename=e7faf2e8-0385-4686-bbd0-acdb5d958e8f.pdf&urlslug=Competition+and+Technical+Rules+%E2%80%93+2026+Edition) [Garmin, étalonnage du profil piste](https://support.garmin.com/en-US/?faq=eH8V1VwjN338uo8C5PgDJ7)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Runna](https://www.runna.com/pricing) facture son plan complet 119,99 USD/an aux États-Unis. Trois retours du Store US portent sur des champs imposés quand on saute une séance, l’absence de fréquence cardiaque sur l’enregistrement Watch, le contenu de la semaine masqué sur l’offre gratuite. Ajouter au plan gratuit un constructeur de séries distance/temps et la correction manuelle d’un tour. Le mode [Garmin Track Run](https://support.garmin.com/en-US/?faq=eH8V1VwjN338uo8C5PgDJ7) documente ses limites aux formes standard. [1★ · 2026-11-29 · 14851753576](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json) · [2★ · 2026-11-24 · 14828176954](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json) · [1★ · 2026-11-13 · 14786359101](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1594204443/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV 1 + un point par condition : accès public confirmé pour le créneau, longueur/couloir vérifiés, revêtement sec observé, rafales prévues <30 km/h. Un stade fermé interrompt la proposition. Accès via planning du gestionnaire et observation sur place, UGRD/VGRD et GUST de GFS pour l’axe des lignes droites. Le vent à la station ne remplace pas l’anémomètre d’une épreuve homologuée. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Croiser la piste pendant une série ou empiéter sur l’aire de lancer expose plus qu’un écart d’allure. Respecter sens, couloirs et consignes du club. Orage entendu : rejoindre un abri sûr, attendre au moins 30 min après le dernier tonnerre selon NWS. Repérer le défibrillateur réellement accessible, transmettre porte d’accès et stade au 112 dans l’UE. [NWS, conduite à tenir en cas d’orage](https://www.weather.gov/safety/lightning-tips)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE` ; téléphone au banc, tour manuel sur la ligne. Désactiver pause automatique pendant la récup. Le double affichage répétition/récup évite de relancer une série avec les doigts mouillés.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : chrono de la fraction, n° de répétition, récupération restante. Après : cible en secondes = 3,6×distance_m/vitesse_kmh ; 400 m à 18 km/h = 80 s. Comparer écart-type des répétitions de même distance et récupération réelle. Pas de record de 400 m sur une trace de forme incertaine ni de D+ de piste.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Vue zénithale du stade, repères départ/arrivée du club. `leisure=track`, `sport=athletics`, `lit=yes`, `emergency=defibrillator`. Lire les champs lanes et length, demander confirmation pour une piste de 250/300/333 m. Les contours OSM ne certifient pas un mesurage de compétition. Extrait de requête sur l’emprise visible : `nwr["leisure"="track"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Vérifier la longueur de pointe autorisée par le stade avant d’afficher un modèle ; sur terrain dur inaccessible aux pointes, basculer en chaussures de route adaptées. Comptabiliser répétitions et km avec chaque paire, inspecter filetage et plaque après un appui instable.

9. **Check-in Communautaire Live & Planification Voyage** Grille ouverte · Créneau club · Projecteurs allumés · Virage glissant. Programmer arrivée, échauffement, blocs, récupérations et retour au calme avant fermeture. À six répétitions de 80 s avec cinq récupérations de 60 s, le bloc dure 13 min.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Piste et couloir mesurés
   - `LiveEyePreview` → Planning du stade et vent de travers
   - `GearOfTheDayPill` → Pointes autorisées par le stade
   - `SessionPrimaryKpis` → Chrono fraction · répétition · récup
   - `SafetyRedFlagBanner` → Fermeture ou aire de lancer active
   - `CommunitySpotPulse` → Accès, occupation, éclairage, adhérence
   - `ShareTrophyCard` → Série et dispersion des temps sur 400 m

<a id="trail_running"></a>

### `trail_running` — Trail court et moyen

1. **Culture, Codes & Jargon d’Initié** Monotrace, déroulé, relance, power hike et ravito racontent davantage qu’un « 20 km ». Donner distance et D+ séparément puis km-effort ≈ km + D+ en m/100. 24 km et 1 200 m D+ donnent 36 km-effort. La technicité des descentes et la boue restent deux dimensions distinctes. Les catégories UTMB reposent sur le km-effort. [ITRA, évaluation du parcours](https://itra.run/Files/News/PressReleases/DP_ITRA_2018_FR.pdf) [UTMB, catégories de courses](https://utmb.world/sports-system)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** AllTrails propose le téléchargement hors connexion dans Plus. Prix annuels publics US hors remise de 35,99 USD pour Plus et 79,99 USD pour Peak. [Tarifs éditeur](https://www.alltrails.com/press/alltrails-and-rei-introduce-partnership). Trois retours du Store US portent sur des sentiers difficiles à retrouver en exploration, la montre qui continue à solliciter après la sortie, un démarrage capricieux puis un arrêt imprévu. Offrir le profil du prochain col hors ligne, les échappatoires et la reprise d’une activité interrompue localement. [1★ · 2026-12-01 · 14860919261](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [3★ · 2026-11-28 · 14847558446](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [1★ · 2026-11-27 · 14841695716](https://itunes.apple.com/us/rss/customerreviews/page=2/id=405075943/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV 1 + nombre de conditions remplies : finition ≥60 min avant nuit, portion la plus technique dans la cotation déjà parcourue, eau confirmée avant épuisement de la réserve personnelle, aucun névé signalé sur passage exposé. Si la crête est sous orage ou le sentier fermé, repli. Confronter précipitation cumulée GFS APCP et rafales GUST avec témoignage daté du col. Sans observation au col, précisez « modèle de vallée ». [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25) [NWS, conduite à tenir en cas d’orage](https://www.weather.gov/safety/lightning-tips)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une traversée en dévers peut rester enneigée longtemps après la fonte en vallée. Le franchissement d’un torrent change après l’averse en amont. Pour une blessure immobilisante, communiquer point GPS, altitude indicative, côté du vallon et accès au 112 UE. Respecter fermetures d’érosion et nidification, retirer du partage les raccourcis hors sentier.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` dans le gilet, vibration à la bifurcation. Ne déclencher l’alerte d’écart que si la distance à la trace dépasse aussi l’incertitude GNSS, sur plusieurs mesures. Consulter la carte à l’arrêt.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : D+ au col, temps avant bifurcation, distance au prochain ravito. Après : VAM=3 600×Δh_m/Δt_s sur une montée continue filtrée. Comparer séparément montées, descentes et technicité. Minetti a mesuré un coût en laboratoire, sur tapis, chez dix coureurs ; un GAP ne corrige ni pierrier ni fatigue excentrique. Bannir l’allure plate obligatoire dans chaque rampe. [Minetti et al., mesures de coût énergétique selon la pente](https://pubmed.ncbi.nlm.nih.gov/12183501/)

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Relief ombré, virages serrés et échappatoires, `highway=path`, `sac_scale=mountain_hiking`, `trail_visibility=bad`, `natural=spring`. Montrer résolution du MNT, âge du rapport et eau traitable séparément de la potabilité. Extrait de requête sur l’emprise visible : `nwr["highway"="path"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si passages gras confirmés, privilégier la paire testée sur ce substrat et contrôler les crampons déchirés. Couche coupe-vent au col selon exposition ; choisir volume d’eau sur la durée jusqu’au ravito vérifié. Journaliser km et dénivelé par paire, état réel du mesh et de l’accroche.

9. **Check-in Communautaire Live & Planification Voyage** Sentier gras · Névé · Arbre en travers · Source qui coule. Préparer l’étape selon km-effort/heure des sorties comparables, ajouter les arrêts. Une navette A→B doit accepter l’heure de fin prudente et avoir une solution de repli.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Fenêtre col et nuit
   - `LiveEyePreview` → Dernier passage daté et modèle du massif
   - `GearOfTheDayPill` → Adhérence choisie pour le substrat
   - `SessionPrimaryKpis` → D+ col · bifurcation · ravito
   - `SafetyRedFlagBanner` → Torrent en crue ou sentier fermé
   - `CommunitySpotPulse` → Boue, névé, obstacle, eau
   - `ShareTrophyCard` → Profil annoté et temps par montée

<a id="ultra_trail"></a>

### `ultra_trail` — Ultra-trail et très longue distance

1. **Culture, Codes & Jargon d’Initié** BH = barrière horaire, base-vie, sac d’allègement, assistance autorisée, pacer selon épreuve. Un 100 miles fait 160,934 km ; « 100M » peut être une catégorie en km-effort. Distinguer heure limite d’entrée du poste et heure limite de sortie. L’assistant a besoin du prochain accès routier autorisé et du dossard. [UTMB, catégories de courses](https://utmb.world/sports-system) [UTMB Rothrock, listes et activation des kits](https://rothrock.utmb.world/races-runners/other-information/regulation)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** FarOut vend par exemple le guide entier du Pacific Crest Trail 59,99 USD ou l’État de Washington seul 14,99 USD. [Boutique FarOut](https://shop.faroutguides.com/collections/pacific-cest-trail). Trois retours du Store US portent sur un guide téléchargé devenu inutilisable sans réseau, des commentaires terrain disparus, la difficulté à créer un itinéraire personnel avec eau et camp. Sur un ultra en autonomie, réunir itinéraire, eau datée et temps de réapprovisionnement hors ligne. En course, superposer gratuitement les barrières et points d’assistance fournis avec autorisation par l’organisateur. [1★ · 2026-09-26 · 14595442711](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [1★ · 2026-07-11 · 14291289299](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [3★ · 2026-04-05 · 13926956771](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Pour chaque poste calculer M=heure_limite−ETA_sortie, avec pauses et vitesse prudente tirée des sorties du même profil. Indice LKDV 5 si toutes les marges ≥60 min, 4 si ≥30, 3 si ≥15, 2 si ≥0, 1 sinon. Suspension organisateur ou kit obligatoire absent bloque le départ. Prévoir température TMP 2 m, GUST et APCP de GFS à chaque poste et heure de passage. Mettre à jour à la base-vie, afficher âge et horizon. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25) [UTMB Rothrock, listes et activation des kits](https://rothrock.utmb.world/races-runners/other-information/regulation)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** La confusion, les troubles de l’équilibre et le malaise peuvent avoir plusieurs causes. Arrêter, alerter l’équipe médicale et transmettre symptômes, poste, heure et dossard ; UE 112 en urgence. Une consigne fixe d’eau ou de sel par heure peut aggraver une surconsommation. Les données de FC ne diagnostiquent ni hyponatrémie ni coup de chaleur. [Consensus international sur l’hyponatrémie associée à l’effort](https://pubmed.ncbi.nlm.nih.gov/26102445/)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; montre prioritaire la nuit, téléphone au sec, trace et repli préchargés. Sauvegarder localement à chaque base-vie et conserver temps écoulé pendant la recharge et les pauses.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps disponible avant BH, distance/D+ au prochain ravito, autonomie lumineuse. Après : Σ temps entre arrivée et départ des postes ; vitesse d’avancement = distance totale / temps total ; montrer séparément les arrêts, avec correction humaine des traces perdues. Interdire projection marathon et classement sur temps en mouvement.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte nocturne du corridor, postes numérotés et voies d’accès crew. Chercher `amenity=shelter`, `tourism=alpine_hut`, `amenity=drinking_water`, `highway=service`. Une piste de service peut être fermée aux véhicules. Couche épreuve importée avec ses droits. Extrait de requête sur l’emprise visible : `nwr["amenity"="shelter"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si la fenêtre couvre la nuit, mesurer autonomie de frontale au niveau lumineux prévu et emporter le secours que demande la course. Comparer la liste locale à la météo sans supprimer les objets obligatoires. Compter cycles et heures de décharge, inspecter flasques et fermetures de gilet avant le départ.

9. **Check-in Communautaire Live & Planification Voyage** Ravito ouvert · Eau épuisée · Balisage douteux · Sentier détrempé. Simuler chaque étape avec temps d’arrêt mesurés. Pour le crew, compter conduite, stationnement puis marche jusqu’au poste et prévoir un conducteur reposé après la nuit.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Marge à la prochaine barrière
   - `LiveEyePreview` → Poste officiel et météo du créneau
   - `GearOfTheDayPill` → Autonomie frontale + kit officiel
   - `SessionPrimaryKpis` → Marge BH · ravito · éclairage
   - `SafetyRedFlagBanner` → Neutralisation ou malaise
   - `CommunitySpotPulse` → Postes, eau, balisage, état du sol
   - `ShareTrophyCard` → Distance, dénivelé et temps total incluant arrêts

<a id="skyrunning_kv"></a>

### `skyrunning_kv` — Kilomètre vertical et skyrunning

1. **Culture, Codes & Jargon d’Initié** Le KV ISF correspond à 1 000 m de gain avec tolérance de 5 %, sur au plus 5 km, au moins 5 % de la distance à plus de 33 % de pente. Le dénivelé réel figure sur le profil. Ne pas baptiser KV toute montée de 1 000 m. Différencier un KV chronométré à la montée et un parcours de skyrunning avec arête et descente. [ISF, définition du kilomètre vertical](https://www.skyrunning.com/2025-vk-open-championships/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Strava US](https://www.strava.com/subscribe) affiche 79,99 USD/an hors taxes pour les outils d’itinéraires, classements de segments et analyses avancées. Trois retours du Store US portent sur une activité Watch non synchronisée, les sollicitations Premium répétées, un écart de distance répété sur la même boucle. Chronométrer les tranches de 100 m verticaux au baromètre, distinguer retour mécanique et descente à pied et conserver la fiche en mode avion. [1★ · 2026-11-29 · 14850307334](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [1★ · 2026-11-27 · 14842635024](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [2★ · 2026-11-23 · 14825122966](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV 1 + quatre confirmations : visibilité jusqu’au prochain balisage, absence de névé dur signalé sur le passage exposé, arête hors alerte orage, descente encore disponible avec ≥30 min de marge. Fermeture, tonnerre ou passage excédant les compétences : retour. GFS VIS en m et GUST en m/s, station d’altitude datée si présente, sinon « arête non observée ». [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25) [NWS, conduite à tenir en cas d’orage](https://www.weather.gov/safety/lightning-tips)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une montée sèche au soleil et une redescente gelée en face nord peuvent coexister. Programmer une échappatoire versant par versant et ne pas suivre une trace compétition hors période d’ouverture. En cas d’immobilisation, indiquer versant, altitude, dernière balise et coordonnées au 112 UE. Éviter la diffusion des raccourcis qui érodent les lacets.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` pendant les appuis sur bâtons, réglages à l’arrêt. Annonce aux paliers de 100 m D+ sur baromètre étalonné au départ ; en cas de dérive, indiquer la source de remplacement et éteindre la projection instantanée.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : VAM lissée en m/h, gain vertical restant, temps du dernier palier. Après : VAM=Δh×3 600/Δt_s ; 1 000 m en 48 min donnent 1 250 m/h. Séparer retour mécanique et marche ; signaler un palier interrompu. Interdire comparaison au km plat et D+ au mètre affiché sur GPS bruité.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Profil vertical couplé à une carte de versants et au trajet de descente. `natural=ridge`, `highway=path`, `aerialway=cable_car`, `sac_scale=alpine_hiking`. Un câble dessiné ne vaut pas horaire de dernière benne. Extrait de requête sur l’emprise visible : `nwr["natural"="ridge"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si bâtons autorisés et déjà maîtrisés, vérifier pointes, verrouillages et logement pour libérer les mains. Si neige dure sur passage exposé, proposer repli ou changement d’objectif avec compétence et matériel adaptés. Comptabiliser sorties, chocs et inspections de la paire.

9. **Check-in Communautaire Live & Planification Voyage** Arête sèche · Névé dur · Câble détérioré · Benne ouverte. Donner heure de départ au pied, durée d’ascension personnelle et marge au dernier retour. Vérifier horaires vallée/sommet et transport des bâtons avec l’opérateur.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Créneau d’ascension et redescente
   - `LiveEyePreview` → Station au sommet, heure et visibilité
   - `GearOfTheDayPill` → Bâtons autorisés, couche sommitale
   - `SessionPrimaryKpis` → VAM · gain restant · dernier palier
   - `SafetyRedFlagBanner` → Arête sous orage ou retour fermé
   - `CommunitySpotPulse` → Arête, névé, câble, benne
   - `ShareTrophyCard` → 1 000 m verticaux et temps par 100 m

<a id="treadmill_running"></a>

### `treadmill_running` — Course sur tapis connecté FTMS

1. **Culture, Codes & Jargon d’Initié** Tapis motorisé, incurvé non motorisé, footpod et séance manuelle donnent des sources de vitesse différentes. FTMS désigne le service 0x1826 ; les champs pris en charge dépendent de la machine. Inclinaison 10 % signifie 10 m verticaux pour 100 m horizontaux. Le réglage à 1 % n’est pas une conversion obligatoire de toute sortie route. [Bluetooth SIG, caractéristiques de Fitness Machine Service](https://files.bluetooth.com/wp-content/uploads/dlm_uploads/2024/10/FTMS.ICS.p5.pdf) [Garmin Enduro, étalonnage du tapis](https://www8.garmin.com/manuals/webhelp/GUID-BD965919-30AA-4EB5-95D7-A899658C50EB/EN-US/GUID-86541696-B60E-44BC-9A46-4349C86A1CD8.html)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Zwift facture le vélo sur abonnement. La course à pied reste gratuite, sauf le pilotage automatique de l’inclinaison du KICKR RUN. [Conditions de course](https://support.zwift.com/fr/running-faq-BJuPPqzwH) · [Tarifs par pays](https://support.zwift.com/fr/pricing-and-billing-faq-HygeG0ybH7). Trois retours du Store US portent sur la déconnexion répétée de la montre, des intervalles ou séances perdus lors d’une coupure, une invitation au paiement incomprise en mode course. Lire localement la vitesse et la pente, continuer au chrono manuel lors d’une coupure. Des utilisateurs décrivent un besoin d’étalonnage spécifique à leur tapis. [Discussion du forum Zwift](https://forums.zwift.com/t/calibrate-direct-connected-treadmill-via-bluetooth/617712). [1★ · 2026-11-24 · 14828173844](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json) · [3★ · 2026-10-04 · 14627804822](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json) · [1★ · 2026-09-24 · 14589113822](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de disponibilité 1 + un point pour accès au tapis, arrêt d’urgence opérationnel selon sa notice, ventilation disponible, vitesse reçue ou saisie manuellement. Sans arrêt d’urgence opérationnel sur un tapis qui en exige un, ne pas démarrer. Aucune météo extérieure n’entre dans les mesures de bande ; fallback mondial = console et chronomètre local. [Bluetooth SIG, caractéristiques de Fitness Machine Service](https://files.bluetooth.com/wp-content/uploads/dlm_uploads/2024/10/FTMS.ICS.p5.pdf)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Le danger est la bande en mouvement, notamment en montant dessus ou si la connexion tombe pendant un changement de pente. Priorité aux commandes physiques, attache d’arrêt selon notice, dégagement arrière et absence d’enfant à proximité. En urgence appeler le personnel avec numéro de salle et machine, puis 112 UE.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER` sur pupitre. Écran fixe, champs larges, GPS coupé. Conserver la commande de vitesse sur la console. L’app lit les caractéristiques disponibles, indique la fraîcheur des données et garde la saisie manuelle.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : vitesse bande, pente réelle de console, temps de bloc. Après : d_km=Σv_kmh×Δt_s/3600. Si d suit la bande, D+ équivalent = Σ d_m×g/√(1+g²) pour g=pente/100 positive ; étiqueter « simulé ». Bannir D+ barométrique, vitesse GNSS et raccord entre appareils non étalonnés.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `N/A_INDOOR`. En voyage repérer `leisure=fitness_centre`, `indoor=yes` et les horaires. OSM ne décrit généralement ni Bluetooth ni modèle de tapis ; le signal de présence reste une déclaration datée de la salle. Extrait de requête sur l’emprise visible : `nwr["leisure"="fitness_centre"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si le tapis n’expose pas la vitesse, choisir footpod étalonné pour l’allure considérée ou lecture console. Prévoir ventilation et serviette pour le pupitre. Journaliser heures de bande et état de courroie selon notice du gestionnaire, km chaussures par surface intérieure.

9. **Check-in Communautaire Live & Planification Voyage** FTMS disponible · Pente réglable · Ventilation disponible · Accès journée. Pour une escale réserver un créneau compatible avec échauffement/blocs et vérifier accès visiteurs ; hors réseau, utiliser la séance stockée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Disponibilité console et salle
   - `LiveEyePreview` → Dernière trame FTMS locale
   - `GearOfTheDayPill` → Footpod si vitesse absente
   - `SessionPrimaryKpis` → Vitesse · pente · chrono bloc
   - `SafetyRedFlagBanner` → Arrêt d’urgence défectueux
   - `CommunitySpotPulse` → FTMS, pente, ventilation, accès
   - `ShareTrophyCard` → Distance bande et pente simulée par bloc

<a id="cani_trail_run"></a>

### `cani_trail_run` — Canicross et cani-trail

1. **Culture, Codes & Jargon d’Initié** Le binôme humain-chien tracte via harnais de traction, ligne amortie et ceinture. Une longe de promenade n’a pas le même usage. Conserver les catégories binôme et solo séparées ; préciser durée et règlement de l’épreuve. La fédération IFSS distingue discipline, distance, température et décision du vétérinaire ou du jury. [IFSS, règlement 2026–2028, annexe B](https://sleddogsport.net/library/Documents/Regulations/Race%20Rules/IFSS_Race_Rules_2026-2028_ver2.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Strava US](https://www.strava.com/subscribe) affiche 79,99 USD/an hors taxes pour les outils d’itinéraires, classements de segments et analyses avancées. Trois retours du Store US portent sur une activité Watch non synchronisée, les sollicitations Premium répétées, un écart de distance répété sur la même boucle. Ajouter deux profils, l’état des coussinets et un bouton de retour anticipé. Conserver les records du binôme à part des records de course solo. [1★ · 2026-11-29 · 14850307334](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [1★ · 2026-11-27 · 14842635024](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [2★ · 2026-11-23 · 14825122966](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Score d’organisation LKDV 1 + quatre confirmations : chien apte et volontaire, harnais vérifié, point de retour accessible, mesure locale de chaleur/humidité conforme au règlement précis de l’événement. Chien inhabituellement haletant ou abattu, instruction vétérinaire ou interdiction organisateur : arrêt. GFS TMP/RH à 2 m décrit l’air, pas le sol ; observer ombre et mesurer sur place. L’IFSS fixe un plafond de 25 °C pour les classes canicross dans son règlement 2026–2028 avec conditions intermédiaires ; cette limite sportive ne valide pas une sortie de loisir. [IFSS, règlement 2026–2028, annexe B](https://sleddogsport.net/library/Documents/Regulations/Race%20Rules/IFSS_Race_Rules_2026-2028_ver2.pdf) [Étude de terrain sur la température des chiens en canicross](https://www.sciencedirect.com/science/article/abs/pii/S0306456517304102) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Le chien peut continuer à tirer en surchauffe. À des signes inhabituels, arrêter l’effort, mettre à l’ombre et joindre immédiatement un vétérinaire pour la conduite à tenir. Précharger le téléphone de la clinique locale de garde ; urgence humaine 112 UE. Vérifier la période de reproduction et les interdictions de chiens. [Royal Veterinary College, maladie liée à la chaleur chez le chien](https://www.rvc.ac.uk/Media/Default/VetCompass/210324%20EH%20Heat%20Stroke%20infographic.pdf) [Service public, chiens en laisse et forêt](https://www.service-public.gouv.fr/particuliers/vosdroits/F35062)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` en ceinture, mains disponibles pour le croisement. Annoncer bifurcations selon vitesse et visibilité, journaliser les pauses du chien sans les gommer. Ne pas utiliser la FC du maître pour déduire celle du chien.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : durée totale du binôme, distance au repli, temps depuis dernier contrôle du chien. Après : temps traction et pause marqués manuellement, régularité des segments comparables et carnet de coussinets. Pas de VO₂max canine inférée ni classement avec des coureurs seuls.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Filtrer chemins par `dog=no`, `dog=leashed`, `barrier=cattle_grid`, `amenity=veterinary`. Les interdictions des parcs varient par secteur et saison. Un cours d’eau cartographié ne certifie ni accès ni qualité de baignade. [NPS, randonner avec son chien](https://home.nps.gov/subjects/trails/hiking-with-pets.htm/index.htm) Extrait de requête sur l’emprise visible : `nwr["dog"="no"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si harnais frotte ou ligne perd son élasticité, écarter et remplacer selon inspection. Sur sol agressif écourter ou modifier le terrain suivant le chien ; apporter eau réservée et gamelle. Consigner frottements, état des coutures et incidents à chaque sortie.

9. **Check-in Communautaire Live & Planification Voyage** Ruisseau accessible · Alerte cyanobactéries · Battue · Troupeau. Choisir une boucle avec sorties courtes et un moyen de transport accepté pour le chien. Planifier selon acclimatation et saison locale, vérifier hébergement et vétérinaire de garde.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Aptitude du binôme et créneau local
   - `LiveEyePreview` → Thermomètre/hygromètre au départ
   - `GearOfTheDayPill` → Harnais vérifié et eau dédiée
   - `SessionPrimaryKpis` → Durée · repli · contrôle chien
   - `SafetyRedFlagBanner` → Signe de chaleur ou accès interdit
   - `CommunitySpotPulse` → Eau, alerte, battue, troupeau
   - `ShareTrophyCard` → Carnet du binôme et temps réellement passé dehors

<a id="course_orientation"></a>

### `course_orientation` — Course d’orientation et rogaining

1. **Culture, Codes & Jargon d’Initié** Poste, attaque, ligne d’arrêt, poinçonnage, PM et jardinage. Le sprint utilise couramment le 1:4 000, la moyenne distance 1:10 000, la longue 1:15 000. En rogaining le choix et la valeur des postes changent la stratégie de l’équipe, avec pénalités de retard fixées au règlement. Respecter l’embargo et la carte officielle. [IOF, spécifications cartographiques](https://orienteering.sport/iof/mapping/) [IRF, règles du rogaining](https://new.rogaining.org/attachments/article/355/IRF%20Rules%20of%20Rogaining%202024.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Footpath Basic conserve cinq parcours. Elite (24 USD/an sur le Web US) ajoute le guidage audio et l’export vers montre. [Offre Footpath](https://footpathapp.com/pricing/). Trois retours du Store US portent sur un plantage sur la montre, une fausse sortie d’itinéraire sur le trottoir parallèle, une courbe remplacée par une corde droite. En entraînement, [MapRun est gratuit](https://maprunners.weebly.com/capability-statement.html) et autorise le pointage GPS. LKDV peut ajouter l’analyse privée interpostes avec validation manuelle d’un poste non détecté. [Sydney MapRun, traitement des postes manqués](https://sydneymaprun.com/join/) [1★ · 2026-11-07 · 14764197584](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [1★ · 2026-09-20 · 14571501032](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [3★ · 2026-03-27 · 13893148325](https://itunes.apple.com/us/rss/customerreviews/page=2/id=634845718/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice de préparation 1 + quatre conditions : carte autorisée chargée ou imprimée, heure limite notée, matériel de pointage testé, consignes d’accès lues. Si organisateur interdit l’assistance électronique, mode scellé ou téléphone éteint selon son règlement. En loisir, charger GFS APCP et vent avant d’entrer en forêt ; les rapports du club restent les seuls yeux sur un poste déplacé. [IRF, règles du rogaining](https://new.rogaining.org/attachments/article/355/IRF%20Rules%20of%20Rogaining%202024.pdf) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Signaler son retour même après abandon : sinon l’organisateur peut déclencher une recherche. Respecter zones interdites et cultures même si le passage semble plus court. Masquer balises et itinéraires d’une compétition active. Pour un blessé donner n° de poste et coordonnées si disponibles à l’organisateur et au 112 UE.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE` si l’enregistrement passif est autorisé, carte et boussole en main. Aucune alerte de direction en compétition. En exercice, ne valider le pointage GNSS qu’avec réglage annoncé, trace accessible et possibilité de correction.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps écoulé, n° de poste sur fiche autorisée, marge au retour (selon règlement). Après : ratio détour=d_trace/d_interposte_vol_oiseau ; 1,2 km sur 0,9 km donne 1,33. Comparer splits validés plutôt que déduire toute erreur technique d’une pause. En rogaining : somme des valeurs acquises − pénalités de l’événement. Pas de suggestion de raccourci pendant l’épreuve.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Fond d’accès `leisure=park`, `barrier=fence`, `natural=wood`. Importer carte IOF géoréférencée seulement avec autorisation du cartographe. Le vert de pénétrabilité IOF ne se déduit pas de l’occupation des sols OSM. [IOF, spécifications cartographiques](https://orienteering.sport/iof/mapping/) Extrait de requête sur l’emprise visible : `nwr["leisure"="park"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si compétition avec puce, contrôler type et fonctionnement auprès du club. Par temps humide protéger définitions de postes et carte ; si sortie nocturne, tester la frontale et l’azimut avec le montage réel. Journaliser autonomie de lampe et état des crampons.

9. **Check-in Communautaire Live & Planification Voyage** Balise présente · Balise manquante · Ronces denses · Chasse. En voyage, distinguer parcours permanent ouvert et épreuve sur inscription. Calculer temps disponible pour revenir en équipe au centre de course, inclure transport et délai de pointage.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Heure limite et embargo
   - `LiveEyePreview` → Dernier contrôle du club
   - `GearOfTheDayPill` → Boussole, carte et puce du format
   - `SessionPrimaryKpis` → Temps · poste · marge
   - `SafetyRedFlagBanner` → Abandon à déclarer au centre
   - `CommunitySpotPulse` → Balise, absence, végétation, fermeture
   - `ShareTrophyCard` → Splits interpostes après levée de l’embargo

<a id="backyard_ultra"></a>

### `backyard_ultra` — Backyard ultra, départ à l’heure [BONUS_EXPERT]

1. **Culture, Codes & Jargon d’Initié** Un yard vaut 100/24 miles, soit 6,7056 km. Vingt-quatre yards donnent 100 miles. Un départ chaque heure dans le corral, avertissements à trois, deux puis une minute. Le vainqueur termine un yard de plus que tout autre. Finir le même nombre de tours ne suffit pas pour produire un vainqueur. [Règlement officiel Big’s](https://bigsbackyardultra.com/handbook/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Strava US](https://www.strava.com/subscribe) affiche 79,99 USD/an hors taxes pour les outils d’itinéraires, classements de segments et analyses avancées. Trois retours du Store US portent sur une activité Watch non synchronisée, les sollicitations Premium répétées, un écart de distance répété sur la même boucle. Un chronomètre partagé avec le crew affiche le délai au prochain départ, puis compte les yards validés par la direction. Le journal reste autonome quand l’accès réseau disparaît. [1★ · 2026-11-29 · 14850307334](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [1★ · 2026-11-27 · 14842635024](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [2★ · 2026-11-23 · 14825122966](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de préparation au prochain yard : 5 si marge à l’heure ≥10 min, 4 si ≥7, 3 si ≥4, 2 si >0, 1 si hors délai. Ce repère de gestion dépend du temps de boucle habituel. Sortie du règlement ou consigne médicale bloque la relance. Au camp, thermomètre et relevé pluie puis GFS TMP/APCP pour la boucle de nuit ; lumière vérifiée sur place. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Privation de sommeil et confusion peuvent faire manquer une balise ou un départ. Le crew sollicite le médical et peut interrompre sa propre stratégie chronométrique. Partage du camp restreint aux équipiers autorisés ; prévoir conducteur reposé pour le retour. Si urgence en UE, 112 et point d’accès au camp.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER` sur la table du crew, montre éventuelle pour l’athlète. Le gong de l’organisation fait foi. Localement comparer heure absolue et durée monotone ; afficher une rupture d’horloge si le téléphone redémarre.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : n° de yard, durée en cours, secondes jusqu’au gong. Après : repos_n = départ_suivant−arrivée_n, médiane et minimum par phase jour/nuit ; distinguer fin de participation et dernier yard validé. Interdire classement par meilleur split seul.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Vue du corral et des variantes jour/nuit fournies par l’épreuve. Chercher `amenity=toilets`, `amenity=drinking_water`, `tourism=camp_site` ; distinguer aide autorisée au camp et sur le parcours selon règlement. Extrait de requête sur l’emprise visible : `nwr["amenity"="toilets"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Préparer couche sèche et protection pluie à portée du crew, basculer sur la lampe testée avant le premier yard nocturne. Stocker heures par batterie et vérifier chaussettes, ampoules et chaussures entre deux tours.

9. **Check-in Communautaire Live & Planification Voyage** Au corral · Yard validé · Aide demandée au camp · Boucle de nuit. Réserver fenêtre de retour souple et prévoir relais logistique du crew ; l’heure de fin est inconnue. Vérifier autorisation du camp et accès voiture des assistants.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Marge avant gong
   - `LiveEyePreview` → Chronomètre synchronisé au camp
   - `GearOfTheDayPill` → Lampe testée, couche sèche
   - `SessionPrimaryKpis` → Yard · durée · délai au gong
   - `SafetyRedFlagBanner` → Hors délai ou arrêt médical
   - `CommunitySpotPulse` → Corral, validation, aide, nuit
   - `ShareTrophyCard` → Yards validés et repos par tour
