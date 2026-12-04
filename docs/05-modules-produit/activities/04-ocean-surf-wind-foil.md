# 04 · Surf, vagues, vent et foil

Marchés et prix relevés le 3 décembre 2026. Les trois irritants de chaque fiche sont des témoignages identifiables, parfois sur des versions antérieures. L’échantillon ne mesure pas leur fréquence. Les indices LKDV proposés ici servent à comparer des créneaux dans une pratique et une enveloppe déjà définies. Une fermeture, une alerte applicable ou une condition de sécurité non renseignée prime sur toute note. Pour chaque observation, afficher source, lieu, heure UTC et vieillissement. Voir les [licences, limites et replis par pays](00-open-data-zero-euro-catalog.md). Pour OSM, interroger les tags dans une emprise locale, par exemple `[out:json][timeout:15];nwr["natural"="beach"]({{bbox}});out center;` dans Overpass Turbo. Respecter les quotas ou lire un extrait local.

**Lire la mer depuis la terre.** La direction de houle est sa provenance en degrés vrais. Pour une plage ouest, une houle de 270° arrive face au rivage et un vent de 90° souffle de terre. Ne pas confondre flèche « vient de » et flèche de propagation. Le modèle au large, la bouée et la caméra au déferlement décrivent trois endroits différents. En production à 0 €, préférer les données originelles Copernicus Marine ou NOAA en cache local et les liens institutionnels. L’API publique gratuite Open-Meteo est réservée au non-commercial. Une webcam consultable reste un lien externe tant que le droit de rediffusion ou de capture manque.

<a id="surf_shortboard_longboard"></a>

### `surf_shortboard_longboard` — Surf shortboard, mid-length et longboard

