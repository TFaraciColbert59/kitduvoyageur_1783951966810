# 08 · Air, vol libre et prises de vues aériennes

Marchés et prix relevés le 3 décembre 2026. Les trois irritants de chaque fiche sont des témoignages identifiables, parfois sur des versions antérieures. L’échantillon ne mesure pas leur fréquence. Les indices LKDV proposés ici servent à comparer des créneaux dans une pratique et une enveloppe déjà définies. Une fermeture, une alerte applicable ou une condition de sécurité non renseignée prime sur toute note. Pour chaque observation, afficher source, lieu, heure UTC et vieillissement. Voir les [licences, limites et replis par pays](00-open-data-zero-euro-catalog.md). Pour OSM, interroger les tags dans une emprise locale, par exemple `[out:json][timeout:15];nwr["natural"="beach"]({{bbox}});out center;` dans Overpass Turbo. Respecter les quotas ou lire un extrait local.

**Une information aéronautique est assortie d’une référence verticale, d’une période de validité et d’un espace.** AGL (hauteur sol), AMSL (altitude moyenne mer) et FL (niveau de vol à pression standard) se gardent séparés. En France consulter le [SIA, service officiel d’information aéronautique](https://www.sia.aviation-civile.gouv.fr/) et son briefing en vigueur. Ailleurs, consulter le service AIS ou l’autorité UAS compétente. Un fond OSM, une trace de pilote ou un modèle global ne prouvent ni dégagement d’obstacle, ni droit de vol. Retenir la date, la durée de validité et les conditions de réutilisation de chaque couche.

<a id="paragliding_hike_fly"></a>

### `paragliding_hike_fly` — Parapente, marche et vol, cross et vol-bivouac

1. **Culture, Codes & Jargon d’Initié** — Plouf, soaring de pente, thermique, transition, cross, récup et vache. EN A/B/C/D décrit des réactions aux essais de certification ; low-B/high-B est un usage commercial, la CCC de compétition a son propre règlement. Finesse sol et finesse air divergent avec vent et mouvement de la masse d’air. [FAI, CCC](https://www.fai.org/page/competition-class-paragliders) · [Consignes de site en Haute-Savoie](https://www.haute-savoie.gouv.fr/Actions-de-l-Etat/Vos-loisirs/Montagne-en-ete/Deltaplane-parapente).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Flyskyhy. Achat de base US 8,99 $, extensions espaces aériens et points de passage à 7,99 $ chacune. [Tarifs US](https://apps.apple.com/us/app/id516879039) · [FAQ éditeur](https://www.flyskyhy.com/faq.html). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — extensions nécessaires pour points de passage et zones (3★, 01-03-25, 12372242115), carnet inaccessible après gel de l’application (1★, 10-10-24, 11819567824), extinction ou sortie de l’écran en cours d’utilisation (1★, 17-06-24, 11394102455). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id516879039) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=516879039/sortby=mostrecent/json). **Bascule LKDV.** Garder approche à pied, briefing au décollage, trace de vol à altitude réelle et récup dans le même carnet ouvert, chaque phase corrigeable.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Indice de complétude, jamais de décollabilité : 25 points par vérification datée (balise au déco et secteur prescrit par le site ; vent/rafales au déco ET à l’atterro ; profil vertical et alerte orage/foehn ; espace et atterro ouverts). Au-delà de 15 min depuis le relevé de balise, rendre ce point « périmé » dans l’interface LKDV. Absence, secteur sous le vent ou décision défavorable du pilote → vol non proposé. Différence de pression de part et d’autre du massif et T−Td ne suffisent pas à calculer un plafond sûr. Réseau FFVL français (Licence Ouverte 2.0) : `releves.json` avec `idbalise`, `date`, `vitesseVentMoy`, `vitesseVentMax`, `directVentMoy`, publié toutes les 5 min, hors balises OpenWindMap. Ailleurs, METAR/TAF de station, GRIB public ECMWF u/v aux niveaux de pression disponibles, altitude géopotentielle correspondante. Une pression ne correspond jamais à une altitude fixe du relief. [Balises FFVL et relevés](https://www.data.gouv.fr/datasets/reseau-de-balises-meteo-de-la-ffvl-federation-francaise-de-vol-libre) · [Aviation Weather Center, METAR/TAF](https://aviationweather.gov/data/api/) · [ECMWF, GRIB ouverts](https://www.ecmwf.int/en/forecasts/datasets/open-data).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Rotor sous le vent, brise en vallée différente au retour, nuage convectif, ligne de débardage absente d’OSM, oubli des cuissardes. Suivre la checklist de l’aile/sellette et les règles locales de survol de la faune. Une fréquence club n’est pas un substitut à l’alerte publique. En cas d’accident en UE, 112 au sol, avec position, altitude du site, victimes et accès. Le pilote en liaison prévient l’organisme aéronautique compétent. Ailleurs, fiche de secours du pays hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `LIVE_PHONE_HUD`. Console ventrale ou vario autonome, lisibilité plein soleil, verrouillage des gestes. Distinguer phase marche et phase vol avec décollage à confirmer à l’atterrissage. Si téléphone seul, distinguer disponibilité réelle du capteur barométrique.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Vario lissé (m/s), altitude avec référence, finesse sol mesurée.** Sur perte d’altitude stable, finesse sol=distance horizontale/−Δz, non définie en montée ou si Δz est du bruit. Post-session conserver fixes GNSS et altitude barométrique séparés ; un fichier IGC exporté ne vaut validation compétitive que si enregistreur, signature et règlement l’acceptent. Ne pas recoller la trace au MNT. [Exemple de règles XContest](https://www.xcontest.org/usa/rules/).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte relief à profil 3D, sites officiels, zones protégées, espaces et obstacles datés. `sport=free_flying`, `free_flying:site=takeoff`, `free_flying:site=landing`, `power=line`. Afficher plafond/plancher selon leur référence. Un cône de finesse simulé ne garantit pas de franchir une crête.

8. **Matériel, Quiver & Usure Intelligente** — PTV=pilote + aile + sellette + secours + bagages et eau ; si hors plage de la notice, écarter cette aile. Suivre heures de vol et UV, contrôles après incident, pliage secours selon manuel et pays, sans périodicité universelle. Noter dernière inspection des suspentes et de la liaison secours-sellette.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Balise en panne / Vent arrière au déco / Atterro encombré / Navette dispo. Calculer heure au décollage avec D+ et charge réels et prévoir redescente intégralement à pied, y compris au vol-bivouac. Comparer les créneaux avec météo à l’heure d’arrivée et nuit légale.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → briefing 0–4 preuves datées
   - `LiveEyePreview` → balise déco, atterro et sonde verticale
   - `GearOfTheDayPill` → aile dans son PTV et secours révisé
   - `SessionPrimaryKpis` → vario · altitude référencée · finesse
   - `SafetyRedFlagBanner` → secteur défavorable ou espace fermé
   - `CommunitySpotPulse` → balise, atterro, navette
   - `ShareTrophyCard` → approche et vol distingués

<a id="hang_gliding_sailplane"></a>

### `hang_gliding_sailplane` — Deltaplane et vol à voile

1. **Culture, Codes & Jargon d’Initié** — Deltaplane souple à pilotage pendulaire ou aile rigide ; planeur avec commandes aérodynamiques, remorquage ou treuillée. Polaire de vitesse (taux de chute vs vitesse air), ballast pour un appareil autorisé, ascendance et transition. Distinguer IAS, TAS et vitesse fond ; une distance XC ne décrit pas l’énergie disponible. [FAA, Glider Flying Handbook](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/glider_handbook/faa-h-8083-13a.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Flyskyhy. Achat de base US 8,99 $, extensions espaces aériens et points de passage à 7,99 $ chacune. [Tarifs US](https://apps.apple.com/us/app/id516879039) · [FAQ éditeur](https://www.flyskyhy.com/faq.html). Trois irritants rapportés dans les avis FR (note, date, identifiant Apple) — extensions nécessaires pour points de passage et zones (3★, 01-03-25, 12372242115), carnet inaccessible après gel de l’application (1★, 10-10-24, 11819567824), extinction ou sortie de l’écran en cours d’utilisation (1★, 17-06-24, 11394102455). [Fiche et achats intégrés](https://apps.apple.com/fr/app/id516879039) · [Avis publics](https://itunes.apple.com/fr/rss/customerreviews/page=1/id=516879039/sortby=mostrecent/json). **Bascule LKDV.** Consulter le carnet du terrain, les profils baro/GNSS et les récupérations alternes hors ligne. Sous-profils séparés pour déco à pied et plateforme de vol à voile.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Préparation du créneau=25×4 confirmations (mode de lancement disponible, terrain utilisable, météo officielle/vents en altitude consultés, espace/NOTAM valides pour la durée). Inconnu ou activité du terrain suspendue → créneau non proposé. Relever QNH en hPa, vent de travers calculé V×sin(angle avec axe piste), à comparer uniquement à la limite du manuel et du pilote. Lire METAR (`icaoId`, heure, `wdir`, `wspd`, `wgst`) et TAF, visibilité et plafond au terrain. [Aviation Weather Center, METAR/TAF](https://aviationweather.gov/data/api/) · [FAA, Glider Flying Handbook](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/glider_handbook/faa-h-8083-13a.pdf).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Assemblage/remontage après transport, oubli de liaison de gouverne ou du harnais, câble de treuil, trafic de circuit et rotor d’onde. L’inspection indépendante selon la procédure du terrain et la check-list constructeur conditionnent la mise en piste. FLARM ne montre pas tout le trafic. [REX d’un club FFVP](https://www.ffvp.fr/rex/2026-0133). En cas d’accident en UE, 112 au sol, avec position, altitude du site, victimes et accès. Le pilote en liaison prévient l’organisme aéronautique compétent. Ailleurs, fiche de secours du pays hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `LIVE_PHONE_HUD`. Delta : vario fixé au montant, manipulateur au sol. Planeur : téléphone maintenu et silencieux, instruments de bord prioritaires, enregistreur de vol indépendant si besoin de preuve. Fonctionne hors couverture.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Altitude/pression de référence, vario moyen, vitesse air de l’instrument identifié.** Sans anémomètre couplé, laisser vitesse air vide même si la vitesse fond existe. Après vol, finesse sol sur segment descendant et moyenne thermique=Δalt/durée de spirale. Segmenter treuillée/remorquage avant mesure XC. Conserver IGC original et horodatages. [FAA, Glider Flying Handbook](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/glider_handbook/faa-h-8083-13a.pdf).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Terrains et circuits en sources officielles, relief et limites verticales de TMA/CTR, câbles et zones de protection. `aeroway=aerodrome`, `aeroway=runway`, `power=line`. Les champs visibles sur photo ne sont pas déclarés aptes à un atterrissage.

8. **Matériel, Quiver & Usure Intelligente** — Si assemblé depuis remorque, journal de remontage, vérification des commandes et contrôle prévu par manuel avant utilisation. Delta : accroche et harnais ; planeur : état remorque, verrière, commandes et batterie instruments. Tracer heures et lancers, entretien selon carnet de navigabilité applicable.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Treuillage en cours / Piste indisponible / Base nuageuse baisse / Remorque dispo. Synchroniser pilote, remorqueur ou treuil, aide au sol et conducteur de récupération. Pour un delta prévoir équipe de portage et gabarit sur toit ; un planeur a besoin d’une remorque spécifique et de place pour assembler.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → briefing et lancement disponibles
   - `LiveEyePreview` → METAR, TAF et manche à air
   - `GearOfTheDayPill` → journal d’assemblage validé
   - `SessionPrimaryKpis` → altitude · vario · vitesse air
   - `SafetyRedFlagBanner` → câble actif ou terrain fermé
   - `CommunitySpotPulse` → activité de piste et remorque
   - `ShareTrophyCard` → gain thermique et trace originale

<a id="skydiving_wingsuit"></a>

### `skydiving_wingsuit` — Parachutisme, wingsuit et journal BASE

1. **Culture, Codes & Jargon d’Initié** — Manifest, load, drop zone (DZ), temps de chute, ouverture et temps sous voile. La wingsuit de performance FAI sépare les épreuves de temps, de distance et de vitesse, chacune dans une fenêtre spécifiée ; un BASE n’est ni un saut d’avion ni un profil de compétition. [FAI, disciplines wingsuit](https://fai.org/sites/default/files/isc/documents/2024/2024_isc_cr_wingsuit_flying.pdf) · [USPA, décision météo et DZ](https://www.uspa.org/skydiveschool/D).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — BurbleMe. Téléchargement gratuit. Les services de manifest et de crédit dépendent de la drop zone. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — frais de recharge contestés (1★, 23-10-26, 14702308935), accès impossible après réinstallation (3★, 01-07-26, 14251199009), qualifications Merit non importées (3★, 22-10-24, 11863971331). [Fiche et achats intégrés](https://apps.apple.com/us/app/id835467501) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=835467501/sortby=mostrecent/json). **Bascule LKDV.** Carnet exportable et validation du saut par un responsable identifié même si le réseau du club tombe. Le carnet BASE est privé et descriptif après l’événement.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Pour une DZ, présenter un état de service : suspendu si le responsable le décide ; indéterminé sans briefing ; dossier complet si vent sol et en altitude, visibilité/nuages, espace disponible et créneau du manifest ont chacun une source valide (4/4). Aucune étoile de saut ni trajectoire calculée. Pour BASE, carnet rétrospectif seulement. METAR/TAF et profil u/v sont des repères régionaux, observations DZ et pilote commandant traitent les conditions du vol. [Aviation Weather Center, METAR/TAF](https://aviationweather.gov/data/api/) · [USPA](https://www.uspa.org/skydiveschool/D).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Conflit de trafic sous voile, vents de couches opposées et nuages masquant sol ou trafic. Les règles de séparation et décision sont celles du responsable et de l’autorité compétente. Aucun challenge de proximité au relief, altitude basse, ni localisation de site BASE. En cas d’accident en UE, 112 au sol, avec position, altitude du site, victimes et accès. Le pilote en liaison prévient l’organisme aéronautique compétent. Ailleurs, fiche de secours du pays hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Téléphone au sol ; altimètre prévu pour le saut et instruments du pratiquant. Le logger sportif n’est pas une alarme d’ouverture. Récupérer seulement après l’atterrissage.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Numéro de saut, durée de chute confirmée, temps sous voile.** Après : différencier montée avion et chute par événements de l’enregistreur validés par le sauteur. Δt sous voile=heure atterrissage−heure transition confirmée. Pour compétition garder le fichier de l’organisation, référentiel et métrique du règlement. Aucun score de faible hauteur ni record déduit d’un GPS bruité.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Plan de DZ, zone d’atterrissage autorisée, obstacles et accès secours. `aeroway=aerodrome`, `sport=skydiving`, `power=line`. Espace aérien et activités concurrentes viennent du briefing officiel en vigueur. Aucun fond OSM ne fournit une consigne de largage.

8. **Matériel, Quiver & Usure Intelligente** — Enregistrer identifiants rig/réserve/AAD et attestations de repliage ou de maintenance avec juridiction. Une échéance dépassée est affichée au responsable. Illustration US : 14 CFR §105.43 distingue les matériels, le délai de 180 jours ne couvre pas tous les cas et ne s’exporte pas à l’étranger. [Texte fédéral américain](https://www.govinfo.gov/content/pkg/CFR-2026-title14-vol2/xhtml/CFR-2026-title14-vol2-part105-subpartC.html).

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — DZ en attente météo / Manifest ouvert / Posé fermé / Navette retour. Réserver briefing, marges de reports et vérification de licence/qualification avec la DZ d’accueil. Vérifier conditions de transport de l’AAD avec fabricant et compagnie, conserver documents accessibles.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → statut officiel de la DZ
   - `LiveEyePreview` → vent terrain + METAR/TAF
   - `GearOfTheDayPill` → registre rig/réserve/AAD
   - `SessionPrimaryKpis` → n° saut · chute · sous voile
   - `SafetyRedFlagBanner` → sauts suspendus ou contrôle périmé
   - `CommunitySpotPulse` → manifest, posé, navette
   - `ShareTrophyCard` → saut consigné privé ou signé

<a id="fpv_drone_outdoor"></a>

### `fpv_drone_outdoor` — Drone FPV et prise de vue cinématique

1. **Culture, Codes & Jargon d’Initié** — Cinewhoop caréné, FPV immersif, drone stabilisé caméra. RSSI/LQ décrivent la liaison, DVR l’enregistrement du masque, Blackbox la télémétrie embarquée. La hauteur relative au décollage diffère d’une hauteur au-dessus du terrain en pente. Le numéro de classe de l’aéronef et la catégorie d’exploitation sont distincts. [EASA, FPV en catégorie ouverte](https://www.easa.europa.eu/en/faq/140038).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — UAV Forecast. Offre Hobbyist affichée dans le magasin américain le 4 décembre 2026 à 5,99 $/mois ou 39,99 $/an. Trois pilotes rapportent une démonstration déconnectée du lieu demandé (1★, 2026-05-23, 14095866650), des données qu’un utilisateur dit dater de l’année précédente (1★, 2025-11-17, 13408934732) et un indice Kp jugé incohérent (2★, 2025-05-04, 12619117037). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1050023752) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1050023752/sortby=mostrecent/json). **Bascule LKDV.** Afficher la source officielle et sa validité lorsque le pilote prépare un vol, puis archiver durée et cycles de batterie localement, sans score d’autorisation ou guidage vers des zones sensibles.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — En catégorie ouverte UE, vérifier les géozones officielles, la limite applicable (règle générale 120 m du point le plus proche de la surface, exceptions réglementées), la visibilité directe et pour FPV l’observateur UA aux côtés du pilote en contact visuel. Si une seule exigence nécessaire est inconnue → statut « autorisation à vérifier ». 4 points documentaires : règlement/dérogation applicable, observateur, site, météo dans la plage constructeur. Vent et rafales mesurés à comparer au manuel du modèle ; hors UE appliquer l’autorité nationale. [EASA, FPV en catégorie ouverte](https://www.easa.europa.eu/en/faq/140038) · [Géozones françaises](https://www.service-public.gouv.fr/particuliers/vosdroits/R51382) · [Aviation Weather Center, METAR/TAF](https://aviationweather.gov/data/api/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Conflit avec aéronef habité, perte de contrôle, intrusion dans la vie privée et dérangement de la faune. Un géorepérage constructeur ou l’absence de polygone dans une app tierce ne lève pas la restriction. En cas d’incident prévenir les secours pour les blessés et l’autorité selon les règles de déclaration locales. En cas d’accident en UE, 112 au sol, avec position, altitude du site, victimes et accès. Le pilote en liaison prévient l’organisme aéronautique compétent. Ailleurs, fiche de secours du pays hors ligne.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `STATIONARY_SPOT_LOGGER`. Pilote au poste avec radiocommande et masque, observateur distinct. Téléphone pour briefing et journal à terre, notifications silencieuses. Ne pas superposer une interface LKDV qui oblige à quitter des yeux l’activité.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Durée de vol, tension batterie avec nombre de cellules, qualité de liaison native.** Après, Δcharge (mAh)=∫I(A)dt(s)/3,6 quand capteur calibré, température et nombre de cycles par pack. Une mesure RSSI ou LQ de deux protocoles n’est pas un pourcentage comparable. Exclure records de distance hors vue et score d’approche du public.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Polygones réglementaires datés + période d’activation, relief et personnes/terrains sensibles. `aeroway=aerodrome`, `aeroway=helipad`, `boundary=protected_area`. Droit d’accès au sol, droit au survol et droit de filmer restent trois contrôles distincts. [Carte officielle France](https://www.service-public.gouv.fr/particuliers/vosdroits/R51382).

8. **Matériel, Quiver & Usure Intelligente** — Si boîtier de batterie gonflé, abîmé ou anormalement chaud, retirer du service selon notice. Wh=V nominal×Ah pour déclaration de transport ; conserver protections de bornes et consulter conditions de la compagnie. Lister cycles et chocs par pack, hélices inspectées après contact, filtre ND selon exposition visée.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Zone temporaire active / Rafales au sol / Public présent / Site fermé. Réserver créneau autorisé et observateur. Interdire un plan de tournage qui dépend de la franchissabilité supposée d’une géozone. Calculer nombre de batteries et possibilité de recharge autorisée entre les séquences ; masquer au partage visages et lieu de reproduction.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → statut des quatre vérifications
   - `LiveEyePreview` → géozone officielle + mesure de vent
   - `GearOfTheDayPill` → pack identifié et hélices inspectées
   - `SessionPrimaryKpis` → temps · tension · liaison
   - `SafetyRedFlagBanner` → observation ou droit de vol absent
   - `CommunitySpotPulse` → public, rafales et fermeture
   - `ShareTrophyCard` → durée et séquences consenties
