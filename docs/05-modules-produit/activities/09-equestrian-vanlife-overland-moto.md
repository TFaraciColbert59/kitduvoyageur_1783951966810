# Cheval, vanlife, overlanding, moto trail et route panoramique

**Mode de lecture.** Relevé du 3 décembre 2026. Les trois irritants sont des témoignages identifiables (pays du magasin, date et identifiant Apple), choisis pour leur conséquence terrain. Ils ne constituent ni un classement statistique ni un diagnostic de la version actuelle. Les tarifs dépendent du pays et de l’offre.

**Lire un badge.** Les poids et fenêtres portant la mention LKDV sont des propositions de conception à tester avec des pratiquants. Dans une somme pondérée, une condition vraie vaut 1, fausse 0. Un champ requis inconnu, une observation périmée ou un bulletin hors zone produit « indéterminé », jamais 0 par défaut. Une fermeture ou un danger identifié prime sur le score. Horodater toute donnée en UTC et afficher heure locale, source, altitude et distance au lieu visé. Aucune note ne certifie la sécurité.

**Données et repli.** MET Norway Locationforecast 2.0 fournit un modèle mondial gratuit sous conditions d’attribution et d’usage. Lire `properties.timeseries[].data.instant.details` et les cumuls de `next_1_hours.details` quand ils existent. Les rafales, couches nuageuses et autres champs optionnels ont une couverture variable. Conserver l’échéance, l’émission et l’expiration HTTP. Un modèle à la maille ne voit ni une vire, ni un ravin, ni un verrou rocheux. Une webcam se consulte sur la page du gestionnaire dès que les droits d’intégration manquent. Sans flux public en règle, utiliser une observation volontaire et datée, puis « sans observation ». Les extraits Overpass ci-dessous s’insèrent dans `[out:json][timeout:15]; … out geom;` avec une petite emprise `{{bbox}}` (macro Overpass Turbo). En mobilité, préparer un extrait OSM attribué en amont et le lire localement. Kit correspond à un type réellement présent dans la taxonomie LKDV. Le matériel spécialisé hors nomenclature garde son libellé et sa notice. [Modèle MET](https://docs.api.met.no/doc/locationforecast/datamodel.html) · [Conditions MET](https://api.met.no/doc/TermsOfService) · [Catalogue des sources et repli mondial](00-open-data-zero-euro-catalog.md) · [Numéro 112 dans l’UE](https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm).


<a id="equestrian_trail"></a>

### `equestrian_trail` — Randonnée équestre, TREC et endurance

1. **Culture, Codes & Jargon d’Initié** Pas à quatre temps, trot à deux temps et galop à trois temps : la vitesse seule ne classe pas l’allure. Le POR du TREC est un parcours d’orientation et de régularité. En endurance, les boucles et contrôles vétérinaires (« vet gates ») structurent le classement ; le seuil et la fenêtre applicables viennent de l’épreuve. Un retour calme au paddock est un objectif différent d’une boucle chronométrée. [Règlement FEI d’endurance, exemple d’édition](https://inside.fei.org/sites/default/files/FEI%20Endurance%20Rules%20-%201%20January%202025%20-%20Clean.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Equilab, Premium annoncé à 99,99 $US/an sur iOS US. Le suivi de sécurité et les statistiques approfondies sont payants. [Comparatif éditeur](https://support.equilab.horse/en/articles/17614769-what-s-included-in-free-and-premium). Trois retours publics individuels rapportent gestion de plusieurs chevaux bridée (3★, 2025-09-01, #13087385840), mode montre seule sans allures (3★, 2024-12-01, #12012917729), trot rapide classé comme galop (1★, 2020-08-25, #6359213718). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1133163586) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1133163586/sortby=mostrecent/json). LKDV conserve la timeline gratuite avec identité du cheval, corrections d’allure, lieu d’eau confirmé et prochaine barrière franchissable. Le téléphone part avec le cavalier pour permettre l’alerte s’il est séparé de sa monture.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Compatibilité LKDV sur 100 = 40 × accès cheval confirmé sur tout le trajet + 30 × eau accessible et adéquate aux arrêts prévus + 30 × hébergement/retour de l’équidé confirmé. Si obstacle infranchissable sans contournement autorisé ou anomalie chez le cheval : retirer l’étape. Chaleur, humidité et vent se lisent séparément avec MET `air_temperature`, `relative_humidity`, `wind_speed` ; le seuil d’exercice est spécifique au cheval, à la charge et au suivi vétérinaire. Retour d’un cavalier au portail et avis du gîte avant départ. [Charte GéoCheval](https://www.ffe.com/system/files/tourisme/documents/pdf/CHARTE_GEOCHEVAL_VERSION_2021.pdf)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Grille à bétail sans passage latéral, fils de clôture dissimulés, surface métallique glissante, marche au bord d’une route rapide ou véhicule à remorque sans espace pour repartir. Un gué n’est ni un abreuvoir potable ni une traversée sûre. Éviter les pâturages privés et zones de quiétude. 112 pour accident humain en UE, vétérinaire équin local pour l’animal ; enregistrer les deux contacts et un lieu de récupération accessible par van.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Téléphone zippé sur le cavalier, guidage vocal bref, modifications à l’arrêt. Pour la détection d’allure, distinguer capteur porté par le cheval et téléphone du cavalier ; signaler si la montre seule ne fournit pas le signal. [Mode autonome et allures dans Equilab](https://support.equilab.horse/en/articles/17614758-record-a-ride-with-your-apple-watch)

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : minutes par allure, distance au prochain point d’eau, horaire d’étape. Après, part au trot = temps au trot/(pas + trot + galop), afficher en plus arrêts et minutes non classées ; ajuster l’IMU sur chaque cheval avec séquences annotées. Comparer les temps de récupération au vet gate entre efforts comparables, aucune interprétation vétérinaire automatique. Les chevaux islandais peuvent présenter tölt et amble : prévoir « autre allure » et opt-in pour un modèle à cinq classes si la validation couvre cheval, capteur et position de port. Bannir calories du cavalier déduites du galop et diagnostic de boiterie sur GNSS. [Étude de classification sur smartphone, Université d’Islande](https://www.mdpi.com/2076-2615/13/1/183)

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["barrier"="cattle_grid"]({{bbox}});` sélectionne `barrier=cattle_grid`, compléter `route=horse`, `highway=bridleway`, `horse=no` et barrières. Relier une ouverture latérale si documentée ; signaler « obstacle non renseigné » si le maillage est incomplet. Carte des points d’eau, hébergements du cheval et accès camion. [Critères de qualité FFE](https://www.ffe.com/media/11523/download)

8. **Matériel, Quiver & Usure Intelligente** Casque adapté au cavalier, licol et longe, cure-pied et solution de dépannage convenue avec le professionnel connaissant le cheval ; sol dur ou abrasif → revoir protection des pieds et itinéraire. Journal individuel parage/ferrure, pertes de fers et usure des hipposandales, sans échéance uniforme. Associer `sante_premiers_secours` aux fournitures humaines, distinguer le kit vétérinaire.

9. **Check-in Communautaire Live & Planification Voyage** « Portillon praticable / Passage infranchissable / Eau accessible / Paddock indisponible ». GéoCheval propose un maillage d’hébergement tous les 25–30 km sur les longues itinérances : repère d’aménagement et non distance à imposer à chaque cheval. Confirmer fourrage, eau, paddock ou box et place de van ; réduire l’étape par forte chaleur ou terrain lourd. [Label Cheval Étape](https://www.ffe.com/pratiquer/labels/cheval-etape)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → accès, eau et hébergement équin
   - `LiveEyePreview` → photo de barrière datée + météo
   - `GearOfTheDayPill` → protection des pieds selon sol
   - `SessionPrimaryKpis` → allures, eau, horaire
   - `SafetyRedFlagBanner` → grille sans passage ou cheval indisponible
   - `CommunitySpotPulse` → 4 reports à cheval
   - `ShareTrophyCard` → carnet par cheval et par allure

<a id="vanlife_camper"></a>

### `vanlife_camper` — Van, fourgon aménagé et camping-car

1. **Culture, Codes & Jargon d’Initié** Un L2H2 est une version de carrosserie propre au modèle ; la hauteur réelle avec galerie et lanterneau, le PTAC, la masse chargée et la largeur rétroviseurs compris restent distincts. Distinguer stationnement, nuitée autorisée et installation de camping (auvent, tables, cales selon règles locales). Les eaux grises proviennent notamment de l’évier, les eaux noires des toilettes. Une fiche communautaire n’accorde aucun droit de nuitée.

2. **Apps Concurrentes & Angle de Détrônement (0 €)** park4night+, 9,99 €/an sur le site européen pour le hors-ligne et les filtres. [Tarif éditeur](https://plus.park4night.com/en/subscription). Trois retours publics individuels rapportent filtres difficiles à combiner (3★, 2026-10-12, #14658451012), surfréquentation attribuée au partage public (1★, 2026-07-18, #14318455540), aires référencées disparues (2★, 2026-07-03, #14259131907). [Fiche et achats intégrés](https://apps.apple.com/us/app/id430946556) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=430946556/sortby=mostrecent/json). LKDV propose filtres combinés gratuits « gabarit mesuré + vidange + autorisation de nuit datée » et retire des propositions les lieux devenus interdits ; rediriger l’affluence vers des aires aménagées.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Si h mesurée du véhicule ≥ h libre indiquée, voie exclue. Si hauteur, limite de masse ou statut de nuit indispensables au trajet inconnus, demander une confirmation de l’opérateur. Après ces contrôles, adéquation LKDV = 40 × I(eau disponible) + 35 × I(vidange accessible) + 25 × I(place disponible sur information récente). Une fiche sans suivi de places garde « disponibilité inconnue ». Rafales près du toit relevable confrontées à sa notice ; lien caméra de route seulement si publiée par gestionnaire, prévision MET `wind_speed` et relevé du site. [Événements routiers français, couverture limitée](https://transport.data.gouv.fr/datasets/evenements-routiers-sur-le-reseau-routier-national-non-concede/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Émanations de combustion dans un espace fermé : évacuer si suspicion d’intoxication, appeler l’urgence depuis l’extérieur ; garder détecteur de CO fonctionnel et équipements conformes à leurs notices. [US National Park Service, sécurité en véhicule habitable](https://www.nps.gov/articles/p52-rv-fire-safety-101.htm) Écarter lits de rivières, secteurs inondables et terrains soumis à fermeture. Vider les réservoirs dans les installations prévues. En France, stationnement abusif au-delà de sept jours au même endroit ou délai inférieur fixé localement ; cela ne vaut jamais permission de nuitée partout. UE 112 : nom d’aire et accès. [Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F34212)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP`. En roulant, trajet essentiellement vocal avec téléphone fixé ; eau, énergie et niveau à bulle se règlent véhicule immobilisé. Pas de confirmation à l’écran pour le conducteur en approche d’une barre.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : jours d’eau, jours d’électricité, distance à la prochaine aire de service. Après, autonomie eau = litres réellement utilisables / médiane quotidienne en L ; autonomie électrique = Wh utilisables / (Wh consommés − Wh produits) par jour si dénominateur positif. Si production excède consommation, afficher bilan et incertitude météo sans annoncer d’autonomie infinie. Bannir score sportif ou nivellement au degré garanti par DEM.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["barrier"="height_restrictor"]({{bbox}});` pour `barrier=height_restrictor`, `tourism=caravan_site`, `amenity=sanitary_dump_station`, `amenity=drinking_water`. Distinguer hauteur réglementaire et physique, couvrir tout le parcours (tunnel, sous-sol, accès final), garder l’unité d’origine et la date. Un robinet hors gel ou gratuit doit être confirmé.

8. **Matériel, Quiver & Usure Intelligente** Kit `station_energie_glaciere_van` ; si gel prévu, appliquer le protocole de circuit d’eau propre au véhicule, vérifier gaz/ventilation et choix du couchage. Dater contrôle du détecteur selon fabricant, cycles batterie et opérations sur pneus. Sauvegarder profil réel toit fermé, galerie, porte-vélos et remorque.

9. **Check-in Communautaire Live & Planification Voyage** « Barre installée / Nuitée interdite / Borne en service / Aire complète ». Caler l’arrivée sur les horaires du gestionnaire, prévoir eau en cas de fermeture hivernale et repli légal. Vérifier gabarit et accès aux ferries avant réservation ; flouter les nuits privées du carnet. [Différence de couverture des fonctions park4night](https://plus.park4night.com/en/subscription)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → compatibilité gabarit et services
   - `LiveEyePreview` → panneau/gestionnaire datés
   - `GearOfTheDayPill` → circuit d’eau et énergie selon gel
   - `SessionPrimaryKpis` → autonomie eau, énergie, services
   - `SafetyRedFlagBanner` → barre, masse ou interdiction
   - `CommunitySpotPulse` → 4 états des aires
   - `ShareTrophyCard` → nuitées et autonomie, localisation privée

<a id="overlanding_4x4"></a>

### `overlanding_4x4` — Overlanding, piste et raid en véhicule 4×4

1. **Culture, Codes & Jargon d’Initié** Le road-book distingue emprunt légal d’une piste, segment fermé et hors-piste. Une piste à ornières change après une pluie ; la cote d’un gué évolue avec son bassin. Garde au sol, empattement, angles d’attaque/sortie, charge sur toit et capacité de demi-tour décrivent le véhicule mais ne prédisent pas un franchissement. En Islande, une F-road a des restrictions propres. [SafeTravel, conduite dans les Highlands](https://safetravel.is/driving/summer/highland-driving/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** OsmAnd, Maps+ à 14,99 $US/an pour cartes et mises à jour mensuelles, Pro à 39,99 $US/an sur iOS US. Trois retours publics individuels rapportent gabarit déclaré ignoré sur un trajet en bus (2★, 2026-10-14, #14666991697), menus difficiles à apprivoiser (3★, 2026-07-30, #14366187445), arrêts pendant le suivi de trace (3★, 2026-01-06, #13602322405). [Fiche et achats intégrés](https://apps.apple.com/us/app/id934850257) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=934850257/sortby=mostrecent/json). LKDV garde un carnet de piste par type de véhicule et affiche les restrictions saisonnières et la dernière source de carburant, même hors réseau. Un fourgon 4×4 long et un véhicule court conservent leurs propres observations.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Autorisation du véhicule pour la voie et la date requise ; piste fermée, gué actif de sûreté indéterminée ou sortie sans possibilité de repli → autre itinéraire. Autonomie LKDV A = litres utilisables × 100 / consommation L/100 km mesurée sur piste comparable ; R = A − distance jusqu’au repli et plein confirmés − réserve choisie. Marge R ≤ 0 → raccourcir. Sources : gestionnaire routier, niveau hydrométrique pertinent et météo amont, `precipitation_amount` de MET ; aucun seuil mondial de profondeur, d’heure du matin ou de dévers. [MVUM US Forest Service, classes autorisées et périodes](https://www.fs.usda.gov/media/115781)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un véhicule peut être emporté ou noyé sans que l’observateur puisse évaluer le courant ; ne pas proposer de traversée en fonction d’une star ou de la seule hauteur d’admission. Étudier l’itinéraire officiel de contournement ; camping et circulation motorisée relèvent de droits distincts. En France respecter L362-1, étudier les arrêtés locaux. 112 en UE, coordonnées et dernier accès carrossable ; laisser le plan du raid à un tiers si hors couverture. [Légifrance](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033034084/) · [SafeTravel](https://safetravel.is/driving/summer/highland-driving/)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `LIVE_PHONE_HUD`. Téléphone fixé, carte lisible en vibration, annonces courtes, copilote pour saisie ou arrêt. Conserver extraits du détour et de l’accès secours hors ligne ; position du GPS et roulis du téléphone ne remplacent pas une reconnaissance du terrain.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : portée restante corrigée, distance au dernier repli, temps de jour restant. Après, consommation sur segment rempli à plein = litres ajoutés × 100 / km, ventiler sable/piste/route et charge. Distinguer temps de reconnaissance et roulage. Interdire trophée de gué profond et angle maximal de dévers « sûr ».

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["highway"="track"]({{bbox}});` pour `highway=track`, compléter `tracktype`, `surface`, `motor_vehicle`, `access:conditional` et `ford=yes`. Croiser registre d’accès daté par classe de véhicule : « track » exprime un usage/cartographie, pas une permission. Afficher aires de demi-tour connues et distance retour au plein.

8. **Matériel, Quiver & Usure Intelligente** Kit `kit_depannage_overland_vehicule`. Véhicule chargé → pression et masses par essieu d’après plaque/notice et pesée, roue et compresseur compatibles, moyens d’alerte hors réseau. Révision par km et conditions sévères selon constructeur, inspection après choc ou immersion. Accessoires de récupération identifiés par référence et état, usage réservé à des personnes formées.

9. **Check-in Communautaire Live & Planification Voyage** « Piste fermée / Ravinement / Gué en crue / Carburant indisponible ». Construire un aller-retour viable depuis chaque bifurcation, avec temps de reconnaissance et de repos. Vérifier saison d’ouverture sur place, eau et type de carburant ; ne jamais déduire une piste de substitution d’une trace de pneus.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge carburant et accès daté
   - `LiveEyePreview` → état officiel de piste et débit pertinent
   - `GearOfTheDayPill` → dépannage suivant véhicule chargé
   - `SessionPrimaryKpis` → portée, repli, lumière
   - `SafetyRedFlagBanner` → gué inconnu ou voie interdite
   - `CommunitySpotPulse` → 4 états par segment
   - `ShareTrophyCard` → raid par étapes et terrains autorisés

<a id="moto_trail_adv"></a>

### `moto_trail_adv` — Moto trail, voyage Adventure et pistes du TET

1. **Culture, Codes & Jargon d’Initié** Un trail chargé en duo et une moto légère avec bagages souples n’abordent pas une même piste comme deux motos identiques. « Liaison » asphaltée, section non revêtue, ornière et échappatoire se journalisent séparément. Le Trans Euro Trail est entretenu par des Linesmen ; les révisions de la trace suivent météo, droits et retours du terrain. Le projet réserve ses GPX à un usage non commercial et en limite la redistribution : l’application renvoie vers l’éditeur pour le téléchargement. [Code TET](https://transeurotrail.org/tet-code-conduct/) · [Contribution communautaire](https://transeurotrail.org/submit-a-route/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** REVER Pro Annual, achat intégré affiché à 19,99 $US sur iOS US, avec outils de navigation avancés. Trois retours publics individuels rapportent indications de sortie peu précises (3★, 2025-11-18, #13415565012), suggestions éloignées (1★, 2020-09-28, #6476724466), retour imposé à un point de passage manqué (1★, 2026-10-24, #14707497558). [Fiche et achats intégrés](https://apps.apple.com/us/app/id975571447) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=975571447/sortby=mostrecent/json) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=975571447/sortby=mostrecent/json). LKDV permet de sauter une étape fermée à l’arrêt, retrouve le prochain point autorisé et conserve le repli routier. Tracé créé par le voyageur ou sous licence réutilisable, sans recopier la base TET.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Si un arrêté ferme la piste, passer à un itinéraire légal confirmé. A = carburant utile × 100 / consommation récente du véhicule chargé ; M = A − km jusqu’à la station ouverte − réserve paramétrée. Pour M > 0 et horaire de retour possible, note LKDV d’adéquation terrain 1–3 selon nombre de préférences satisfaites : revêtement choisi, absence d’obstacle incompatible signalé récemment, retour asphalté prévu. Pluie `precipitation_amount` de MET sur le tronçon, signalement daté et panneau local ; sans statut légal établi ou gué douteux, « indéterminé ». [L362-1 en France](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000033034084/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Câbles/barrières, gravillons en virage aveugle, ornière boueuse ou chute loin d’une sortie. Fermer les zones saisonnières même si un GPX personnel y passe ; ralentir ou s’arrêter pour chevaux et piétons. UE 112 avec dernier carrefour et accès aux secours, téléphone accessible au pilote s’il est séparé de la machine.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `LIVE_PHONE_HUD`. Guidage vocal bref ou écran lisible, aucun réglage en roulant, mode pluie et gants ; si le fabricant déconseille l’exposition prolongée aux vibrations, utiliser un autre support/appareil approprié ou téléphone en poche. Un amortisseur ne promet pas l’absence de dommage. [Consigne Apple sur les vibrations](https://support.apple.com/en-gb/102175)

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : portée de carburant, prochain point de décision/repli, ETA avant nuit. Après, proportion non revêtue = km des segments classés non revêtus / km dont le revêtement est documenté ; afficher aussi la part inconnue, charge duo/solo et arrêts techniques. Bannir chrono de secteur sur piste partagée.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["amenity"="fuel"]({{bbox}});` localise `amenity=fuel`, compléter `highway=track`, `motorcycle=no`, `motor_vehicle=no`, `opening_hours`, surfaces et restrictions calendaires. Relier les aires carburant au tracé réel, intégrer heures et devises ; une pompe OSM peut être fermée ou ne pas accepter la carte du voyageur.

8. **Matériel, Quiver & Usure Intelligente** Kit `kit_depannage_overland_vehicule` à adapter à la moto ; chambre ou tubeless détermine le kit de crevaison à emporter ; poids/pression selon notice, pneus compatibles avec saison et revêtement. Avant chaque étape regarder transmission, roues, freinage et fixation des bagages ; consigner km et incidents, jamais un kilométrage universel de chaîne.

9. **Check-in Communautaire Live & Planification Voyage** « Gravillons / Bourbier / Accès interdit / Pompe fermée ». Recalculer une étape selon la portion lente réellement prévue, roulage avec marge de jour, restaurant/plein ouvert et capacité de récupération du groupe. Un pays TET téléchargé avant le départ garde sa date et son lien source. [Conditions de téléchargement pays](https://transeurotrail.org/norway/)

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → autonomie et compatibilité piste
   - `LiveEyePreview` → état officiel + dernière observation
   - `GearOfTheDayPill` → kit pneus chambre ou tubeless
   - `SessionPrimaryKpis` → portée, repli, ETA
   - `SafetyRedFlagBanner` → restriction ou point sans retour carburant
   - `CommunitySpotPulse` → 4 reports de liaison/piste
   - `ShareTrophyCard` → part non revêtue documentée

<a id="roadtrip_scenic"></a>

### `roadtrip_scenic` — Route panoramique, cols et trains de légende

1. **Culture, Codes & Jargon d’Initié** Belvédère, route en lacets, détour, navette et micro-marche comptent dans la journée. Pour estimer un arrêt, compter le temps de trouver une place, la marche aller-retour et la visite, même si le point est à 200 m à vol d’oiseau. Pour un train panoramique, distinguer billet, réservation de place, sens de marche et desserte régionale ; un train peut circuler alors que le col routier est fermé. Au Bernina Express, réservation obligatoire en voiture panoramique ; le régional emprunte la même ligne avec d’autres modalités. [RhB, choix du train](https://www.rhb.ch/en/news/tips-bernina-line/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Roadtrippers Basic 35,99, Pro 49,99 et Premium 59,99 $US/an, avec limitations selon le forfait sur les voyages et arrêts. [Tarifs éditeur](https://support.roadtrippers.com/hc/en-us/articles/360021892072-How-can-I-cancel-or-manage-my-Roadtrippers-membership). Trois retours publics individuels rapportent villes françaises introuvables (1★, 2025-10-27, #13321189528), anciens voyages devenus inaccessibles (1★, 2026-09-22, #14579087129), dates à changer étape par étape (1★, 2026-09-18, #14563289006). [Fiche et achats intégrés](https://apps.apple.com/us/app/id944060491) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=944060491/sortby=mostrecent/json) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=944060491/sortby=mostrecent/json). LKDV garde l’itinéraire modifiable hors ligne, déplace les nuits ensemble, calcule le détour vers un belvédère et compare train et voiture sur le même parcours paysager.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Score de visite LKDV 0–100 = 40 × I(accès ouvert à l’heure prévue) + 30 × I(arrêt et marche réalisables dans le budget de temps) + 30 × I(vue dégagée confirmée récemment sur l’orientation recherchée). Si accès fermé, écarter avant notation ; si vue inconnue, présenter les deux premières vérifications et « visibilité inconnue ». Prévision MET `cloud_area_fraction_low` si disponible et lien à la caméra officielle ; en France événements DATEX II du réseau non concédé, ailleurs autorité de la route. [Flux routier France](https://transport.data.gouv.fr/datasets/evenements-routiers-sur-le-reseau-routier-national-non-concede/) · [Exemple de route saisonnière NPS](https://www.nps.gov/glac/planyourvisit/gtsrinfo.htm)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Véhicule trop long pour un col, fermeture saisonnière ou arrêt-photo impraticable en accotement. Sur Going-to-the-Sun Road, consulter le tronçon et le gabarit exacts de la règle NPS avant de proposer un détour. En train, respecter emprises et passages autorisés. En UE 112 ; aux États-Unis 911, fournir route, milepost ou dernier accès, sens de circulation et nombre de personnes. [Règles du parc Glacier](https://www.nps.gov/glac/learn/management/compendium.htm)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP`. Carnet des arrêts au parking ou saisi par le passager, guidage vocal au volant. En train, fonctionnement en tunnel avec horaires locaux préchargés et position inconnue jusqu’à la reprise GNSS ; aucun trait droit interprété comme un trajet réel.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : temps de conduite/train restant, détour aller-retour jusqu’à l’arrêt, marge à la prochaine réservation. Après, durée de journée = conduite + visites + marche + marges ; par recharge VE, kWh délivrés et coût réellement payé consignés. Bannir classement de cols par vitesse et arrêt photo calculé sur l’autre côté d’une autoroute.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["tourism"="viewpoint"]({{bbox}});` sélectionne `tourism=viewpoint`, avec `mountain_pass=yes`, `amenity=charging_station`, gares et cheminements piétons officiels. En France la base IRVE renseigne prises/puissance nominale ; une borne statique n’est pas déclarée libre. Pour le rail, utiliser des horaires GTFS publiés sous licence appropriée, `trips.txt`, `stop_times.txt`, `calendar_dates.txt` ; le siège disponible appartient à l’opérateur. [Données IRVE](https://www.data.gouv.fr/datasets/infrastructures-de-recharge-pour-vehicules-electriques-donnees-ouvertes) · [Spécification GTFS](https://github.com/google/transit/blob/master/gtfs/spec/en/reference.md)

8. **Matériel, Quiver & Usure Intelligente** Si VE, identifier connecteur et puissance compatible, réserve avant borne suivante ; vérifier pneus et équipement d’hiver selon route empruntée. Kit `lampe_frontale_rechargeable` pour retour du belvédère et `passeport_visas_permis` pour la frontière. En train, vérifier bagage volumineux avant achat ; le Bernina Express refuse le transport en libre-service de vélos, des trains régionaux le permettent sous conditions. [RhB, bagages et vélos](https://www.rhb.ch/en/panoramic-journeys/bernina-express/)

9. **Check-in Communautaire Live & Planification Voyage** « Col fermé / Vue bouchée / Belvédère complet / Recharge indisponible ». Programmer les arrêts au moment choisi, déduire véhicule + détour + visite du budget de journée. Conserver une liaison alternative ; vérifier réservation et horaires saisonniers par date réelle avec le transporteur. Réservations et statut d’ouverture restent visibles hors connexion avec horodatage.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → visite compatible et état de vue
   - `LiveEyePreview` → caméra routière ou information de ligne
   - `GearOfTheDayPill` → équipement saisonnier ou bagage de train
   - `SessionPrimaryKpis` → durée restante, détour, marge
   - `SafetyRedFlagBanner` → route fermée ou réservation manquante
   - `CommunitySpotPulse` → 4 reports de voyage
   - `ShareTrophyCard` → étapes, arrêts et temps de visite
