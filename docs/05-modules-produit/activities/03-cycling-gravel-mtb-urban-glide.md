# 03 · Vélo, gravel, VTT et glisse urbaine

Les étoiles proposées par LKDV classent l’adéquation au projet personnel. Une fermeture ou un danger constaté prime sur l’indice. Une information critique manquante donne « indéterminé ». Les prévisions GFS sont mondiales à 0,25° et les observations locales ne couvrent que leur station. L’heure de mesure, le fuseau et la distance au parcours accompagnent chaque donnée. Les prix sont ceux des offres consultées le 3 décembre 2026. Les trois témoignages sélectionnés illustrent des difficultés concrètes, sans mesure de fréquence. La consultation des avis Apple peut demander de rechercher l’identifiant cité dans le flux public. Voir le [catalogue des données, licences et modes hors ligne](00-open-data-zero-euro-catalog.md).

<a id="road_cycling"></a>

### `road_cycling` — Vélo de route et cyclosportive

1. **Culture, Codes & Jargon d’Initié** Bosse, col, relais, braquet, cadence en tr/min, puissance en W ou W/kg. Une FTP est propre à un protocole et à une date ; une moyenne de groupe en peloton ne prédit pas une sortie solo. Renseigner la masse utilisée pour le rapport W/kg. Départ neutralisé et temps de déplacement se distinguent du chrono réel. [Garmin, couple et puissance cycliste](https://support.garmin.com/en-IN/?faq=QkAWdUFs8j2xhreTGrZQc7)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Strava US](https://www.strava.com/subscribe) affiche 79,99 USD/an hors taxes pour les outils d’itinéraires, classements de segments et analyses avancées. Trois retours du Store US portent sur les sollicitations Premium répétées, une sortie vélo terminée sans distance ni vitesse enregistrées, l’import Garmin ou Apple Health devenu impossible pour le témoin. Conserver le fichier local du compteur, les meilleures moyennes de puissance et un briefing vent par tronçon sans abonnement. Rendre visibles les segments sans puissance mesurée. [1★ · 2026-11-27 · 14842635024](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [2★ · 2026-11-23 · 14826393379](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json) · [1★ · 2026-11-23 · 14825153369](https://itunes.apple.com/us/rss/customerreviews/page=1/id=426826309/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Pour une route d’azimut b et un vent venant de d à vitesse V, vent de face=V cos(d−b) et travers=|V sin(d−b)|, angles convertis en radians. Indice confort LKDV : 5, moins 1 par critère (travers >20 km/h, face >25 km/h sur >25 % du tracé, chaussée mouillée observée, écart équipement/descente froide). Route ou col fermé et orage actif bloquent le plan. GFS UGRD/VGRD à 10 m et GUST, station en altitude ou observation du gestionnaire pour l’état des lacets. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Gravillons en extérieur de lacet et tunnel non éclairé peuvent échapper au relief 3D. Ne pas solliciter un écran en peloton ou en descente ; transmettre borne routière, versant et coordonnées au 112 UE. Ne rendre public ni le point de départ à domicile ni l’heure du trajet habituel.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `LIVE_PHONE_HUD` sur cintre ou import du compteur ; verrouiller interaction pendant la descente. En lacunes de puissance afficher absence de signal et conserver temps réel. Distinguer vitesse capteur de roue et GNSS.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : puissance moyenne 3 s, cadence, D+ au sommet. Après : W_mécaniques→travail_kJ=ΣP_W×Δt_s/1 000, meilleure puissance sur fenêtres continues de 5 s à 20 min paramétrables, VAM_m/h sur montée. 250 W sur 20 min = 300 kJ mécaniques. Interdire les W/kg prédits par la seule vitesse en groupe. [Garmin, couple et puissance cycliste](https://support.garmin.com/en-IN/?faq=QkAWdUFs8j2xhreTGrZQc7)

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte des cols, profils et tunnels. `surface=asphalt`, `tunnel=yes`, `lit=no`, `bicycle=no`, `mountain_pass=yes`. Vérifier accès conditionnels, sens de circulation et fermeture saisonnière officielle. Le profil de pente sur 200 m ne constitue pas un relevé de chaque rampe. Extrait de requête sur l’emprise visible : `nwr["surface"="asphalt"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si pluie et descente longue, vérifier freinage et usure des patins/plaquettes selon constructeur. Pression en fonction du système pneu/jante, largeur, charge et conditions. Suivre km par chaîne et utiliser un contrôleur d’allongement adapté ; ne pas imposer une durée de vie universelle. [Cycling UK, charge et pression](https://www.cyclinguk.org/cycle/tyre-pressure)

9. **Check-in Communautaire Live & Planification Voyage** Gravillons en virage · Col ouvert · Route barrée · Fontaine accessible. Dimensionner la boucle selon durée et D+ des sorties similaires ; proposer retour train avec réservation vélo et plan B s’il n’y a plus de place. [Amtrak, réservations, poids et dimensions](https://www.amtrak.com/bike-faqs)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Vent de travers sur section exposée
   - `LiveEyePreview` → Relevé de col et gestionnaire routier
   - `GearOfTheDayPill` → Freinage et tenue de descente
   - `SessionPrimaryKpis` → Puissance 3 s · cadence · D+ restant
   - `SafetyRedFlagBanner` → Col ou tunnel impraticable
   - `CommunitySpotPulse` → Gravillons, col, travaux, eau
   - `ShareTrophyCard` → Col, travail mesuré et meilleure fenêtre de puissance

<a id="gravel_cycling"></a>

### `gravel_cycling` — Gravel, chemins blancs et all-road

1. **Culture, Codes & Jargon d’Initié** Le « champagne gravel » compact, les cailloux roulants, la boue collante et le hike-a-bike n’appellent pas le même montage. OSM tracktype décrit la fermeté de la piste, smoothness sa praticabilité ; aucune de ces clés ne certifie une vitesse ou un niveau sportif. Les notes 1 à 10 d’un éditeur de parcours expriment son appréciation déclarée. [BIKEPACKING.com, cotation établie par les auteurs des parcours](https://bikepacking.com/bikepacking-routes/route-difficulty/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Komoot offre une première région et réserve la planification multijour à Premium. Le pack Monde est listé à 29,99 € sur iOS France. [Offres et périmètre](https://support.komoot.com/hc/en-us/articles/10163258809626-komoot-plans-Maps-and-Premium) · [Prix FR](https://apps.apple.com/fr/app/id447374873). Trois retours du Store US portent sur une interruption de trace suivie d’une ligne droite, un tronçon de forêt indiqué praticable malgré des obstacles, la difficulté à créer un simple parcours cyclable. Afficher, avant le départ, les portions à surface inconnue et la dernière observation après pluie. Permettre de tracer une variante en évitant la section qui bourre. [2★ · 2026-11-22 · 14823025026](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json) · [1★ · 2026-10-04 · 14627153257](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json) · [1★ · 2026-09-12 · 14541168731](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV 1 + quatre conditions : terrain compatible avec la monte personnelle, continuité autorisée, aucune portion de portage excédant la limite choisie, signalement récent favorable après dernière pluie. Pour le dernier critère « récent » = dans les 48 h et après l’épisode qui a modifié la piste. GFS APCP en mm (respecter l’intervalle d’accumulation) indique pluie régionale ; aucune conversion universelle de l’humidité du sol en adhérence. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un talus masque des ornières et une piste publique peut finir sur propriété privée. Respecter barrière, fermeture et engins agricoles ; renoncer au tracé s’il faut contourner un interdit. En chute sur piste isolée, transmettre point kilométrique depuis la dernière route et position au 112 UE.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `LIVE_PHONE_HUD` fixé ou compteur sur cintre, gants et vibrations ; contrôle des messages terrain à l’arrêt. En zone boisée, refuser de raccorder une trace interrompue en ligne droite comme un segment roulé.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : surface suivante, distance au ravito, distance restante. Après : pourcentage_gravier=km classés gravier/km totaux ; afficher aussi part inconnue (12 km inconnus sur 60 = 20 %). Comparer temps de poussage marqué et temps roulé, sans inférer le premier d’une faible vitesse seule. Interdire W estimés en ignorant roulage, pneus et vent.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `surface=gravel`, `surface=fine_gravel`, `tracktype=grade2`, `smoothness=bad`, `bicycle=dismount` et droits d’accès. Carte colorée par état connu/inconnu, profil et variante revêtue. Ne pas assimiler toute piste forestière à un chemin gravel ouvert. Extrait de requête sur l’emprise visible : `nwr["surface"="gravel"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si pneu tubeless, emporter réparation adaptée et solution pour coupure de flanc ; inspecter liquide selon notice et stockage. Pour choisir une pression, tenir compte des charges AV/AR, de la carcasse, du système à crochets ou hookless et des limites de jante. Une pression unique « boue » peut déjanter ou talonner. [Cycling UK, charge et pression](https://www.cyclinguk.org/cycle/tyre-pressure)

9. **Check-in Communautaire Live & Planification Voyage** Gravier roulant · Boue collante · Poussage · Arbre en travers. Calculer temps par classe de surface à partir des propres sorties, ajouter marge sur le pourcentage inconnu. Valider eau et local à vélos quand le jour finit loin du bourg.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Surface après dernière pluie
   - `LiveEyePreview` → Dernier passage et pluie cumulée
   - `GearOfTheDayPill` → Pneu et réparation adaptés
   - `SessionPrimaryKpis` → Surface · ravito · reste
   - `SafetyRedFlagBanner` → Piste interdite ou rupture de continuité
   - `CommunitySpotPulse` → Gravier, boue, portage, obstacle
   - `ShareTrophyCard` → Répartition revêtements avec part inconnue

<a id="bikepacking_touring"></a>

### `bikepacking_touring` — Bikepacking et cyclotourisme en sacoches

1. **Culture, Codes & Jargon d’Initié** Bikepacking à bagages répartis sur cadre/cintre/selle et cyclotourisme à sacoches sur porte-bagages partagent des besoins d’eau et de nuitée. Un segment de portage de 300 m change l’étape d’un vélo chargé. La cotation d’un auteur peut intégrer difficulté physique, technique et logistique ; conserver ses sous-scores et date. [BIKEPACKING.com, cotation établie par les auteurs des parcours](https://bikepacking.com/bikepacking-routes/route-difficulty/) [BIKEPACKING.com, logistique de conception de parcours](https://bikepacking.com/bikepacking-101/route-planning/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Ride with GPS annonce Premium à 6,67 USD/mois facturés à l’année sur le Web US. Les régions hors ligne sont Premium. [Prix](https://ridewithgps.com/pricing/) · [Droits hors ligne](https://support.ridewithgps.com/hc/en-us/articles/44701751904027-Offline-Maps). Trois retours du Store US portent sur une batterie vidée avant l’arrivée, un fichier de parcours impossible à importer, l’alerte de bifurcation trop tardive. Importer GPX, eau, ravitaillement et lieu de sommeil dans un paquet local dont on vérifie l’ouverture en mode avion avant J1. [1★ · 2026-11-07 · 14763682475](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json) · [1★ · 2026-10-28 · 14724403868](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json) · [1★ · 2026-10-10 · 14650797492](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice étape 1 + quatre confirmations : nuit autorisée, ravito atteint ≥30 min avant fermeture, eau suffisante jusqu’au prochain point confirmé, remontée finale compatible avec le développement chargé. Si pont ou ferry obligatoire ferme, recalcul. GFS vent par direction et APCP aux heures de passage. La photo d’un bivouac ne donne ni autorisation ni météo de nuit. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25) [BIKEPACKING.com, logistique de conception de parcours](https://bikepacking.com/bikepacking-101/route-planning/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Prendre en compte distances de freinage et centre de gravité chargé. Eau d’un cimetière ou robinet public n’est potable que si statut confirmé. Ne pas afficher un bivouac privé sur la carte publique. En urgence 112 UE en indiquant accès possible pour véhicule et dernier village.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP` ; navigation sur compteur ou téléphone avec écran intermittent, gestion énergétique par journée. Une dynamo ne produit pas une puissance utilisable constante à toute vitesse. Vérifier cache carte + variantes + gare avec réseau coupé.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps jusqu’au ravito, km au lieu de nuit, eau restante. Après : vitesse effective=distance/temps total, y compris achats et traversées ; moyenne par terrain, masse par bagage, énergie de recharge en Wh et temps de portage. Bannir calories/FTP comme résumé d’une traversée.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Fond itinérant avec `route=bicycle`, `tourism=camp_site`, `amenity=drinking_water`, `shop=supermarket`, `barrier=cycle_barrier`. Lire les chicanes et les escaliers sur tracés EuroVelo aussi. Un commerce cartographié peut être fermé le jour prévu. Extrait de requête sur l’emprise visible : `nwr["route"="bicycle"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** En terrain cassant arrimer les charges et tester tenue de sacoche et dégagement pneu sous compression. S’il n’y a pas d’atelier à l’étape, vérifier réparation pneu, attache rapide et compatibilité des pièces. Suivre abrasion des sangles, vis de porte-bagages, voyage chargé en km et perte d’étanchéité.

9. **Check-in Communautaire Live & Planification Voyage** Robinet ouvert · Camping autorisé · Chicane trop étroite · Borne réparation. Estimer par exemple 65 km à 13 km/h effectifs = 5 h avant marge supplémentaire imprévue. Réserver emplacements vélo/train selon modèle et dimensions ; vérifier carton, poids et démontage avec le transporteur aérien. [Amtrak, réservations, poids et dimensions](https://www.amtrak.com/bike-faqs)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Eau et ravito avant fermeture
   - `LiveEyePreview` → Rapports datés des étapes
   - `GearOfTheDayPill` → Sacoches arrimées et pièces compatibles
   - `SessionPrimaryKpis` → Ravito · nuit · réserve eau
   - `SafetyRedFlagBanner` → Pont fermé ou portage impossible
   - `CommunitySpotPulse` → Robinet, nuit, chicane, borne
   - `ShareTrophyCard` → Trace multijour et temps réel y compris arrêts

<a id="mtb_xc_trail"></a>

### `mtb_xc_trail` — VTT XC et trail

1. **Culture, Codes & Jargon d’Initié** XCO en circuit, XCM longue distance, trail à boucles et singles. Le « flow » n’est pas une cotation. Singletrail-Skala S0–S5, symboles IMBA et couleurs locales ont des définitions et références différentes. Une piste « bleue » ne se convertit pas automatiquement en S1. Conserver difficulté, exposition et aménagement séparés. [Trailforks, systèmes régionaux de cotation](https://www.trailforks.com/about/difficulty_systems/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Trailforks Pro](https://www.trailforks.com/pro/) déverrouille les cartes régionales hors ligne et la navigation étendue. Le [Store français](https://apps.apple.com/fr/app/id987986743) liste l’achat Pro à 29,90 €. Trois retours du Store US portent sur une fiche de piste surchargée, des sentiers différents sur place et à l’écran, des libellés difficiles à lire au zoom. Associer le panneau local à la fiche de piste et permettre la correction datée à l’embranchement. Des pratiquants relatent des parcours non reconnus par l’appariement automatique. [Forum Pinkbike](https://www.pinkbike.com/forum/listcomments/?threadid=246098). [1★ · 2026-11-03 · 14746908189](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [3★ · 2026-10-24 · 14706412267](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [3★ · 2026-08-26 · 14475691241](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice adéquation 1 + quatre faits : difficulté publiée maîtrisée, sens confirmé, trail ouvert par le gestionnaire, sol jugé praticable après dernière pluie par l’association. Une fermeture pour entretien bloque même si la météo est parfaite. GFS APCP et TMP donnent un contexte de pluie/gel ; un rapport local distingue racines luisantes et terrain portant. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une entrée facile peut déboucher sur un passage engagé sans échappatoire. Prévenir à la bifurcation avant l’obstacle et respecter priorité locale des piétons. Limiter traces de singles non autorisés. Transmettre au 112 UE le nom de piste, numéro de borne, point GPS et accès secours.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` sous la protection ou dans la banane. Consultation à l’arrêt ; guidage court avant la fourche. L’appariement exige sens, continuité et couverture suffisante avant de donner un badge de piste.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : difficulté prochaine, D+ restant, prochaine bifurcation. Après : km sur single identifiés/total, temps en montée et descente, densité d’arrêts et boucle partiellement couverte. Bannir la vitesse moyenne comme seul classement d’un sentier technique.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `mtb:scale=2`, `mtb:scale:uphill=2`, `bicycle=no`, `highway=path`, `incline=up`, `oneway=yes`. La difficulté de montée a sa propre échelle, lire inclinaison et direction. Superposer l’observation du gestionnaire sur l’extrait OSM. [Clés de cotation](https://wiki.openstreetmap.org/wiki/Key:mtb:scale). Extrait de requête sur l’emprise visible : `nwr["mtb:scale"="2"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si pierres tranchantes et pneus légers, contrôler flancs et matériel de réparation. Régler SAG et pression avec poids équipé et notice du modèle ; surveiller heures de fonctionnement suspension, jeu et fuite. Maintenir le délai constructeur et avancer l’inspection après choc ou conditions abrasives.

9. **Check-in Communautaire Live & Planification Voyage** Sol portant · Arbre en travers · Racines glissantes · Battue. Découper par boucles courtes, options de retour et temps personnel par classe technique. Confirmer navette avec capacité porte-vélos et règles de nettoyage entre massifs.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Ouverture et cotation locale
   - `LiveEyePreview` → Dernier rapport du club
   - `GearOfTheDayPill` → Pneus, suspension et réparation
   - `SessionPrimaryKpis` → Difficulté · D+ · bifurcation
   - `SafetyRedFlagBanner` → Piste fermée ou sens interdit
   - `CommunitySpotPulse` → Sol, arbre, racines, battue
   - `ShareTrophyCard` → Boucles et singles reconnus avec confiance

<a id="mtb_enduro_dh"></a>

### `mtb_enduro_dh` — Enduro, descente et bike park

1. **Culture, Codes & Jargon d’Initié** SP ou spéciale chronométrée, liaison non chronométrée avec éventuel horaire imposé, reco, run et remontée. En DH l’épreuve se joue sur une manche de descente selon son format ; en enduro l’UCI additionne les temps des spéciales. Le D+ en télésiège ne compte pas comme ascension pédalée. [UCI, spéciales et liaisons](https://www.uci.org/article/what-is-mountain-bike-enduro/2pPCsbP3LhziYxvDvUgaOn)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Trailforks Pro](https://www.trailforks.com/pro/) déverrouille les cartes régionales hors ligne et la navigation étendue. Le [Store français](https://apps.apple.com/fr/app/id987986743) liste l’achat Pro à 29,90 €. Trois retours du Store US portent sur les notifications de classement imposées, un abonnement Pro actif non reconnu, des sentiers différents sur place et à l’écran. Un journal local sépare runs, attentes, remontées et SP ; les conditions des modules et l’ouverture officielle priment sur un classement de vitesse. [1★ · 2026-11-25 · 14833404491](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [1★ · 2026-11-02 · 14744061926](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [3★ · 2026-10-24 · 14706412267](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice préparation 1 + quatre confirmations : piste ouverte, remontée fonctionnelle, dernière benne compatible avec retour ≥15 min de marge, protections exigées présentes. Arrêt opérateur, chantier ou chute avec suspicion de commotion : pas de nouvelle entrée. GFS GUST/APCP pour contexte ; seule l’exploitation annonce sa limite de vent et les réouvertures. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Passerelle humide, réception masquée et maintenance juste après une rupture de pente. Ne jamais s’arrêter dans une réception. En accident protéger l’approche sans s’exposer, alerter patrouille du parc au numéro affiché ou 112 UE, préciser piste et borne. Une nouvelle chute de casque appelle l’inspection selon fabricant.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`, téléphone protégé, écran consulté en file ou au sommet. Tour manuel à l’arrêt, chronométrage officiel prioritaire si porte de départ physique. Le GNSS de téléphone n’est pas un chronométrage au centième.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : n° de run, D− cumulé roulé, temps de SP. Après : classifier remontée par proximité de la ligne de lift, hausse d’altitude et sens ; isoler les montées pédalées et demander confirmation si ambigu. Total compétition=Σtemps_SP+pénalités du règlement. Interdire D+ mécanique dans la performance humaine.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte 2D lisible à l’arrêt, pistes nommées, sens, tronçons fermés, patrouille. `aerialway=chair_lift`, `aerialway=gondola`, `route=mtb`, `oneway=yes`. Couleurs du parc et difficulté locale priment sur la conversion automatique des notes. Extrait de requête sur l’emprise visible : `nwr["aerialway"="chair_lift"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si règlement exige intégral et dorsale, ces éléments sont préalables à l’accès. Contrôler freins, axes, pneus et protections avant le premier run et après chute, tenir registre d’impacts du casque et de service suspension. Le nombre de jours de park ne décide pas à lui seul d’une réforme.

9. **Check-in Communautaire Live & Planification Voyage** Queue au lift · Tôle ondulée · Bois glissant · Fermeture shape. Réserver remontée, transport du vélo et hébergement avec stockage ; planifier après inventaire des runs ouverts la dernière descente accessible vers le bon versant.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Parc ouvert, dernière benne
   - `LiveEyePreview` → Statut exploitation et rapport piste
   - `GearOfTheDayPill` → Protections du parc
   - `SessionPrimaryKpis` → Run · D− roulé · chrono SP
   - `SafetyRedFlagBanner` → Piste neutralisée ou module fermé
   - `CommunitySpotPulse` → File, freinages, bois, shape
   - `ShareTrophyCard` → Spéciales, runs et dénivelé roulé

<a id="ebike_road_trek"></a>

### `ebike_road_trek` — VAE route, VTC et voyage

1. **Culture, Codes & Jargon d’Initié** Séparer moteur, batterie (Wh), unité de commande, mode d’assistance et cycliste. Pour les cycles visés par l’exclusion de l’article 2(2)(h) UE, puissance nominale continue ≤250 W, assistance coupée quand le pédalage s’arrête et progressivement réduite puis coupée avant 25 km/h. Réglementation et classes diffèrent ailleurs. L’autonomie en km dépend de la charge, du vent, de la température et des dénivelés. [Règlement UE 168/2013, art. 2(2)(h)](https://eur-lex.europa.eu/legal-content/FR/TXT/?uri=CELEX:32013R0168) [Bosch, facteurs d’autonomie mesurée](https://help.bosch-ebike.com/es-ca/connect/help-center/ebc-chargersbes2/asset-asf-00311)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Komoot offre une première région et réserve la planification multijour à Premium. Le pack Monde est listé à 29,99 € sur iOS France. [Offres et périmètre](https://support.komoot.com/hc/en-us/articles/10163258809626-komoot-plans-Maps-and-Premium) · [Prix FR](https://apps.apple.com/fr/app/id447374873). Trois retours du Store US portent sur une interruption de trace suivie d’une ligne droite, la musique atténuée durablement après une instruction vocale, la difficulté à créer un simple parcours cyclable. Joindre au trajet un budget Wh personnel et le dernier point de recharge compatible vérifié, y compris si le vélo ne fournit pas de télémétrie ouverte. [2★ · 2026-11-22 · 14823025026](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json) · [3★ · 2026-10-11 · 14655129027](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json) · [1★ · 2026-09-12 · 14541168731](https://itunes.apple.com/us/rss/customerreviews/page=1/id=447374873/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** E_dispo=C_utile_Wh×SOC/100 ; E_besoin=Σkm_i×Wh/km_personnels pour mode, charge, froid et profil comparables. Marge M=(E_dispo−E_besoin)/C_utile. Proposition LKDV 5 si ≥30 %, 4 si ≥20 %, 3 si ≥10 %, 2 si ≥0 %, 1 sinon. Si données inconnues, demander estimation ou détour. GFS vent/TMP corrige le choix de trajets de référence ; ne pas inventer un SOC par Bluetooth. [Bosch, facteurs d’autonomie mesurée](https://help.bosch-ebike.com/es-ca/connect/help-center/ebc-chargersbes2/asset-asf-00311) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une borne automobile ne recharge pas forcément un vélo. Demander prise, accès, chargeur, autorisation et horaires. Écarter une batterie endommagée et suivre le SAV constructeur. En urgence humaine UE 112. Pour transport, batteries de vélos de grande capacité et refus de certains vélos même sans batterie imposent vérification spécifique. [Bosch, transport du VAE et de sa batterie](https://help.bosch-ebike.com/us/help-center/ebw-care/asset-ast-00044)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `LIVE_PHONE_HUD` sur cintre ou lecture du display d’origine ; saisir le SOC aux arrêts si protocole propriétaire. Le port du vélo n’alimente pas nécessairement le téléphone ; garder cache et mode économie.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : SOC mesuré/saisi, marge Wh au prochain arrêt, distance restante. Après : Wh/km = variation énergétique nette du tronçon / km ; couper à chaque recharge. Exemple 500 Wh utiles, 70 %→30 % sur 25 km = 8 Wh/km sous réserve d’une jauge fidèle. Séparer moteur et watts humains, bannir calories obtenues en divisant par le niveau d’assistance.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte des contraintes d’accès et de charge `amenity=charging_station`, `bicycle=yes`, `highway=steps`, `barrier=cycle_barrier`. Vérifier accès, compatibilité de la prise, chargeur et disponibilité ; dégrader un point non confirmé en solution possible. Extrait de requête sur l’emprise visible : `nwr["amenity"="charging_station"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si la recharge détermine le retour, emporter chargeur compatible et disposer d’un itinéraire court. Suivre cycles équivalents de batterie=Σénergie déchargée/capacité utile et historique de santé seulement si disponible. Mesurer usure chaîne/freins selon la notice.

9. **Check-in Communautaire Live & Planification Voyage** Borne opérationnelle · Prise avec accord · Portage bloquant · Local sécurisé. Intégrer durée de charge selon chargeur et courbe réelle. Confirmer place et masse autorisée par le train ; Amtrak applique notamment des limites de poids aux VAE, sans généralisation aux autres opérateurs. [Amtrak, réservations, poids et dimensions](https://www.amtrak.com/bike-faqs)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Réserve énergétique à destination
   - `LiveEyePreview` → Disponibilité et compatibilité de la prise
   - `GearOfTheDayPill` → Chargeur du vélo
   - `SessionPrimaryKpis` → SOC · marge Wh · distance
   - `SafetyRedFlagBanner` → Recharge incertaine sans repli
   - `CommunitySpotPulse` → Borne, prise, portage, local
   - `ShareTrophyCard` → Énergie consommée et assistance déclarée

<a id="emtb"></a>

### `emtb` — VTT à assistance électrique

1. **Culture, Codes & Jargon d’Initié** Un franchissement en montée technique dépend de l’adhérence, du développement et de la masse du système. La difficulté de montée mtb:scale:uphill (0–5) diffère de la cotation en descente. Une rampe roulée par un pilote en mode Boost peut nécessiter un portage lourd pour un autre. Distinguer enduro électrique, boucle trail et liaison sur piste. [Trailforks, systèmes régionaux de cotation](https://www.trailforks.com/about/difficulty_systems/) [Bosch, facteurs d’autonomie mesurée](https://help.bosch-ebike.com/es-ca/connect/help-center/ebc-chargersbes2/asset-asf-00311)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** [Trailforks Pro](https://www.trailforks.com/pro/) déverrouille les cartes régionales hors ligne et la navigation étendue. Le [Store français](https://apps.apple.com/fr/app/id987986743) liste l’achat Pro à 29,90 €. Trois retours du Store US portent sur des sentiers différents sur place et à l’écran, la construction de parcours jugée défaillante, des libellés difficiles à lire au zoom. Rendre visibles le caractère autorisé motorisation comprise, les obstacles de portage et les marges en batterie au pied du dernier raidillon. [3★ · 2026-10-24 · 14706412267](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [2★ · 2026-10-17 · 14677732560](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json) · [3★ · 2026-08-26 · 14475691241](https://itunes.apple.com/us/rss/customerreviews/page=1/id=987986743/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Pour chaque tronçon comparer Wh restants au 90e percentile des Wh observés sur longueur, dénivelé, mode et masse similaires ; données insuffisantes → afficher intervalle ou inconnu. Indice 1 + quatre conditions : marge restante ≥20 % de capacité, montée dans la cotation choisie, portage évitable, accès VAE confirmé. Boue observée après pluie ou fermeture du secteur → alternative. GFS TMP/APCP/GUST ; pas de conversion fixe « Wh par 100 m de D+ ». [Bosch, facteurs d’autonomie mesurée](https://help.bosch-ebike.com/es-ca/connect/help-center/ebc-chargersbes2/asset-asf-00311) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Perte d’appui en épingle au-dessus du vide, impossibilité de soulever le vélo, accès interdit aux vélos assistés même là où un VTT est autorisé. Vérifier règles du gestionnaire. Pour secours 112 UE avec piste, entrée et type d’accès ; le poids du matériel ne doit pas retarder la mise en sécurité des personnes.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Display d’origine pour assistance ; téléphone à l’abri des chutes et saisie manuelle du SOC aux pauses. Une ligne d’aide à la marche ne prouve pas qu’un escalier est franchissable.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : Wh restants ou SOC, D+ avant repli, difficulté du prochain passage. Après : Wh/100 m gagnés sur une montée identifiée=100×ΔWh/Δh_m, avec distance et pente pour contextualiser ; isoler ascensions transportées. Ne pas calculer les watts humains à partir des watts moteur.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `mtb:scale:uphill=3`, `highway=steps`, `barrier=stile`, `mtb:scale=2`, `incline=up`. Sens de montée explicite ; marquer « à reconfirmer » si une interdiction locale VAE n’est pas représentée. [OSM, échelles et sens](https://wiki.openstreetmap.org/wiki/Key:mtb:scale). Extrait de requête sur l’emprise visible : `nwr["mtb:scale:uphill"="3"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Après chute inspecter fixation batterie et connecteurs sans les ouvrir, puis roues/freins. Si porte-vélo ou navette, comparer charge par rail avec masse réelle. Enregistrer énergie, cycles et épaisseur plaquette/rotor avec limite du modèle, sans recommander systématiquement un diamètre.

9. **Check-in Communautaire Live & Planification Voyage** Zéro portage · Barrière bloquante · Montée grasse · Recharge confirmée. Calibrer journée sur mesures du cycliste et retour hors assistance possible ; éviter étape à sens unique sans échappatoire. Réserver navette avec masse et dimensions exactes. [Bosch, transport du VAE et de sa batterie](https://help.bosch-ebike.com/us/help-center/ebw-care/asset-ast-00044)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Marge Wh et technicité en montée
   - `LiveEyePreview` → Rapport de portage et pluie récente
   - `GearOfTheDayPill` → Fixation batterie et freins contrôlés
   - `SessionPrimaryKpis` → Énergie · D+ repli · cotation
   - `SafetyRedFlagBanner` → Portage ou accès VAE interdit
   - `CommunitySpotPulse` → Portage, barrière, sol, recharge
   - `ShareTrophyCard` → Montées et énergie avec mode déclaré

<a id="bike_commute"></a>

### `bike_commute` — Vélotaf et vélo cargo

1. **Culture, Codes & Jargon d’Initié** Le temps porte-à-porte inclut sortir le vélo, déposer l’enfant, attacher le cadre et marcher jusqu’au bâtiment. Longtail, biporteur et triporteur n’ont ni le même rayon de braquage ni la même largeur. Prendre masse totale, gabarit chargé et accessibilité de la chicane avant de conseiller un raccourci. [Cycling UK, chargement et stabilité du cargo](https://www.cyclinguk.org/article/just-how-much-can-you-carry-e-bike)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Ride with GPS annonce Premium à 6,67 USD/mois facturés à l’année sur le Web US. Les régions hors ligne sont Premium. [Prix](https://ridewithgps.com/pricing/) · [Droits hors ligne](https://support.ridewithgps.com/hc/en-us/articles/44701751904027-Offline-Maps). Trois retours du Store US portent sur le sens de marche difficile à lire, des alertes de sortie de piste alors que le vélo y roulait, la difficulté de commande vocale accessible. Deux itinéraires enregistrés sur le téléphone, heure réelle d’arrivée et variante compatible avec le gabarit du jour, utilisables sans intervention en roulant. [3★ · 2026-10-10 · 14651395740](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json) · [3★ · 2026-09-29 · 14608657330](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json) · [3★ · 2026-09-19 · 14568276221](https://itunes.apple.com/us/rss/customerreviews/page=1/id=893687399/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** 1 + quatre conditions : arrivée à l’heure avec marge personnelle, continuité cyclable légale, largeur minimale mesurée ≥gabarit+10 cm (marge LKDV), absence de travaux bloquants ou de verglas observé. Si gabarit incompatible, changer de trajet. APCP/GUST GFS sur fenêtre du trajet, observations de voirie et statut travaux. Une prévision de précipitations à la maille ne donne pas une minute exacte d’averse. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** L’angle mort d’un poids lourd qui tourne, des rails de tram mouillés et une charge mal arrimée peuvent transformer un trajet familier. Adopter la variante protégée et éviter la manœuvre si l’espace manque. Vérifier siège, retenue et limite de masse fabricant ; en accident 112 UE avec intersection exacte. Masquer domicile, école et répétition horaire.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` avec consignes anticipées ou compteur sur cintre. Une fois la cargaison chargée, l’utilisateur valide le gabarit à l’arrêt ; aucune demande d’interaction aux feux ou en dépassement.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : heure d’arrivée porte-à-porte, prochaine bifurcation sécurisée, retard par rapport à l’heure cible. Après : p50/p90 des temps sur ce trajet et ce créneau, part protégée=distance séparée physiquement/distance totale. Une bande peinte et une piste séparée ne sont pas interchangeables ; bannir classement public du trajet d’école.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `highway=cycleway`, `cycleway=track`, `cycleway=lane`, `barrier=cycle_barrier`, `amenity=bicycle_parking`, `railway=tram`. Lire sens et accès pays par pays et évaluer les portières le long d’une bande. Un arceau ne garantit pas la place d’un cargo. Extrait de requête sur l’emprise visible : `nwr["highway"="cycleway"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si charge ou passager, confronter masse réelle aux limites du vélo, des sièges et du système de freinage ; arrimer bas et central quand possible. Pour retour de nuit contrôler feu avant/arrière. Suivre contrôles freins et sangles par trajet chargé, usure et chocs. [Cycling UK, chargement et stabilité du cargo](https://www.cyclinguk.org/article/just-how-much-can-you-carry-e-bike)

9. **Check-in Communautaire Live & Planification Voyage** Verre brisé · Véhicule sur piste · Déviation · Arceaux libres. Pour domicile→école→travail additionner arrêts et stationnement. Un rabattement ferroviaire nécessite acceptation explicite du cargo, place et ascenseur compatible ; repli par itinéraire cyclable continu.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Arrivée p90 et gabarit
   - `LiveEyePreview` → Travaux locaux et dernières observations
   - `GearOfTheDayPill` → Éclairage et charge arrimée
   - `SessionPrimaryKpis` → ETA · bifurcation · retard
   - `SafetyRedFlagBanner` → Chicane trop étroite ou route fermée
   - `CommunitySpotPulse` → Verre, obstacle, déviation, arceaux
   - `ShareTrophyCard` → Temps porte-à-porte privé et part protégée

<a id="skate_roller_longboard"></a>

### `skate_roller_longboard` — Longboard, skate, surfskate et roller randonnée

1. **Culture, Codes & Jargon d’Initié** Long-distance pushing/pumping, cruising, bowl et roller fitness ne demandent pas le même sol. Shore A exprime une dureté, pas l’adhérence sur une plaque métallique mouillée. Un marathon roller sur route mesure 42,195 km. Un débutant peut nécessiter un plat sans intersection alors qu’un pratiquant averti recherche un module de park. [World Skate, compétitions sur route](https://www.worldskate.org/speed/about/regulations.html?download=7554%3Awsk-speed-rulebook+2025)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Footpath Basic conserve cinq parcours. Elite (24 USD/an sur le Web US) ajoute le guidage audio et l’export vers montre. [Offre Footpath](https://footpathapp.com/pricing/). Trois retours du Store US portent sur une fausse sortie d’itinéraire sur le trottoir parallèle, le sens à suivre difficile à lire, une courbe remplacée par une corde droite. Suivre en audio un parcours labellisé par revêtement continu, avec alerte avant fin d’enrobé et accès localement autorisé. [1★ · 2026-09-20 · 14571501032](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [3★ · 2026-07-10 · 14287621611](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [3★ · 2026-03-27 · 13893148325](https://itunes.apple.com/us/rss/customerreviews/page=2/id=634845718/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice surface 1 + quatre confirmations : sol sec constaté, surface lisse continue sur la variante, pente dans la limite de freinage choisie, absence d’intersection aveugle en bas de pente. Une pluie cessée ne signifie pas que le bois a séché. GFS APCP sert d’indicateur de pluie possible, observation sur place prioritaire ; en zone non décrite, ne pas qualifier le trajet de « roulant ». [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une brindille ou un joint profond peut bloquer brutalement une petite roue. Refuser les segments dont sortie et freinage ne sont pas maîtrisés. En France roller ou skateboard non motorisé relève des règles piétonnes sur voie publique ; vérifier prescriptions locales dans chaque pays. Après chute sérieuse, indiquer nom du park et accès secours au 112 UE. [Service public, rollers et skateboard en France](https://www.service-public.gouv.fr/particuliers/vosdroits/F308)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; porter le téléphone protégé, ne pas le tenir en roulant. Les alertes s’annoncent avant la descente à une distance compatible avec vitesse et visibilité. Inspection visuelle au départ de la section si doute.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : prochain changement de surface, pente de la section, distance au repli. Après : pourcentage d’enrobé confirmé, longueur des sections continues et temps réellement roulé. En bowl journaliser session ou séries ; bannir kilomètres GNSS de figures sur place et top vitesse incitant à une descente ouverte.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `leisure=skate_park` doit être vérifié contre le schéma local : rechercher prioritairement `leisure=pitch` + `sport=skateboard`, complétés par `surface=asphalt`, `smoothness=excellent`, `highway=steps`. Vérifier autorisation avant de suggérer une piste cyclable ou piétonne. La qualité d’enrobé varie sur quelques mètres. Extrait de requête sur l’emprise visible : `nwr["leisure"="skate_park"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si sol humide ou gravillonné, changer de lieu ou attendre, même avec roues plus tendres. Choisir roues et protections pour la pratique, contrôler usure en cône, rotation, serrage et roulements après pluie. Une dureté nominale ne justifie pas une pente sans échappatoire.

9. **Check-in Communautaire Live & Planification Voyage** Enrobé lisse · Gravillons · Bowl sec · Descente sur stop. Construire une boucle d’essai courte avec échappatoire en transport et un point de repos ; confirmer droit d’accès, transport de la planche et chaussures pour rentrer à pied.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Continuité du revêtement
   - `LiveEyePreview` → Photo datée de l’enrobé ou du bowl
   - `GearOfTheDayPill` → Protections et roues contrôlées
   - `SessionPrimaryKpis` → Surface · pente · repli
   - `SafetyRedFlagBanner` → Fin de descente sans arrêt sûr
   - `CommunitySpotPulse` → Enrobé, gravillons, bowl, stop
   - `ShareTrophyCard` → Distance réellement roulée ou journal de park

<a id="indoor_cycling"></a>

### `indoor_cycling` — Home-trainer FTMS, ERG et simulation

1. **Culture, Codes & Jargon d’Initié** ERG vise une puissance en ajustant la résistance ; simulation reproduit une charge liée au profil virtuel. Une cadence qui s’effondre peut rendre le couple demandé difficile à tenir. FTMS 0x1826, Indoor Bike Data 0x2AD2 et Control Point 0x2AD9 ont des fonctions différentes ; vérifier capacités annoncées à la connexion. Physiquement P=τ×2π×rpm/60. [Bluetooth SIG, caractéristiques de Fitness Machine Service](https://files.bluetooth.com/wp-content/uploads/dlm_uploads/2024/10/FTMS.ICS.p5.pdf) [Garmin, couple et puissance cycliste](https://support.garmin.com/en-IN/?faq=QkAWdUFs8j2xhreTGrZQc7)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Zwift facture le vélo sur abonnement. La course à pied reste gratuite, sauf le pilotage automatique de l’inclinaison du KICKR RUN. [Conditions de course](https://support.zwift.com/fr/running-faq-BJuPPqzwH) · [Tarifs par pays](https://support.zwift.com/fr/pricing-and-billing-faq-HygeG0ybH7). Trois retours du Store US portent sur des capteurs appairés qui ne transmettent aucune mesure, des intervalles ou séances perdus lors d’une coupure, un seul utilisateur par abonnement. Le mode local restitue séance et intervalles à partir du trainer existant même si Internet tombe. Exporter le fichier sans rendre obligatoire la télémétrie d’un autre membre du foyer. [1★ · 2026-11-29 · 14850594617](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json) · [3★ · 2026-10-04 · 14627804822](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json) · [3★ · 2026-09-19 · 14569152202](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1134655040/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice disponibilité 1 + quatre validations : axe et montage contrôlés, ventilation opérationnelle, capteur de puissance choisi, mode demandé pris en charge. Montage instable ou résistance imprévisible bloque la séance. Fallback mondial : chrono, cadence manuelle et perception de l’effort sans prétendre mesurer les watts. Aucun radar, webcam ou MNT n’est requis pour une séance fixe. [Bluetooth SIG, caractéristiques de Fitness Machine Service](https://files.bluetooth.com/wp-content/uploads/dlm_uploads/2024/10/FTMS.ICS.p5.pdf)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Vérifier axe/adaptateur et serrage, dégagement de la roue et de la transmission vis-à-vis des enfants et animaux. Annuler l’ERG si la résistance devient incontrôlable, utiliser le mécanisme de l’appareil. Ventilation même en hiver ; en malaise arrêter et appeler secours de salle ou 112 UE avec l’adresse.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER` sur pupitre, affichage large et mains au cintre. Désigner une seule application pour piloter la résistance et un capteur de référence ; à la reconnexion, ne pas renvoyer automatiquement une consigne haute. Journaliser les trous de données.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : watts mesurés et cible, cadence, temps de bloc. Après : travail=ΣPΔt/1 000 kJ et conformité=% du temps valide dans ±5 % de la cible (tolérance produit ajustable), taux de couverture distinct. Par exemple 200 W × 600 s = 120 kJ mécaniques. Bannir D+ physique ou calories égales aux kJ et ne pas traiter trou BLE comme zéro watt.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `N/A_INDOOR`. `leisure=fitness_centre`, `indoor=yes` situent une salle ; demander son matériel ou l’identifier sur place. Un col virtuel doit porter « simulé », avec profil GPX de l’utilisateur et droit de réemploi si publié. Extrait de requête sur l’emprise visible : `nwr["leisure"="fitness_centre"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si home-trainer à roue, pression et calibrage selon fabricant ; sur direct drive, vérifier axes, cassette et compatibilité du cadre. Ventilateur si charge soutenue, serviette et nettoyage de la sueur. Enregistrer heures de trainer et km de transmission, respecter notices de service.

9. **Check-in Communautaire Live & Planification Voyage** Trainer libre · ERG disponible · Ventilation disponible · Capteur en panne. En voyage confirmer réservation, pédales/chaussures compatibles et possibilités d’appairage en salle. Pour un bloc de 4×8 min, ajouter les récupérations et échauffement au créneau total.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Disponibilité trainer et capteur
   - `LiveEyePreview` → Dernière trame locale horodatée
   - `GearOfTheDayPill` → Ventilation et adaptateur compatible
   - `SessionPrimaryKpis` → Puissance · cadence · temps bloc
   - `SafetyRedFlagBanner` → Montage instable ou résistance incontrôlable
   - `CommunitySpotPulse` → Disponibilité, ERG, ventilation, capteur
   - `ShareTrophyCard` → Travail mesuré et couverture des intervalles
