# Neige, ski, arrière-pays et expédition polaire

**Mode de lecture.** Relevé du 3 décembre 2026. Les trois irritants sont des témoignages identifiables (pays du magasin, date et identifiant Apple), choisis pour leur conséquence terrain. Ils ne constituent ni un classement statistique ni un diagnostic de la version actuelle. Les tarifs dépendent du pays et de l’offre.

**Lire un badge.** Les poids et fenêtres portant la mention LKDV sont des propositions de conception à tester avec des pratiquants. Dans une somme pondérée, une condition vraie vaut 1, fausse 0. Un champ requis inconnu, une observation périmée ou un bulletin hors zone produit « indéterminé », jamais 0 par défaut. Une fermeture ou un danger identifié prime sur le score. Horodater toute donnée en UTC et afficher heure locale, source, altitude et distance au lieu visé. Aucune note ne certifie la sécurité.

**Données et repli.** MET Norway Locationforecast 2.0 fournit un modèle mondial gratuit sous conditions d’attribution et d’usage. Lire `properties.timeseries[].data.instant.details` et les cumuls de `next_1_hours.details` quand ils existent. Les rafales, couches nuageuses et autres champs optionnels ont une couverture variable. Conserver l’échéance, l’émission et l’expiration HTTP. Un modèle à la maille ne voit ni une vire, ni un ravin, ni un verrou rocheux. Une webcam se consulte sur la page du gestionnaire dès que les droits d’intégration manquent. Sans flux public en règle, utiliser une observation volontaire et datée, puis « sans observation ». Les extraits Overpass ci-dessous s’insèrent dans `[out:json][timeout:15]; … out geom;` avec une petite emprise `{{bbox}}` (macro Overpass Turbo). En mobilité, préparer un extrait OSM attribué en amont et le lire localement. Kit correspond à un type réellement présent dans la taxonomie LKDV. Le matériel spécialisé hors nomenclature garde son libellé et sa notice. [Modèle MET](https://docs.api.met.no/doc/locationforecast/datamodel.html) · [Conditions MET](https://api.met.no/doc/TermsOfService) · [Catalogue des sources et repli mondial](00-open-data-zero-euro-catalog.md) · [Numéro 112 dans l’UE](https://europa.eu/youreurope/citizens/travel/security-and-emergencies/emergency/index_en.htm).


<a id="ski_touring"></a>

### `ski_touring` — Ski de randonnée, raids à skis et ski-alpinisme

1. **Culture, Codes & Jargon d’Initié** Poudre, neige croûtée, soufflée ou « moquette » décrivent le ski, tandis que stabilité, exposition et degré de danger décrivent d’autres phénomènes. En Toponeige, conserver séparément difficulté de descente (par exemple 3.2), exposition de la chute (E1 à E4) et cotation alpine de la course. Une conversion est un demi-tour en montée, le dépeautage une transition. Conserver l’altitude et l’orientation d’un report de regel. [Exemple Skitour, face est](https://skitour.fr/sorties/187830) · [Cotation CAS](https://www.sac-cas.ch/fr/formation-et-securite/planification-de-la-course/echelles-de-difficulte/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). Télécharger ensemble la carte de pente, le profil montant, les variantes et la rose du bulletin avec sa période de validité. Montrer quand le téléphone ouvre une copie ancienne en mode avion.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Lecture LKDV en quatre vérifications : édition du bulletin valide, problème avalancheux et versants/altitudes identifiés, relief au-dessus et aval examiné, échappatoire + horaire de retour confirmés. Compter 0–4 cases ; danger observé, fermeture ou incohérence de terrain l’emportent. Les travaux suisses sur traces de randonneurs et accidents examinent les différences de risque selon danger annoncé, altitude et exposition à l’échelle d’une population ; ils ne permettent pas d’attribuer une probabilité au prochain virage. [Winkler et al., SLF](https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Unfaelle_Schadenlawinen/Unfallberichte_Publikationen/Englisch/2021_Winkler.pdf) La rose est régionale et le MNT lisse les ruptures ; même un replat peut être traversé depuis l’amont. Afficher XML/PDF BRA français par massif et période, alternative service d’alerte local, ailleurs « bulletin indisponible ». Stations IMIS (CH), nivosité actuelle et relevé de regel au départ. [BRA](https://www.data.gouv.fr/dataservices/api-bulletin-avalanche) · [Méthode EAWS](https://avalanche.report/education/workflow) · [SLF](https://www.slf.ch/fr/bulletin-davalanches-et-situation-nivologique/en-savoir-plus-sur-le-bulletin-davalanches/degres-de-danger/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Woum, fissures, avalanches récentes et réchauffement documentés pèsent plus que la trace des autres. Respecter zones de quiétude et fermetures de déclenchement préventif, par exemple à Rogers Pass. Accident en UE : 112, lieu, heure, nombre d’emportés, dernière position vue ; suivre le protocole appris et les consignes des secours. [Fermetures de Parcs Canada](https://parks.canada.ca/pn-np/bc/glacier/visit/hiver-winter/ski) · [LPO](https://www.lpo.fr/la-lpo-en-actions/mobilisation-citoyenne/sports-et-tourisme-de-nature/sports-et-nature/biodiv-sports)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Téléphone protégé du froid et éloigné du DVA. Recommandations de séparation des objets électroniques : au moins 20 cm en émission et 50 cm en recherche avec appareils concernés éteints suivant les consignes. Vérifier la distance réelle, y compris si l’on change de veste ; le mode avion seul ne supprime pas toute interférence. [Avalanche Canada](https://avalanche.ca/transceiver-interference)

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : vitesse verticale barométrique en montée m/h, heure de repli, transitions réalisées. Après, VAM = D+ filtré/(secondes de montée/3600), séparer chaussage, portage et descente ; cartographier les tronçons proches d’une rupture avec résolution indiquée. Bannir « minutes en sécurité », heure de décaillage à la minute et score de vitesse en couloir.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"="skitour"]({{bbox}});` sélectionne `piste:type=skitour`. Superposer refuges, courbes et pentes par bandes de 5° à partir de 30°, avec départs amont, ravines et dépôts possibles. L’absence de couleur ne certifie pas l’absence d’avalanche. Le tag `winter_room=yes` signale un local ; son ouverture doit être confirmée par le refuge.

8. **Matériel, Quiver & Usure Intelligente** Kit `dva_3_antennes`, `pelle_sonde_avalanche`, `skis_rando_peaux_couteaux_chaussures`. Piles, autotest, mise à jour et contrôle du groupe selon fabricant ; vérifier largeur des couteaux et adhérence des peaux. Suivre heures de DVA et interventions fabricant ; les conditions de transport de l’airbag dépendent de son dispositif et du transporteur.

9. **Check-in Communautaire Live & Planification Voyage** « Bon regel / Neige croûtée / Plaques ou woums / Accès refuge fermé ». Temps montant fondé sur la VAM médiane du groupe sur terrain comparable, augmenté des transitions, de la marge météo et du retour avant dernière remontée. Confirmer hébergement et possibilité d’annuler une étape de raid.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → bulletin et dossier 0–4
   - `LiveEyePreview` → rose par altitude + station datée
   - `GearOfTheDayPill` → DVA, pelle, sonde, couteaux compatibles
   - `SessionPrimaryKpis` → VAM, repli, transitions
   - `SafetyRedFlagBanner` → danger observé ou bulletin périmé
   - `CommunitySpotPulse` → 4 états par altitude et exposition
   - `ShareTrophyCard` → course et cotation avec retour choisi

<a id="splitboard"></a>

### `splitboard` — Splitboard de randonnée

1. **Culture, Codes & Jargon d’Initié** Les deux demi-planches deviennent skis d’approche, puis se remontent sur les interfaces (« pucks ») pour la descente. Un retour presque plat ou un repeautage mal placé peut compter davantage que le D+. Distinguer dévers gelé à la montée, traversée à flanc en descente, perte d’altitude et temps réel de transition. Le profil de descente garde ses cotations ski/engagement d’origine.

2. **Apps Concurrentes & Angle de Détrônement (0 €)** onX Backcountry, Premium hors ligne et topo à 29,99 $US/an sur iOS US. Trois retours publics individuels rapportent connexion externe bloquante (1★, 2026-11-28, #14847895792), profil distance/altitude inaccessible hors ligne (2★, 2026-11-06, #14758401803), recherche de lieux et de rivières trop limitée (2★, 2026-08-28, #14483722605). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1529165366) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1529165366/sortby=mostrecent/json). LKDV conserve le profil hors ligne, signale les faux-plats et les remontées, et permet au rider de prévoir ses propres temps de montage avec gants.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Adéquation de glisse LKDV pour une descente déjà évaluée avec le bulletin et le terrain : P = fraction de longueur nécessitant poussée, marche ou repeautage annotée ; S = arrondi(100 × (1 − P)). Une pente faible repérée par MNT est une hypothèse à vérifier, pas une consigne d’accélérer. Si variante hors-piste, appliquer bulletin + lecture de tout le bassin amont, état d’ouverture et neige à l’altitude de sortie. MET `air_temperature`, `wind_speed` ; relevés du service nivo local, en Norvège observations Regobs. [SLF](https://www.slf.ch/fr/bulletin-davalanches-et-situation-nivologique/en-savoir-plus-sur-le-bulletin-davalanches/degres-de-danger/) · [Regobs](https://www.varsom.no/en/about/regobs/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Glissade en traversée sur carres, casse de l’interface loin d’un retour à pied, trou d’arbre en neige profonde. Fermeture de zone de contrôle avalanche applicable également en split. UE 112 : nom du vallon et versant, groupe et matériel de secours ; reprendre les distances téléphone/DVA pendant les transitions. [Immersion en neige profonde](https://nsaa.org/NSAA/Safety/Tree_Well_Deep_Snow_Safety/NSAA/Safety/Tree_Well_Deep_Snow_Safety.aspx) · [Rogers Pass](https://parks.canada.ca/pn-np/bc/glacier/visit/hiver-winter/ski)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Bâtons en main à la montée, moufles et matériel au sol à la transition ; bouton « monté » accessible une fois la planche assemblée. Altimètre enregistre même sans réseau et permet de corriger les transitions au retour.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : D+ montant, prochain plat/repeautage, minutes de transition. Après, séparer temps de peautage, remontée à pied et glisse ; Δz positif sur la « descente » et longueur réellement poussée améliorent la prévision. Proscrire objectif de vitesse pour franchir un plat et podium de montage.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"="skitour"]({{bbox}});` pour `piste:type=skitour` ; profil agrandi des 2 derniers kilomètres, courbes et barres, pentes dominantes au-dessus des traversées. Proposer variantes de sortie et horaires de navette distincts de la ligne de descente.

8. **Matériel, Quiver & Usure Intelligente** DVA/pelle/sonde, bâtons repliables, peaux de la bonne forme, couteaux compatibles avec fixation split et grattoir des interfaces en cas de givre. Cycles d’assemblage, vis et jeux de pucks suivis par modèle ; contrôle après choc. Ne pas substituer automatiquement un couteau de ski au modèle split.

9. **Check-in Communautaire Live & Planification Voyage** « Retour roulant / Repeautage requis / Dévers verglacé / Pucks givrés ». Si deux sorties A→B, comparer marche finale, correspondance et temps d’assemblage plutôt que choisir la plus courte. Dimensionner la journée avec le splitboarder le plus lent aux transitions.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → continuité glissée estimée
   - `LiveEyePreview` → profil de sortie + observations nivo
   - `GearOfTheDayPill` → couteaux et interfaces compatibles
   - `SessionPrimaryKpis` → D+, plat, transition
   - `SafetyRedFlagBanner` → fermeture ou avalanche signalée
   - `CommunitySpotPulse` → 4 reports spécifiques split
   - `ShareTrophyCard` → temps monté, glissé et porté

<a id="alpine_ski"></a>

### `alpine_ski` — Ski alpin de piste et freeride de station

1. **Culture, Codes & Jargon d’Initié** Carving, bosses, piste damée, neige trafolée et itinéraire non damé décrivent des expériences distinctes. Les couleurs locales (Europe) et symboles (cercle, carré, losange en Amérique du Nord) sont relatifs au domaine ; garder la légende de la station. Séparer « piste ouverte » et « hors-piste accessible par remontée ». [Règles FIS](https://assets.fis-ski.com/f/252177/49280306c8/fis-code-of-conduct-for-skiers-and-snowboarders-en.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Slopes, enregistrement gratuit et offre Plus affichée à 34,99 $US sur iOS US. Les cartes et statistiques dépendent du forfait. [Évolution des offres](https://news.getslopes.com/slopes-goes-beyond-ski-tracking-with-new-ways-to-plan-navigate-and-explore-the-mountain-2/). Trois retours publics individuels rapportent descentes manquantes au bilan malgré leur affichage sur montre (1★, 2026-04-26, #14000019635), carte hors connexion absente du pass choisi (3★, 2026-01-06, #13603172642), orientation et planification de plusieurs pistes jugées insuffisantes (2★, 2025-03-01, #12371075692). [Fiche et achats intégrés](https://apps.apple.com/us/app/id643351983) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=643351983/sortby=mostrecent/json). Présenter le dernier retour possible en vallée et conserver toutes les descentes en local, avec correction manuelle si la montre a fusionné deux rotations.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice d’accès LKDV 0–100 = 100 × nombre de pistes ouvertes du niveau recherché / nombre de pistes planifiées de ce niveau, dénominateur affiché. Une liaison fermée coupe le graphe avant le calcul ; en absence de donnée officielle, heures et ouverture sont indéterminées. Page et webcams de la station en lien si droits réservés ; données de préparation MET `wind_speed` et station du col pour le vent traversier. Le hors-piste bascule sur problème, altitude et exposition du bulletin. [Bulletin BRA français](https://www.data.gouv.fr/dataservices/api-bulletin-avalanche)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Plaque de glace à la rupture de pente, collision en aval d’une bosse, câble de treuil des dameuses après fermeture. Respecter pistes barrées, contrôle de vitesse et priorité à l’aval. En station, numéro des pisteurs affiché sur le forfait/plan, sinon 112 en UE ; donner nom et numéro de balise, côté de piste. [Code FIS](https://assets.fis-ski.com/f/252177/49280306c8/fis-code-of-conduct-for-skiers-and-snowboarders-en.pdf)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE`. Téléphone zippé ; enregistrement depuis montre sous manche, lecture à l’arrêt ou dans la remontée. Carte et numéro des pisteurs préchargés, démarrage/fin corrigibles hors réseau.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : nombre de descentes, D− skié, dernière liaison. Après, séparer remontées par proximité de la ligne OSM + montée régulière ; file et pauses restent distinctes. D− = somme des différences d’altitude négatives filtrées sur segments skiés. Le découpage est une estimation à valider sur tours annotés par les skieurs. [Arondel et al., détection GNSS en ski alpin](https://hal.science/hal-05191718v1/file/MBJ_2-2025_Sport_636073.pdf) Les pics GPS isolés et classements de vitesse en piste ouverte sont à exclure.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"="downhill"]({{bbox}});` donne `piste:type=downhill`, compléter `aerialway=chair_lift`, `piste:difficulty` et connexions dans le bon sens. Carte de pistes schématique et relief orientable ; raccordement par proximité insuffisant entre deux secteurs dénivelés.

8. **Matériel, Quiver & Usure Intelligente** Jour blanc → `masque_ski_jour_blanc` selon la transmission du verre, conserver masque adapté au soleil. Skis préparés pour neige abrasive et carres contrôlées après passage caillouteux ; réglage des fixations par personne compétente selon matériel, pas d’algorithme de « DIN du jour ».

9. **Check-in Communautaire Live & Planification Voyage** « Damé frais / Plaque glacée / File de plus de 15 min / Liaison fermée ». Recalculer boucle selon temps réels et dernière benne de la station. Prévoir retour alternatif en bus explicitement confirmé si la liaison entre vallées ferme au vent.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → fraction du plan ouvert
   - `LiveEyePreview` → état officiel et webcam de station
   - `GearOfTheDayPill` → verre selon lumière
   - `SessionPrimaryKpis` → runs, D−, dernière liaison
   - `SafetyRedFlagBanner` → piste ou retour fermé
   - `CommunitySpotPulse` → 4 reports par piste
   - `ShareTrophyCard` → descentes validées et temps skié

<a id="snowboard"></a>

### `snowboard` — Snowboard de piste, park et freeride

1. **Culture, Codes & Jargon d’Initié** Regular/goofy est la position naturelle, « switch » le sens inverse, « butter » une figure en appui sur la planche. En park, nommer ligne, box, rail, kicker et réception. Un module XS→XL est une catégorie locale ; aucun parallèle universel avec les couleurs de piste. Une traverse en faux-plat peut imposer de déchausser un pied.

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Slopes, enregistrement gratuit et offre Plus affichée à 34,99 $US sur iOS US. Les cartes et statistiques dépendent du forfait. [Évolution des offres](https://news.getslopes.com/slopes-goes-beyond-ski-tracking-with-new-ways-to-plan-navigate-and-explore-the-mountain-2/). Trois retours publics individuels rapportent descentes manquantes au bilan malgré leur affichage sur montre (1★, 2026-04-26, #14000019635), carte hors connexion absente du pass choisi (3★, 2026-01-06, #13603172642), orientation et planification de plusieurs pistes jugées insuffisantes (2★, 2025-03-01, #12371075692). [Fiche et achats intégrés](https://apps.apple.com/us/app/id643351983) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=643351983/sortby=mostrecent/json). Le rideur choisit son secteur et son sens de retour ; la carte montre run-out et faux-plats, garde les laps corrigibles sans transformer le park en concours de vitesse.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de service du park : nombre de lignes ouvertes correspondant au niveau choisi / nombre de lignes affichées pour ce niveau × 100. Si démontage, réception fermée ou statut du jour absent : ligne indisponible ou indéterminée. Ajouter direction et vitesse du vent au plateau, neige fraîche observée, lien webcam officielle du park. Pour le freeride, la carte de station ne remplace pas le bulletin régional. [Code FIS ski et snowboard](https://assets.fis-ski.com/f/252177/49280306c8/fis-code-of-conduct-for-skiers-and-snowboarders-en.pdf)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Réception invisible et rider arrêté en aval, trous d’arbre et suffocation en neige profonde. Rester en contact visuel avec son binôme en terrain concerné. Sur site, respecter fermeture d’un module pour damage ; ne publier aucune localisation de passage dans une zone de quiétude. Pisteurs locaux puis 112 en UE avec repère de piste. [NSAA, neige profonde et arbres](https://nsaa.org/NSAA/Safety/Tree_Well_Deep_Snow_Safety/NSAA/Safety/Tree_Well_Deep_Snow_Safety.aspx)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE`. Smartphone dans la veste et écran inactif pendant le run. Clipper un passage voulu après avoir dégagé la réception, possibilité d’indiquer switch à la fin de la rotation.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : laps valides, D− glissé, temps restant à la liaison. Après, marquer une rotation par entrée/sortie de la zone + retour via remontée. Les IMU grand public ne prouvent ni un trick réussi ni l’amplitude d’un saut ; distinguer mesures et figures déclarées. Bannir trophée de vitesse en park.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"="snow_park"]({{bbox}});` cible `piste:type=snow_park`, compléter lignes du gestionnaire, pentes, liaisons et zones plates, accès à pied en sortie. OSM peut décrire l’aire du park alors que les modules changent en cours de saison.

8. **Matériel, Quiver & Usure Intelligente** Vérifier serrage des fixations et embout de vis exact du modèle ; après choc, contrôler carre et semelle. Pour débutant ou park, proposer protections adaptées et casque ; en poudreuse hors domaine ouvert, dossier avalanche et équipement de secours du groupe. Suivre jours de ride et dégâts constatés au lieu d’un seuil kilométrique de réforme.

9. **Check-in Communautaire Live & Planification Voyage** « Ligne ouverte / Réception glacée / Liaison à pied / Module en entretien ». Garder dans le plan de séjour les jours de shape annoncés, horaires de navette et longueur de la housse admise. Une boucle moins longue mais avec plusieurs plats peut allonger le retour en snowboard.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → lignes ouvertes selon niveau
   - `LiveEyePreview` → bulletin de shape et webcam opérateur
   - `GearOfTheDayPill` → fixations, casque, protection choisie
   - `SessionPrimaryKpis` → laps, D−, temps de liaison
   - `SafetyRedFlagBanner` → module fermé ou réception occupée
   - `CommunitySpotPulse` → 4 reports du park et des liaisons
   - `ShareTrophyCard` → laps et figures déclarées

<a id="nordic_ski"></a>

### `nordic_ski` — Ski de fond classique et skating

1. **Culture, Codes & Jargon d’Initié** En classique, pas alternatif ou poussée simultanée et zone de retenue ; en skating, pas de patineur et préparation de glisse sur toute la semelle. Ne pas router le skating dans les deux rails de classique. Distinguer piste classique damée, skating, mixte et ski de randonnée nordique non tracé. [Code FIS nordique](https://www.fis-ski.com/inside-fis/news/2023-24/fis-release-cross-country-code-of-conduct)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Ski Tracks, Premium affiché à 4,99 $US/semaine ou 49,99 $US/an sur iOS US. Trois retours publics individuels rapportent import Santé et trace de montre perdue (2★, 2026-03-11, #13837817902), relecture des statistiques et de la carte jugée verrouillée (3★, 2026-03-04, #13812934937), utilisation dégradée avec une réception intermittente (1★, 2026-04-02, #13915051067). [Fiche et achats intégrés](https://apps.apple.com/us/app/id365724094) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=365724094/sortby=mostrecent/json) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=365724094/sortby=mostrecent/json). Afficher l’heure du dernier damage pour le style choisi et rendre disponibles les tours et l’historique de fart en mode avion.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Adéquation LKDV : 50 × I(style disponible sur tout le tour) + 30 × I(damage horodaté il y a ≤ 12 h) + 20 × I(neige continue observée). Cette fenêtre est une préférence configurable. Horaires de damage annoncés sans confirmation restent « prévus ». MET `air_temperature`, pluie/neige locale, température de la neige au départ et bulletin pisteur ; la température de l’air seule ne choisit pas le fart. [Swix, choix selon type de neige](https://swixsport.com/us/article/wax/four-simple-steps-to-prep-your-skis)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Respecter sens unique, usagers aval et zones damées pour chaque technique. Plaques de glace dans une descente ou rails se terminant dans un virage changent le freinage ; demander le point kilométrique pour appeler pisteurs locaux ou 112 en UE. Vérifier traversées de route ou de lacs auprès du gestionnaire, même si la boucle est présente sur OSM. [FIS, règles de conduite](https://assets.fis-ski.com/f/252177/782f99bfc6/fis-code-of-conduct-for-cross-country-skiers.pdf)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE`. Poignets pris par les dragonnes, tour automatique ou bouton de montre à l’arrêt ; téléphone au foyer nordique ou dans la ceinture. Prévoir synchronisation différée des segments.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : temps au tour, distance de boucle, cadence de cycles si identifiée par capteur. Calcul post : vitesse moyenne = 3,6 × distance(m)/temps(s), séparer par style, neige et parcours. Pour la glisse, chronométrer le même tronçon depuis le même départ avec même procédure, afficher dispersion. Bannir le nombre de remontées et la conversion de chaque mouvement de bâton en pas.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"="nordic"]({{bbox}});` sélectionne `piste:type=nordic`, conserver `piste:grooming=classic`, `piste:grooming=skating` et valeurs combinées telles que cartographiées. Intersections avec pistes alpines, sens et repli au foyer. [Attributs OSM de damage](https://wiki.openstreetmap.org/wiki/Key:piste:grooming)

8. **Matériel, Quiver & Usure Intelligente** Neige transformée humide et skis classiques à farter → envisager klister selon la fiche fabricant ; neige fraîche sèche → poussette adéquate ; skis à peaux → entretien compatible plutôt qu’application de retenue sur la peluche. Au voisinage de 0 °C, nouvelle neige humide ou vieille neige donnent des réponses différentes. Suivre km de semelles/peaux et accroches perdues. [Cas du zéro degré](https://swixsport.com/eu/article/wax-manual/zero-conditions-in-ski-waxing)

9. **Check-in Communautaire Live & Planification Voyage** « Rails frais / Rail glacé / Plateau skating meuble / Terre apparente ». Proposer tours selon distance, temps maximal avant le dernier bus et style, avec jour d’initiation sur boucle courte. Prévoir longueur du sac à skis et plage de fartage au foyer.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → adéquation du tour au style
   - `LiveEyePreview` → heure du damage, température neige
   - `GearOfTheDayPill` → poussette, klister ou peaux
   - `SessionPrimaryKpis` → tour, distance, cadence
   - `SafetyRedFlagBanner` → boucle fermée ou traversée à risque
   - `CommunitySpotPulse` → 4 états différenciés rails/plateau
   - `ShareTrophyCard` → tours par style et neige

<a id="snowshoeing"></a>

### `snowshoeing` — Raquettes à neige, du circuit balisé à la randonnée alpine

1. **Culture, Codes & Jargon d’Initié** Une trace de raquettes, une piste piétonne hivernale et un itinéraire alpin non balisé correspondent à trois efforts différents. L’échelle suisse va de WT1 à WT6 ; afficher WT, pente, orientation et exposition en toutes lettres. Une trace faite le matin peut être effacée par le vent ou traversée par une avalanche venue de plus haut. [CAS, randonnée à raquettes](https://www.sac-cas.ch/fr/formation-et-securite/securite-en-chemin/securite-en-randonnee-a-raquettes/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** onX Backcountry, Premium hors ligne et topo à 29,99 $US/an sur iOS US. Trois retours publics individuels rapportent connexion externe bloquante (1★, 2026-11-28, #14847895792), profil distance/altitude inaccessible hors ligne (2★, 2026-11-06, #14758401803), recherche de lieux et de rivières trop limitée (2★, 2026-08-28, #14483722605). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1529165366) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1529165366/sortby=mostrecent/json). Exporter le profil, l’état de traçage, les courts portages sans neige et le repli avant nuit. Une boucle d’été n’est pas automatiquement une boucle d’hiver.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Comparer m = minutes de jour restantes − durée de retour estimée sur neige analogue. Badge LKDV ≥ 90 min « marge large », 30–89 « marge réduite », 0–29 « retour serré », négatif « revoir le parcours ». Indiquer si le temps se fonde sur trace tassée ou neige à brasser. Hors secteur sécurisé, lire bulletin applicable, terrain amont, avalanche et restrictions ; aucune distance de marche ne fixe le risque. [Bulletin France](https://www.data.gouv.fr/dataservices/api-bulletin-avalanche) · [SLF](https://www.slf.ch/fr/bulletin-davalanches-et-situation-nivologique/en-savoir-plus-sur-le-bulletin-davalanches/degres-de-danger/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Talus glacé et court passage exposé, avalanches jusque sur des replats ; éviter zones de tranquillité hivernale et piétinement des rails de fond. En UE 112 : nom du circuit, balise et position utilisable. Ne pas s’aventurer sur un lac gelé parce que les traces y passent. La nuit précoce en forêt affecte l’horaire de repli.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `POCKET_VOICE_LOCKSCREEN`. Mains gantées sur les bâtons, instructions courtes et cartes consultées uniquement à l’arrêt. Emporter topo et éclairage ; aucun geste d’acquittement obligatoire sur traversée exposée.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : temps jusqu’au repli, D+ restant, état de trace daté. Après, comparer temps/km sur segments de pente similaire selon neige portée ou profonde ; isoler arrêts pour resserrer fixation. Bannir calories et ETA calibrées sur sentier sec.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `way["piste:type"~"^(hike|snowshoe)$"]({{bbox}});` pour `piste:type=hike` (clé recommandée) et l’ancienne valeur `piste:type=snowshoe`. Une piste hivernale balisée pour piétons n’est retenue en raquettes que si les usages locaux le permettent. [Wiki OSM](https://wiki.openstreetmap.org/wiki/Tag:piste:type%3Dhike) Ajouter courbes, rupture de pente dominant la boucle, zones de quiétude et refuges effectivement accessibles en hiver. Afficher couverture lacunaire ; traces officielles prioritaires.

8. **Matériel, Quiver & Usure Intelligente** Kit `raquettes_a_neige_pulka` avec portance choisie d’après poids total et tableau fabricant ; neige dure → vérifier accroche et capacité sur terrain avant de conserver le parcours. Inspecter dents, tamis et sangles ; suivre heures et réparations. Guêtres utiles dans neige profonde, matériel avalanche adapté dès terrain concerné.

9. **Check-in Communautaire Live & Planification Voyage** « Trace faite / Neige à brasser / Dévers verglacé / Portage au départ ». Construire boucle et demi-tour avec le dernier bus et allure du moins rapide sur neige comparable. Si le départ est nu et le haut enneigé, intégrer portage et temps de chaussage.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → marge avant nuit + type de trace
   - `LiveEyePreview` → poste de neige et report d’enfoncement
   - `GearOfTheDayPill` → portance au poids chargé
   - `SessionPrimaryKpis` → temps de repli, D+, trace
   - `SafetyRedFlagBanner` → exposition amont ou verglas engagé
   - `CommunitySpotPulse` → 4 reports d’état
   - `ShareTrophyCard` → boucle et neige rencontrée

<a id="snowkite_speedriding"></a>

### `snowkite_speedriding` — Snowkite et speedriding

1. **Culture, Codes & Jargon d’Initié** En snowkite, une aile de traction permet de parcourir plateau ou col sur skis/planche. En speedriding, le pilote à skis alterne parcours au sol et vol sous une voile dédiée. Saisir le mode dès le départ ; spot, règles, préparation et métriques ne sont pas interchangeables. Au Grand-Bornand, la fiche fédérale signale l’interdiction sur pistes des deux pratiques. [Terrain FFVL](https://intranet.ffvl.fr/terrain/1186) · [Speedriding aux Arcs](https://www.lesarcs.com/fr/que-faire-aux-arcs/activites-dhiver-aux-arcs/speedriding-aux-arcs)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** Whympr Premium, cartes et itinéraires enregistrés hors connexion, 24,99 €/an sur la FAQ française. Les Topos Pro se vendent aussi à l’unité. [Offre de l’éditeur](https://get.whympr.com/questions-frequentes). Trois retours publics individuels rapportent synchronisation ordinateur/mobile manquante (3★, 2026-11-11, #14777155745), impossibilité de lancer l’app en montagne (1★, 2026-10-03, #14622171039), traces de ski introuvables dans les filtres (2★, 2026-02-14, #13747614743). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1131231365) · [Avis FR](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1131231365/sortby=mostrecent/json). Le compagnon montagne paie le hors-ligne. LKDV conserve la fiche locale de pratique, la consigne spécifique du gestionnaire et l’horodatage de la balise ; pour le vol il ajoute les références de briefing aéronautique.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Préparation documentée LKDV sur 4 : règle applicable à la pratique choisie, secteur effectivement ouvert, balise représentative horodatée, bulletin nivo valide sur les pentes concernées. Pour le vol ajouter vérification des restrictions temporaires avant d’afficher le dossier complet. Entrée fermée, rotor observé ou plage d’emploi du matériel/professionnel dépassée → exclure ; sans vent au site → indéterminé. Nombre de nœuds = m/s × 1,94384. Tracer vent moyen, rafales et direction de provenance avec altitude, durée de moyenne et heure ; MET `wind_speed`, `wind_from_direction`, `wind_speed_of_gust` si disponible. [Site fédéral avec restrictions](https://intranet.ffvl.fr/terrain/1656) · [SIA, AIP et NOTAM](https://www.sia.aviation-civile.gouv.fr/nousconnaitre)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Le vent accélère et change près des cols ; un rotor sous le vent d’un relief peut être invisible depuis l’aire de départ. Lignes électriques, remontées et autres usagers, avalanche sur terrain enneigé et aire d’atterrissage indisponible sont des motifs de repli. Aucun choix automatique d’aile selon seul poids et vent. UE 112 : dernier point observé, sens de déplacement, couleur de voile, nombre de personnes et obstacles.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE`. Téléphone sécurisé, prêt à l’arrêt ; aucune commande écran lorsqu’on tient aile ou commandes. Briefing et numéro local téléchargés, traces privées par défaut au voisinage d’un site sensible.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : vent au poste avec âge, temps de session, D+ tracté (kite) ou D− de la ligne (speed). Examiner après le vol seulement les segments sol/air validés par le pilote ; un saut barométrique ne prouve pas une phase de vol. Bannir score de « big air » à partir du GPS téléphone et trophées de traversée d’espace réglementé.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["power"="line"]({{bbox}});` signale `power=line`, à compléter avec `aerialway=chair_lift`, pente, aspect et périmètre du site fourni par le gestionnaire. OSM ne constitue pas un inventaire exhaustif des câbles ni une carte aéronautique réglementaire. Repli hors zone de données vers la fiche du site ou absence d’information.

8. **Matériel, Quiver & Usure Intelligente** Harnais, lignes et dispositif de largage compatibles avec l’ensemble de snowkite ; pour le speedriding, voile, sellette et équipement vérifiés selon les consignes du fabricant et de l’encadrement. Tracer heures et incidents (abrasion sur carre, choc, réparation), faire contrôler tout ensemble endommagé avant réemploi. `dva_3_antennes` selon terrain de montagne.

9. **Check-in Communautaire Live & Planification Voyage** « Rafales irrégulières / Jour blanc / Site fermé / Balise muette ». Choisir le site selon école ou club, créneau officiellement autorisé et alternative sans vol. Séparer transport de voile sèche, skis et navette de récupération, sans diriger un pratiquant vers une zone interdite de station.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → préparation du mode choisi
   - `LiveEyePreview` → balise réelle et statut du terrain
   - `GearOfTheDayPill` → aile et harnais identifiés par modèle
   - `SessionPrimaryKpis` → vent daté, durée, dénivelé du mode
   - `SafetyRedFlagBanner` → restriction, rafales ou aire indisponible
   - `CommunitySpotPulse` → 4 états du site
   - `ShareTrophyCard` → session et observations sans classement de hauteur

<a id="polar_pulka_mushing"></a>

### `polar_pulka_mushing` — Raid polaire à pulka et attelage de chiens

1. **Culture, Codes & Jargon d’Initié** Une pulka est un traîneau tracté par le voyageur ou un équipage. En mushing distinguer conducteur (musher), chiens de tête, ligne de trait, checkpoints, contrôle des coussinets et récupération. La progression d’une pulka humaine sur sastrugi, neige fraîche ou surglace ne se modélise pas avec la vitesse d’un attelage. Personnaliser charge et consommation pour chaque groupe. [Règlement IFSS 2026–2028, disciplines et bien-être](https://sleddogsport.net/library/Documents/Regulations/Race%20Rules/IFSS_Race_Rules_2026-2028_ver2.pdf)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** onX Backcountry, Premium hors ligne et topo à 29,99 $US/an sur iOS US. Trois retours publics individuels rapportent connexion externe bloquante (1★, 2026-11-28, #14847895792), profil distance/altitude inaccessible hors ligne (2★, 2026-11-06, #14758401803), recherche de lieux et de rivières trop limitée (2★, 2026-08-28, #14483722605). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1529165366) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1529165366/sortby=mostrecent/json). Mettre les jours de réserve, le point de contact et le ravitaillement des chiens sur la même fiche locale que le cap de repli. L’app de carte sert de comparatif ergonomique ; les avis n’évaluent pas un traîneau.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Autonomie LKDV = minimum, en jours, des ratios nourriture humaine/consommation mesurée, combustible/consommation mesurée, nourriture attelage/consommation si chiens, batteries/usage. Marge = autonomie − durée restante − jours tampon choisis au départ. Si marge ≤ 0, replanifier. Vent à 10 m et T à 2 m du modèle ne renseignent pas la portance de la glace. Pour T ≤ 0 °C et v ≥ 5 km/h, indice canadien de refroidissement = 13,12 + 0,6215T − 11,37v^0,16 + 0,3965T v^0,16. Pas de transposition à la température corporelle des chiens. [Environnement Canada](https://climate.weather.gc.ca/glossary_e.html) · [NVE Regobs](https://www.varsom.no/en/about/regobs/)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Eau de surglace sous la neige, glace mobile, jour blanc, perte du traîneau, intoxication au CO et atteinte des extrémités. Surveillance individuelle des chiens, arrêt et assistance vétérinaire en cas d’atteinte ; respecter zones réglementées et consignes de faune locales. Au Svalbard, 112 depuis mobile couvert ; le guide du Gouverneur indique **+47 79 02 12 22** depuis un téléphone satellite. Vérifier ce contact dans le dossier officiel de l’expédition avant le départ. [Contacts du Gouverneur](https://www.sysselmesteren.no/en/contact/) · [Coordonnées locales publiées en 2026](https://en.visitsvalbard.com/dbimgs/EnglishApril2026.pdf)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `ITINERANT_BASECAMP`. Électronique au chaud et mode économie, topo imprimé/boussole, gros boutons au camp, autonomie de la liaison de détresse indépendante du smartphone. Distinguer « message saisi » et « reçu/acquitté » ; un check-in non envoyé est affiché localement.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : temps estimé jusqu’à l’abri, marge en jours, état de chaque chien ou du système de traction humain. Après, distance en mouvement par heure de lumière, consommation réelle en g ou mL par journée-camp et charge transportée par étape. Bannir « lac gelé sûr », kilométrage imposé à chaque chien et moyenne de vitesse comme aptitude au froid.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["tourism"="wilderness_hut"]({{bbox}});` cible `tourism=wilderness_hut`, accès hivernal à confirmer. Boucle préchargée, cabanes, sorties à terre, délestage, limites du secteur autorisé. Carte d’observation locale (NVE en Norvège) avec date et type de glace ; ailleurs repli carte topo+guidage local, geler la proposition automatique de traversée.

8. **Matériel, Quiver & Usure Intelligente** Kit `raquettes_a_neige_pulka`, manchon d’arceau, pièces de brancard, conditionnement étanche ; si attelage → harnais individuels, bottines selon terrain et contrôle quotidien des pattes. User patins en km, batteries en cycles et combustible en consommation réelle. Pas de valeur universelle de carburant ou de température acceptable pour l’animal.

9. **Check-in Communautaire Live & Planification Voyage** « Surglace visible / Cabanon inaccessible / Sastrugi marqués / Liaison interrompue ». Affecter jours de tempête et de retour, préavis et formalités territoriales, vétérinaire et transporteur pour les chiens. Un vol décalé ne fixe pas une obligation de continuer. Cartouches et combustible achetés ou obtenus suivant transport autorisé sur place.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → autonomie et marge jours
   - `LiveEyePreview` → observations glace/neige et météo de camp
   - `GearOfTheDayPill` → pièces pulka ou soins d’attelage
   - `SessionPrimaryKpis` → abri, marge, traction
   - `SafetyRedFlagBanner` → glace inconnue ou contact manqué
   - `CommunitySpotPulse` → 4 reports depuis le camp
   - `ShareTrophyCard` → étapes, charges et jours tampon utilisés

<a id="nordic_ice_skating"></a>

### `nordic_ice_skating` — Patinage nordique sur glace naturelle [BONUS_EXPERT]

1. **Culture, Codes & Jargon d’Initié** Le långfärdsskridsko suit les lacs/préparations locales sur longues lames ; la géométrie de la glace, les chenaux et les portages sur rive en font une fiche distincte du ski nordique. Glace noire, neige regelée, glace de printemps, souffle de vent, changement de couleur et arrivées d’eau n’ont pas la même signification. Les passages d’autres personnes ne valident pas le lac. [Association suédoise Friluftsfrämjandet](https://www.friluftsframjandet.se/lat-aventyret-borja/hitta-aventyr/skridskor/)

2. **Apps Concurrentes & Angle de Détrônement (0 €)** onX Backcountry, Premium hors ligne et topo à 29,99 $US/an sur iOS US. Trois retours publics individuels rapportent connexion externe bloquante (1★, 2026-11-28, #14847895792), profil distance/altitude inaccessible hors ligne (2★, 2026-11-06, #14758401803), recherche de lieux et de rivières trop limitée (2★, 2026-08-28, #14483722605). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1529165366) · [Avis US](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1529165366/sortby=mostrecent/json). Compagnon de cartographie généraliste comparé. L’app spécialisée norvégienne Varsom fournit déjà gratuitement les reports de glace en Norvège. LKDV conserve un carnet privé « mesure ponctuelle, endroit, heure » et des sorties de rive, sans couleur de traversée sûre. [Varsom](https://www.varsom.no/en/about/regobs/)

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** Indice LKDV de préparation 0–4 : +1 groupe expérimenté constitué, +1 sorties de rive repérées, +1 bulletin/gestionnaire consulté pour la zone, +1 équipement vérifié en groupe. Si le parcours dépend de glace sans information actuelle ni compétence locale pour l’évaluer, suspendre la proposition. Noter par observation l’épaisseur en cm, la qualité, l’heure et le point précis ; aucune interpolation entre deux trous. En Norvège Regobs V5 donne des observations ponctuelles, repli mondial vers club/gestionnaire ou aucune mesure. [API officielle](https://api.regobs.no/v5/swagger/ui/index)

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** Courant sous un pont, entrée d’affluent, fissure recouverte de neige, vent sur la glace mobile, immersion en eau froide. Le club suédois recommande un groupe d’au moins trois personnes capables de s’aider, le matériel de secours et la compétence de l’utiliser ; suivre une sortie encadrée en cas de doute. UE 112 avec rive la plus accessible et dernier point vu. [Conseils de Friluftsfrämjandet](https://www.friluftsframjandet.se/skridsko)

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** `WATCH_FIRST_NO_PHONE`. Téléphone étanche accessible par le pratiquant, sans interaction pendant la glisse ; validation des observations depuis un point stable et carnet d’urgence hors réseau.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** Trois KPI : distance glissée, nombre de portages, heure de retour prévue. Après, calculer distance et temps par segment glace/terre marqué puis corriger manuellement. Aucun record d’épaisseur minimale ni « probabilité de résistance au poids » à partir de la trace.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** `nwr["natural"="water"]({{bbox}});` pour `natural=water`, affluents, ponts, sorties praticables et sections terrestres. L’imagerie, les isothermes ou une surface bleue sur carte ne renseignent pas la résistance de la glace. Afficher la portée spatiale de chaque observation par un point, jamais un polygone vert.

8. **Matériel, Quiver & Usure Intelligente** Pic de sondage adapté, griffes de secours accessibles, ligne de lancer, vêtements secs étanchés et sac porté conformément aux consignes locales. Suivre état des lames, fixation et corrosion des accessoires. Ajouter contrôles de flottabilité selon équipement réellement porté. [Liste du club](https://www.friluftsframjandet.se/lat-aventyret-borja/kunskap--guider/skridskor/utrustning-langfardsskridsko/)

9. **Check-in Communautaire Live & Planification Voyage** « Eau libre / Fissure nouvelle / Neige masquante / Portage en rive ». Planifier des tronçons continuellement repliables avec portages et transport à terre. Retenir la période de glace locale et l’avis du jour ; aucune date de saison garantie.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → dossier de préparation
   - `LiveEyePreview` → observations ponctuelles et heure
   - `GearOfTheDayPill` → griffes, corde et rechange sec
   - `SessionPrimaryKpis` → distance, portages, retour
   - `SafetyRedFlagBanner` → glace non évaluée ou courant
   - `CommunitySpotPulse` → 4 reports sans promesse de portance
   - `ShareTrophyCard` → parcours mixte glace et terre
