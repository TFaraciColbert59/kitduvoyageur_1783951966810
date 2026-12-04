# Montagne, alpinisme, escalade, canyon et sous-terre

**Mode de lecture.** Relevé du 3 décembre 2026. Les trois irritants sont des témoignages identifiables (pays du magasin, date et identifiant Apple), choisis pour leur conséquence terrain. Ils ne constituent ni un classement statistique ni un diagnostic de la version actuelle. Les tarifs dépendent du pays et de l’offre.

**Lire un badge.** Les poids et fenêtres portant la mention LKDV sont des propositions de conception à tester avec des pratiquants. Dans une somme pondérée, une condition vraie vaut 1, fausse 0. Un champ requis inconnu, une observation périmée ou un bulletin hors zone produit « indéterminé », jamais 0 par défaut. Une fermeture ou un danger identifié prime sur le score. Horodater toute donnée en UTC et afficher heure locale, source, altitude et distance au lieu visé. Aucune note ne certifie la sécurité.

**Données et repli.** MET Norway Locationforecast 2.0 fournit un modèle mondial gratuit sous conditions d’attribution et d’usage. Lire `properties.timeseries[].data.instant.details` et les cumuls de `next_1_hours.details` quand ils existent. Les rafales, couches nuageuses et autres champs optionnels ont une couverture variable. Conserver l’échéance, l’émission et l’expiration HTTP. Un modèle à la maille ne voit ni une vire, ni un ravin, ni un verrou rocheux. Une webcam se consulte sur la page du gestionnaire dès que les droits d’intégration manquent. Sans flux public en règle, utiliser une observation volontaire et datée, puis « sans observation ». Les extraits Overpass ci-dessous s’insèrent dans `[out:json][timeout:15]; … out geom;` avec une petite emprise `{{bbox}}` (macro Overpass Turbo). En mobilité, préparer un extrait OSM attribué en amont et le lire localement. Kit correspond à un type réellement présent dans la taxonomie LKDV. Le matériel spécialisé hors nomenclature garde son libellé et sa notice. [Modèle MET](https://docs.api.met.no/doc/locationforecast/datamodel.html) · [Conditions MET](https://api.met.no/doc/TermsOfService) · [Catalogue des sources et repli mondial](00-open-data-zero-euro-catalog.md) · [Numéro 112 dans l’UE](https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm).


<a id="mountaineering"></a>

### `mountaineering` — Alpinisme neige, glace, mixte et arêtes

1. **Culture, Codes & Jargon d’Initié** Une course se décrit par son approche, son itinéraire, sa descente et ses échappatoires. Distinguer difficulté globale alpine (F, PD, AD, D, TD, ED, avec nuances), passages rocheux cotés, longueur, engagement et conditions du jour. Une arête AD sèche peut devenir une autre course en neige fraîche. Conserver la cotation d’origine et la saison du topo. [Échelles CAS](https://www.sac-cas.ch/fr/formation-et-securite/planification-de-la-course/echelles-de-difficulte/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). LKDV rend le profil de la descente, les points de décision et la fiche refuge lisibles ensemble en mode avion, y compris si la cordée renonce au sommet.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Grille LKDV après vérification de l’accès et des dangers du jour : estimer la marge m = heure de demi-tour décidée par la cordée − ETA au dernier point de repli. Badge horaire 4/4 pour m ≥ 90 min, 3/4 pour 60–89, 2/4 pour 30–59, 1/4 pour 0–29, replanifier si m < 0. Montrer séparément regel effectivement observé en altitude, vent de crête et bulletin par massif, versant et altitude. MET `air_temperature` et `wind_speed` aux coordonnées du sommet et du refuge, historique de station pour le regel. Un minimum à 2 m en vallée ne mesure pas la portance d’un pont de neige. [Bulletin Météo-France](https://www.data.gouv.fr/dataservices/api-bulletin-avalanche) · [Données de stations alpines suisses](https://measurement-data.slf.ch/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Rimaye ouverte, corniche en porte-à-faux, sérac ou pont de neige masqué imposent des décisions de terrain. Une course glaciaire évolue pendant la journée. Fermer une branche en cas de fermeture officielle du refuge ou de l’approche si elle est indispensable. En UE, 112 depuis la couverture disponible, préciser massif, versant, altitude, dernière position et nombre de victimes. Sur la voie normale du mont Blanc, l’étude du Grand Couloir a observé un décalage entre la fréquentation et la fréquence des chutes de pierres : le nombre de cordées déjà engagées est un mauvais indicateur. Masquer les aires de nidification. [Mourey et al., mesures du Grand Couloir](https://doi.org/10.5194/nhess-22-445-2022) [Zones de sensibilité concertées](https://www.lpo.fr/la-lpo-en-actions/mobilisation-citoyenne/sports-et-tourisme-de-nature/sports-et-nature/biodiv-sports)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Téléphone tenu au chaud au buste, écran consulté à l’arrêt sur emplacement stable, papier/compas disponibles si extinction. Altitude barométrique recalée au refuge, montre manipulée avec gants.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois repères : marge au demi-tour en min, altitude recalée en m, prochain point de repli. Journal séparé approche/itinéraire/descente. Calculer vitesse verticale nette Δz/Δt uniquement sur les montées continues, comparer le temps réel refuge→rimaye à celui employé pour l’ETA. Écarter les sauts GNSS sous paroi. Bannir classement de vitesse sur arête et kilomètres comme note d’engagement.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** Carte relief ombré, courbes serrées, versants et cols, glacier daté, repli en 2D et profil. Exemple `nwr["natural"="glacier"]({{bbox}});` pour `natural=glacier` ; ajouter `tourism=alpine_hut` et `natural=saddle`. Limite de glacier OSM et pente DEM ne décrivent ni crevasses ni corniches actuelles.

8. **Matériel, Quiver & Usure Intelligente** Kit `kit_secours_crevasse_glacier` quand l’itinéraire traverse un glacier, compatibilité chaussure/crampon vérifiée avant le départ. Lier corde et casque à date de fabrication, incidents et inspection suivant fabricant ; choc important ou historique douteux déclenche la mise à l’écart. [Notice sur la durée de vie des EPI Petzl](https://www.petzl.com/FR/fr/Intervention/FAQ/quelle-est-la-duree-de-vie-de-mon-equipement-petzl)

9. **Check-in Communautaire Live & Planification Voyage** « Regel portant / Rimaye changée / Arête cornichée / Descente obstruée ». Le Compas cale la nuit au refuge sur l’accès du jour, le réveil sur le créneau du versant et le retour sur la dernière remontée réellement ouverte. Garder une variante réalisable depuis le refuge.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge au point de repli
   - `LiveEyePreview` → station d’altitude et heure de regel observé
   - `GearOfTheDayPill` → kit glacier selon terrain
   - `SessionPrimaryKpis` → marge, altitude, repli
   - `SafetyRedFlagBanner` → rimaye signalée ou accès fermé
   - `CommunitySpotPulse` → 4 états de cordée, horodatés
   - `ShareTrophyCard` → course, style et demi-tour valorisé sans classement

<a id="ice_climbing"></a>

### `ice_climbing` — Cascade de glace et dry-tooling

1. **Culture, Codes & Jargon d’Initié** « WI » qualifie la difficulté de la glace formée par l’eau, « M » le mixte, « D » peut désigner une ligne de dry-tooling. Stocker WI4+, M6 ou D7 dans des champs d’échelle distincts. Un cigare libre, une colonne collée et un placage de même cotation nominale réagissent différemment. Le forum Camptocamp documente la confusion réelle provoquée par l’affichage d’une cotation rocher à la place du grade glace. [Retour de pratiquants](https://forum.camptocamp.org/t/affichage-cotations-cascade-topoguide/340962)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). La fiche LKDV juxtapose photo datée avec accord de l’auteur, morphologie et évolution des trois dernières nuits ; l’équipe peut consigner un demi-tour sans devoir inscrire une ascension.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de qualité du dossier de conditions (0–3 informations confirmées) : série horaire locale sur 72 h, photo datée de moins de 24 h, observation directe de la structure. Sans la troisième, « structure inconnue ». Évolution rapide du froid ou redoux avec écoulement à l’interface → signal à réévaluer sur place. L’étude grenobloise distingue fragilisation après refroidissement brutal et décollement au redoux. Aucun nombre de degrés-jours ne garantit la solidité. MET `air_temperature`, `precipitation_amount` et station du vallon ; en terrain de départ d’avalanches au-dessus, joindre le bulletin. [Étude LGGE/Fondation Petzl](https://www.petzl.com/dk/en/sport/tech-tips/basic-techniques/waterfall-ice-study/glace-etude-fondation_SPO_a77w0000000KyoQAAS.html)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Exposition prolongée du relais sous un couloir, chutes de glaçons et soleil sur le haut d’une cascade encore à l’ombre au pied. Respecter les secteurs de dry-tooling autorisés, éviter d’endommager les voies rocheuses. En UE, 112 avec rive, nom de la ligne, hauteur du relais et accès du témoin. [Atlas terrain avalanche pour glaciéristes](https://avalanche.ca/resources/ice-climbing/atlas)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER`. Approche enregistrable en poche. Photo avant de s’équiper, note vocale à l’abri des chutes et saisie par longueur seulement lorsque les mains sont libres. Faire figurer l’heure de prise de vue plutôt que l’heure de synchronisation.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : type de structure observée, grade WI/M/D de la longueur, durée d’exposition au pied. Après séance, ΔT24 = maximum − minimum à station constante, associer orientation et heure d’ensoleillement au journal sans en déduire une résistance. Bannir vitesse GPS et « épaisseur calculée par la météo ».

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["waterway"="waterfall"]({{bbox}});` sélectionne `waterway=waterfall`, à croiser avec falaise, bassin amont, trajectoires possibles et vue 3D exposition au soleil. Une cascade cartographiée peut couler tout l’hiver. Prévoir une photo de repérage juridiquement réutilisable et une approche hors ligne.

8. **Matériel, Quiver & Usure Intelligente** Kit `crampons_alpinisme` complété par piolets techniques et broches adaptées à la glace réellement trouvée. Monopointe/bipointe et géométrie des pointes se règlent selon le modèle, la ligne et la technique ; exemple de crampons modulaires [Petzl DART](https://www.petzl.com/US/en/Sport/Crampons/DART). Trace des affûtages, dents tordues, impacts roche et contrôles fabricant ; ajouter gants de rechange au relais mouillé. Un objet de quincaillerie générique ne garantit aucune compatibilité.

9. **Check-in Communautaire Live & Planification Voyage** « Colonne décollée / Glace cassante / Eau derrière / Ligne occupée ». Planifier durée d’approche et retour de jour avec marge pour attente au pied, affecter un autre secteur en cas de forte fréquentation et exclure du trajet les cascades localement fermées durant le dégel.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → dossier 0–3 et réserves
   - `LiveEyePreview` → photo datée, courbe T sur 72 h
   - `GearOfTheDayPill` → broches et gants de relais
   - `SessionPrimaryKpis` → structure, grade, exposition
   - `SafetyRedFlagBanner` → écoulement, fissuration ou menace amont
   - `CommunitySpotPulse` → 4 observations séparées par longueur
   - `ShareTrophyCard` → ligne et grade d’origine, conditions datées

<a id="rock_climbing_outdoor"></a>

### `rock_climbing_outdoor` — Escalade sportive, terrain d’aventure et grandes voies

1. **Culture, Codes & Jargon d’Initié** À vue, flash, après travail, moulinette et en tête sont des styles distincts. En grande voie, relever difficulté maximale, obligatoire, nombre de longueurs et équipement réellement en place. Conserver 6b+, 5.10d ou VII avec leur échelle française, YDS ou UIAA et le topo source ; les correspondances sont approximatives et les cotations britanniques peuvent être bicomposantes. [UIAA](https://www.theuiaa.org/grades-standards/rock-climbing/) · [Catégories de sites FFME](https://www.ffme.fr/wp-content/uploads/2025/01/06-12-2024-Norme-de-classement.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** The Topo (anciennement 27 Crags), topos Premium, 8,99 $US/mois ou 44,99 $US/an sur iOS US. [Changement de nom](https://help.thetopo.com/en/articles/2800000-27-crags-is-now-the-topo). Trois retours publics individuels rapportent tri par niveau difficile (1★, 2025-08-22, #13048154114), ascension impossible à consigner après une erreur 404 (3★, 2024-12-08, #12041839416), perte du secteur affiché en revenant d’une vidéo (1★, 2023-08-14, #10259537484). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1010852143) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1010852143/sortby=mostrecent/json). Bascule LKDV : topo d’auteur fourni sous licence et filtre « longueurs compatibles avec ma corde » accessibles hors ligne avec le schéma de descente et l’historique des essais.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Adéquation LKDV sur 100 pour une voie ouverte, équipement requis documenté et descente compatible : 40 si le secteur est sec au dernier report de la séance, 35 si la plage ombre/soleil préférée couvre toute la longueur prévue, 25 si marge lumière après l’estimation de descente ≥ 60 min. MET `precipitation_amount`, `wind_speed` et azimut du secteur ; journal de résurgence sur calcaire. Séchage inconnu ou orage sur le parcours → suspendre le score. [Sensibilité et fermetures](https://www.lpo.fr/la-lpo-en-actions/mobilisation-citoyenne/sports-et-tourisme-de-nature/sports-et-nature/biodiv-sports)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un relais peut se trouver plus loin que prévu. Longueur réellement utilisable, nœud en bout, vérification mutuelle du système et du topo varient selon le mode de descente. Sur nidification interdite, bloquer variantes et photos géolocalisées. UE 112 : nom du site, secteur, longueur et accessibilité par le bas/haut. [Petzl, contrôle partenaire](https://www.petzl.com/US/en/Sport/PARTNER-CHECK?ActivityName=Multi-Pitch-Climbing)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER`. Téléphone rangé pendant grimpe et assurage ; topo lisible au pied, capture au sol et synchronisation différée. En multipitch, impression étanche ou copie locale de descente, sans gestes obligatoires au relais.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : voie/longueur, cotation et style d’ascension, nombre d’essais. Après, taux d’enchaînement = voies enchaînées/nombre de voies essayées pour une même classe et un même style, avec dénominateur affiché. Calculer temps relais→relais seulement si deux marqueurs manuels existent. Constituer la pyramide des croix en séparant à-vue/flash/travail ; une traversée et une longueur verticale peuvent avoir le même niveau. Exclure les mètres GPS verticaux estimés comme longueur de corde.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["sport"="climbing"]({{bbox}});` couvre `sport=climbing`, et `natural=cliff` le relief. Approche et descente en cartes séparées, azimut et ombrage DEM avec heure locale ; dessiner les voies sur un topo validé. Un point OSM « falaise » ne localise pas chaque relais. [Modèle OSM](https://wiki.openstreetmap.org/wiki/Tag:sport%3Dclimbing)

8. **Matériel, Quiver & Usure Intelligente** Kit `corde_alpinisme_escalade` et `quincaillerie_escalade`. En couenne descendue en moulinette, si 2 × longueur indiquée de voie dépasse la longueur utile mesurée (avec marge pour nœuds, élasticité non créditée, cheminement), exclure cette option. En grande voie, prendre les exigences exactes du rappel. Contrôler gaine, coupures, chutes sévères et notice par lot, chaussons suivis en séances.

9. **Check-in Communautaire Live & Planification Voyage** « Résurgence / Bloc instable / Relais signalé / Nidification ». Choisir ombre matin ou après-midi au niveau du secteur, trajet à pied de la gare, éventuelle réservation, et jour de repli. La durée d’une journée de grande voie inclut retour ou succession de rappels.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → adéquation ombre et temps de retour
   - `LiveEyePreview` → photo secteur et résurgences
   - `GearOfTheDayPill` → corde utile et nombre de dégaines du topo
   - `SessionPrimaryKpis` → longueur, cotation/style, essais
   - `SafetyRedFlagBanner` → fermeture ou descente incompatible
   - `CommunitySpotPulse` → 4 reports à l’échelle du secteur
   - `ShareTrophyCard` → styles et longueurs réalisés

<a id="bouldering"></a>

### `bouldering` — Bloc extérieur

1. **Culture, Codes & Jargon d’Initié** Un « problème » peut avoir départ assis, debout, traversée, sorties et variantes avec prises imposées. Conserver Fontainebleau 7A et V-scale américaine, sans rabattre le passage sur une cotation de voie 7a. Distinguer flash, essais, projet et méthode. Un même rocher possède des lignes et réceptions très différentes. [Comparaison UIAA](https://theuiaa.org/documents/mountaineering/THESCALESOFDIFFICULTYINCLIMBING_p1b.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** The Topo (anciennement 27 Crags), topos Premium, 8,99 $US/mois ou 44,99 $US/an sur iOS US. [Changement de nom](https://help.thetopo.com/en/articles/2800000-27-crags-is-now-the-topo). Trois retours publics individuels rapportent tri par niveau difficile (1★, 2025-08-22, #13048154114), ascension impossible à consigner après une erreur 404 (3★, 2024-12-08, #12041839416), perte du secteur affiché en revenant d’une vidéo (1★, 2023-08-14, #10259537484). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1010852143) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1010852143/sortby=mostrecent/json). Montrer hors ligne le départ et le côté de descente, enregistrer un essai d’une main entre deux passages et masquer les vidéos de méthode à la demande du grimpeur qui tente le flash.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Grès humide → préserver la roche et proposer un autre jour. Aucun délai standard après la pluie ne valide le bloc. Si le contact sec est confirmé sur place et la réception inspectée, indice LKDV 1 + I(ombre durant le créneau) + I(aucun autre groupe en attente) + I(descente reconnue) + I(créneau de retour ≥ 30 min). Ajuster l’ombre au choix du grimpeur en hiver. Aide préalable MET `relative_humidity`, pluie dans `next_1_hours`, photo communautaire de la face et orientation. [Éthique Bleau.info](https://bleau.info/ethique?locale=en) · [Exemple de secteur à séchage hétérogène](https://bleau.info/elephant)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Réception en pente, trou entre deux pads, talon haut et sortie au-dessus d’une racine changent la conséquence d’une chute. Maintenir les sentiers d’accès et les restrictions de secteur ; ne pas frotter le grès à la brosse métallique. Prévoir un point 112 UE depuis le parking avec code de parcelle et chemin forestier accessibles.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER`. Téléphone sur trépied ou dans le sac posé hors zone de chute. L’assistant de parade garde les mains libres. Clip facultatif traité localement, pas de publication de tiers reconnaissables sans consentement.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : essais par variante, meilleur mouvement tenu, validation flash/travail. Calculer ratio essais aboutis/essais engagés et temps de repos entre essais si horodatés ; isoler les montées d’échauffement. Bannir le D+, la vitesse et les conversions Font/V au dixième.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["natural"="bare_rock"]({{bbox}});` localise `natural=bare_rock`, compléter par `natural=stone` et objets `sport=climbing`. À l’échelle du circuit, dessiner les sentiers, premiers passages et zones d’érosion. Un objet roche ne permet de déduire ni accès autorisé ni hauteur de chute.

8. **Matériel, Quiver & Usure Intelligente** Un crash-pad est choisi selon relief et couverture effective de la réception ; si un obstacle reste découvert, choisir une autre ligne. Inspecter mousses tassées, charnières et housses à chaque séance. Compter séances et remplacements sans inventer une date de réforme. Pour un circuit fléché, stocker secteur et numéro du passage (par exemple 12 sur 28) : une couleur seule ne localise pas le bloc. Brosse douce, tapis pour enlever le sable des chaussons.

9. **Check-in Communautaire Live & Planification Voyage** « Grès humide / Réception ravinée / Prise cassée / Secteur saturé ». Le Compas tient compte du transport volumineux des pads (conditions train/avion), d’un circuit accessible depuis la gare et d’un site couvert pour jours de pluie. Ne pas publier de raccourcis d’érosion.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → contact et réception inspectés
   - `LiveEyePreview` → photo de face horodatée
   - `GearOfTheDayPill` → pads selon réception
   - `SessionPrimaryKpis` → essais, mouvement tenu, style
   - `SafetyRedFlagBanner` → grès humide ou chute exposée
   - `CommunitySpotPulse` → 4 reports bloc et accès
   - `ShareTrophyCard` → problème, variante et méthode en option

<a id="indoor_climbing"></a>

### `indoor_climbing` — Escalade en salle, bloc et voie

1. **Culture, Codes & Jargon d’Initié** La couleur d’une prise identifie souvent le circuit ou la ligne dans une seule salle. Conserver couleur, niveau attribué, date de reset et nom de l’ouvreur quand fourni. Voie en tête, moulinette, auto-assureur, bloc et pan à inclinaison réglable ont des sessions distinctes. Sur Kilter Board ou MoonBoard, stocker édition du pan, angle en degrés et prises autorisées pour retrouver la même version du problème. La couleur d’un autre réseau de salles ne vaut pas conversion automatique. [FFME, structures artificielles](https://www.ffme.fr/escalade/structure-artificielle/reglementation/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** KAYA Pro, topo détaillé, GPS, outils d’entraînement et offline annoncés à 59,99 $US/an sur iOS US. Trois retours publics individuels rapportent carte qui se ferme (1★, 2026-05-26, #14108303145), impossible d’avancer dans une vidéo de méthode (1★, 2026-05-21, #14091722322), blocs non vérifiés sans géolocalisation (3★, 2026-03-09, #13830901030). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1481413749) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1481413749/sortby=mostrecent/json). Le journal LKDV survit au changement de jeux de prises : sélection de la ligne par secteur et date d’ouverture, accès sans réseau, vidéo de méthode facultative et recherche dans ses anciennes séances.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Salle fermée ou secteur démonté → indisponible. Créneau LKDV = 50 × I(secteur ouvert à l’heure prévue) + 30 × I(au moins 3 projets dans le niveau choisi) + 20 × I(attente locale déclarée ≤ 10 min). L’attente expire après 30 min dans cette proposition. Source : planning officiel consultable, QR du gymnase ou opérateur volontaire, aucune caméra en vestiaire. Sans report, afficher l’horaire et « affluence inconnue ». Météo extérieure sans effet sur la cotation.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Zone de réception encombrée ou oubli de mousquetonnage à l’auto-assureur. Ne pas solliciter de saisie pendant le contrôle partenaire ou la parade. En UE, prévenir l’équipe de salle et appeler 112 si blessure grave, préciser entrée et étage, garder l’accès secours libre. Respecter politique locale de vidéo, surtout pour les mineurs. [Accident documenté par l’American Alpine Club](https://publications.americanalpineclub.org/articles/13201217003)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `STATIONARY_SPOT_LOGGER`. Téléphone à distance des tapis et du pied de voie, gros boutons entre essais, une seule session pour un groupe sans imposer du NFC ou un GPS qui dérive à l’intérieur.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : essais, tops par circuit, repos en minutes. Courbe « fraction de voies enchaînées par couleur et génération du mur » ; pour un pan réglable, comparer seulement même angle, même problème et même convention départ/fin. Interdire mètres GNSS, calories par bloc et « record » entre deux resets.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["sport"="climbing"]["indoor"="yes"]({{bbox}});` cible `indoor=yes` ; élargir avec `leisure=sports_centre` pour la couverture. Montrer entrée, étage, accès fauteuil et plan de secteurs fourni par le gestionnaire. Aucun plan interne supposé depuis l’emprise du bâtiment.

8. **Matériel, Quiver & Usure Intelligente** Si salle corde → `baudrier_casque_escalade` comme famille source, extraire le baudrier et vérifier la politique locale pour la corde, le système d’assurage et le prêt ; le casque n’est pas obligatoire par simple association taxonomique. Bloc → chaussons et brosse autorisée. Dater ressemelage ; une gaine abîmée va au responsable du parc.

9. **Check-in Communautaire Live & Planification Voyage** « Secteur démonté / Mur libre / File à l’auto-assureur / Tapis déplacé ». Trajet selon heure du dernier créneau, location de chaussons et qualification pour assurer, durée du passage + retour train. Dans un voyage itinérant, conserver séparément un passe valable dans un seul réseau.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → créneau et secteur
   - `LiveEyePreview` → planning d’ouverture ou report récent
   - `GearOfTheDayPill` → chaussons et matériel du mode choisi
   - `SessionPrimaryKpis` → essais, tops, repos
   - `SafetyRedFlagBanner` → tapis déplacé ou équipement isolé
   - `CommunitySpotPulse` → 4 états de salle
   - `ShareTrophyCard` → progression par génération du mur

<a id="via_ferrata"></a>

### `via_ferrata` — Via ferrata

1. **Culture, Codes & Jargon d’Initié** Câble de vie, fractionnement, barreaux, pont de singe, échappatoire et surplomb. Distinguer échelle française F/PD/AD/D/TD/ED et échelle Hüsler K1–K6 ; garder le nom du topo, le sens et les variantes. Une via corda exige une logique d’encordement différente. [Échelles CAS](https://www.sac-cas.ch/fr/formation-et-securite/planification-de-la-course/echelles-de-difficulte/) · [Recommandations FFME](https://www.ffme.fr/wp-content/uploads/2025/09/20250920-Via-Ferrata-Via-Corda-Recommandations-de-securite-et-de-pratique.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). LKDV affiche l’échappatoire avant la section surplombante, les tailles/poids admis par le matériel exact, le temps jusqu’à la sortie et la fermeture du gestionnaire hors ligne.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Fermeture de maintenance, accès interdit, orage affectant le créneau ou matériel non compatible → écarter. Pour une branche ouverte, marge m = fin du créneau exploitable − arrivée estimée à la sortie, avec file comprise. Adéquation LKDV 1/3 pour 0–29 min, 2/3 pour 30–59 min, 3/3 dès 60 min ; marge négative → changer de branche. MET `wind_speed`, `precipitation_amount`, alertes locales prioritaires et statut du gestionnaire ; observations au départ pour ponts exposés au vent.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Une chute en via entraîne un choc prévisible au niveau d’un ancrage ; ne jamais considérer le câble comme une garantie contre les blessures. L’orage, la taille nécessaire pour atteindre les agrès, la masse admise par la longe et l’encombrement entre deux ancrages comptent. Les arrêtés saisonniers pour nidification peuvent aussi concerner les variantes. UE 112 avec nom exact de la branche et dernier agrès identifiable. [FFME, pratique et matériel](https://www.ffme.fr/wp-content/uploads/2025/09/20250920-Via-Ferrata-Via-Corda-Recommandations-de-securite-et-de-pratique.pdf)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Topo lu avant l’engagement ; mains occupées et téléphone sécurisé jusqu’à la plateforme. L’accompagnant journalise l’entrée et la sortie depuis un lieu protégé.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : section atteinte, temps restant jusqu’à la sortie, distance/temps à la prochaine échappatoire connue. Après, isoler temps en file depuis marquages manuels, afficher branche et cotation maximale réellement empruntées. Proscrire vitesse de franchissement et défi de chute.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["highway"="via_ferrata"]({{bbox}});` cible `highway=via_ferrata`, compléter par chemins de descente, sens, jonctions et position des échappatoires confirmées. La trace d’un autre niveau n’autorise pas un raccourci de paroi.

8. **Matériel, Quiver & Usure Intelligente** `longe_via_ferrata_absorbeur`, baudrier et casque. Comparer poids habillé et chargé aux limites figurant sur la notice du modèle ; hors plage, renvoyer vers professionnel. Après déclenchement de l’absorbeur, retirer le matériel du parc et suivre la notice. Suivre numéro de série, date de fabrication et inspection ; gants ajustés pour le câble.

9. **Check-in Communautaire Live & Planification Voyage** « Câble endommagé / Pont fermé / Embouteillage / Échappatoire ouverte ». Estimer la durée avec le moins rapide du groupe et délai de location ; choisir départ tôt uniquement après ouverture effective, organiser navette au parking de sortie si itinéraire traversant.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge de sortie
   - `LiveEyePreview` → statut gestionnaire et vent au pont
   - `GearOfTheDayPill` → longe avec plage de masse
   - `SessionPrimaryKpis` → section, temps restant, échappatoire
   - `SafetyRedFlagBanner` → orage ou ouvrage fermé
   - `CommunitySpotPulse` → 4 reports par branche
   - `ShareTrophyCard` → parcours et variante

<a id="canyoning"></a>

### `canyoning` — Canyoning

1. **Culture, Codes & Jargon d’Initié** La cotation française décrit séparément verticalité v1–v7, aquatique a1–a7 et engagement/envergure I–VI, par exemple v4 a3 III aux conditions de référence. Elle n’est pas un seuil de débit. Encaissement, vasque suspendue, rappel arrosé, siphon et échappatoire ont un sens précis. [Échelle FFME](https://www.ffme.fr/wp-content/uploads/2020/04/Syst%C3%A8me-de-cotations-en-canyonisme.pdf) · [Reports du Diable](https://www.descente-canyon.com/canyoning/canyon-debit/2277/observations.html)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). Le concurrent métier Descente-Canyon propose gratuitement la lecture de débits observés. LKDV rassemble repère photographique, convention de barrage et navette hors ligne ; les trois avis Whympr ci-dessus concernent le compagnon de cartographie, pas Descente-Canyon.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Si orage amont, régulation active non renseignée, fermeture ou débit hors plage du repère validé localement : différer. Pour une station réellement représentative, Q(m³/s) = `resultat_obs`/1000 quand `grandeur_hydro=Q` en L/s, ΔQ/Δt calculé entre deux heures de mesure. LKDV demande 3/3 preuves distinctes avant de présenter la comparaison à la plage du topo : observation du jour, statut ouvrage, météo de l’ensemble du bassin versant. Sans station étalonnée pour ce canyon, ne pas convertir une rivière voisine en débit du canyon. [API Hub’Eau, requête Q](https://hubeau.eaufrance.fr/api/v2/hydrometrie/observations_tr?size=1&grandeur_hydro=Q) · [Exemple de canyon régulé](https://www.descente-canyon.com/canyoning/canyon-debit/212/observations.html)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Un lâcher peut arriver par beau temps, un orage invisible sur le bassin peut remplir un encaissement. La profondeur d’une vasque change après crue et le saut montré dans un ancien topo peut devenir impossible. Respecter arrêtés, captages et espèces aquatiques ; UE 112 depuis zone joignable, donner nom de la gorge, cascade repère, rive et échappatoire la plus proche. [Charte hydrométrique SCHAPI sur les ouvrages](https://www.eaufrance.fr/sites/default/files/documents/pdf/Schapi_Charte_hydro_P01-84_BasseDefinition_5Mo_.pdf)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP`. Téléphone éteint dans le bidon étanche ; fiches entrée/sortie et plan d’alerte laissés à un tiers. Une montre peut enregistrer des horaires, les positions GNSS entre deux parois ont une incertitude élevée.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI en journal : heure d’entrée/sortie, repère de débit photographié, dernier rappel/échappatoire identifié. Comparer temps d’engagement effectif et horaire de retour prévu. Sur une même station, tracer ΔQ en m³/s par heure en conservant qualité provisoire et fuseau. Bannir rythme au km, profondeur de vasque déduite d’un baromètre.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["waterway"="dam"]({{bbox}});` cible `waterway=dam` ; superposer bassins, affluents, `waterway=weir`, captages, accès et sorties autorisées. Le profil de rappel vient du topo contrôlé, jamais d’un pixel DEM. Précharger le tronçon de navette distinct de la gorge.

8. **Matériel, Quiver & Usure Intelligente** Kit `corde_alpinisme_escalade` à préciser par corde de canyon compatible avec descendeur et longueur utile adaptée au plus grand rappel dans la configuration prévue. Selon eau et durée, prévoir protection thermique et vêtements secs à la sortie. Tracer abrasion au brin, coupures et contact produits, inspecter après crue/sable. Éviter la confusion avec corde dynamique de couenne.

9. **Check-in Communautaire Live & Planification Voyage** « Repère haut / Eau trouble en hausse / Amarrage signalé / Échappatoire barrée ». Fixer heure d’entrée et heure limite du contact de surface ; mettre navette A→B avant la descente, télécharger les deux accès et proposer journée sèche de repli si source amont inconnue.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → dossier hydrologique et plage locale
   - `LiveEyePreview` → repère d’eau, Q(t) et heure
   - `GearOfTheDayPill` → corde et protection selon canyon
   - `SessionPrimaryKpis` → horaire, repère d’eau, obstacle
   - `SafetyRedFlagBanner` → orage amont, lâcher ou accès fermé
   - `CommunitySpotPulse` → 4 états horodatés
   - `ShareTrophyCard` → cotation v/a/engagement et temps engagé

<a id="speleologie"></a>

### `speleologie` — Spéléologie d’exploration et de topographie

1. **Culture, Codes & Jargon d’Initié** Un réseau se décrit par puits P30, méandre, étroiture, siphon, développement et dénivelé. Une traversée a deux entrées connues ; la profondeur sous l’entrée ne mesure pas la longueur topographiée. Une visée relie deux stations par distance, azimut et inclinaison ; les LRUD décrivent les dimensions gauche/droite/haut/bas. [TopoDroid et instruments compatibles](https://sites.google.com/site/speleoapps/home/topodroid/topodroid-features)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** OsmAnd, Maps+ à 14,99 $US/an pour cartes et mises à jour mensuelles, Pro à 39,99 $US/an sur iOS US. Trois retours publics individuels rapportent gabarit déclaré ignoré sur un trajet en bus (2★, 2026-10-14, #14666991697), menus difficiles à apprivoiser (3★, 2026-07-30, #14366187445), arrêts pendant le suivi de trace (3★, 2026-01-06, #13602322405). [Fiche et achats intégrés](https://apps.apple.com/us/app/id934850257) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=934850257/sortby=mostrecent/json). OsmAnd sert à l’approche. Sous terre, TopoDroid, gratuit et sans publicité, est la référence de levé Android ; les avis de l’app de surface ne lui sont pas attribués. LKDV apporte fiche d’alerte de surface et carnet de stations exportable, même si le smartphone de levé tombe en panne. [TopoDroid](https://sites.google.com/site/speleoapps/home/topodroid)

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Fermeture propriétaire, période d’hibernation réglementée, crue active ou risque hydrologique indéterminé sur passage noyable → différer. Préparation LKDV 0–4 : +1 topo autorisé disponible hors ligne, +1 équipe/heure d’entrée communiquées, +1 heure d’alerte convenue avec tiers, +1 sorties et prévisions sur bassin revérifiées. Ne pas convertir 4/4 en probabilité de sortie. Hub’Eau `date_obs`, `resultat_obs`, MET `precipitation_amount` sur impluvium ; repli mondial vers club et observation de surface, sans GPS sous terre. [Hub’Eau](https://www.data.gouv.fr/dataservices/hubeau-hydrometrie)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Crue dans un point bas, hypothermie d’attente, chute de pierres en puits et perte d’éclairage. Respecter accès convenus, retirer coordonnées et métadonnées photo des gîtes à chiroptères. **En France, deux appels depuis la surface** en cas d’accident souterrain : 112 ou 18 en précisant « accident de spéléologie » et en demandant le conseiller technique départemental, puis contacter le conseiller départemental SSF ou à défaut le 0800 121 123. Noter cavité, commune, réseau, dernière station et état de la victime. [Protocole SSF](https://www.speleo-secours.fr/test-en-cas-dalerte/en-cas-daccident-de-speleologie/)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `UNDERGROUND_NO_GPS`. En présence de boue et d’humidité, carnet étanche et crayon redondants. Topo offline mode avion, grosses touches gants, numéro de station saisi explicitement. Point GNSS à l’extérieur uniquement. Aucun faux suivi temps réel affiché aux proches.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : durée depuis l’entrée, station ou obstacle confirmé, réserve d’éclairage estimée par source. Après : distance développée = somme des longueurs de cheminement hors visées de détail ; erreur relative de boucle = norme du vecteur de fermeture / somme des longueurs × 100 %. Garder mesures brutes et ajustement séparés. Bannir profondeur GNSS ou « géolocalisation live » en réseau.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `node["natural"="cave_entrance"]({{bbox}});` sélectionne `natural=cave_entrance` pour accès publiables. Carte intérieure en plan et coupe, niveaux superposés, orientation nord, origine/échelle et droits du topographe. Deux galeries se croisant en plan ne forment pas forcément une jonction.

8. **Matériel, Quiver & Usure Intelligente** Kit `lampe_frontale_rechargeable` avec source de secours indépendante et autonomie vérifiée ; selon parcours, combinaison, protection thermique et équipement de progression dédié. Suivre heures de lampe, cycles de batterie, corde semi-statique par numéro de lot et frottements. Papier d’alerte au tiers en surface.

9. **Check-in Communautaire Live & Planification Voyage** « Niveau en hausse / Entrée obstruée / Équipement endommagé / Équipe ressortie ». Fixer l’alarme avec une personne réellement joignable et clôturer à la sortie. Inclure marche d’approche, accès propriétaire et nettoyage du matériel entre sites ; stocker les notes détaillées en privé.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → préparation 0–4 et aléas
   - `LiveEyePreview` → hydrogramme de surface si disponible, jamais de position souterraine
   - `GearOfTheDayPill` → éclairages indépendants et topo
   - `SessionPrimaryKpis` → durée, station, autonomie
   - `SafetyRedFlagBanner` → crue, accès fermé ou alerte de retard
   - `CommunitySpotPulse` → 4 états à diffuser après sortie
   - `ShareTrophyCard` → développement exploré sans coordonnées sensibles
