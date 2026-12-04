# Force, préparation physique, multisport et import

Relevé documentaire du 3 décembre 2026. Les prix sont ceux du magasin indiqué. Les trois irritants sélectionnés sont des témoignages datés, parfois sur des versions antérieures. Les seuils marqués « LKDV » sont des réglages proposés et modifiables. Les sources opérationnelles, leurs droits et le mode dégradé figurent dans le [catalogue](00-open-data-zero-euro-catalog.md).

<a id="multisport_enchainement"></a>

### `multisport_enchainement` — Triathlon, swimrun, duathlon et raid

1. **Culture, Codes & Jargon d’Initié**

   Un triathlon distingue natation, T1, vélo, T2 et course. Le duathlon commence à pied. Un swimrun peut compter plusieurs dizaines d’alternances avec des entrées/sorties à pied ; ne pas imposer deux transitions, ni un parc à vélos. En raid, le passage à un poste et le temps neutralisé ont un sens propre à l’épreuve. [World Triathlon](https://triathlon.org/faqs) · [Règlement ÖTILLÖ](https://otilloswimrun.com/about/rules/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **TrainingPeaks.** Téléchargement gratuit, Premium affiché à 22,99 €/mois et une offre à 129,99 €/an. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id408047715). Trois irritants rapportés dans l’échantillon : déplacement des séances après achat d’un plan perçu comme verrouillé [3★ FR, 2025-10-21, avis 13295761866](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=408047715/sortby=mostrecent/json) · écart entre fonctions iPad et Web [2★ FR, 2026-05-17, avis 14075329942](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=408047715/sortby=mostrecent/json) · synchronisation difficile à comprendre [1★ FR, 2026-02-22, avis 13777348508](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=408047715/sortby=mostrecent/json). **Bascule LKDV.** Créer un seul événement avec n segments, transitions nommées, neutralisations officielles et export conservant l’ordre. Le problème d’import plat a été décrit par de vrais triathlètes. [Forum Intervals.icu](https://forum.intervals.icu/t/multisport-brick-triathlon-swimrun-etc-activities-imported-as-one/3070).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : pour chaque étape, vérifier ouverture, départ autorisé et matériel requis. Annulation de la natation → proposer uniquement le format communiqué par l’organisation. Sinon couverture = étapes renseignées / étapes prévues × 100. Calculer heure d’entrée et marge à chaque barrière avec les allures historiques de cette discipline. À titre d’exemple, la FAQ World Triathlon distingue distance et âge pour la combinaison ; appliquer le règlement et la décision du jour à l’épreuve exacte, avec température de l’eau publiée. Hors réseau utiliser dernier briefing daté. [FAQ officielle](https://triathlon.org/faqs).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Partage de chaussée, froid en sortie d’eau, parc fermé et lien de binôme en swimrun : enregistrer les consignes et les abandons obligatoirement signalés à l’organisateur. SOS : PC course en priorité sur site, 112 en UE en danger immédiat. En loisir, prévoir surveillant/équipier et repli pour chaque rive. Jamais de score global qui efface un tronçon fermé.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `WATCH_FIRST_NO_PHONE` : bouton tour physique en transition, verrouillage eau, synchronisation en sortie. Le téléphone attend au parc ou à l’arrivée. Correction ultérieure d’un changement appuyé trop tôt, avec conservation du fichier original.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Discipline en cours, temps du segment, avance sur barrière (min). Après : temps total écoulé = somme des étapes + transitions + arrêts hors étapes ; présenter séparément le temps officiel si neutralisation. Si FIT contient des messages Session, utiliser leur sport et leur horodatage. Afficher allure /100 m en eau, km/h à vélo, min/km à pied. Aucune moyenne des trois allures. [Garmin FIT Activity](https://developer.garmin.com/fit/file-types/activity).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   Couleurs et flèches par discipline, points obligatoires, parc et rives. `sport=swimming`, `amenity=bicycle_parking`, `highway=cycleway` ; requête `nwr["amenity"="bicycle_parking"](bbox);`. Le parc officiel vient du guide de course ; un parking OSM ne le désigne pas.

8. **Matériel, Quiver & Usure Intelligente**

   Préparer le matériel par sac de transition ; casque et vélo vérifiés à T1, lacets et dossard selon épreuve, pull buoy et plaquettes uniquement selon règlement swimrun. Consigner kilométrage pneus et chaussures par segment, cycles de séchage néoprène et dommages visibles séparément.

9. **Check-in Communautaire Live & Planification Voyage**

   Sortie d’eau déplacée · Parc saturé · Ravitaillement déplacé · Chaussée glissante. Planifier retrait du dossard, check-in vélo, transport après l’arrivée et retour des sacs. En longue distance, simuler heure de fermeture de chaque transition avec une fourchette de durée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Parcours officiel révisé
   - `LiveEyePreview` → Briefing et T° eau datés
   - `GearOfTheDayPill` → Sac T1 / sac T2
   - `SessionPrimaryKpis` → Discipline · split · marge
   - `SafetyRedFlagBanner` → Segment natation annulé
   - `CommunitySpotPulse` → Sortie d’eau déplacée
   - `ShareTrophyCard` → Chronologie avec transitions

<a id="strength_weights"></a>

### `strength_weights` — Musculation, calisthénie et préparation spécifique

1. **Culture, Codes & Jargon d’Initié**

   Une série de montée en charge se distingue d’une série de travail, d’un drop-set ou d’une série unilatérale. RIR désigne les répétitions que la personne estime encore réalisables : 0 = aucune en réserve. Conserver variante, amplitude, assistance et unité de charge pour rendre deux séances comparables. [Helms et al., échelle RIR](https://doi.org/10.1519/ssc.0000000000000218) · [Étude de fiabilité sur deux mouvements](https://pubmed.ncbi.nlm.nih.gov/36135029/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Hevy.** Gratuit avec 4 routines enregistrées. Offres Pro à 3,49 €/mois et 26,49 €/an. [Limites du plan gratuit](https://help.hevyapp.com/hc/en-us/articles/35119778922263-Hevy-Pro-Subscription-How-to-get-Pro-and-What-Does-It-Include). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1458862350). Trois irritants rapportés dans l’échantillon : date du dernier passage sur une routine peu visible [3★ FR, 2026-11-21, avis 14815780763](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1458862350/sortby=mostrecent/json) · fil social subi dans un carnet personnel [1★ US, 2026-12-01, avis 14858460096](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1458862350/sortby=mostrecent/json) · séries de chauffe ajoutées en fin de liste et difficiles à réordonner [3★ GB, 2026-11-24, avis 14828047801](https://itunes.apple.com/gb/rss/customerreviews/page=2/id=1458862350/sortby=mostrecent/json). **Bascule LKDV.** Sur la ligne de chaque mouvement, présenter la dernière série comparable, puis saisir charge, répétitions et RIR sans réseau. Ordre des séries éditable. [Retour de pratiquants sur la synchronisation montre](https://www.reddit.com/r/Hevy/comments/1jwws15).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : 1 point chacun pour équipement disponible, variante connue, surface stable/sèche, accessoires adaptés ; /4 exprimé en %. Si support endommagé ou consigne de sécurité incompatible, retirer le mouvement concerné. Sur station outdoor consulter pluie récente, examiner barre et sol sur place ; en salle l’occupation et la disponibilité remplacent la météo. Aucune déduction de capacité à porter un poids.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Respecter notices, capacité du support et encadrement pour mouvements nécessitant parade ou sécurités. Ne pas publier charge ou photo d’un tiers sans accord. En cas d’accident, prévenir personnel du site et 112 en UE, préciser salle/agrès. [Secours](https://www.service-public.gouv.fr/particuliers/vosdroits/F33954).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` : téléphone posé hors de la zone de chute, série validée en fin d’effort, minuterie audible optionnelle. Pour tractions, bagues et barres, ne pas demander de porter le téléphone pendant l’exécution.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Charge externe (kg/lb affichés), répétitions effectivement réalisées, RIR déclaré. Volume de charge = somme charge externe × répétitions ; deux haltères de 10 kg × 8 répétitions = 160 kg de volume externe si les deux bougent ensemble. Consigner l’assistance en kg séparément. Écart de performance seulement sur même exercice et amplitude. Écarter score calorique ou « tonnage » au poids du corps sans convention.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `leisure=fitness_station`, `leisure=fitness_centre` ; `nwr["leisure"="fitness_station"](bbox);`. Carte des agrès et surface, praticabilité vérifiée sur place ; GPS inutile en salle. Pour les exercices de voyage, importer un plan local sans carte.

8. **Matériel, Quiver & Usure Intelligente**

   Si barre mouillée et prise incertaine, proposer de reporter l’exercice suspendu. Suivre usure des bandes par inspection et séances, non par kilomètres. Déformation fixe, fissure ou ancrage mobile → retirer de la liste utilisable en attendant contrôle. En voyage, demander au club si disques et racks sont réellement disponibles.

9. **Check-in Communautaire Live & Planification Voyage**

   Barre glissante · Rack libre · Agrès cassé · Sol dégagé. Planifier le créneau du site et l’alternative réaliste (par exemple anneaux absents → routine personnelle sans anneaux). Une charge prescrite se conserve dans l’unité d’origine et reste modifiable par l’utilisateur.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Station disponible 3/4
   - `LiveEyePreview` → État des barres daté
   - `GearOfTheDayPill` → Bande et ancrage inspectés
   - `SessionPrimaryKpis` → Charge · reps · RIR
   - `SafetyRedFlagBanner` → Agrès signalé instable
   - `CommunitySpotPulse` → Rack libre
   - `ShareTrophyCard` → Progression sur une même variante

<a id="hiit_cardio"></a>

### `hiit_cardio` — Intervalles, cross-training et HYROX

1. **Culture, Codes & Jargon d’Initié**

   EMOM = départ à chaque minute, AMRAP = tours/répétitions sur durée fixe, « for time » = durée pour un travail fixé. Une no-rep est une répétition invalidée. HYROX Singles alterne huit courses de 1 km et huit stations ; charges selon division et règlement de la saison. La Roxzone est la zone de transition. [HYROX, format](https://hyroxevents.zendesk.com/hc/en-gb/articles/38624619510941-Which-exercises-are-in-HYROX).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **SmartWOD Timer.** Gratuit avec publicité, Premium affiché à 2,99 €/mois ou 17,99 €/an. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1248966041). Trois irritants rapportés dans l’échantillon : publicité déplacée devant les clients d’un coach [1★ FR, 2026-03-05, avis 13816684953](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1248966041/sortby=mostrecent/json) · trop de commandes avant le lancement [2★ FR, 2026-02-03, avis 13707668748](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1248966041/sortby=mostrecent/json) · chronomètre en arrière-plan signalé comme défaillant [1★ FR, 2023-09-26, avis 10408443608](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1248966041/sortby=mostrecent/json). **Bascule LKDV.** Un seul départ tactile, séquence audible et journal de pénalités ; le téléphone conserve les transitions après verrouillage et permet de corriger un tour.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : tester les fonctions nécessaires : son/vibration perceptible, chronomètre hors ligne, matériel disponible, surface utilisable. Score = 25 × contrôles positifs, équipement indispensable manquant → séance exacte indisponible, adaptation enregistrée comme variante. Un site en plein soleil requiert température/ombre datées, ou évaluation sur place ; une salle climatisée ne prend pas l’indice météo extérieur comme critère d’effort.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Réserver un couloir libre pour traîneau et déplacements, rappeler normes de mouvement et personnel d’encadrement à la compétition. Malaise ou douleur thoracique : arrêter et alerter les secours sur place, 15 ou 112 en France. Interdire les défis publics qui favorisent la poursuite d’une séance interrompue.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` : téléphone en bord de zone, chiffres grands, signaux sonores ou vibratoires et horloge monotone. Utiliser événements horodatés pour reconstruire les splits si l’OS a suspendu l’affichage. Saisie via montre en option.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Temps de bloc, tours + répétitions valides, récupération restante. Après : fraction de travail = temps actif/(travail+repos), hors échauffement si précisé. Pour HYROX, conserver run splits, stations et Roxzone ; attribuer les secondes une seule fois. Ne pas comparer des scores sans division, variante, distances et charges. Écarter VO₂max estimée à partir d’un AMRAP.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `leisure=fitness_centre`, `leisure=sports_centre`, `leisure=track`. Requête `nwr["leisure"="sports_centre"](bbox);`. En intérieur plan du site et zones de transition fournis par l’organisateur ; la trace GPS sous toiture n’étalonne pas un tour.

8. **Matériel, Quiver & Usure Intelligente**

   Vérifier standard exact de la station, masse du traîneau incluse quand le règlement l’exige, hauteur de cible et catégorie déclarée. Noter surface du traîneau : le frottement change la difficulté à charge identique. Suivre câbles et poignées en séances, retirer une poignée endommagée. [Règlement Singles](https://maintain.hyrox.com/rulebooks/HYROX_RulebookSingles_EN.pdf).

9. **Check-in Communautaire Live & Planification Voyage**

   Couloir occupé · Cible indisponible · Sol glissant · Rameur disponible. Préparer créneau, briefing, échauffement et transfert entre zones ; dans une salle inconnue vérifier la présence du SkiErg avant de suggérer le format officiel.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Circuit prêt
   - `LiveEyePreview` → État du plateau
   - `GearOfTheDayPill` → Matériel de la division
   - `SessionPrimaryKpis` → Bloc · tours · récup
   - `SafetyRedFlagBanner` → Couloir obstrué
   - `CommunitySpotPulse` → Rameur disponible
   - `ShareTrophyCard` → Splits par station et Roxzone

<a id="yoga_pilates"></a>

### `yoga_pilates` — Yoga, Pilates, mobilité et respiration

1. **Culture, Codes & Jargon d’Initié**

   Une tenue de posture, un enchaînement dynamique, une série au sol et un cycle respiratoire sont quatre objets de séance différents. Distinguer inspiration, expiration et pause optionnelle. La respiration de résonance varie selon le sujet ; six cycles/minute est un exemple de cadence, pas une prescription ou une certification de cohérence. [Lehrer et al., méthode d’évaluation](https://pmc.ncbi.nlm.nih.gov/articles/PMC7578229/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Down Dog.** Accès aux séances par abonnement après essai. Achats All Access affichés à 12,99 € et 79,99 €, périodicité non précisée dans ces libellés. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id983693694). Trois irritants rapportés dans l’échantillon : interface peu intuitive [1★ FR, 2026-08-16, avis 14437438982](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=983693694/sortby=mostrecent/json) · hausse annuelle jugée mal annoncée [2★ FR, 2026-08-11, avis 14413604161](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=983693694/sortby=mostrecent/json) · impossibilité ressentie de composer sa propre suite de postures [1★ US, 2026-11-21, avis 14817542336](https://itunes.apple.com/us/rss/customerreviews/page=1/id=983693694/sortby=mostrecent/json). **Bascule LKDV.** Séquence personnelle modifiable et guidage audio local, avec possibilité de diminuer la cadence ou de passer une posture sans sanction.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV plein air : 1 point par tapis au sec, sol nivelé, ombre/créneau choisi, espace calme disponible. Fermer la suggestion outdoor sur orage/fermeture du site ; en salle vérifier uniquement espace et accessoires du programme. Pluie prévue ≠ sol actuellement humide. Repli universel : séance audio hors connexion ou report, sur décision de la personne.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Préserver amplitude confortable et consignes individuelles du professionnel. Interrompre en cas d’étourdissement et reprendre sa respiration spontanée. Aucune séance de rétention/hyperventilation dans l’eau ni à proximité d’un risque de chute. Malaise persistant : secours locaux (15/112 France). Écarter les promesses de traitement ou guérison du stress.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `POCKET_VOICE_LOCKSCREEN` : téléphone à portée hors du tapis ou dans une poche, voix douce, vibration facultative, écran verrouillé. Précharger le son et offrir silence et sous-titres lorsque l’écoute du milieu prime.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Durée effective, posture/bloc, cycles respiratoires guidés par minute. Après : fréquence programmée = 60/(t inspiration + t expiration + pauses en secondes), p. ex. 4 + 6 = 6/min ; distinguer cycles diffusés et cycles effectivement mesurés. Durée de tenue = fin − début moins pauses. Interdire calories de posture et score HRV inventé à partir du métronome.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `leisure=park`, `leisure=fitness_centre`. `nwr["leisure"="park"](bbox);`. Rechercher accès calme, ombre observée et sanitaires, masquer les coordonnées privées des cours. L’existence d’un parc ne vaut pas autorisation d’un cours de groupe.

8. **Matériel, Quiver & Usure Intelligente**

   Surface froide : isoler le tapis, couche supplémentaire pour les temps statiques. Chaud : privilégier ombre/retour facile. En Pilates, ressorts et réglages spécifiques du reformer selon notice et instruction, aucun équivalent numérique universel. Contrôler adhérence et déchirures du tapis au déroulage.

9. **Check-in Communautaire Live & Planification Voyage**

   Sol sec · Ombre disponible · Bruit fort · Espace fermé. Caler la durée sur la fenêtre d’ouverture et la lumière locale, réserver une salle de repli, vérifier que le transport autorise le tapis. La personne choisit fréquence et variantes sans objectif de série quotidienne.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Espace calme disponible
   - `LiveEyePreview` → Ombre signalée à 09 h
   - `GearOfTheDayPill` → Tapis adhérent
   - `SessionPrimaryKpis` → Durée · bloc · cadence
   - `SafetyRedFlagBanner` → Sol glissant
   - `CommunitySpotPulse` → Bruit fort
   - `ShareTrophyCard` → Séquence terminée, partage volontaire

<a id="manual_generic_import"></a>

### `manual_generic_import` — Import de montres, compteurs et ordinateurs

1. **Culture, Codes & Jargon d’Initié**

   FIT conserve des messages Activity, Session, Lap, Length, Record, Event et des champs développeur. GPX distingue trace, segment et point ; un GPX peut être sans temps. TCX conserve certaines informations d’entraînement. Un carnet de plongée UDDF ou un export Subsurface a d’autres unités et événements qu’un GPX. Garder sport/subsport, UTC, unités et provenance. [Garmin FIT](https://developer.garmin.com/fit/file-types/activity) · [Schéma GPX 1.1](https://www.topografix.com/GPX/1/1/) · [Subsurface](https://subsurface-divelog.org/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Garmin Connect.** Application de base gratuite. Les données détaillées dépendent de ce que l’appareil a enregistré. Connect+ est une offre distincte. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id583446403). Trois irritants rapportés dans l’échantillon : retour à l’accueil laborieux [3★ FR, 2026-11-27, avis 14844099993](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=583446403/sortby=mostrecent/json) · graphiques qui plantent [2★ FR, 2026-11-27, avis 14842355772](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=583446403/sortby=mostrecent/json) · liaison Bluetooth perdue avec une montre [1★ FR, 2026-11-27, avis 14840012406](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=583446403/sortby=mostrecent/json). **Bascule LKDV.** Glisser un fichier local ou le partager depuis iOS/Android, inspecter un aperçu et fusionner un doublon après comparaison des séries. Respecter les sessions d’origine. [Cas réel multisport](https://forum.intervals.icu/t/coros-triathlon-multisport-not-importing/40101).

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   Arbre d’admissibilité du fichier : en-tête ou schéma illisible → rejet explicite ; données lisibles et détection du sport incertaine → choix manuel ; horodatage absent → distance géométrique seule si points valides ; plusieurs sessions → préserver l’ordre. Score de couverture = champs exploitables / champs attendus pour ce sport × 100, avec dénominateur affiché. Capteur live et météo sans objet ; fallback global import manuel local, sans compte tiers ni licence de données fournisseur.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Ne jamais reconstituer des obligations de décompression ou une aptitude médicale avec un import incomplet. Retirer numéros de série, données de santé, domicile et EXIF avant export public. Demander l’autorisation du détenteur du fichier. En cas d’accident réel se tourner vers les secours du pays ; l’import différé n’émet pas d’alerte.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` au retour : téléphone sur table/ordinateur, fichier original conservé localement, pas d’enregistrement GPS supplémentaire. Réimport identique détecté par empreinte SHA-256 du fichier ; une conversion TCX du même effort requiert comparaison heure, durée, sport et appareil avant toute fusion.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Nombre de segments reconnus, durée écoulée/durée chronométrée disponibles, pourcentage de données valides. Intégrer une série de puissance en joules par somme trapézoïdale sur intervalles continus ; si trou ou pause, signaler portion non couverte. Reconstruire les horodatages FIT compressés via le décodeur conforme, et ignorer avec trace les champs inconnus. Interdire puissance, cadence ou FC converties de valeurs manquantes en zéros. [Protocole FIT](https://developer.garmin.com/fit/protocol/) · [Décodage des activités](https://developer.garmin.com/fit/articles/cookbook/decoding_activity_files.html).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   N/A_INDOOR pour un fichier sans positions. Si tracé valide, fond OSM local et ruptures de segments visibles, sans raccord à travers une lacune ; aucun appel Overpass requis à l’import. Une profondeur en m n’est pas une altitude négative GNSS.

8. **Matériel, Quiver & Usure Intelligente**

   Conserver instrument, format, firmware si disponible, calibration et unité source. Affecter l’usure au matériel réellement porté après confirmation : km au pneu, heures au capteur, plongées au kit. Même trace importée deux fois → aucune double imputation. Pas de nouveau capteur requis si CSV saisi.

9. **Check-in Communautaire Live & Planification Voyage**

   Fuseau corrigé · Doublon détecté · Capteur absent · Segment retrouvé. Ces quatre retours sont privés par défaut ; seule la compatibilité modèle/format peut être partagée volontairement. En voyage, garder fichier source et export local avant déplacement ou perte du réseau ; afficher les dates locales distinctes pour le passage de la ligne de changement de date.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Import partiel, 2/3 séries
   - `LiveEyePreview` → Aperçu temporel local
   - `GearOfTheDayPill` → Appareil du fichier
   - `SessionPrimaryKpis` → Segments · durée · couverture
   - `SafetyRedFlagBanner` → Pression/profondeur manquante
   - `CommunitySpotPulse` → Compatibilité volontaire
   - `ShareTrophyCard` → Résumé expurgé approuvé
