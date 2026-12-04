# 02 · Randonnée, trek, pèlerinage et marche

Les étoiles proposées par LKDV classent l’adéquation au projet personnel. Une fermeture ou un danger constaté prime sur l’indice. Une information critique manquante donne « indéterminé ». Les prévisions GFS sont mondiales à 0,25° et les observations locales ne couvrent que leur station. L’heure de mesure, le fuseau et la distance au parcours accompagnent chaque donnée. Les prix sont ceux des offres consultées le 3 décembre 2026. Les trois témoignages sélectionnés illustrent des difficultés concrètes, sans mesure de fréquence. La consultation des avis Apple peut demander de rechercher l’identifiant cité dans le flux public. Voir le [catalogue des données, licences et modes hors ligne](00-open-data-zero-euro-catalog.md).

<a id="hiking"></a>

### `hiking` — Randonnée à la journée

1. **Culture, Codes & Jargon d’Initié** Un itinéraire peut être peu fatigant et très exposé. Afficher la triple cotation FFRandonnée (effort, technicité, risque, niveaux 1 à 5) lorsque publiée ; conserver séparément l’échelle suisse T1 à T6 et son origine. T4 implique des compétences de randonnée alpine. Une conversion automatique de « modéré » en T3 efface l’exposition. [FFRandonnée, cotation et itinéraires](https://www.ffrandonnee.fr/randonner/ou-pratiquer/les-itineraires-de-randonnee) [CAS, carte de décision et cotations T1–T6](https://www.sac-cas.ch/fileadmin/Ausbildung_und_Wissen/Sicher_unterwegs/Sicher_unterwegs_Wandern/Merkblatt_Wandern_DE_2025-07-12.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** AllTrails propose le téléchargement hors connexion dans Plus. Prix annuels publics US hors remise de 35,99 USD pour Plus et 79,99 USD pour Peak. [Tarifs éditeur](https://www.alltrails.com/press/alltrails-and-rei-introduce-partnership). Trois retours du Store US portent sur des sentiers difficiles à retrouver en exploration, des blocages de l’application, la création de tracés déplacée vers une offre supérieure. Précharger et personnaliser le corridor hors ligne, avec échappatoires reliées à la carte et profils de chaque membre. [1★ · 2026-12-01 · 14860919261](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [3★ · 2026-11-27 · 14842510784](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [2★ · 2026-11-23 · 14825725453](https://itunes.apple.com/us/rss/customerreviews/page=2/id=405075943/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Durée_i = distance/vitesse du groupe sur terrain similaire + dénivelé positif/vitesse ascensionnelle, pauses et terrain difficile en plus si la vitesse de base vient du plat. Exemple initial 12/4 + 600/600 + 0,5 = 4 h 30. Note LKDV selon marge jusqu’au retour de jour : 5 ≥90 min, 4 ≥60, 3 ≥30, 2 ≥0, 1 sinon. Fermeture, orage ou cotation au-dessus des compétences imposent une variante. APCP/GUST GFS sur sommet et accès ; carte hors ligne si station absente. [BMC et Mountain Training, timing d’une sortie](https://www.mountain-training.org/media/gptg4n3n/571_bmc_new_hill_walkers_booklet_2022_online_v8_-2.pdf) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un versant facile à l’aller peut être dangereux au retour par neige dure ou torrent gonflé. Faire demi-tour avant le passage sans issue. Donner localisation, versant, nombre de personnes et météo aux secours (112 UE). Laisser les passages d’animaux tranquilles, ne pas publier les nids découverts.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; carte 2D à l’arrêt aux intersections, papier et boussole en réserve. Téléphone à l’abri du froid ; l’heure de demi-tour reste consultable hors réseau.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps jusqu’au repli, D+ restant, marge de jour. Après : distance et D+ filtré, temps écoulé et temps arrêté ; comparer vitesse sur terrain équivalent. Un D+ calculé sur fixes GNSS verticaux bruts gonfle chaque ondulation. Éviter allure min/km obligatoire et un unique niveau de difficulté.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Fond topo ombré, falaises, refuges, balisage et interdictions. `route=hiking`, `sac_scale=demanding_mountain_hiking`, `trail_visibility=bad`, `tourism=alpine_hut`, `natural=spring`. Un refuge cartographié peut être fermé ou réservé. Ne pas déduire une pente de bord de falaise des seules cellules MNT. Extrait de requête sur l’emprise visible : `nwr["route"="hiking"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si arrivée prudente après crépuscule, recalculer la boucle et prendre une frontale. Si exposition longue sans source fiable, prévoir l’eau jusqu’au retour. Contrôler usure semelles par état des crampons et km, embouts des bâtons avant départ. Se reporter aux objets de la taxonomie pour les kits.

9. **Check-in Communautaire Live & Planification Voyage** Source à sec · Troupeau/patous · Névé · Balisage intact. Proposer le rythme du membre limitant, raccourci accessible avant chaque section engagée et bus retour où l’arrêt existe. Confirmer le dernier service en saison creuse.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Cotation d’origine, marge de jour
   - `LiveEyePreview` → Station proche et dernière observation de passage
   - `GearOfTheDayPill` → Frontale et eau pour tronçon sec
   - `SessionPrimaryKpis` → Repli · D+ restant · jour
   - `SafetyRedFlagBanner` → Fermeture ou névé sur passage exposé
   - `CommunitySpotPulse` → Eau, patous, neige, balisage
   - `ShareTrophyCard` → Itinéraire et horaire réel du groupe

<a id="trekking_bivouac"></a>

### `trekking_bivouac` — Grande itinérance, trek et bivouac

1. **Culture, Codes & Jargon d’Initié** Thru-hike en continu, section-hike par tronçons, nero et zero pour journées courtes ou repos. La masse de départ après ravitaillement monte alors que la masse de base reste stable. Séparer camp légal, cabane non gardée, refuge sur réservation et hébergement d’urgence. L’eau annoncée sur une cache du PCT peut disparaître. [PCTA, limites des observations de points d’eau](https://www.pcta.org/discover-the-trail/backcountry-basics/water/pct-water-report/) [PCTA, tronçons imposant un contenant anti-ours](https://www.pcta.org/discover-the-trail/backcountry-basics/food/bear-canister-protecting-your-food/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** FarOut vend par exemple le guide entier du Pacific Crest Trail 59,99 USD ou l’État de Washington seul 14,99 USD. [Boutique FarOut](https://shop.faroutguides.com/collections/pacific-cest-trail). Trois retours du Store US portent sur un guide téléchargé devenu inutilisable sans réseau, des commentaires terrain disparus, la difficulté à créer un itinéraire personnel avec eau et camp. Assembler hors ligne les demandes de permis, les points d’eau horodatés, les horaires de ravitaillement et leur solution de repli. [1★ · 2026-09-26 · 14595442711](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [1★ · 2026-07-11 · 14291289299](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [3★ · 2026-04-05 · 13926956771](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Pour la nuit suivante, 1 + quatre confirmations : nuit autorisée, capacité de couchage adaptée au minimum attendu, prochain ravitaillement accessible avant rupture, autonomie électronique couvrant jusqu’à la recharge. Nuit interdite, feu actif ou gué infranchissable annulent l’étape. Température TMP 2 m, précipitation APCP et GUST GFS aux altitudes de départ et de nuit. Sans mesure au camp, noter vallée/inversion inconnues, jamais « nuit garantie ». [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Monter le camp hors lit majeur, vérifier restrictions feu et stockage nourriture par territoire ; un réchaud dans une tente expose au monoxyde de carbone. Vérifier préavis d’arrivée auprès d’un proche ; au 112 UE préciser dernier camp connu et mode d’accès. Masquer un camp fragile dans l’export public. [PCTA, tronçons imposant un contenant anti-ours](https://www.pcta.org/discover-the-trail/backcountry-basics/food/bear-canister-protecting-your-food/)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP` ; le soir synchroniser les rapports de sources et recharger selon mesures. Cartes des étapes et replis, règles de stationnement et numéros de secours sont déjà locaux le matin. Garder temps de marche et temps au bivouac distincts.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : distance au prochain point d’eau crédible, heure d’arrivée au camp, jours de vivres. Après : autonomie_j=vivres_restants/consommation_journalière_personnelle ; Wh disponibles/Wh journaliers mesurés pour l’électronique. Après recharge marquer le changement d’état. Interdire ETA à vitesse constante pour toute la traversée.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte d’étape avec `tourism=camp_site`, `tourism=wilderness_hut`, `amenity=drinking_water`, `shop=convenience`, profil et échappatoires transports. Conserver auteur/date de chaque source d’eau et statut hivernal. Un abri OSM ne confère pas d’autorisation de nuitée. Extrait de requête sur l’emprise visible : `nwr["tourism"="camp_site"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si abri sous pluie prolongée, isoler le couchage sec dans une enveloppe étanche. Choisir le système duvet/matelas à partir des spécifications du matériel et de l’expérience de la personne ; le R-value du matelas seul ne garantit pas une température de sommeil. Journaliser nuits, fuites et autonomie effective de combustible.

9. **Check-in Communautaire Live & Planification Voyage** Source à sec · Refuge ouvert · Bivouac réglementé · Épicerie ouverte. Découper par eau et nuit confirmées ; 15 km/jour sur six jours de marche donnent 90 km, ajouter les jours de repos et de réapprovisionnement séparément. Prévoir transfert depuis la sortie de secours si un col ferme.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Autonomie jusqu’au camp suivant
   - `LiveEyePreview` → Observation datée d’eau et météo de nuit
   - `GearOfTheDayPill` → Abri et couchage adaptés
   - `SessionPrimaryKpis` → Eau · arrivée · vivres
   - `SafetyRedFlagBanner` → Gué ou secteur fermé
   - `CommunitySpotPulse` → Source, refuge, restriction, commerce
   - `ShareTrophyCard` → Nuits, étapes et traversée

<a id="fastpacking"></a>

### `fastpacking` — Fastpacking et marche ultralégère

1. **Culture, Codes & Jargon d’Initié** Le base weight exclut consommables (eau, nourriture, combustible) ; la masse réellement portée inclut tout le contenu au départ du tronçon. Le repère communautaire de 10 lb, soit environ 4,54 kg de base, ne décide ni de la sécurité ni de la capacité à courir. Stabiliser le sac en descente prime souvent sur 100 g gagnés. [ULA, définition du poids de base](https://www.ula-equipment.com/2025/05/21/how-to-dial-in-your-base-weight-without-sacrificing-comfort/) [Discussion de pratiquants sur eau, ravitaillement et volume](https://www.randonner-leger.org/forum/viewtopic.php?id=22963&p=2).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** FarOut vend par exemple le guide entier du Pacific Crest Trail 59,99 USD ou l’État de Washington seul 14,99 USD. [Boutique FarOut](https://shop.faroutguides.com/collections/pacific-cest-trail). Trois retours du Store US portent sur un blocage en cours de traversée du John Muir Trail, des tronçons incomplets aux yeux du marcheur, la difficulté à créer un itinéraire personnel avec eau et camp. Associer poids réellement porté, cadence de progression chargée et intervalle entre deux ressources fiables ; sauvegarder la variante hors ligne. [1★ · 2026-08-22 · 14459258835](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [1★ · 2026-07-08 · 14279250406](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json) · [3★ · 2026-04-05 · 13926956771](https://itunes.apple.com/us/rss/customerreviews/page=1/id=605447532/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV 1 + quatre validations : réserve d’eau couvrant le prochain point confirmé, abri compatible avec les rafales, isolation pour la nuit la plus froide, échappatoire avant mobilité dégradée. Si une ressource vitale reste inconnue, ne pas optimiser le sac en la supprimant. GFS DPT/TMP à 2 m, GUST et APCP donnent condensation possible et pluie à l’étape ; confirmer au bivouac. [PCTA, limites des observations de points d’eau](https://www.pcta.org/discover-the-trail/backcountry-basics/water/pct-water-report/) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une couche humide et l’absence de tenue sèche pèsent plus dans le choix d’étape que le poids affiché sur la balance. Ne compter ni sur un dépôt d’eau ni sur le téléphone pour appeler depuis une zone blanche. Au 112 UE donner dernier ravitaillement et point d’accès ; préserver les zones de bivouac sensibles. [PCTA, limites des observations de points d’eau](https://www.pcta.org/discover-the-trail/backcountry-basics/water/pct-water-report/)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP` avec contrôles brefs au ravito et au montage. Consigner ce qui a réellement été consommé sans sortir le téléphone en courant sur pierrier. Garder l’itinéraire du ravito fermé en cache.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : durée jusqu’à l’eau, temps restant avant camp, distance sur tronçon. Après : masse_départ=base+eau+vivres+combustible. Exemple 4,4+2,0+1,2+0,1=7,7 kg ; noter équipement porté sur soi à part. Comparer portions courues/marchées par saisie ou capteur validé. Bannir « plus léger = meilleur » et suppositions de disponibilité d’eau.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Colorer les sections entre sources et sorties possibles. `natural=spring`, `amenity=drinking_water`, `shop=bakery`, `public_transport=platform`. Une longue zone sans POI indique « couverture inconnue » ; un boulanger fermé ne fournit pas un ravito. Conserver date, débit observé et possibilité de traitement. Extrait de requête sur l’emprise visible : `nwr["natural"="spring"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si terrain ouvert et météo d’abri incertaine, mettre en évidence les limites du tarp utilisé et retenir un camp de repli. Si réserve portée dépasse la charge confortable du gilet, raccourcir la section ou changer le portage. Suivre nuits, coutures, déchirures et fuite du matelas, étanchéité après réparation.

9. **Check-in Communautaire Live & Planification Voyage** Source active · Piquets difficiles à planter · Ravito fermé · Forte condensation. Ajuster selon vitesse avec charge réelle et amplitude de jour. Le raccourci de retour est calculé avec la réserve qui restera au point de décision ; un train du soir ne justifie pas de rogner l’eau.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Réserves au prochain col
   - `LiveEyePreview` → Dernier passage à l’eau et rafales prévues
   - `GearOfTheDayPill` → Charge réelle et abri retenu
   - `SessionPrimaryKpis` → Eau · marge camp · distance
   - `SafetyRedFlagBanner` → Eau non confirmée sur longue section
   - `CommunitySpotPulse` → Source, sol, ravito, rosée
   - `ShareTrophyCard` → Base, charge au départ et étapes

<a id="pilgrimage"></a>

### `pilgrimage` — Compostelle, Via Francigena et Kumano Kodō

1. **Culture, Codes & Jargon d’Initié** Credencial et sellos en Espagne, credenziale et timbri en Italie, ōji et tampons au Japon. Pour la Compostela, l’Office précise au moins 100 km continus à pied sur le même chemin reconnu, dernière étape vers la cathédrale et conditions pour chemin commencé hors d’Espagne (au moins 70 km en Espagne). La FAQ demande deux tampons quotidiens sur la portion minimale. Le programme Dual Pilgrim propose plusieurs options japonaises, dont Takijiri-ōji → Hongū, environ 38 km. [Office des pèlerins, règles de la Compostela](https://oficinadelperegrino.com/en/pilgrimage/the-compostela/) [FAQ des tampons](https://oficinadelperegrino.com/en/faqs/) [Tanabe, critères propres au Kumano Kodō](https://www.tb-kumano.jp/en/kumano-kodo/dual-pilgrim/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Buen Camino ouvre son guide gratuitement et offre des fonctions par abonnement d’environ 9 €/an selon les taxes. [Présentation de l’éditeur](https://www.editorialbuencamino.com/app-del-camino-de-santiago/). Trois retours du Store US portent sur une déviation vers une route fréquentée, un téléchargement bloqué sans possibilité de retour, la couverture incomplète du Camino de Invierno. Afficher la couverture exacte de chaque variante avant le départ et tester le guide hors ligne. Relier tampons, hébergements et variantes piétonnes sur chaque journée. [3★ · 2026-09-09 · 14528912578](https://itunes.apple.com/us/rss/customerreviews/page=1/id=858222947/sortby=mostrecent/json) · [1★ · 2026-05-15 · 14067102826](https://itunes.apple.com/us/rss/customerreviews/page=1/id=858222947/sortby=mostrecent/json) · [2★ · 2026-02-02 · 13705634197](https://itunes.apple.com/us/rss/customerreviews/page=1/id=858222947/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Score d’étape 1 + quatre confirmations : lit ou alternative, arrivée avant fermeture avec marge ≥30 min, eau/repas disponibles, continuité de la variante jusqu’au prochain tampon. Fermeture officielle ou chemin privé sans droit de passage : désactiver l’étape. GFS TMP/APCP pour le tronçon horaire, observations de l’hébergeur datées ; si pas de confirmation, ne pas promettre un lit. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Les routes de délestage peuvent exposer les piétons au trafic. Respecter les lieux de culte et réserver aux proches les dates exactes de dortoir. En urgence 112 en UE ; au Japon 119 pour ambulance/pompiers. Donner village, route, sens de marche et borne si présente. [JNTO, urgences au Japon](https://www.japan.travel/en/plan/emergencies/).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP`. Carte lisible au soleil, photo du tampon à l’arrêt, carnet papier conservé. Faire fonctionner le prochain itinéraire en mode avion entre deux hébergements.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : km jusqu’au village, marge à la fermeture de l’accueil, km d’étape. Après : addition des km effectivement parcourus à pied sur le chemin, dépenses/nuit et record manuel des tampons avec dates ; conserver le tronçon bus distinct. Bannir un badge qui certifierait lui-même la Compostela ou un objectif d’allure imposé.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Afficher variantes et revêtements entre lieux d’accueil. `route=hiking`, `amenity=place_of_worship`, `tourism=hostel`, `amenity=drinking_water`. La relation de randonnée seule ne prouve pas l’éligibilité au diplôme ; l’office ou l’association du chemin fait foi. Extrait de requête sur l’emprise visible : `nwr["route"="hiking"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si le prochain village est éloigné en période chaude, partir avec réserve et protection solaire ; pour dortoir exigu privilégier matériel qui sèche entre deux nuits. Contrôler pieds et usure des talons chaque soir. Protéger la credencial physiquement contre pluie et sueur.

9. **Check-in Communautaire Live & Planification Voyage** Albergue complet · Fontaine ouverte · Tampon disponible · Variante fermée. Exemple de départ à 20 km/j : 100 km = cinq journées de marche avant repos. Recalculer selon hébergement, transport de bagages et horaires des temples, et traiter l’étape en bus indépendamment du parcours attesté.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Lit et accueil confirmés
   - `LiveEyePreview` → Dernier appel à l’hébergeur
   - `GearOfTheDayPill` → Credencial au sec
   - `SessionPrimaryKpis` → Village · accueil · étape
   - `SafetyRedFlagBanner` → Variante dangereuse ou fermée
   - `CommunitySpotPulse` → Accueil, eau, tampon, déviation
   - `ShareTrophyCard` → Étapes et tampons privés au choix

<a id="walking"></a>

### `walking` — Marche active et balade urbaine

1. **Culture, Codes & Jargon d’Initié** Pas/min pour la cadence, durée en mouvement et temps passé dehors répondent à des objectifs différents. Dans CADENCE-Adults chez des adultes de 21 à 40 ans, 100 pas/min est un repère approximatif d’intensité modérée au niveau du groupe. Ce chiffre ne prescrit ni intensité individuelle ni nombre universel de pas par jour. [CADENCE-Adults, 21 à 40 ans](https://pubmed.ncbi.nlm.nih.gov/30654810/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Footpath Basic conserve cinq parcours. Elite (24 USD/an sur le Web US) ajoute le guidage audio et l’export vers montre. [Offre Footpath](https://footpathapp.com/pricing/). Trois retours du Store US portent sur un plantage sur la montre, une fausse sortie d’itinéraire sur le trottoir parallèle, le sens à suivre difficile à lire. Proposer une boucle de durée choisie avec trottoirs réellement connectés, consignes vocales et localisation privée. [1★ · 2026-11-07 · 14764197584](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [1★ · 2026-09-20 · 14571501032](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [3★ · 2026-07-10 · 14287621611](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice de confort urbain 1 + quatre conditions : durée prévue dans le créneau, traversées praticables confirmées, banc disponible à l’intervalle choisi, air compatible avec la recommandation locale. Par exemple 30 min à 4 km/h correspondent à 2 km avant arrêts. Station AQI datée si disponible ; GFS TMP/VGRD/UGRD pour chaleur et vent urbains à grande échelle. Ombre et travaux inconnus sont affichés comme tels. [EPA, niveaux et précautions de l’AQI américain](https://www3.epa.gov/airnow/mobile/AQItable.htm) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une passerelle fermée ou un trottoir interrompu peut obliger à marcher sur chaussée. Éviter l’itinéraire tant que le franchissement n’est pas confirmé. Préserver le domicile et les routines quotidiennes ; pour un malaise indiquer adresse, entrée du parc et banc proche au 112 UE.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` avec podomètre natif tant que le téléphone est porté. Un téléphone dans la poussette, un bras tenant un sac ou une interruption de permission altèrent le comptage : conserver la provenance et autoriser une sortie sans pas.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps actif, nombre de pas, temps avant retour. Après : cadence=N_pas/min_actives, longueur moyenne de pas=distance_fiable/N_pas si les fenêtres sont les mêmes. Identifier un retour en véhicule et proposer une coupe manuelle. Interdire objectif fixe de calories et D+ urbain gonflé par le bruit GPS.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Fond piéton à niveau de rue. `highway=crossing`, `amenity=bench`, `highway=footway`, `kerb=lowered`, `amenity=toilets`. Un arbre isolé ne garantit pas d’ombre à toute heure ; indiquer l’incertitude si la canopée manque. Extrait de requête sur l’emprise visible : `nwr["highway"="crossing"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si retour après crépuscule, privilégier la boucle éclairée et un élément visible. Choisir chaussures selon revêtement et glissance observée, inspecter semelle et coutures quand l’appui change. Éviter le renouvellement automatique lié à un seul kilométrage.

9. **Check-in Communautaire Live & Planification Voyage** Fontaine ouverte · Toilettes accessibles · Passage ombragé · Trottoir bloqué. Suggérer une boucle de 20/30/45 min personnalisée, intégrer temps de feu rouge, pauses et horaires de transport si le retour se fait en métro.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Boucle tenant dans le créneau
   - `LiveEyePreview` → Station air et travaux datés
   - `GearOfTheDayPill` → Visibilité et semelle choisie
   - `SessionPrimaryKpis` → Durée · pas · retour
   - `SafetyRedFlagBanner` → Traversée interrompue
   - `CommunitySpotPulse` → Eau, WC, ombre, obstacle
   - `ShareTrophyCard` → Minutes de marche et parcours privé

<a id="nordic_walking"></a>

### `nordic_walking` — Marche nordique

1. **Culture, Codes & Jargon d’Initié** Deux bâtons employés en propulsion alternée, bras et jambes opposés. Gantelet, lâcher de poignée en fin de geste, poussée vers l’arrière et pad pour enrobé sont au cœur de la pratique. Les règles INWA exigent la technique réglementaire et interdisent la course. Les bâtons à résistance et la marche avec bâtons de randonnée sont des variantes à enregistrer distinctement. [INWA, technique et compétition](https://www.inwa-nordicwalking.com/_files/ugd/c6669d_7c609c3bfcfb4004a74533ede1e91c14.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Footpath Basic conserve cinq parcours. Elite (24 USD/an sur le Web US) ajoute le guidage audio et l’export vers montre. [Offre Footpath](https://footpathapp.com/pricing/). Trois retours du Store US portent sur une fausse sortie d’itinéraire sur le trottoir parallèle, une courbe remplacée par une corde droite, le guidage réservé à Elite. Une boucle large et propice au planté avec guidage vocal et chronométrage gratuit des ateliers évite de déclipser les gantelets. [1★ · 2026-09-20 · 14571501032](https://itunes.apple.com/us/rss/customerreviews/page=1/id=634845718/sortby=mostrecent/json) · [3★ · 2026-03-27 · 13893148325](https://itunes.apple.com/us/rss/customerreviews/page=2/id=634845718/sortby=mostrecent/json) · [3★ · 2025-11-03 · 13352601890](https://itunes.apple.com/us/rss/customerreviews/page=2/id=634845718/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Grille LKDV d’adéquation technique 1 + un point pour largeur mesurée ≥largeur nécessaire au groupe, absence d’escaliers sur l’atelier, surface compatible avec les embouts emportés, accès confirmé au départ. Si verglas constaté sur l’atelier, changer de boucle. GFS APCP/température horaire pour anticiper, état du sol fourni par le club. Humidité prévue n’est pas adhérence mesurée. [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un bâton coincé entre des planches ou un gantelet accroché lors d’une chute peut gêner le rattrapage. Adapter la technique aux passerelles et traversées, respecter sens de circulation et promeneurs. Si blessure, 112 UE avec entrée du parc et n° de boucle. Ne pas exposer les participants du groupe sans consentement.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; déclipser un gantelet pour toute saisie à l’arrêt. Commande vocale simple, métronome facultatif et libre réglage pour préserver l’écoute du groupe.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : cadence de pas, durée de l’atelier, distance. Après : longueur moyenne de pas=d_m/N_pas ; chronométrer aller et retour sur terrain équivalent, noter jugement technique de l’encadrant. Une montre au poignet ne mesure pas directement l’impulsion du bâton ; bannir calories supplémentaires imputées automatiquement aux bâtons.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte linéaire du revêtement et de la largeur. `surface=compacted`, `surface=asphalt`, `highway=steps`, `tracktype=grade1`. Une allée large et roulante peut être privée. En l’absence du champ width, demander un repérage du club avant de faire partir un groupe. Extrait de requête sur l’emprise visible : `nwr["surface"="compacted"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Pour bitume poser pads adaptés, pour terrain meuble vérifier pointes compatibles ; choisir longueur selon réglage et technique propres au marcheur. Journaliser km sur asphalte, usure et symétrie des pads ; remplacer dès perte d’appui ou embout endommagé selon notice.

9. **Check-in Communautaire Live & Planification Voyage** Sol souple · Bitume continu · Allée large · Boue glissante. Segmenter la séance en échauffement, atelier puis retour ; 8 km à 5 km/h donnent 96 min hors pauses. Pour train ou avion vérifier les bâtons avec la compagnie et proposer la location sur place.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Boucle adaptée au planté
   - `LiveEyePreview` → Rapport du club sur le sol
   - `GearOfTheDayPill` → Pads ou pointes vérifiés
   - `SessionPrimaryKpis` → Cadence · atelier · distance
   - `SafetyRedFlagBanner` → Passerelle glissante
   - `CommunitySpotPulse` → Sol, bitume, largeur, boue
   - `ShareTrophyCard` → Boucle et ateliers à technique comparable

<a id="cani_rando"></a>

### `cani_rando` — Randonnée avec chien

1. **Culture, Codes & Jargon d’Initié** Différencier marche en laisse, randonnée avec traction légère et liberté autorisée. Un sentier pédestre ouvert n’est pas nécessairement ouvert aux chiens. En forêt française, règle saisonnière du 15 avril au 30 juin hors allées forestières ; des parcs interdisent ou limitent les chiens toute l’année selon secteurs. Pour un trek, séparer nuitée canine admise et autorisation sur les étapes. [Service public, chiens en laisse et forêt](https://www.service-public.gouv.fr/particuliers/vosdroits/F35062) [NPS, randonner avec son chien](https://home.nps.gov/subjects/trails/hiking-with-pets.htm/index.htm)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** AllTrails propose le téléchargement hors connexion dans Plus. Prix annuels publics US hors remise de 35,99 USD pour Plus et 79,99 USD pour Peak. [Tarifs éditeur](https://www.alltrails.com/press/alltrails-and-rei-introduce-partnership). Trois retours du Store US portent sur des sentiers difficiles à retrouver en exploration, la localisation des photos devenue inaccessible dans le parcours gratuit du témoin, des blocages de l’application. Croiser restrictions canines, obstacles et possibilités de retour avec des rapports récents. Un témoignage sur les patous montre l’intérêt d’une présence datée par versant. [Camptocamp, alpage de l’Are](https://forum.camptocamp.org/t/patous-entre-le-crozat-le-planet-lare/321230). [1★ · 2026-12-01 · 14860919261](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [1★ · 2026-12-01 · 14857532030](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [3★ · 2026-11-27 · 14842510784](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice 1 + quatre validations : chiens autorisés à cette date, absence d’obstacle infranchissable pour ce binôme, eau emportée jusqu’à la prochaine ressource confirmée, retour possible au rythme du chien. Interdiction ou signe de détresse bloque la suite. GFS TMP/RH et rapport d’ombre du parcours ; sans mesure de température du sol, ne pas traduire l’air en température de coussinet. [Royal Veterinary College, maladie liée à la chaleur chez le chien](https://www.rvc.ac.uk/Media/Default/VetCompass/210324%20EH%20Heat%20Stroke%20infographic.pdf) [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Surveiller changements d’allure, halètement inhabituel et état des pattes. Si suspicion d’atteinte liée à la chaleur, arrêter et contacter le vétérinaire local de garde ; en urgence humaine 112 UE. Garder à distance troupeaux et faune, adapter la trajectoire selon consignes du berger. Ne jamais présenter l’eau de surface comme saine d’après une photo. [Royal Veterinary College, maladie liée à la chaleur chez le chien](https://www.rvc.ac.uk/Media/Default/VetCompass/210324%20EH%20Heat%20Stroke%20infographic.pdf) [Service public, chiens en laisse et forêt](https://www.service-public.gouv.fr/particuliers/vosdroits/F35062)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; téléphone rangé pendant un croisement, avis de bifurcation assez tôt pour reprendre la laisse. Contrôler les coussinets à l’arrêt et consigner toute boiterie sans accélérer pour finir la boucle.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : distance au repli, eau disponible dans le sac, temps de marche du binôme. Après : pauses cumulées, points de gêne et surface traversée ; ne pas calculer les besoins du chien d’après poids et vitesse du maître. Bannir le classement par vitesse de traction.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Calques accès/parc et obstacles `dog=no`, `dog=leashed`, `barrier=cattle_grid`, `barrier=stile`, `amenity=veterinary`. Un bivouac « dog-friendly » n’ouvre pas le territoire alentour. Repérer les franchissements et la clinique avec téléphone confirmé. Extrait de requête sur l’emprise visible : `nwr["dog"="no"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Si sol abrasif, réduire distance ou utiliser des protections déjà adaptées par le binôme. Apporter eau et gamelle, une laisse compatible avec le règlement et un plan de transport du chien blessé. Contrôler coutures, bouclerie, usure et frottements à chaque sortie.

9. **Check-in Communautaire Live & Planification Voyage** Troupeau actif · Point d’eau inaccessible · Grille à bétail · Alerte cyanobactéries. Planifier étapes jusqu’au prochain hébergement acceptant l’animal et vérifier muselière, titre de transport et réservation selon train. Replanifier une boucle courte si chaleur locale ou fatigue du chien.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Accès canin à la date
   - `LiveEyePreview` → Rapport récent de troupeau
   - `GearOfTheDayPill` → Laisse, eau et gamelle
   - `SessionPrimaryKpis` → Repli · eau · durée
   - `SafetyRedFlagBanner` → Interdiction, chaleur ou boiterie
   - `CommunitySpotPulse` → Troupeau, accès eau, obstacle, alerte
   - `ShareTrophyCard` → Journal du binôme, lieu sensible masqué

<a id="family_stroller_hike"></a>

### `family_stroller_hike` — Balade famille en poussette ou porte-bébé

1. **Culture, Codes & Jargon d’Initié** Deux profils d’accès. La poussette dépend d’une chaîne continue de passages assez larges, du dévers et du sol. Le porte-bébé dépend de la capacité de portage, du modèle et du maintien de l’enfant. Un chemin classé « facile » peut avoir une seule chicane qui interrompt le trajet. Demander largeur chargée et mode de portage avant de filtrer. [American Academy of Pediatrics, portage et voies aériennes](https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Baby-Carriers.aspx)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** AllTrails propose le téléchargement hors connexion dans Plus. Prix annuels publics US hors remise de 35,99 USD pour Plus et 79,99 USD pour Peak. [Tarifs éditeur](https://www.alltrails.com/press/alltrails-and-rei-introduce-partnership). Trois retours du Store US portent sur la localisation des photos devenue inaccessible dans le parcours gratuit du témoin, une marche prolongée par erreur en voiture, un démarrage capricieux puis un arrêt imprévu. Donner la largeur du goulot le plus étroit et un retour sans escalier. Les parents peuvent corriger la trace du trajet voiture sans perdre les pauses de l’enfant. [1★ · 2026-12-01 · 14857532030](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [3★ · 2026-11-30 · 14856205710](https://itunes.apple.com/us/rss/customerreviews/page=1/id=405075943/sortby=mostrecent/json) · [1★ · 2026-11-27 · 14841695716](https://itunes.apple.com/us/rss/customerreviews/page=2/id=405075943/sortby=mostrecent/json).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice poussette : 1 + quatre faits vérifiés : largeur libre minimale ≥largeur mesurée +10 cm (marge LKDV révisable), aucune marche non contournable, pente dans les limites du modèle et de l’adulte, retour avec point de pause. Un seul obstacle bloquant ferme l’option. Pour le portage appliquer notice, accès et conditions séparément. TMP/GUST GFS et ombre observée ; sans données de largeur, « passage non vérifié ». [NOAA, GRIB GFS 0,25°](https://nomads.ncep.noaa.gov/gribfilter.php?ds=gfs_0p25)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Garder voies aériennes dégagées et visage de l’enfant visible ; adapter matériel et portage à son développement et à la notice. Ne pas inférer une altitude sûre d’après l’âge. Ne pas quitter la poussette sur pente ; en urgence 112 UE préciser accès praticable par les secours. Retirer photos identifiantes et trajets domicile-crèche du partage. [American Academy of Pediatrics, portage et voies aériennes](https://www.healthychildren.org/English/safety-prevention/on-the-go/Pages/Baby-Carriers.aspx)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN` ; deux mains sur la poussette en descente, lecture de la prochaine pause à l’arrêt. Le mouvement des roues n’est pas le nombre de pas du parent. L’enfant ne porte pas de dispositif de suivi obligatoire.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Pendant : temps jusqu’à pause, marge au retour, largeur/obstacle du prochain passage. Après : durée famille écoulée, temps de marche, nombre d’arrêts et points de portage manuel consentis. Bannir allure sportive cible, calories de l’enfant et diagnostic sur données du parent.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Vue rapprochée du goulot, dévers et traversées : `barrier=cycle_barrier`, `highway=steps`, `kerb=lowered`, `changing_table=yes`, `amenity=bench`. Lire maxwidth:physical ou largeur mesurée du passage ; wheelchair=yes peut aider l’exploration mais ne valide pas toutes les poussettes. Extrait de requête sur l’emprise visible : `nwr["barrier"="cycle_barrier"]({{bbox}}); out geom;`.

8. **Matériel, Quiver & Usure Intelligente** Comparer masse totale au maximum du constructeur, tester frein et roue avant selon mode autorisé. Si pluie, choisir protection ventilée compatible et contrôler régulièrement l’enfant. Suivre cycles pliage/frein et état des roues ; faire inspecter après choc ou blocage.

9. **Check-in Communautaire Live & Planification Voyage** Passe sans porter · Chicane ou marches · Table à langer · Ombre confirmée. Caler boucle sur une durée d’essai antérieure, prévoir une pause et retour immédiat. Pour une traversée A→B vérifier ascenseurs, largeur des portes, place poussette et transport du porte-bébé.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Largeur limitante et solution de repli
   - `LiveEyePreview` → Mesure du passage, date et photo consentie
   - `GearOfTheDayPill` → Frein vérifié, mode de portage retenu
   - `SessionPrimaryKpis` → Pause · marge · obstacle
   - `SafetyRedFlagBanner` → Marche bloquante ou voies aériennes gênées
   - `CommunitySpotPulse` → Passage, chicane, change, ombre
   - `ShareTrophyCard` → Sortie famille avec pauses incluses
