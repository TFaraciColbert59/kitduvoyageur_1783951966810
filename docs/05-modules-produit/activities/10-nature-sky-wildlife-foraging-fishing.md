# Nature, ciel, faune, pêche et cueillette

Relevé documentaire du 3 décembre 2026. Les prix sont ceux du magasin indiqué. Les trois irritants sélectionnés sont des témoignages datés, parfois sur des versions antérieures. Les seuils marqués « LKDV » sont des réglages proposés et modifiables. Les sources opérationnelles, leurs droits et le mode dégradé figurent dans le [catalogue](00-open-data-zero-euro-catalog.md).

<a id="astrophotography_stargazing"></a>

### `astrophotography_stargazing` — Astrophotographie, Voie lactée et aurores

1. **Culture, Codes & Jargon d’Initié**

   Une nuit de ciel profond se prépare en temps d’intégration. Pour un paysage au premier plan fixe on prépare une direction et une fenêtre. Bortle est une classe visuelle ordinale de 1 à 9, distincte d’une mesure SQM en mag/arcsec². La limite du crépuscule astronomique est une hauteur solaire géométrique de −18°. Au-delà des cercles polaires, l’absence de lever/coucher est un résultat valide. [US Naval Observatory](https://aa.usno.navy.mil/faq/RST_defs) · [Retours de pratiquants sur la calibration](https://www.cloudynights.com/forums/topic/882638-problem-with-stellarium/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **PhotoPills.** 12,99 € au téléchargement (iOS France). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id596026805). Trois irritants rapportés dans l’échantillon : prise en main jugée lourde [1★ FR, 2026-06-11, avis 14171166446](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=596026805/sortby=mostrecent/json) · boîtier/téléphone récent absent du sélecteur au moment de l’avis [1★ FR, 2026-01-23, avis 13667192655](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=596026805/sortby=mostrecent/json) · visée en réalité augmentée indisponible sur un iPhone 13 Pro [3★ FR, 2023-08-28, avis 10309576081](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=596026805/sortby=mostrecent/json). **Bascule LKDV.** Pointer sur la carte l’objet, sa fenêtre visible au-dessus de la crête et la durée de pose test ; ouvrir ce plan en rouge sur site sans réseau.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV, mode Voie lactée : intersecter par pas de 5 min soleil ≤ −18°, centre galactique au-dessus du masque de relief et Lune sous l’horizon (option modifiable). Pour une fenêtre demandée de D minutes, score arrondi = 100 × min(1, minutes contiguës favorables/D) × (1 − max(couvertures basse, moyenne, haute)/100), évalué sur la fenêtre. Afficher l’incertitude horaire des nuages. Pour l’aurore, montrer séparément l’ovale OVATION et son heure valide ; Kp est planétaire. Sans réseau, éphémérides seules, ciel inconnu. [Calcul local Astronomy Engine](https://github.com/cosinekitty/astronomy) · [NOAA OVATION](https://www.swpc.noaa.gov/products/aurora-30-minute-forecast).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Repérer le retour de jour, protéger les berges et falaises. De nuit, respecter fermetures et faune ; aucun flash vers un animal. En France, 112 avec position du parking et de la personne ; hors UE préparer le numéro local. [Numéros officiels](https://www.service-public.gouv.fr/particuliers/vosdroits/F33954).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` au trépied. Écran rouge très peu lumineux, y compris notifications, et commande à gros boutons avec gants. Enregistrer heure UTC et direction vraie. Sous abri, laisser le photographe corriger la boussole grâce à un repère identifiable.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Fenêtre utile (min), azimut vrai de la cible (°), pose unitaire (s). Après tri, intégration utile = somme des poses conservées, rendement = poses conservées / poses tentées. Sur trépied fixe, échantillonnage ≈ 206,265 × pixel(µm)/focale(mm) arcsec/pixel ; traînée centrale ≈ 15,04 × t(s) × |cos δ| / échantillonnage pixels. Tester à 100 % du fichier, surtout en grand angle. Écarter vitesse sportive et cumul du temps sur site comme substitut au temps d’exposition.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   Vue horizon azimut/hauteur plus terrain 3D. `tourism=viewpoint`, `natural=saddle` ; lancer `nwr["tourism"="viewpoint"](bbox);` selon le gabarit du catalogue. Calculer le masque maximal atan2(altitude obstacle − altitude observateur, distance horizontale). Bâtiments, arbres, neige et travaux peuvent manquer.

8. **Matériel, Quiver & Usure Intelligente**

   Dans `appareil_photo_objectifs_filtres`, relever focale réelle et taille du pixel. Si la température de la lentille approche le point de rosée, préparer pare-buée ou résistance ; le point de rosée de l’air seul ne prédit pas la condensation. Suivre autonomie par Wh consommés et cycles batterie. Ajouter `lampe_frontale_rechargeable` à démarrage rouge.

9. **Check-in Communautaire Live & Planification Voyage**

   Ciel dégagé · Cirrus · Buée · Horizon masqué. Choisir la date par coordonnées et fenêtre de la cible, puis réserver une seconde nuit si possible. Inclure marche d’approche avant le noir et retour après rangement ; isoler les batteries de rechange pour le transport.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Fenêtre noire 72 min
   - `LiveEyePreview` → Ovale NOAA horodaté / ciel observé
   - `GearOfTheDayPill` → Trépied et pare-buée
   - `SessionPrimaryKpis` → Minutes utiles · azimut · pose
   - `SafetyRedFlagBanner` → Accès de nuit fermé
   - `CommunitySpotPulse` → Cirrus signalés
   - `ShareTrophyCard` → 32 poses retenues × 8 s

<a id="landscape_golden_photo"></a>

### `landscape_golden_photo` — Paysage, heure dorée, alignements et mer de nuages

1. **Culture, Codes & Jargon d’Initié**

   Le premier rayon sur une paroi dépend du relief vu depuis le sujet. Le lieu de prise de vue est un second point. Calculer séparément azimut du photographe vers le sujet et azimut du Soleil. L’heure bleue et l’heure dorée sont des conventions photographiques ; les crépuscules civil, nautique et astronomique ont des définitions géométriques. [Guide terrain PhotoPills](https://static.photopills.com/ebooks/photopills-landscape-en.pdf) · [USNO](https://aa.usno.navy.mil/faq/RST_defs).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Sun Surveyor (Sun & Moon).** 9,99 € pour la version complète iOS France, Lite distincte. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id525176875). Trois irritants rapportés dans l’échantillon : inversion nord/sud signalée [1★ FR, 2018-06-29, avis 2796935800](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=525176875/sortby=mostrecent/json) · heure incohérente avec le fuseau du lieu [3★ US, 2025-02-28, avis 12366269715](https://itunes.apple.com/us/rss/customerreviews/page=1/id=525176875/sortby=mostrecent/json) · widget sans position jusqu’à la réouverture [3★ US, 2024-10-09, avis 11815697449](https://itunes.apple.com/us/rss/customerreviews/page=1/id=525176875/sortby=mostrecent/json). **Bascule LKDV.** Montrer le sujet, le point de vue et la crête occultante en coupe. Le photographe peut déplacer un seul repère pour recaler le cadre.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV, pour un disque aligné : calcul chaque minute des instants satisfaisant |écart azimutal replié à ±180°| ≤ tolérance de composition et hauteur solaire > masque local. Exemple de recherche : ±1°, entre −4° et +6° pour explorer la lumière dorée. Classer par minutes utilisables après approche. Zéro minute = aucun alignement selon ce masque. Pour une inversion, comparer couches nuageuses du modèle + photo horodatée à l’altitude du belvédère ; un pourcentage bas ne situe pas le sommet du brouillard. [Champs MET](https://docs.api.met.no/doc/locationforecast/datamodel.html).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Érosion des corniches, recul dangereux pour élargir le cadre et marée coupant le retour. Parc fermé ou accès submersible sans fenêtre vérifiée : exclure ce point. 112 en France/UE, 196 depuis le littoral français en cas de détresse maritime ; transmettre rive et accès. [Service Public](https://www.service-public.gouv.fr/particuliers/vosdroits/F33954).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` : téléphone utilisé au repérage puis rangé pendant l’exposition. Stocker un croquis du premier plan, coordonnées, horizon et fuseau IANA ; permettre une lecture hors réseau et un déclenchement manuel.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   En direct : azimut vrai (°), hauteur solaire (°), minutes avant alignement. Après : écart relevé entre instant prédit et première lumière en min, direction réellement cadrée et série de bracketing en EV. Pour un objectif rectilinéaire, angle horizontal = 2 atan(largeur du capteur/(2f)). Écarter calories, km sportifs et « heure dorée = 60 min ».

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `tourism=viewpoint`, `natural=peak`, `highway=path`. Requête `nwr["tourism"="viewpoint"](bbox);`. Calcul local de la ligne de vue entre les deux repères, puis coupe depuis le sujet vers l’astre. Les constructions et la canopée exigent un repérage physique.

8. **Matériel, Quiver & Usure Intelligente**

   Filtre ND de n diaphragmes : pose théorique = pose mesurée × 2ⁿ (3 stops : 1/30 s devient environ 1/4 s). Prévoir nettoyage après embruns, suivi par séances salines, vérification des verrous du trépied avant pose longue. Pare-pluie si précipitations à l’heure de retour.

9. **Check-in Communautaire Live & Planification Voyage**

   Horizon bouché · Mer de nuages sous le col · Premier plan inondé · Accès fermé. Remonter depuis l’heure du cadrage : stationnement + marche mesurée + montage et marge propre au photographe. Calculer la fenêtre sur place quand le voyage traverse un fuseau ou change d’hémisphère.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Alignement 07 h 44 locale
   - `LiveEyePreview` → Coupe terrain vers la crête
   - `GearOfTheDayPill` → Filtre ND 3 stops
   - `SessionPrimaryKpis` → Azimut · élévation · minutes
   - `SafetyRedFlagBanner` → Retour coupé à marée haute
   - `CommunitySpotPulse` → Premier plan dégagé
   - `ShareTrophyCard` → Photo et écart à la lumière prévue

<a id="wildlife_birdwatching"></a>

### `wildlife_birdwatching` — Ornithologie, affût et safari d’observation

1. **Culture, Codes & Jargon d’Initié**

   Une liste complète eBird énumère toutes les espèces identifiées pendant un effort dont l’observation est le but principal. Protocoles stationnaire, itinérant et incident ; séparer les sorties qui changent de lieu ou de méthode. Distinguer « entendu », « vu » et « proposé par le logiciel ». [Protocoles Cornell](https://support.ebird.org/en/support/solutions/articles/48000950859) · [Critères de liste complète](https://support.ebird.org/en/support/solutions/articles/48000967748).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Merlin Bird ID.** Gratuit. Les packs régionaux et Sound ID constituent le point de comparaison. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id773457673). Trois irritants rapportés dans l’échantillon : création de compte mal vécue [1★ FR, 2026-08-05, avis 14391315977](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=773457673/sortby=mostrecent/json) · noms vernaculaires français difficiles à trouver [3★ FR, 2026-05-03, avis 14022994230](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=773457673/sortby=mostrecent/json) · blocage du microphone malgré la permission signalée [1★ FR, 2025-08-11, avis 13001818544](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=773457673/sortby=mostrecent/json). **Bascule LKDV.** Journal privé hors ligne qui conserve un son, l’incertitude et l’effort sans obliger à nommer l’espèce. Export d’une liste relue.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV, pour un affût : 1 point chacun pour accès ouvert, affût disponible, créneau compatible avec l’horaire du site, météo dans les préférences renseignées ; score de préparation = 25 × points. Fermeture ou zone de quiétude interdite : retirer l’accès. Afficher l’heure de lever local et vent à l’affût, jamais une probabilité d’apparition dérivée du score. Zéro couverture de données : saisie manuelle du site et de l’effort. [MET Locationforecast](https://api.met.no/weatherapi/locationforecast/2.0/documentation).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Désactiver repasse et géolocalisation publique des nids ; retirer EXIF, trace d’approche et heure fine. Vérification humaine d’une proposition acoustique, en particulier les raretés. En safari, respecter zones et distances fixées par le parc ; urgences : ranger local enregistré avant départ, 112 en UE. [Cornell, usage de Sound ID](https://support.ebird.org/en/support/solutions/articles/48001214056-merlin-sound-id-best-practices).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` pour l’affût, bascule explicite en liste itinérante. Téléphone en silencieux et écran atténué, bouton « entendu » accessible d’une main aux jumelles. Le micro démarre seulement à la demande ; conservation privée.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Durée d’effort, espèces confirmées, individus par taxon (inconnu permis). En sortie, taux de rencontre = listes complètes comparables contenant l’espèce / nombre de listes complètes du même protocole. Reporter le dénominateur, période et effort. Écarter la « densité » déduite d’un nombre de détections ou les doublons d’un même chanteur.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `leisure=bird_hide`, `boundary=protected_area`. `nwr["leisure"="bird_hide"](bbox);`. Carte publique des affûts officiels et accès, localement contour grossier pour les informations sensibles ; pour certaines espèces masquer toute localisation publique. Import d’occurrences uniquement si licence du jeu et restrictions de diffusion le permettent.

8. **Matériel, Quiver & Usure Intelligente**

   `jumelles_observation_faune` : 8×42 donne une pupille de sortie de 42/8 = 5,25 mm. Ajouter capuchons et bonnette micro si vent ; contrôler lentilles après sable/embruns et autonomie du micro en heures. Les modèles BirdNET ont leurs propres droits de réutilisation. [Licences BirdNET](https://birdnet-team.github.io/BirdNET-Analyzer/stable/faq.html).

9. **Check-in Communautaire Live & Planification Voyage**

   Affût ouvert · Affût complet · Travaux bruyants · Accès inondé. Prévoir migration selon latitude et saison locale, temps d’accès et créneaux auprès du parc. Planifier deux plages d’observation ; conserver une liste par effort, même si aucune espèce cible n’est trouvée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Affût ouvert jusqu’à 17 h
   - `LiveEyePreview` → Vent et dernière observation de l’affût
   - `GearOfTheDayPill` → Jumelles 8×42
   - `SessionPrimaryKpis` → Effort · espèces · effectifs
   - `SafetyRedFlagBanner` → Zone de nidification fermée
   - `CommunitySpotPulse` → Affût complet
   - `ShareTrophyCard` → Liste de 18 espèces, localisation protégée

<a id="foraging_mycology"></a>

### `foraging_mycology` — Cueillette, mycologie et botanique

1. **Culture, Codes & Jargon d’Initié**

   Distinguer sporophore, mycélium, substrat et habitat. Décrire chapeau, hyménium (lames, plis, pores, aiguillons), pied et base lorsque visibles. Un carnet peut conserver « genre probable » ou « indéterminé ». En botanique, photographier port et organes diagnostiques. [Photographies de terrain, communauté iNaturalist](https://forum.inaturalist.org/t/photography-focused-use-of-inaturalist/59038).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Picture Mushroom.** Gratuit au téléchargement, achats Premium affichés à 29,99 € et 44,99 € entre autres. Durée non indiquée pour ces deux lignes. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1474578078). Trois irritants rapportés dans l’échantillon : plusieurs candidats incompatibles pour un spécimen [1★ FR, 2026-10-15, avis 14672372596](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1474578078/sortby=mostrecent/json) · renouvellement annuel après essai mal anticipé [1★ FR, 2026-09-09, avis 14529105993](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1474578078/sortby=mostrecent/json) · identification indisponible sans réseau [1★ FR, 2026-09-06, avis 14516807503](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1474578078/sortby=mostrecent/json). **Bascule LKDV.** Associer plusieurs vues au même spécimen hors réseau puis exporter le dossier à un mycologue ou pharmacien compétent. Aucune validation alimentaire par image.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV, complétude documentaire sur 100 : 25 points pour vue d’ensemble avec échelle, hyménium/organes utiles, base ou partie diagnostique observable, habitat et substrat. Score de préparation du lieu séparé : autorisation + accès ouverts nécessaires avant proposition. Pluie cumulée et température du sol ont un contexte local, aucun seuil universel de pousse. En absence de capteur autorisé, noter manuellement substrat et humidité apparente.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Une confusion peut être mortelle. Respecter propriété, espèces protégées et arrêtés locaux ; conserver spécimens séparés. En France, suspicion d’intoxication : appeler immédiatement le centre antipoison (ORFILA 01 45 42 59 59), et le 15 ou le 112 en détresse vitale ; garder photos/restes et heure des repas. [Anses](https://www.anses.fr/fr/article/intoxications-liees-cueillette-champignons-restez-vigilants).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `POCKET_VOICE_LOCKSCREEN` : note brève de l’habitat, puis arrêt pour macro. Synchronisation facultative après retour, suppression EXIF des images exportées publiquement. Ne pas exiger de cueillir un spécimen pour finir une fiche.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   En sortie : dossiers créés, vues documentées, déterminations revues. Après : taux de validation = dossiers relus et confirmés / dossiers soumis, avec observateur et niveau taxonomique. « Non observé » est distinct d’« absent ». Interdire certitude de comestibilité et objectif en kilogrammes.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `landuse=forest`, `natural=wood`, `boundary=protected_area`. Requête `nwr["natural"="wood"](bbox);`. Superposer parcelles ou fermetures publiées par le gestionnaire ; OSM seul ne confère aucun droit de prélèvement. Le partage retire le point exact et l’itinéraire.

8. **Matériel, Quiver & Usure Intelligente**

   Panier rigide compartimenté si autorisé, loupe et petite échelle photo. Temps humide : pochettes papier distinctes, jamais mélanger des récoltes douteuses. Après séance nettoyer panier et optique puis vérifier l’intégrité des séparations. Une photo incomplète reste marquée telle quelle.

9. **Check-in Communautaire Live & Planification Voyage**

   Accès fermé · Sol desséché · Sous-bois détrempé · Sortie associative. Planifier d’après le calendrier régional, la météo passée et l’autorisation du propriétaire ; réserver un créneau de détermination au retour. Pour les traversées de frontières, vérifier les restrictions de transport de végétaux et de sol.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Autorisation à vérifier
   - `LiveEyePreview` → Journal pluie/sol daté
   - `GearOfTheDayPill` → Loupe et compartiments
   - `SessionPrimaryKpis` → Dossiers · vues · relectures
   - `SafetyRedFlagBanner` → Identification alimentaire exclue
   - `CommunitySpotPulse` → Accès fermé
   - `ShareTrophyCard` → Planche d’observation privée

<a id="angling_fishing"></a>

### `angling_fishing` — Pêche à la ligne, mouche, leurres, carpe et mer

1. **Culture, Codes & Jargon d’Initié**

   Poste, dérive, soie et bas de ligne à la mouche ; poste fixe et temps de pêche effectif pour la carpe ; marée et étale en estuaire. Effort en heures-pêcheur ou heures-canne à déclarer explicitement. Capot = sortie renseignée avec zéro capture. [FAO, effort de pêche](https://www.fao.org/cwp-on-fishery-statistics/handbook/capture-fisheries-statistics/fishing-effort/en/).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Fishbrain.** Téléchargement gratuit. Offres Power Fishing affichées à 14,99 €/mois et 89,99 €/an. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id477967747). Trois irritants rapportés dans l’échantillon : lieux de captures détaillés derrière le péage [1★ US, 2026-11-28, avis 14847142654](https://itunes.apple.com/us/rss/customerreviews/page=1/id=477967747/sortby=mostrecent/json) · suppression mal comprise [1★ FR, 2018-08-18, avis 3083054015](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=477967747/sortby=mostrecent/json) · instabilité de l’application signalée [3★ FR, 2020-03-31, avis 5742826402](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=477967747/sortby=mostrecent/json). **Bascule LKDV.** Carnet privé qui garde aussi les sorties sans prise, les heures-canne et la station hydrométrique. Carte partageable sans coordonnées fines.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : fermeture, réserve ou permis absent lorsqu’exigé → proposition indisponible. Sinon 1 point par compatibilité déclarée débit de ce tronçon, tendance, fenêtre horaire/marée, accès de retour ; score de convenance = 25 × points, indéterminé si critère nécessaire inconnu. Relever Q en m³/s, date et station ; en littoral utiliser niveau prévu et observé au même datum. Aucune probabilité de capture automatique. [Hub’Eau](https://www.data.gouv.fr/dataservices/hubeau-hydrometrie) · [NOAA marées](https://api.tidesandcurrents.noaa.gov/api/dev/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Crue, montée de marée et berges glissantes ; repli à pied préparé avant de s’installer. France eau douce : carte, catégorie, tailles et fenêtres selon espèce et arrêté local. En mer, autre régime. Respecter consignes de remise à l’eau et protéger frayères. 112 depuis la terre en UE, 196 depuis le littoral français pour détresse en mer. [Service Public, pêche en eau douce](https://www.service-public.gouv.fr/particuliers/vosdroits/F2117).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` sur berge ; bouton ou voix pour marquer un événement, saisie différée si mains mouillées. La manipulation du téléphone ne prolonge pas le temps du poisson hors de l’eau. Le journal accepte l’absence de photo ou de mesure.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Heures de pêche effectives, nombre de captures, niveau/débit observé. CPUE = captures / heures-pêcheur ; deux personnes actives 1 h 30 donnent 3 heures-pêcheur. À méthode constante séparer espèce, saison et sorties sans prise. Aucune CPUE si effort nul ; écarter masse inférée automatiquement d’une photo.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `waterway=river`, `leisure=fishing` et attribut `fishing=no` quand renseigné. Requête `nwr["leisure"="fishing"](bbox);`. Rive accessible et cales publiques visibles, spots individuels privés. Résolution d’un modèle mondial insuffisante pour engager une traversée à gué.

8. **Matériel, Quiver & Usure Intelligente**

   `kit_peche_nomade_tenkara` si technique correspondante ; en eau salée, rinçage et séchage du moulinet, suivi en séances salines, contrôler usure du fil et anneaux avant sortie. Ajouter pince de décrochage et mesure rigide si le règlement impose une taille. La sécurité en waders dépend des conditions et de l’expérience.

9. **Check-in Communautaire Live & Planification Voyage**

   Eau trouble · Débit en hausse · Berge fermée · Déchets sur rive. Programmer l’ouverture locale, le dernier accès de repli et les heures de marée du lieu ; réserver permis approprié et vérifier gabarit de l’étui des cannes auprès du transporteur.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Tronçon ouvert, Q montant
   - `LiveEyePreview` → Station Q et tendance
   - `GearOfTheDayPill` → Pince et mesure
   - `SessionPrimaryKpis` → Heures · prises · débit
   - `SafetyRedFlagBanner` → Réserve saisonnière
   - `CommunitySpotPulse` → Eau trouble
   - `ShareTrophyCard` → Carnet privé, CPUE avec dénominateur

<a id="bushcraft_survival"></a>

### `bushcraft_survival` — Bushcraft et vie au camp

1. **Culture, Codes & Jargon d’Initié**

   Le camp de base sépare eau brute et eau traitée, abri et cuisine. « Bivouac » a un sens réglementaire local ; un emplacement cartographié n’autorise pas un feu ou un prélèvement. Enregistrer l’intendance et les techniques pratiquées, pas des trophées d’extraction. [Ministère de l’Intérieur, prévention des feux](https://www.interieur.gouv.fr/actualites/grands-dossiers/lutte-contre-feux-de-foret-conseils-prevention).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Gaia GPS.** Téléchargement gratuit, achat Gaia GPS Premium affiché à 59,90 € et formule Outside+ à 99,90 € (durée non précisée par ces libellés). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1201979492). Trois irritants rapportés dans l’échantillon : édition de route décrite comme passée en payant [1★ FR, 2026-03-10, avis 13834291637](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1201979492/sortby=mostrecent/json) · effacement de traces difficile [1★ FR, 2025-10-07, avis 13234931908](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1201979492/sortby=mostrecent/json) · profils d’altitude et synchronisation jugés défaillants [1★ FR, 2024-06-12, avis 11372073031](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1201979492/sortby=mostrecent/json). **Bascule LKDV.** Une carte de camp hors ligne garde l’autorisation horodatée, le point d’eau de repli et un plan de repas à froid.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV, base-camp : accès interdit ou ordre d’évacuation → site écarté. Si la permission de flamme est inconnue, proposer repas sans flamme. Préparation = 25 points chacun pour abri compatible vent prévu, ressource eau vérifiée ou emport intégral, repli praticable, autorisation de nuit. Afficher état inconnu en cas d’information manquante. EFFIS renseigne le contexte incendie ; l’arrêté du gestionnaire prime. [Copernicus EMS](https://emergency.copernicus.eu/data/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   France : l’emploi du feu dans et à proximité des bois est encadré, avec zone de 200 m pour la règle visant les non-propriétaires/non-ayants droit et arrêtés préfectoraux supplémentaires. Monoxyde de carbone : aucune combustion dans la tente. Crue en lit sec et chute de branches : changer de site. Incendie en France : s’éloigner, 18 ou 112, fournir accès et localisation. [Prévention gouvernementale](https://www.info.gouv.fr/actualite/comment-prevenir-les-feux-de-forets).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `ITINERANT_BASECAMP` : briefing et inventaire à l’arrêt. En forêt, préparer coordonnées et croquis offline ; énergie conservée pour le retour et l’alerte, pointage de présence à l’heure convenue avec un proche.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Eau potable restante (L), heures avant nuit, autonomie batterie (Wh). Après : consommation d’eau du groupe par personne-jour = (stock initial + appoints − stock final) / personnes-jours, pertes identifiées à part. Écarter un temps de survie prédictif et toute récompense pour feu ou prélèvement.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `tourism=camp_site`, `amenity=drinking_water`, `access=private`. `nwr["tourism"="camp_site"](bbox);`. Distinguer fontaine vérifiée et eau naturelle. Relief pour repérer cuvettes/échappatoires ; le MNT ne détecte pas les branches mortes.

8. **Matériel, Quiver & Usure Intelligente**

   Choisir isolation du couchage d’après température de confort déclarée, sol et vent ; réchauffer/traiter l’eau selon notice du dispositif et qualité locale. Suivre capacité filtre en litres et risque de gel selon fabricant. Emporter solution de secours et sacs de reprise des déchets.

9. **Check-in Communautaire Live & Planification Voyage**

   Eau indisponible · Accès fermé · Emplacement inondé · Déchets évacués. Programmer un camp autorisé avec itinéraire de sortie avant fermeture saisonnière ; vérifier disponibilité réelle de l’eau avant chaque étape. Afficher le contact du gestionnaire.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Camp autorisé, repli repéré
   - `LiveEyePreview` → Arrêté et vent horodatés
   - `GearOfTheDayPill` → Repas froid si flamme interdite
   - `SessionPrimaryKpis` → Litres · lumière · Wh
   - `SafetyRedFlagBanner` → Évacuation ou incendie
   - `CommunitySpotPulse` → Eau indisponible
   - `ShareTrophyCard` → Nuits et autonomie du groupe

<a id="wild_swimming_hot_springs"></a>

### `wild_swimming_hot_springs` — Baignade sauvage et sources chaudes

1. **Culture, Codes & Jargon d’Initié**

   Distinguer une zone de baignade surveillée, une rivière non aménagée et un site thermal légalement ouvert. Une analyse bactériologique caractérise un prélèvement daté. Un excellent classement européen décrit un historique ; une source chaude photogénique peut être strictement interdite. [EEA, qualité des eaux](https://www.eea.europa.eu/en/analysis/indicators/bathing-waters-with-excellent-water-quality-in-europe) · [Yellowstone, sites ouverts et interdits](https://www.nps.gov/yell/planyourvisit/swimming.htm).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Swim Guide.** Gratuit. Sa valeur dépend des partenaires qui échantillonnent les plages. [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id435811871). Trois irritants rapportés dans l’échantillon : prélèvement ancien sous une promesse de mise à jour [2★ US, 2026-05-14, avis 14065331154](https://itunes.apple.com/us/rss/customerreviews/page=1/id=435811871/sortby=mostrecent/json) · secteur visité sans résultats sanitaires [1★ US, 2025-07-31, avis 12960025019](https://itunes.apple.com/us/rss/customerreviews/page=1/id=435811871/sortby=mostrecent/json) · bouton retour inopérant sur iPhone 15 [1★ US, 2024-09-06, avis 11694623269](https://itunes.apple.com/us/rss/customerreviews/page=1/id=435811871/sortby=mostrecent/json). **Bascule LKDV.** Carte affichant séparément décision officielle d’ouverture, dernier prélèvement, accès de sortie et date du constat. Expliciter les zones sans surveillance.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   Décision LKDV : interdiction ou alerte sanitaire active → ne proposer aucune baignade. Avis officiel introuvable, eau thermale non aménagée, crue ou sortie non vérifiée → état indéterminé et suggestion d’un site surveillé. Sur site ouvert afficher préparation /3 (accès, sortie, accompagnement confirmés), sans note sanitaire synthétique. Dernier prélèvement et température accompagnés de date et point de mesure. Repli mondial : information du gestionnaire, ou aucun indicateur sanitaire disponible.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Choc au froid, siphons et rappels sous seuils, brûlure dans les zones géothermales, prolifération de cyanobactéries ; eau claire ou mesure ponctuelle non probante. Ne pas sauter d’un rocher en eau inconnue. Détresse : alerter surveillant et secours (112 terre/UE ; 196 littoral français) ; indiquer lieu d’accès, dernière position vue, courant. [Yellowstone, sécurité](https://www.nps.gov/yell/planyourvisit/safety.htm).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `WATCH_FIRST_NO_PHONE` : téléphone en zone sèche, heure de retour convenue ; journal après sortie ou simple marqueur montre. Ne pas exiger de trace pour valider la visite.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Temps au bord/temps d’immersion volontairement distincts, T° mesurée et heure du dernier avis. Après, associer la médiane des températures seulement si capteur et site comparables ; distinguer air, eau et mesure au poignet. Aucun objectif de durée d’immersion ni score de tolérance au froid.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `leisure=swimming_area`, `natural=hot_spring`, `sport=swimming`. `nwr["natural"="hot_spring"](bbox);`. Le symbole de source désigne le phénomène, sans implication sur commodité ou droit d’accès. Superposer sorties publiques, seuils et limites du parc.

8. **Matériel, Quiver & Usure Intelligente**

   Prévoir change sec et protection de la berge ; emporter des chaussures adaptées au fond autorisé. Une bouée de signalisation ne remplace ni surveillance ni équipement de flottabilité requis localement. Inspecter coutures/valves selon notice et rincer après eau salée.

9. **Check-in Communautaire Live & Planification Voyage**

   Fermeture affichée · Eau trouble · Sortie glissante · Surveillant présent. Organiser le trajet vers un accès officiel avec site de repli, hors période de crue et dans les horaires publiés. Décaler au lendemain après fermeture plutôt que suggérer une crique non documentée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Ouverture et prélèvement datés
   - `LiveEyePreview` → Avis sanitaire du gestionnaire
   - `GearOfTheDayPill` → Change sec
   - `SessionPrimaryKpis` → Immersion · T° eau · heure avis
   - `SafetyRedFlagBanner` → Baignade fermée
   - `CommunitySpotPulse` → Sortie glissante
   - `ShareTrophyCard` → Lieu autorisé, journal privé

<a id="solar_eclipse_observing"></a>

### `solar_eclipse_observing` — Observation et photographie d’éclipse solaire [BONUS_EXPERT]

1. **Culture, Codes & Jargon d’Initié**

   Contacts C1 et C4 bornent la phase partielle ; en totalité, C2 et C3 bornent la totalité locale. Une éclipse annulaire conserve un anneau lumineux. Un seul déplacement de quelques kilomètres près de la limite peut changer la phase observable. [NASA, éclipses](https://science.nasa.gov/eclipses/) · [Astronomy Engine](https://github.com/cosinekitty/astronomy).

2. **Apps Concurrentes & Angle de Détrônement (0 €)**

   **Stellarium Mobile.** Base gratuite, achats Stellarium PLUS à 1,99 € et 19,99 € (durées non libellées). [Fiche et achats affichés en France](https://apps.apple.com/fr/app/id1458716890). Trois irritants rapportés dans l’échantillon : achat difficile à transférer entre plateformes [3★ FR, 2026-10-17, avis 14677641524](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1458716890/sortby=mostrecent/json) · priorité du calendrier aux satellites critiquée [3★ FR, 2026-08-13, avis 14422038729](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1458716890/sortby=mostrecent/json) · ciel figé lorsque le téléphone pivote [1★ FR, 2025-07-03, avis 12850313852](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=1458716890/sortby=mostrecent/json). **Bascule LKDV.** Fiche offline du point exact, horaires locaux et protection de chaque instrument. Les scores météo et la carte du phénomène restent séparés.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot**

   LKDV : calculer éphéméride topocentrique et visibilité au-dessus du masque de relief pour chaque contact. Deux contrôles obligatoires avant suggestion d’observation directe : dispositif de protection approprié contrôlé, site accessible. Protection absente → proposer uniquement projection indirecte sûre. Classer ensuite les sites par minutes de phénomène visible et couverture nuageuse horaire. Sans réseau, contacts calculés, visibilité météo inconnue.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)**

   Risque de lésion oculaire irréversible. Pendant toute phase partielle ou annulaire, observation directe uniquement avec visionneuse solaire adaptée en bon état répondant à ISO 12312-2. Devant appareil, jumelles ou télescope, filtre solaire approprié fixé à l’avant de l’optique ; les lunettes d’éclipse derrière un instrument ne protègent pas. Ne jamais commander automatiquement le retrait de protection. Symptôme visuel après exposition : avis médical urgent, 15 en France pour régulation. [NASA, sécurité détaillée](https://science.nasa.gov/eclipses/safety/).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)**

   `STATIONARY_SPOT_LOGGER` : minuterie vocale discrète et liste de contrôle avant l’événement. Commandes utilisables sans devoir viser au travers du téléphone. Horloge locale avec UTC conservée pour le carnet.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)**

   Phase locale, minutes jusqu’au contact, hauteur solaire. Après : durée observée entre deux horodatages effectivement pointés ; garder distincts obscuration surfacique et magnitude linéaire. Omettre un pourcentage de « sécurité » calculé sur l’obscuration.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)**

   `tourism=viewpoint`, `amenity=parking`. `nwr["amenity"="parking"](bbox);`. Tracer lieu et horizon local ; le polygone d’une trajectoire centralisée ne remplace pas le calcul au point précis. Interdire l’arrêt suggéré sur bande d’urgence.

8. **Matériel, Quiver & Usure Intelligente**

   Vérifier marquage, intégrité et provenance du filtre, diamètre et fixation avant de partir. Flèche ou trou visible → écarter le filtre. Pour photo, inventaire `appareil_photo_objectifs_filtres`, trépied et batterie ; noter les contrôles par instrument. [NASA](https://science.nasa.gov/eclipses/safety/).

9. **Check-in Communautaire Live & Planification Voyage**

   Horizon dégagé · Nuages épais · Parking complet · Site fermé. Prévoir trafic, eau et retour après dispersion ; chaque alternative doit être accessible avant le premier contact. Le plan voyage enregistre la phase recalculée pour chaque emplacement.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → Phase partielle visible
   - `LiveEyePreview` → Couverture nuageuse horaire
   - `GearOfTheDayPill` → Filtre avant vérifié
   - `SessionPrimaryKpis` → Phase · contact · hauteur
   - `SafetyRedFlagBanner` → Optique sans filtre adapté
   - `CommunitySpotPulse` → Parking complet
   - `ShareTrophyCard` → Phases et heures observées