1. **Culture, Codes & Jargon d’Initié** — Line-up, pic, épaule, section qui ferme, beach-break mobile, point-break et reef fixe décrivent la forme. Un longboard cherche parfois une épaule lente là où un shortboard attend une section plus creuse. Étiqueter « face observée » ou « Hs au large » en mètres. Un chiffre hawaïen sans convention est ambigu. Priorité locale au surfeur engagé le plus près du déferlement, sans taxer sa vague. [Guide sécurité nautique](https://www.mer.gouv.fr/regles-de-securite-pour-les-loisirs-nautiques-en-mer).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Surfline. Premium US à 119,99 $/an pour les prévisions étendues et les caméras selon la formule. [Comparatif de l’éditeur](https://support.surfline.com/hc/en-us/articles/32996023385243-What-do-I-get-as-a-free-vs-Premium-user). Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — prévision jugée moins juste en Oregon (3★, 22-11-26, 14820941182), manque de caméras à Porto Rico (3★, 20-11-26, 14815166395), spots voisins mal ordonnés sur la carte (1★, 20-11-26, 14814629553). [Fiche et achats intégrés](https://apps.apple.com/us/app/id393782096) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=393782096/sortby=mostrecent/json). **Bascule LKDV.** Une carte géographique des pics avec fenêtre de marée, webcam municipale, combinaison et journal au parking. Montrer quand une deuxième houle transforme une houle bien orientée en vagues qui ferment.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — **Modèle LKDV de convenance, à calibrer sur des observations locales.** Pour chaque partition i, prendre Hᵢ (m), Tᵢ (s), Dᵢ (provenance vraie). Pondérer par l’exposition eᵢ=max(0,cos(Dᵢ−normale vers le large)) puis calculer J=ΣHᵢ²Tᵢeᵢ. Ce proxy relatif ne prédit pas la hauteur de face. Utiliser uniquement des partitions distinctes, jamais la mer totale en plus de ses composantes. Profil d’essai, plage de normale 270° : A=1 si 6≤J≤18, 0,5 si 3≤J<6 ou 18<J≤24, sinon 0. B=1 pour vent ≤3 kn ou vent offshore ≤8 kn, 0,5 pour travers ≤8 kn, sinon 0 (secteurs ±45° de leurs axes, égalité au plus défavorable). C=1 si hauteur au port est dans la fenêtre locale observée et PM/BM à la phase retenue, 0 sinon. D=1 si une photo du jour confirme des épaules ouvertes, 0 si elles ferment. Étoiles=1+arrondi(4×(0,40A+0,25B+0,25C+0,10D)). Exemple synthétique : 1,0 m/10 s de 270° et 0,5 m/8 s de 315° → J≈11,4. Vent d’est 6 kn, marée dans la fenêtre et épaule ouverte → 5★ pour ce profil. Si photo, partition ou référence de marée requise manque, afficher les données disponibles et « non coté ». Le coefficient SHOM de 20 à 120 est un repère français de marnage, consigner aussi hauteur, datum et marée montante/descendante. Hors France, utiliser le marnage local sans inventer de coefficient. `swell_wave_height/period/direction` et `secondary_swell_wave_height/period/direction` désignent les triplets préfixés, ex. `secondary_swell_wave_period`. `wind_speed_10m`, `wind_direction_10m`, `sea_surface_temperature`, bouée WVHT/DPD/MWD/WTMP, webcam au pic, avis du poste. [Variables Marine et résolution](https://open-meteo.com/en/docs/marine-weather-api) · [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml) · [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [Webcams municipales de Biarritz](https://www.biarritz.fr/les-webcams).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Baïne et chenal calme peuvent être le trajet de retour vers le large. Une marée montante coupe la sortie au pied des enrochements de la Côte des Basques. Si l’accès est fermé, masquer les étoiles. En cas de courant de retour, rester avec la planche, signaler la détresse, économiser ses forces. [RNLI, courants de retour](https://rnli.org/water-safety/know-the-risks/rip-currents) · [Consigne locale](https://www.biarritz.fr/cadre-de-vie-bizi-ingurunea/plages/cote-des-basques). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Téléphone au parking, montre verrouillée à l’eau, bouton physique, session saisissable après coup si aucune montre. Conserver l’altération due au poignet plongé.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Vagues prises, plus longue glisse (s), temps d’attente (min).** Reconstruire les candidats par accélération GNSS/IMU puis déplacement continu vers le rivage, fin au retour à la rame. Séparer take-off manqué, mousse et vague surfée par annotation. Contrôler les faux positifs sur clips consentis, journaliser confiance et corrections. Ne pas montrer D+ ni vitesse de rame comme score de session. [Étude de détection par capteurs](https://www.mdpi.com/1424-8220/19/14/3138).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte orientée côte avec normale du pic, passes, sorties à marée haute et provenance des deux trains. `natural=beach`, `sport=surfing`, `natural=reef`. Un récif non cartographié reste possible. Isobathes d’une carte hydrographique locale avec son datum. Pas de coordonnées précises publiées pour un pic fragile.

8. **Matériel, Quiver & Usure Intelligente** — Relier `combinaison_neoprene` et `kit_surf_voyage`. Exemple à 14 °C, un modèle Patagonia 4/3 mm couvre 10–16 °C, le 3/2 couvre 13–18 °C. Proposer le 4/3 avec chaussons si le pratiquant a signalé pieds froids ou fond abrasif, puis wax dont la plage fabricant inclut 14 °C. Différencier épaisseur torse/membres. Vérifier rail-saver, velcro, swivel et dérives à chaque sortie, remplacer une attache entaillée selon notice. [Combinaisons](https://eu.patagonia.com/gb/en/stories/guides/sport/wetsuit-thickness-temperature-guide/story-166335.html) · [Table de wax](https://www.sexwax.com/quick-humps-dream-cream-guide/).

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Glassy / Ça ferme / Baïne active / Sortie noyée. Comparer deux marées sur place, prévoir l’accès alternatif avant que la plage disparaisse. Chiffrer longueur hors tout du boardbag et transfert avant de proposer un vol.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → 1–5★ par quiver et marée
   - `LiveEyePreview` → caméra du pic + bouée horodatée
   - `GearOfTheDayPill` → 4/3, chaussons et wax 14 °C
   - `SessionPrimaryKpis` → vagues · glisse max · attente
   - `SafetyRedFlagBanner` → sortie coupée ou baïne signalée
   - `CommunitySpotPulse` → état du pic et phase de marée
   - `ShareTrophyCard` → durée de la meilleure glisse, côte masquée

<a id="bodyboard_bodysurf"></a>

### `bodyboard_bodysurf` — Bodyboard prone, drop-knee et bodysurf

1. **Culture, Codes & Jargon d’Initié** — Prone se ride allongé, drop-knee un genou sur le pont. En bodysurf, le corps porte la glisse, le handplane est optionnel. Un shorebreak plongeant déroule parfois sur la plage sèche. Un slab casse sur un haut-fond. Ne pas baptiser la mousse sans épaule « tubulaire ». [RNLI, vagues déversantes et plongeantes](https://rnli.org/-/media/rnli/downloads/in-the-surf-rnli-guide-to-surfsport-safety-english-version.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Surfline. Premium US à 119,99 $/an pour les prévisions étendues et les caméras selon la formule. [Comparatif de l’éditeur](https://support.surfline.com/hc/en-us/articles/32996023385243-What-do-I-get-as-a-free-vs-Premium-user). Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — prévision jugée moins juste en Oregon (3★, 22-11-26, 14820941182), manque de caméras à Porto Rico (3★, 20-11-26, 14815166395), spots voisins mal ordonnés sur la carte (1★, 20-11-26, 14814629553). [Fiche et achats intégrés](https://apps.apple.com/us/app/id393782096) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=393782096/sortby=mostrecent/json). **Bascule LKDV.** Noter par type de support la phase de marée, la lèvre, le fond et la sortie. Permettre un check au sec en 15 secondes.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Fermer la suggestion si la série casse directement sur le sable à l’entrée, si sortie coupée, ou si le poste ferme. Indice descriptif=1 étoile + 1 par critère observé parmi 4 : épaule ouverte, période dans la plage personnelle documentée, direction dans le secteur du spot, marée dans la fenêtre locale. Une bathymétrie ou un fond non vérifiés donnent « fond inconnu ». Sur la côte surveillée, voir webcam, sauveteur, WTMP et DPD avant déplacement. Hors réseau utiliser observation de rive et almanach local. [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml) · [Webcams municipales de Biarritz](https://www.biarritz.fr/les-webcams).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Le risque cervical vient de l’impact sur le fond même à très faible distance du bord. Une veine de sortie peut déporter le pratiquant hors de la zone surveillée. Vérifier le secteur affecté au bodyboard : les couleurs et usages changent par pays. [RNLI, courants de retour](https://rnli.org/water-safety/know-the-risks/rip-currents). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. La main tient rail ou handplane. Déclenchement par bouton au sec, liste des séries et conditions corrigée au retour. Aucune saisie tactile dans le shorebreak.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Vagues confirmées, temps de glisse, réussites sur tentatives déclarées.** Ratio=prises/tentatives uniquement si les départs ratés sont aussi saisis. Accélération et cap de la montre génèrent des candidats, à distinguer du palmage en retour. Le tube n’est pas inférable à partir du GPS de surface. Exclure D+ et calories comme juge de qualité.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Coupe transversale schématique du pic et de la sortie selon marée. `natural=beach`, `natural=reef`, `man_made=groyne`. Un fond invisible à la caméra reste inconnu. Sites sensibles partagés au niveau du secteur.

8. **Matériel, Quiver & Usure Intelligente** — Choisir la rigidité du noyau en fonction du guide du modèle et du retour de flex en eau froide, la longueur de palme selon pointure avec chausson. Si entrée abrasive, ajouter protection adaptée. Suivre heures de flexion, fissures du rail, attache du leash et bride de palme avant chaque session.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Lèvre qui jette / Fond affleurant / Baïne latérale / Sortie libre. Faire coïncider marée, accès à pied et présence du poste. Identifier une plage de repli plus abritée et placer flatland ou sortie culturelle sur l’autre marée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → épaule et marée du moment
   - `LiveEyePreview` → caméra depuis le sable + période
   - `GearOfTheDayPill` → palmes, chausson, noyau choisi
   - `SessionPrimaryKpis` → prises · glisse · réussite
   - `SafetyRedFlagBanner` → impact sur le fond signalé
   - `CommunitySpotPulse` → lèvre, fond et sortie
   - `ShareTrophyCard` → série préférée confirmée

<a id="surf_foil_downwind"></a>

### `surf_foil_downwind` — Surf foil, SUP foil, pump foil et downwind

1. **Culture, Codes & Jargon d’Initié** — Le prone foil part à la rame, le SUP foil à la pagaie, le pump foil entretient le vol, le downwind relie des bumps portants entre deux sorties. Front wing, stab, fuselage, mât, aspect ratio AR=b²/S avec b en m et S en m². L’altitude GPS n’est pas la hauteur de vol du foil. [Duotone, downwind](https://www.duotonesports.com/en/uk/foiling-electric/disciplines/downwind-foiling).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Waterspeed. Abonnement Yearly affiché à 29,99 $ pour les analyses avancées, avec une gamme Ultra distincte. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — deux disciplines fusionnées à la synchronisation (1★, 28-09-26, 14605537159), données personnelles Garmin importées puis soumises à un achat (1★, 11-06-26, 14172524863), suppression accidentelle lors de l’export avec les doigts mouillés (3★, 22-04-26, 13987513855). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1234093389) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1234093389/sortby=mostrecent/json). **Bascule LKDV.** Distinguer vol sur houle et retombée, afficher le point d’extraction et les deux créneaux de navette même sans connexion.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Calculer Δ=angle entre route A→B et propagation dominante des bumps (direction de provenance +180°). Filtre de préférence LKDV de downwind : aligné si Δ≤30°, travers si 30<Δ≤60°, sinon mal aligné. Score=25 points chacun pour alignement, fenêtre de période personnelle, navette confirmée et sortie finale ouverte. Une profondeur inconnue au départ interdit de coter. Pour pump depuis ponton, remplacer alignement et période par accès autorisé et zone libre. Houle secondaire, vent et courants opposés donnent un drapeau distinct. [Variables Marine et résolution](https://open-meteo.com/en/docs/marine-weather-api) · [RYA, gestion des zones de foil](https://www.rya.org.uk/media/c4bd0jsh/26d_guide_to_safe_management_of_foiling_activity_v1.pdf) · [Retour d’expérience downwind](https://dwfoil.com/p/safety).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Blessure par aile/foil immergé, séparation de la planche loin du bord, ligne de navigation commerciale, sortie sous le vent impraticable. Aucun départ depuis un ponton sans accord du gestionnaire et contrôle du fond. France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Au large, garder la communication étanche accessible sur soi. La montre enregistre, les mains pilotent ou pagaient. Consigner au retour le point effectif de sortie.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Glisse la plus longue, vols confirmés, progression vers B (NM).** Détecter les transitions par lissage des accélérations et ralentissements, puis vérifier les vols courts au journal. Temps en vol=Σ segments validés. Sans capteur de hauteur dédié, masquer hauteur et battements de pompe incertains. D+ interdit.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Tracer le corridor des bumps, refuges latéraux, sortie aval et bathymétrie locale millésimée. `leisure=slipway`, `man_made=pier`, `natural=reef`. Hauteur disponible au point haut de fond dépend de la référence de marée.

8. **Matériel, Quiver & Usure Intelligente** — Test matériel : si profondeur vérifiée ≤ tirant du foil + marge locale, aller à une autre mise à l’eau. Consigner mât en cm, aile en cm², AR, stab, heures et impacts. Contrôle du jeu et couple de serrage selon le constructeur, inspection après talonnage.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Bumps alignés / Vent tombe / Algues sur le foil / Débarquement fermé. Compas associe véhicule aval et embarquement amont avant la session, vérifie le retour possible sans décoller et les sorties intermédiaires. Démonter et protéger aile et mât pour le transport.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → angle route–bumps
   - `LiveEyePreview` → bouée et caméra du débarquement
   - `GearOfTheDayPill` → mât et aile identifiés
   - `SessionPrimaryKpis` → vol max · vols · progrès vers B
   - `SafetyRedFlagBanner` → pas d’issue aval praticable
   - `CommunitySpotPulse` → mise à l’eau et algues
   - `ShareTrophyCard` → plus longue connexion de bumps

<a id="kitesurf"></a>

### `kitesurf` — Kitesurf twin-tip, vagues strapless et big air

1. **Culture, Codes & Jargon d’Initié** — Le twin-tip navigue sur les deux amures. En strapless, la planche de vague n’est pas fixée aux pieds. Fenêtre de vol, zénith, trim, border/choquer, lignes avant/arrière. La taille d’aile seule ne définit pas la plage de vent : comparer surface, modèle, masse, flotteur, niveau et rafales. [FFVoile, sécurité kite](https://competition.ffvoile.fr/media/4mviwqng/flyer_information_kite.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Windfinder. Plus affiché à 12,99 $/an ou 1,99 $/mois. Superforecast, alertes et mesures supplémentaires dépendent de l’offre et du pays. [Offres de l’éditeur](https://www.windfinder.com/apps). Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — vent jugé sous-estimé sur le littoral nord-ouest américain (3★, 21-09-26, 14577523637), sens des vagues difficile à lire (3★, 10-08-26, 14410056403), publicités jugées inappropriées (1★, 11-11-26, 14779898454). [Fiche et achats intégrés](https://apps.apple.com/us/app/id336829635) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=336829635/sortby=mostrecent/json). **Bascule LKDV.** Rapprocher mesure à terre, secteur de décollage et plage documentée de chaque aile possédée. Le moteur peut rendre une sélection vide.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Prendre moyenne ET max sur la balise en nœuds. Pour chaque aile, conserver uniquement si moyenne et rafales sont toutes deux dans l’intervalle documenté par notice pour le profil réel. Score de régularité LKDV=100×moyenne/rafale (si rafale≥moyenne>0). Exemple fictif 16/24 kn→67/100, avec 24 kn hors plage de la petite session → créneau écarté. Direction hors secteur, offshore non encadré, orage ou aire encombrée bloquent la proposition. [Balises FFVL et relevés](https://www.data.gouv.fr/datasets/reseau-de-balises-meteo-de-la-ffvl-federation-francaise-de-vol-libre) · [FFVoile, sécurité kite](https://competition.ffvoile.fr/media/4mviwqng/flyer_information_kite.pdf).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Blessures aux lignes et à la traction sous le vent du décollage. La FFVoile donne plus de deux longueurs de ligne libres sous le vent comme repère par vent soutenu. La fermeture baignade/port et la zone autorisée se vérifient sur place. [FFVoile, sécurité kite](https://competition.ffvoile.fr/media/4mviwqng/flyer_information_kite.pdf). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Téléphone hors zone des lignes, mains à la barre. Horodatage des bords au poignet puis sélection du kite et du plan d’eau au sec.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Durée de navigation, bords réussis, retour au vent en mètres.** Remontée au vent=projection du déplacement sur le vecteur vers la provenance du vent. Sans capteur adapté et étalonné, exclure hauteur de saut et temps en l’air du classement. Afficher kn plutôt que min/km.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte du secteur de décollage, couloir balisé, baigneurs, obstacles et zone sous le vent. `sport=kitesurfing`, `natural=beach`, `power=line`. Une géométrie OSM n’accorde aucune priorité ou autorisation.

8. **Matériel, Quiver & Usure Intelligente** — Tester le largueur selon la notice au sec, inspecter lignes/pigtails, déclencheur et leash de sécurité. Si une ligne est effilochée, marquer matériel indisponible. Heures, incidents de charge et état du bridage par aile. Casque et flottabilité selon activité et réglementation.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Vent irrégulier / Aire saturée / Chenal ouvert / Grains au large. Préserver une plage de mise à l’eau légale pendant toute la marée. Vérifier place pour le boardbag et plafond bagages de la compagnie retenue. Ne pas promettre un spot ridable tous les jours d’une saison.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → régularité et plage constructeur
   - `LiveEyePreview` → balise moyenne et max + drapeau
   - `GearOfTheDayPill` → kite compatible en m²
   - `SessionPrimaryKpis` → durée · bords · remontée au vent
   - `SafetyRedFlagBanner` → obstacle sous le vent ou grain
   - `CommunitySpotPulse` → chenal, place, rafales
   - `ShareTrophyCard` → bords tracés par amure

<a id="wingfoil"></a>

### `wingfoil` — Wingfoil freeride, vague et freefly

1. **Culture, Codes & Jargon d’Initié** — Wing tenue à la main, foil immergé. Période de décollage, pumping, touchette, jibe en vol, freefly wing neutralisée. Distinguer une première envolée d’un bord en vol établi. L’état du clapot conditionne le waterstart. [Club de pratiquants, départ en clapot](https://www.seabreeze.com.au/forums/Wing-Foiling/Wind-Wings/Improving-water-starts-in-heavy-chop?fromPage=2&fromTopic=210063&page=1).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Waterspeed. Abonnement Yearly affiché à 29,99 $ pour les analyses avancées, avec une gamme Ultra distincte. Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — deux disciplines fusionnées à la synchronisation (1★, 28-09-26, 14605537159), données personnelles Garmin importées puis soumises à un achat (1★, 11-06-26, 14172524863), suppression accidentelle lors de l’export avec les doigts mouillés (3★, 22-04-26, 13987513855). [Fiche et achats intégrés](https://apps.apple.com/us/app/id1234093389) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=1234093389/sortby=mostrecent/json). **Bascule LKDV.** Associer plage d’utilisation du couple aile avant/wing, profondeur de la cale et sortie à la marée de retour.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Adéquation LKDV en 4 cases de 25 : moyenne dans le carnet du combo, rafale dans la plage fabricant, secteur du spot compatible, clapot comparable à une session réussie. Profondeur insuffisante ou douteuse par rapport au mât, rive sous le vent impraticable ou fermeture → masquer note. Cas personnel illustratif : mât 75 cm et hauteur disponible 60 cm → zone inutilisable. Le seuil local de dégagement est plus grand que le seul mât. Balise rafales, marégraphe et repère visuel de cale. [RYA, gestion des zones de foil](https://www.rya.org.uk/media/c4bd0jsh/26d_guide_to_safe_management_of_foiling_activity_v1.pdf) · [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Une wing peut séparer le pratiquant de son flotteur, les deux leashes peuvent s’emmêler au foil. Choix des attaches et libération selon l’environnement et le moniteur. Ne pas proposer une cale rocheuse sur le seul critère de largeur. [RYA, leashes](https://www.rya.org.uk/water-safety/safety-equipment/wing-leashes/). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Poignées ou wishbone dans les mains, eau sur tactile. Marquer au poignet après arrêt, journal à terre.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps de vol estimé, nombre de jibes confirmés, meilleur bord (m).** Candidat jibe = changement durable d’amure autour du vent arrière. Garder les simples demi-tours à genoux séparés par confirmation manuelle. Pour le ratio de jibes en vol, diviser les réussis par les tentés observés. Exclure D+ GNSS.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Fond marin avec cale et seuil de profondeur aux deux marées. `leisure=slipway`, `natural=shoal`, `man_made=breakwater`. Afficher la date du sondage et les récifs non couverts.

8. **Matériel, Quiver & Usure Intelligente** — Enregistrer la pression nominale de la wing par modèle et la lire sur son étiquette, jamais en déduire le PSI de la seule surface. Inspecter poignées, leash et vis après choc, suivre heures d’aile, d’aileron et de mât séparément.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Clapot court / Vent établi / Cale à sec / Algues denses. Faire coïncider marée de fin de session et sortie praticable. Autoriser choix de flotteur plus porteur pour une session de reprise selon l’essai du pratiquant. Housse de foil démonté et transport réservés.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → combo dans son enveloppe
   - `LiveEyePreview` → balise et cote de cale
   - `GearOfTheDayPill` → wing + aile avant + mât
   - `SessionPrimaryKpis` → vol estimé · jibes · bord max
   - `SafetyRedFlagBanner` → mât plus long que l’eau disponible
   - `CommunitySpotPulse` → clapot, algues, accès
   - `ShareTrophyCard` → jibes confirmés

<a id="windsurf"></a>

### `windsurf` — Windsurf vague, freeride, slalom et vitesse

1. **Culture, Codes & Jargon d’Initié** — Flotteur, gréement, wishbone, pied de mât et aileron forment un ensemble. Planning, waterstart, jibe, spin-out, camber, amure, écoute. Pour une session speed, distinguer pic GNSS, moyenne sur 10 s et run de 500 m. [Guide national irlandais, §6.2](https://www.sailing.ie/Portals/0/adam/Library/8IZLXd38t0ymE8lSrjyVdw/LinkOrDocument/code-of-practice-for-the-safe-operation-of-recreational-craft-75c0ed13-84cb-40af-a689-.pdf).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Windfinder. Plus affiché à 12,99 $/an ou 1,99 $/mois. Superforecast, alertes et mesures supplémentaires dépendent de l’offre et du pays. [Offres de l’éditeur](https://www.windfinder.com/apps). Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — vent jugé sous-estimé sur le littoral nord-ouest américain (3★, 21-09-26, 14577523637), sens des vagues difficile à lire (3★, 10-08-26, 14410056403), publicités jugées inappropriées (1★, 11-11-26, 14779898454). [Fiche et achats intégrés](https://apps.apple.com/us/app/id336829635) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=336829635/sortby=mostrecent/json). **Bascule LKDV.** Retrouver immédiatement le bon réglage du gréement pour cette orientation, avec la mesure réelle de la rafale.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Indice personnalisé = fraction des relevés des 60 dernières minutes compris dans [v_min,v_max] du combo confirmé par le véliplanchiste. Score=100×n_ok/n_valides. Afficher n, rafale max et houle. Avec moins de 3 relevés, afficher « série insuffisante » ; ce seuil éditorial ne mesure pas la sécurité. Vent de terre, grain ou absence de retour possible → ne pas proposer la sortie. [Balises FFVL et relevés](https://www.data.gouv.fr/datasets/reseau-de-balises-meteo-de-la-ffvl-federation-francaise-de-vol-libre) · [Bouées NDBC, définition des mesures](https://www.ndbc.noaa.gov/faq/measdes.shtml).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Rupture du tendon du pied de mât, dérive au large sans gréement, épuisement dans le shorebreak. Un clapot faible à terre masque une aggravation au large par vent offshore. [Autorité maritime de Victoria](https://handbook.safetransport.vic.gov.au/boating-essentials/weather-hazards-and-conditions-2/offshore-winds/). France, en mer VHF 16 vers le CROSS, 196 par téléphone. Donner position, personnes et description du flotteur. Sur lac ou rivière en UE, 112. Ailleurs charger le contact local avant départ. [Alerte maritime](https://www.mer.gouv.fr/comment-alerter-les-secours-en-mer).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `WATCH_FIRST_NO_PHONE`. Compteur fixé ou montre, téléphone étanche de secours sur soi si prévu, aucune consultation lors d’une manœuvre.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps au planning validé, meilleure moyenne 10 s, meilleurs 500 m.** Moyenne d’un run=distance GNSS filtrée/temps, convertie en nœuds par ×1,94384 si m/s. Rejeter fenêtres avec trous ou saut de position, afficher la précision du récepteur. Aucun classement officiel sans protocole approprié. Exclure le pic GPS brut isolé.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Plan d’eau avec fetch par secteur, chenaux autorisés, aileron exposé aux hauts fonds. `sport=windsurfing`, `natural=beach`, `waterway=dam`. Une ligne idéale de speed ne traverse pas le chenal baignade.

8. **Matériel, Quiver & Usure Intelligente** — Retrouver courbure et diamètre de mât, rallonge et wish selon fiche de voile. Aileron trop long pour la hauteur disponible → rejeter le combo. Contrôle tendon/cardans, bouts de harnais et rallonge avant départ. Suivre ruptures/impact et heures de gréement.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Planing régulier / Dévente au bord / Clapot croisé / Ailerons pris dans les algues. Prévoir véhicule ou rack pour le mât le plus long et pas seulement le flotteur. Calculer le retour avant renverse du courant, identifier sortie de repli accessible avec gréement.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → temps dans la plage du gréement
   - `LiveEyePreview` → histogramme vent + bouée
   - `GearOfTheDayPill` → voile, flotteur, réglages mémorisés
   - `SessionPrimaryKpis` → planning · 10 s · 500 m
   - `SafetyRedFlagBanner` → tendon endommagé ou vent de terre
   - `CommunitySpotPulse` → vent en dévente et algues
   - `ShareTrophyCard` → meilleur 500 m documenté

<a id="land_sand_yachting"></a>

### `land_sand_yachting` — Char à voile, kite buggy et mountainboard

1. **Culture, Codes & Jargon d’Initié** — Le pilote roule sur l’estran ferme. Char à gréement et buggy à cerf-volant ont des emprises et règles différentes. Classe 8 FISLY pour le kite buggy. L’angle de vent apparent change avec la vitesse du char. Ne pas proposer houle et dérive nautique comme KPI. [FISLY, classes et règles de roulage](https://www.fisly.org/rules/rules.html).

2. **Apps Concurrentes & Angle de Détrônement (0 €)** — Windfinder. Plus affiché à 12,99 $/an ou 1,99 $/mois. Superforecast, alertes et mesures supplémentaires dépendent de l’offre et du pays. [Offres de l’éditeur](https://www.windfinder.com/apps). Trois irritants rapportés dans les avis US (note, date, identifiant Apple) — vent jugé sous-estimé sur le littoral nord-ouest américain (3★, 21-09-26, 14577523637), sens des vagues difficile à lire (3★, 10-08-26, 14410056403), publicités jugées inappropriées (1★, 11-11-26, 14779898454). [Fiche et achats intégrés](https://apps.apple.com/us/app/id336829635) · [Avis publics](https://itunes.apple.com/us/rss/customerreviews/page=1/id=336829635/sortby=mostrecent/json). **Bascule LKDV.** Calculer la fenêtre de roulage de la portion autorisée, avec la limite horaire municipale et le repli avant le flot.

3. **Le « Go / No-Go » Avant Départ & L’Œil sur le Spot** — Comparer intervalle d’autorisation, plage dure reconnue et marée : durée exploitable=max(0,min(fin autorisée,heure de submersion prévue)−max(début autorisé,heure de dégagement observée)). Drapeau « créneau court » si < durée de séance demandée. Présence de public dans le couloir, vent hors limites de l’école ou estran non reconnu → pas de départ proposé. Mesurer vent de plage, lire niveau de marée et caméra de fréquentation. [NOAA CO-OPS, hauteurs et courants](https://api.tidesandcurrents.noaa.gov/api/prod/) · [Webcams municipales de Biarritz](https://www.biarritz.fr/les-webcams).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** — Les chars arrivent silencieusement et un bâton, une laisse ou une bâche de sable mou coupent le roulage. Interroger règlement municipal, école, périodes de nidification et laisse de mer. Une autorisation de la veille ne vaut pas pour aujourd’hui. Sur plage en UE, appeler 112 avec point d’accès véhicule ; danger en mer : 196 en France. [FISLY, classes et règles de roulage](https://www.fisly.org/rules/rules.html).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** — `LIVE_PHONE_HUD`. Console fixée au châssis, chiffres larges, aucun geste pendant le roulage. Sur mountainboard, log au poignet puis téléphone au parking.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** — **Temps restant avant fermeture, meilleur passage sur section, nombre de tours.** Détecter un tour par franchissement de la ligne orientée, autre sens ignoré. Chrono tour fait foi uniquement sur le même circuit. Rejeter la trace du trajet routier. Exclure les « vagues prises ».

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (Overpass)** — Carte 2D de plage à marée, couloir école, terrains de jeux, zones d’oiseaux et accès secours. `natural=beach`, `surface=sand`, `barrier=gate`. Ne pas inférer sable dur d’une couleur d’orthophoto.

8. **Matériel, Quiver & Usure Intelligente** — Consigner pression par pneu et sol d’après le constructeur, rincer roulements et axes après sel, contrôler direction, casque, écoute et fixation du siège. Un casque impacté est isolé selon notice. Comptabiliser heures de roulage et immersion des moyeux.

9. **Check-in Communautaire Live & Planification Voyage** — **Quatre boutons** — Sable porteur / Bâche profonde / Piétons nombreux / Accès fermé. Contraindre chaque journée par créneau réel de marée et règlement du site. Réserver la remorque, vérifier sa longueur et la barrière d’accès au parking. Retour anticipé si le cordon sec disparaît.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)**

   - `SpotConditionBadge` → minutes d’estran utilisables
   - `LiveEyePreview` → marégraphe et caméra du secteur
   - `GearOfTheDayPill` → char ou buggy identifié
   - `SessionPrimaryKpis` → temps restant · passage · tours
   - `SafetyRedFlagBanner` → couloir occupé ou coupé
   - `CommunitySpotPulse` → état des bâches et du sable
   - `ShareTrophyCard` → tour propre et durée du roulage
