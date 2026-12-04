# Accessibilité, handisport, rééducation et marche douce

Relevé documentaire du 3 décembre 2026. Les prix sont ceux du magasin indiqué. Les trois irritants sélectionnés sont des témoignages datés, parfois sur des versions antérieures. Les seuils marqués « LKDV » sont des réglages proposés et modifiables. Les sources opérationnelles, leurs droits et le mode dégradé figurent dans le [catalogue](00-open-data-zero-euro-catalog.md).

<a id="wheelchair_handbike"></a>

### `wheelchair_handbike` — FTT, Joëlette, Cimgo et handbike

1. **Culture, Codes & Jargon d’Initié**

   Le FTT autonome, le fauteuil monoroue tracté/porté avec équipiers, le Cimgo de descente à pilote formé et le handbike à manivelles exigent quatre profils de passage. La classification sportive H1 à H5 ne donne ni gabarit ni seuil de pente d’un pratiquant de loisir. Une entrée signalée accessible ne décrit pas le sentier derrière elle. [Joëlette Adventure](https://www.joeletteandco.com/fr/project/joelette-adventure/) · [Cimgo](https://www.tessier.sport/terre/cimgo/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Wheelmap.** Carte d’accessibilité gratuite. Son unité principale est le lieu évalué. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id399239476). Trois irritants rapportés dans l’échantillon : peu de lieux évalués dans une ville [3★ US, 2011-04-13, avis 419606326](https://itunes.apple.com/us/rss/customerreviews/page=1/id=399239476/sortby=mostrecent/json) · connexion au compte impossible pour un contributeur [1★ US, 2013-01-22, avis 734776827](https://itunes.apple.com/us/rss/customerreviews/page=1/id=399239476/sortby=mostrecent/json) · distance incohérente vers un hôpital connu [1★ US, 2012-03-08, avis 540442352](https://itunes.apple.com/us/rss/customerreviews/page=1/id=399239476/sortby=mostrecent/json). **Bascule LKDV.** Reconstruire la chaîne du quai au départ et du dernier virage aux toilettes : coter chaque passage en cm, noter la date de mesure, proposer le demi-tour avant le premier obstacle.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : saisir largeur hors tout W, marge latérale choisie m, limites personnalisées de pente longitudinale et de dévers, besoin d’aide. Sur chaque passage mesuré, largeur utile < W + 2m → incompatible. Pente (%) = 100 × dénivelée/distance horizontale ; dévers mesuré perpendiculairement. Si largeur ou dévers critiques inconnus, statut « à reconnaître ». Score documentaire = longueur reconnue compatible / longueur totale × 100, avec goulot bloquant présenté même à 99 %. Exemple réglementaire des seuls espaces fédéraux US concernés : 36 pouces = 91,44 cm de largeur minimale prévue sous conditions. [US Access Board](https://www.access-board.gov/aba/guides/chapter-10-outdoor/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Bascule en dévers, sol meuble sous roue, besoin d’un accompagnateur ou d’une navette accessible à l’arrivée. Confirmer contraintes de la notice et capacité du groupe. Urgence : 112 en UE ; indiquer type d’appareil, moyen de transfert choisi avec la personne et accès carrossable mesuré. Confidentialité du matériel médical et accord du passager pour toute photo.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `LIVE_PHONE_HUD` fixé si autonome et souhaité, lecture vocale possible. En Joëlette, un équipier à l’arrêt note l’obstacle ; solliciter d’abord l’avis du passager. Pas d’interaction tactile au franchissement.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Largeur du prochain goulot (cm), pente/dévers du segment (%), distance au retournement (m). Après : longueur réellement franchie selon mode autonome/assisté et écarts mesure/carte. Puissance au pédalier uniquement si le capteur du handbike la fournit. Interdire nombre de pas, indépendance supposée et « accessible » binaire.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `wheelchair=yes`, `kerb=lowered`, `barrier=cycle_barrier`, `highway=steps`, largeur effective de passage (`maxwidth:physical`), `surface`, `smoothness`, `incline`. Requête `nwr["barrier"="cycle_barrier"](bbox);`. Vérifier continuité des deux trottoirs et des traversées. [Terrain et place à côté d’un banc](https://community.openstreetmap.org/t/how-to-map-park-bench-with-wheelchair-suitable-space-next-to-it/127163).

8. **Matériel, Quiver & Usure Intelligente**

   Saisir modèle et dimensions réels ; ne pas assimiler `orthese_genouillere_accessibilite` à un fauteuil. Appareil prêté : vérifier freins, pression selon notice, appuis, batterie chargée si équipée, réparation de crevaison et procédure de transfert convenue. Suivi en km de roulage, cycles batterie et dernier contrôle des freins.

9. **Check-in Communautaire Live & Planification Voyage**

   Passage mesuré · Barrière fermée · Boue profonde · Aire de retournement libre. Vérifier gabarit embarqué, rails/ascenseurs, réservation PMR, véhicule aval pour Cimgo et nombre d’équipiers confirmé. Répartir les étapes d’après les vitesses de ce groupe sur terrain comparable.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Goulot 92 cm mesuré
   - `LiveEyePreview` → Dernière mesure et photo autorisée
   - `GearOfTheDayPill` → Fauteuil et kit roue
   - `SessionPrimaryKpis` → Largeur · dévers · demi-tour
   - `SafetyRedFlagBanner` → Passage trop étroit
   - `CommunitySpotPulse` → Boue profonde
   - `ShareTrophyCard` → Trace accessible relue, mode choisi

<a id="visually_impaired_guiding"></a>

### `visually_impaired_guiding` — Course et randonnée guidées en binôme

1. **Culture, Codes & Jargon d’Initié**

   Le guide décrit le terrain, la personne choisit vocabulaire, côté, contact et autonomie. En course officielle, les règles de liaison et de franchissement sont spécifiques aux classes et aux épreuves ; en loisir la préférence du binôme prévaut. La voix de guidage doit laisser entendre vélos et circulation. [England Athletics, guide running](https://www.englandathletics.org/take-part/programmes/findaguide/) · [World Para Athletics, règles](https://www.paralympic.org/athletics/rules).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **RunGo.** Téléchargement gratuit, abonnement affiché à 6,99 €/mois ou 69,99 €/an. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id712628644). Trois irritants rapportés dans l’échantillon : consigne vocale tardive entraînant un demi-tour [3★ FR, 2023-01-05, avis 9473662599](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=712628644/sortby=mostrecent/json) · suivi perturbé par la mise en veille [1★ FR, 2021-05-14, avis 7338971773](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=712628644/sortby=mostrecent/json) · embranchement à plusieurs branches mal décrit sur la montre [3★ FR, 2020-06-07, avis 6046138424](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=712628644/sortby=mostrecent/json). **Bascule LKDV.** Compiler une reconnaissance vocale du parcours : position du danger, côté, distance et consigne validée par le binôme, disponible écran verrouillé.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : guide accepté, consigne d’arrêt répétée, traversées reconnues, repli identifié : 25 points par vérification, mais un obstacle non reconnu ou guide absent lorsque requis retire le parcours du mode guidé confirmé. Délai d’annonce réglable : à 2,5 m/s, 4 s représentent 10 m, auxquels ajouter l’incertitude de localisation ; un GPS incertain déclenche une annonce d’incertitude. Repli hors connexion : briefing verbal et parcours reconnu ensemble.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Barrière à hauteur de tête, travaux, ressaut imprévu, traversée multibranches. La consigne humaine prime ; le logiciel ne donne jamais l’autorisation de traverser. Prévoir un point de regroupement si séparation. Urgence en UE : 112, nommer côté de rue et accès au binôme. Consentement distinct pour publier identités, classe ou tracé.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `POCKET_VOICE_LOCKSCREEN` : audio/vibration, commande matérielle d’arrêt, réglage par personne ; annoncer les manœuvres sans masquer la voix du guide. Le guide peut annoter à l’arrêt. Tester avec le lecteur d’écran et les réglages réellement utilisés.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Prochain changement de direction en mètres, durée jusqu’au regroupement, nombre d’obstacles restant à franchir. Après : délai réel d’anticipation = instant de passage − instant de consigne, avec erreur GNSS ; relire les faux virages en binôme. Interdire score d’autonomie, comparaison guide/guidé et diagnostic de déficience.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `tactile_paving=yes`, `traffic_signals:sound=yes`, `highway=crossing`, `barrier=bollard`. `nwr["highway"="crossing"](bbox);`. Chaque carrefour est un point avec branche de sortie décrite ; le numéro de route seul est peu utile. Vérifier sens du signal sonore, travaux et continuité sur place.

8. **Matériel, Quiver & Usure Intelligente**

   Choisir lien de guidage si c’est le mode convenu, longueur/forme compatibles avec règlement du jour si compétition ; vérifier couture et attache avant chaque séance, remplacer si endommagées. Éclairage et éléments contrastés pour le tandem selon préférences, essai audio avant départ.

9. **Check-in Communautaire Live & Planification Voyage**

   Obstacle en hauteur · Traversée modifiée · Signal sonore hors service · Passage dégagé. Confirmer guide et côté de départ, rencontre à un repère tactile/vocal et transfert accessible ; calibrer les étapes sur les pauses et la reconnaissance.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Binôme et traversées confirmés
   - `LiveEyePreview` → Dernière reconnaissance racontée
   - `GearOfTheDayPill` → Lien et audio testés
   - `SessionPrimaryKpis` → Prochain virage · regroupement · obstacles
   - `SafetyRedFlagBanner` → Travaux sur traversée
   - `CommunitySpotPulse` → Signal hors service
   - `ShareTrophyCard` → Parcours reconnu en binôme sur accord

<a id="rehab_physio_mobility"></a>

### `rehab_physio_mobility` — Mobilité et rééducation confidentielle

1. **Culture, Codes & Jargon d’Initié**

   Une amplitude active est produite par la personne, une amplitude passive dépend d’une action externe. Identifier articulation, côté, position, mouvement et observateur. Le carnet restitue le programme individuel transmis par le soignant. Une répétition guidée ou un angle estimé par téléphone ne prouve pas une récupération. [Recherche sur la fiabilité des mesures](https://pubmed.ncbi.nlm.nih.gov/40325757/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **PhysiApp.** Accès gratuit pour le patient avec le code du soignant. Le professionnel finance le service Physitrack. [Conditions patient](https://support.physitrack.com/article/160-how-much-does-physitrack-cost-my-patients). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1047722007). Trois irritants rapportés dans l’échantillon : pause entre répétitions difficile à paramétrer [2★ US, 2025-09-02, avis 13090561141](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json) · modification du programme nécessitant un nouveau lien selon un patient [1★ US, 2023-04-22, avis 9848825293](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json) · connexion demandée pour des contenus téléchargés [1★ US, 2021-11-11, avis 8013323565](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json). **Bascule LKDV.** Conserver localement la version du programme, permettre une pause libre et remettre au patient un export chiffrable, limité aux exercices choisis.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   Arbre de préparation LKDV : programme identifié et actuel ? aide/appui requis disponible ? mouvement autorisé dans les conditions fixées ? Si l’une de ces réponses est inconnue, demander clarification au soignant, sans adapter automatiquement l’exercice. Score documentaire = éléments confirmés / 3 ; ne pas transformer une douleur de 0 à 10 en feu vert universel. Aucun capteur météo requis en salle.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Données de santé : définir finalité, base art. 6 et exception applicable art. 9 RGPD. Pour un choix fondé sur consentement explicite, le séparer du partage/IA, permettre retrait et suppression. Sauvegarde/exports indiquent destinataire et période ; aucun post public par défaut. Symptôme nouveau ou aggravé : suivre le protocole du soignant ; danger immédiat en France, 15 ou 112. [CNIL](https://www.cnil.fr/fr/sportifs-quels-cas-et-conditions-collecte-des-donnees-de-sante) · [RGPD, articles 6 et 9](https://eur-lex.europa.eu/eli/reg/2016/679/oj).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` : téléphone sur support, lecture vocale ou large bouton. Saisie après répétition pour ne pas modifier la posture. Capteur facultatif et signalé comme mesure indicative ; fonctionnement privé hors ligne.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Séries/répétitions effectuées, durée réelle d’exercice, ressenti choisi par le patient. Après : Δ amplitude = angle final − angle initial seulement si même côté, position, méthode et sens de signe. Conserver incertitude et valeurs manquantes ; un écart inférieur à l’erreur de mesure n’atteste pas une amélioration. Interdire classement, diagnostic automatique ou objectif de douleur.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   N/A_INDOOR pour la session. À la demande du patient uniquement, rechercher un lieu de soin via `healthcare=physiotherapist` avec `nwr["healthcare"="physiotherapist"](bbox);`. Ne pas conserver les trajets domicile-cabinet, ne pas déduire une pathologie du lieu.

8. **Matériel, Quiver & Usure Intelligente**

   Utiliser les aides et réglages prescrits (support stable, cale, élastique identifié par marque/résistance) ; une couleur d’élastique n’est pas une unité universelle. Noter inspection et remplacement à fissuration d’après notice. Le type `orthese_genouillere_accessibilite` sert si réellement prescrit.

9. **Check-in Communautaire Live & Planification Voyage**

   Quatre boutons privés : Consigne claire · Pause nécessaire · Matériel absent · Question au soignant. En voyage, préparer programme local, matériel et créneau confidentiel ; aucune progression automatique pour rattraper une séance manquée. Seules les infos d’accès du lieu peuvent alimenter la communauté sur action distincte.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Programme personnel confirmé
   - `LiveEyePreview` → Version du programme
   - `GearOfTheDayPill` → Aide prescrite
   - `SessionPrimaryKpis` → Répétitions · durée · ressenti
   - `SafetyRedFlagBanner` → Consigne à clarifier
   - `CommunitySpotPulse` → Retour privé au soignant
   - `ShareTrophyCard` → Export privé sélectionné

<a id="rehab_physio_walk"></a>

### `rehab_physio_walk` — Reprise thérapeutique de la marche

1. **Culture, Codes & Jargon d’Initié**

   Distinguer temps en charge, temps de marche et temps de pause. Une balade de six minutes ne devient pas un test de marche de six minutes (TM6). Un protocole clinique standardise parcours, aide technique, consignes et contexte ; le référentiel ERS/ATS cité concerne les maladies respiratoires chroniques. [Standard ERS/ATS](https://publications.ersnet.org/content/erj/44/6/1428/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **PhysiApp.** Accès gratuit pour le patient avec le code du soignant. Le professionnel finance le service Physitrack. [Conditions patient](https://support.physitrack.com/article/160-how-much-does-physitrack-cost-my-patients). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1047722007). Trois irritants rapportés dans l’échantillon : pause entre répétitions difficile à paramétrer [2★ US, 2025-09-02, avis 13090561141](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json) · modification du programme nécessitant un nouveau lien selon un patient [1★ US, 2023-04-22, avis 9848825293](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json) · connexion demandée pour des contenus téléchargés [1★ US, 2021-11-11, avis 8013323565](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1047722007/sortby=mostrecent/json). **Bascule LKDV.** Calculer une boucle jusqu’au prochain banc ou au retour selon la consigne individuelle et permettre un compte rendu privé au praticien ; en sortie sans réseau les pauses restent saisissables.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : horizon temps/distance choisi avec le soignant, plus contrainte d’appui et nombre maximal de ruptures de niveau si spécifié. Pour un aller-retour, 2 × temps d’aller prudent + pauses prévues ≤ temps disponible. Exemple logistique uniquement : 12 min disponibles avec 4 min de pauses → 4 min maximum à l’aller si retour symétrique. Repli près du départ si banc/accès critique non confirmé. Aucune augmentation automatique par paliers.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Respect du protocole individuel, attention aux vertiges et à l’impossibilité de revenir avec l’aide habituelle. Le bouton d’aide affiche accès et position seulement sur action de la personne ; 15 ou 112 en France en situation urgente. Art. 6 et 9 RGPD : partage au praticien facultatif, révocable, données de santé séparées des publications géolocalisées. [CNIL](https://www.cnil.fr/fr/sportifs-quels-cas-et-conditions-collecte-des-donnees-de-sante).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `POCKET_VOICE_LOCKSCREEN` : téléphone rangé pour garder les mains sur cannes/déambulateur. Gros bouton pause au repos, saisie différée, déplacement intérieur sans GPS. Un podomètre au poignet peut manquer des pas lorsque la main tient un appui.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Temps marché, pauses cumulées, distance au retour accessible. Après, vitesse fonctionnelle descriptive = distance mesurée / temps écoulé pauses incluses ; afficher aussi vitesse en mouvement si mesurable. Pour TM6 encadré, parcours standard de 30 m ou plus et distance réelle à 6 min, pauses comprises selon protocole ; étiqueter le contexte. Écarter calories, records de vitesse et comparaison à d’autres patients. [ERS/ATS](https://publications.ersnet.org/content/erj/44/6/1428/).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `amenity=bench`, `kerb=lowered`, `highway=steps`, surface et dévers. `nwr["amenity"="bench"](bbox);`. Projeter le banc sur le trottoir accessible : un banc à 20 m de l’autre côté d’un axe infranchissable ne compte pas comme repli.

8. **Matériel, Quiver & Usure Intelligente**

   Aide technique choisie avec le soignant, embouts et freins inspectés avant utilisation ; noter usure observée et contrôles, aucune date arbitraire de réforme. Si sol humide ou travaux, choisir un autre passage reconnu ; ne pas substituer une orthèse à la canne.

9. **Check-in Communautaire Live & Planification Voyage**

   Banc occupé · Trottoir encombré · Pause effectuée · Retour accompagné. Les deux derniers sont privés, les deux premiers partageables sans trajet ni état de santé. Préparer transport de retour depuis un point accessible et visite courte, avec marge pour l’installation.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Boucle compatible avec le temps choisi
   - `LiveEyePreview` → Banc accessible vérifié
   - `GearOfTheDayPill` → Aide personnelle vérifiée
   - `SessionPrimaryKpis` → Marche · pauses · retour
   - `SafetyRedFlagBanner` → Repli inaccessible
   - `CommunitySpotPulse` → État du banc sans trace
   - `ShareTrophyCard` → Compte rendu privé au praticien

<a id="senior_gentle_longevity"></a>

### `senior_gentle_longevity` — Marche douce, fraîcheur, bancs et forêt

1. **Culture, Codes & Jargon d’Initié**

   Une promenade de proximité se décrit par sections entre lieux de repos, facilité de traversée, ombre à l’heure prévue et accès aux sanitaires. L’âge seul n’indique ni allure ni capacité. La marche contemplative en forêt peut être un objectif personnel ; aucun effet thérapeutique individuel ne se déduit d’une trace. [OMS, environnements favorables à l’âge](https://www.who.int/activities/creating-age-friendly-cities-and-communities) · [Étude comparative forêt/ville](https://pubmed.ncbi.nlm.nih.gov/42649025/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Pacer.** Podomètre gratuit, achats Pacer Premium dont 4,99 € et 29,99 € (durée non libellée). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id600446812). Trois irritants rapportés dans l’échantillon : comptage divergent de celui d’Apple Health [1★ US, 2026-12-01, avis 14860953737](https://itunes.apple.com/us/rss/customerreviews/page=1/id=600446812/sortby=mostrecent/json) · ligues difficiles à désactiver [1★ GB, 2026-11-20, avis 14812781262](https://itunes.apple.com/gb/rss/customerreviews/page=2/id=600446812/sortby=mostrecent/json) · complication de montre privée de détails après mise à jour [1★ GB, 2026-11-14, avis 14788538595](https://itunes.apple.com/gb/rss/customerreviews/page=2/id=600446812/sortby=mostrecent/json). **Bascule LKDV.** Proposer d’abord un circuit avec pauses et raccourci mesurés. Un utilisateur peut masquer intégralement pas, calories et compétition.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : l’utilisateur fixe distance maximale d entre assises et distance totale. Calculer g = plus grand intervalle praticable entre assises confirmées, départ et arrivée inclus. Exemple : souhait 250 m, g = 320 m → proposer raccourci ou transport. Si g ≤ d, afficher couverture en assises confirmées et heure de vérification. Vérifier alerte chaleur officielle, ombre effective et eau avant de suggérer un créneau ; repli connu si données météo absentes.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Attention aux îlots de chaleur et aux bancs inaccessibles derrière un muret. En cas de malaise, s’arrêter à l’ombre et demander de l’aide ; en danger médical en France, 15 ou 112. Ne pas publier la routine de départ ou les pauses d’une personne seule. L’accompagnement et la transmission de position sont volontaires. [Secours](https://www.service-public.gouv.fr/particuliers/vosdroits/F33954).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `POCKET_VOICE_LOCKSCREEN` : consignes sobres à la demande, texte agrandissable, bouton tangible de retour. Offrir un itinéraire imprimable/partageable à un proche à la demande ; aucune notification de performance obligatoire.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Distance jusqu’à l’assise suivante, temps de retour au rythme choisi, pauses souhaitées/restantes. Après, temps total = marche + pauses ; documenter la portion réellement ombragée à cette heure, sans la généraliser à une autre saison. Interdire âge biologique calculé, quota de 10 000 pas et promesse de longévité.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `amenity=bench`, `backrest=yes`, `amenity=toilets`, `amenity=drinking_water`. `nwr["amenity"="bench"](bbox);`. Noter présence réelle d’accoudoirs et espace latéral, heure d’ombre, accès sans marche. [Praticiens OSM, bancs et accoudoirs](https://community.openstreetmap.org/t/recording-whether-benches-have-armrests/113699).

8. **Matériel, Quiver & Usure Intelligente**

   En cas de chaleur, préparer eau, protection solaire et créneau plus frais selon recommandations locales et préférences. Vérifier que les fontaines saisonnières fonctionnent. Pour une aide habituelle contrôler embouts/freins ; aucune aide imposée par âge. Suivre usure des semelles et adhérence en conditions réelles.

9. **Check-in Communautaire Live & Planification Voyage**

   Banc ombragé · Fontaine à sec · Toilettes fermées · Trottoir en travaux. Construire une boucle réversible avec lieu frais et transport proche ; vérifier horaires de retour, distribution des assises et horaires saisonniers. Prévoir un circuit plus court à partir du même départ.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Intervalle maximal 210 m
   - `LiveEyePreview` → Dernier état assises / fraîcheur
   - `GearOfTheDayPill` → Eau et équipement habituel
   - `SessionPrimaryKpis` → Prochain banc · retour · pauses
   - `SafetyRedFlagBanner` → Alerte chaleur locale
   - `CommunitySpotPulse` → Fontaine à sec
   - `ShareTrophyCard` → Promenade choisie, partage facultatif
