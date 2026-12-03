# Escouade 04 — Surf, Vagues, Vent & Foil Océanique (`04-ocean-surf-wind-foil.md`)

> **Couverture** : 7 activités canoniques (`surf_shortboard_longboard` [alias rétrocompatible `surf_bodyboard`], `bodyboard_bodysurf`, `surf_foil_downwind`, `kitesurf` [alias rétrocompatible `kite_wind_wing`], `wingfoil`, `windsurf`, `land_sand_yachting`).
> **Sources d'infiltration croisées** : `r/surfing`, `r/bodyboarding`, `r/foiling`, `r/wingfoil`, `r/Kiteboarding`, `r/windsurfing`, physique océanographique du flux d'énergie de houle ($P \approx 0,49 H_s^2 T_e$), post-mortem communautaire de Magicseaweed (MSW) vs Surfline, avis 1★–3★ Surfline / Dawn Patrol / Waterspeed / WOO Sports / Windguru, règles FFVoile / FFSurf / CROSS `196`.

---

### `surf_shortboard_longboard` — Surf (Shortboard, Fish, Mid-Length & Longboard)

*(Conserve l'alias rétrocompatible `surf_bodyboard` pour les sessions existantes LKDV.)*

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Shortboard performance*, *Fish / Groveler* (petites vagues molles), *Mid-length / Egg*, *Longboard `9'0+` noseriding / single fin* (vagues longues et déroulantes dès `0,5 m`), *Gun / Step-up* (gros surf).
   - **Types de spots fondamentaux** : **Beachbreak** (bancs de sable mobiles qui bougent à chaque tempête hivernale !), **Pointbreak** (pointe rocheuse/galets déroulant régulièrement en droite ou gauche), **Reefbreak** (récif/corail/roche à forme mécanique fixe).
   - **Jargon authentique** : *Glassy* (sans une ride de vent, `0–4 nds`), *Offshore* (vent de terre qui creuse et lisse la face de la vague = Graal !), *Onshore / Blown-out* (vent de mer qui écrase et brouille le plan d'eau), *Période (`s`)*, *Énergie (`kJ`)*, *Houle primaire vs houle croisée*, *Closeout* (*ça ferme d'un bloc*), *Lineup / le Pic*, *Canard (`duck dive`) vs Tortue*, *Baïne* (courant d'arrachement), *Priorité au plus proche du déferlement*, *Taxer / Drop-in* (faute grave d'étiquette !), *Quiver*.
   - **Faux-pas d'amateur à bannir absolument** : Afficher des `km/h` moyens, du `D+` ou proposer un écran à regarder **pendant** qu'on rame dans l'océan ! En surf, **90 % de la valeur numérique se joue AVANT d'entrer à l'eau (au lit à 6h30 et sur le parking face au spot)**, et **10 % en montre étanche ou carnet de session au retour à la voiture** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Révolte Communautaire (`r/surfing`)** : **Surfline** a racheté puis **tué Magicseaweed (MSW)** en 2023, déclenchant la plus grosse colère de l'histoire du surf numérique : abonnement passé à **`~110–120 €/an`**, mur payant au bout de 15 secondes de webcam ou au-delà de 3 jours de prévisions, disparition de l'interface claire MSW (**Étoiles pleines de houle vs Étoiles grisées par le vent + Énergie en `kJ`**), et **aveuglement total aux bancs de sable locaux** (Surfline annonce « *5★ Epic* » sur un beachbreak landais par `2,5 m @ 16s`, alors qu'à marée basse ça **ferme en barres infranchissables** !). Côté montre, **Dawn Patrol** est devenu payant par abonnement pour des graphes basiques.
   - **Killer Feature LKDV `0 €` (« La Résurrection de MSW en Mieux, 100 % Gratuite »)** :
     1. **Le vrai système 1 à 5★ transparent + Énergie en `kJ`** (étoiles pleines = potentiel de houle filtré par la fenêtre d'exposition du spot ; étoiles barrées/estompées = pénalité vent onshore) sur **7 à 10 jours gratuits**.
     2. **Agrégateur Webcams Live `0 €` + « Live Spot Snap » communautaire** (aucun paywall de 15 secondes).
     3. **Calibrage Bancs de Sable par les Locaux** (*« Bancs calés droite/gauche »* vs *« Ça ferme (Closeouts) »*) qui corrige l'erreur n°1 des algorithmes aveugles !
     4. **Recommandation automatique Planche du Quiver + Combi Néoprène + Wax** selon `kJ` et `T° eau` !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Physique Transparente de l'Énergie (`kJ`) & des Étoiles Surf LKDV (`1 à 5★`)** :
     - **Flux d'énergie par mètre de crête** : $P = \frac{\rho g^2}{64\pi} H_s^2 T_p \approx 0,49 \cdot H_s^2 \cdot T_p\text{ (kW/m)}$, et **Indice d'Énergie type MSW (kJ)** :
       $$E_{\text{kJ}} \approx \text{round}\bigl(2,45 \cdot H_{s,\text{eff}}^2 \cdot T_p^2\bigr) \quad \text{où } H_{s,\text{eff}} = H_{\text{swell}} \cdot \max\bigl(0, \cos(\Delta\theta_{\text{swell-spot}})\bigr)^{\gamma}$$
       *(Ex. `1,0 m @ 8s` = `~155 kJ` poussif ; `1,5 m @ 14s` aligné = **`~1 080 kJ`** puissant et creux ; `> 2 500 kJ` = solide / experts uniquement !)*
     - **Étoiles Brutes de Houle (`★_swell` de 0 à 5)** : `1★` (`80–200 kJ` longboard/mousse), `2★` (`200–400 kJ`), `3★` (`400–800 kJ`), `4★` (`800–1 500 kJ` avec $T_p \ge 11\text{ s}$), `5★` (`1 500–3 000 kJ` avec $T_p \ge 13\text{ s}$, plafonné si *saturation closeout* du beachbreak !).
     - **Modulateur Vent (`★_actives` vs `☆_gâchées`)** : Soit $\alpha = |\theta_{\text{vent}} - (\theta_{\text{plage}} + 180°)|$ :
       - Vent `< 5 nds` (*Glassy*) ou Offshore ($\alpha < 45°$, `< 18 nds`) : **`0` étoile perdue** (+ badge **Clean / Offshore**).
       - Cross-shore (`8–15 nds`) : **`-1☆` grisée**.
       - Onshore fort ($\alpha > 120°$, `> 12–18 nds`) : **`-2☆ à -4☆` grisées** (*Clapoteux / Blown-out*).
     - **Fenêtre de Marée du Spot** : Chaque spot stocke sa fenêtre optimale (`low_mid`, `mid_rising`, `high_only` + seuil max de coefficient ex. `< 90` si *backwash* contre falaise à marée haute).
   - **Sources Open-Data `0 €` exactes** : Open-Meteo Marine (`swell_wave_height`, `swell_wave_period`, `swell_wave_direction`, `secondary_swell_*`, `wind_wave_height`, `sea_surface_temperature`), bouées temps réel **CANDHIS / NOAA NDBC**, moteur harmonique local des marées (`coeff 20–120` + règle des douzièmes), **Windy Webcams v3 + cams municipales OSM `contact:webcam` + LKDV Live Spot Snap**.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Courants de baïnes (*Rip currents*)** : surtout entre mi-marée descendante et mi-montante par forts coefficients — règle vitale illustrée : **ne JAMAIS nager à contre-courant vers la plage, se laisser porter ou nager parallèlement au rivage pour sortir de la veine** !
   - ** Shorebreak brise-nuque à marée haute**, **oursins/corail coupant** sur reef à marée trop basse, **pollution bactériologique post-orage** (lessivage égouts urbains `pluie 24h > 15 mm` près d'une embouchure → alerte otite/gastro !), et **respect des locaux / spots sensibles** (mode *Spot Discret* sans nommage tapageur sur les reefs fragiles hors spots publics connus). Secours maritime : **`196` (CROSS)** / canal VHF `16` / poste MNS plage.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE`.
   - **Réalité terrain** : Le téléphone reste verrouillé dans la boîte à clé magnétique sous le van ou au sec sur la plage ! Deux modes fluides dans LKDV :
     1. **Sync Montre Automatique** (Apple Watch Ultra/Series `HKWorkoutActivityTypeSurfingSports`, Garmin Surf, Rip Curl SearchGPS, COROS) : détection automatique de chaque vague surfée par pic d'accélération + glisse `> 12 km/h` pendant `>= 4 s`.
     2. **Check-in Parking / Journal Post-Session 15 secondes (sans montre !)** : au retour à la voiture, LKDV pré-remplit automatiquement **la houle exacte, la période, les kJ, la marée, le vent et la T° d'eau de l'heure où tu étais à l'eau** — le surfeur clique juste sur sa planche du quiver et note son ressenti `1–5★` ! (Permet même d'entraîner un filtre personnalisé : *« Pour Tony à Lafitenia, le top c'est mi-marée descendante par houle WNW 1,5m @ 13s »* !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (Montre ou Bilan session)** : `Nombre de vagues prises` · `Plus longue vague (m & secondes de glisse)` · `Vitesse max sur la vague (km/h)`.
   - **Métriques expertes post-session** : Ratio temps de glisse / temps d'attente / distance ramée, historique croisé **Conditions réelles (Houle/Marée/Vent) × Planche choisie × Note session** (journal magique du surfeur qui apprend quelles conditions font marcher chaque spot secret personnel !), heure de prochaine marée haute/basse au poignet !
   - **Métriques INTERDITES** : `D+ / D-`, `min/km`, ou inciter à emporter un téléphone non étanche dans les vagues.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Orientation Azimutale Automatique** : LKDV extrait le vecteur normal de `` `natural=coastline` `` / `` `natural=beach` `` dans OSM pour calculer automatiquement quel vent est **Offshore** sur n'importe quelle plage de la planète !
   - **Tags OSM exacts** : `` `sport=surfing` ``, `` `natural=beach|reef|cape|rock` ``, `` `amenity=shower` `` (douches de plage rinçage sel !), `` `amenity=parking` `` (`maxheight=*` pour les vans avec planches sur le toit !), `` `emergency=lifeguard` ``, `` `man_made=groyne|breakwater|pier` `` (épis rocheux qui calent les bancs de sable !). Flèches vectorielles doubles sur la carte 3D : **Flèche Bleue épaisse = Direction + Période Houle** vs **Flèche Verte/Orange = Direction Vent** !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Table Déterministe T° Eau + Vent → Néoprène & Wax (`LKDV_GEAR_TAXONOMY`)** :
     - `T_eau >= 24 °C` : Boardshort / Lycra UV 50+ + **Wax Tropical (`> 24 °C`)**
     - `20–23 °C` : Shorty / Springsuit `2 mm` + **Wax Warm (`19–24 °C`)**
     - `17–20 °C` : Intégrale **`3/2 mm`** + **Wax Cool (`14–19 °C`)**
     - `12–16 °C` : Intégrale **`4/3 mm`** (+ chaussons `3 mm` sous `14 °C`) + **Wax Cold (`< 15 °C`)**
     - `8–11 °C` : **`5/4 mm` cagoule intégrée + chaussons `5 mm` + gants `3 mm`**
     - `< 8 °C` : **`6/5 mm` cagoule + moufles `5–7 mm` + chaussons `7 mm`**
   - **Quiver Planches & Usure** : Stocker ses planches avec cotes (`ex. 5'10 × 19.5 × 2.5 — 31,5 L`, configuration dérives *Thruster / Twin / Quad / Single*), alerte inspection **état de la cordelette et de l'émerillon du Leash** avant chaque grosse houle `> 1 000 kJ` (un leash de 3 ans qui casse à 400 m du bord en hiver est un danger vital !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap depuis le parking** : *Glassy / Propre* · *Clapoteux / Venté* · *Bancs calés (Droites/Gauches)* vs *Ça ferme (Closeouts)* · *Foule au pic (Calme / Blindé)*.
   - **Règles Compas Surf Trip** : Rythme basé autour d'un camp côtier rayonnant sur des spots orientés différemment (ex. presqu'île de Peniche, Bukit Bali, Algarve, Finistère : si c'est onshore au Nord, c'est **offshore à 15 min de route au Sud** !), alerte **frais compagnie aérienne Boardbag hors-gabarit (`> 200 cm` pour longboard !)** et saisonnalité mondiale des houles.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `★★★★☆ (4/5 Clean) · 1,6m @ 13s WNW (790 kJ) · Vent E 7 nds Offshore`
    - `LiveEyePreview` : `Webcam Live du Spot + Courbe Marée (Mi-montante coeff 74) + Bouée`
    - `GearOfTheDayPill` : `Eau 14,5°C → Combi 4/3 mm + Wax Cold · Quiver : Shortboard 31L`
    - `SessionPrimaryKpis` : `Mode Montre / Post-Session : Vagues prises · Plus longue (m) · Vmax`
    - `SafetyRedFlagBanner` : `Forts courants de baïne à mi-marée (coeff 74) · Vérifier leash`
    - `CommunitySpotPulse` : `Live 08h15 : Glassy · Bancs calés · ~12 personnes à l'eau`
    - `ShareTrophyCard` : `Session 1h45 · 14 vagues (Max 165 m / 29 km/h) · 4★ Offshore`

---

### `bodyboard_bodysurf` — Bodyboard (Prone / Drop-Knee) & Bodysurf

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : Bodyboard *Prone* (allongé), *Drop-Knee (DK)*, **Bodysurf** (handplane + palmes courtes, corps pur dans le tube).
   - **Différence cruciale avec le Surf (que toutes les apps ratent !)** : Un beachbreak tubulaire brutal qui casse dans `80 cm` d'eau au bord (*Shorebreak* type La Gravière, Supertubos, The Wedge, Sandy Beach) ou une **dalle rocheuse peu profonde (*Slab* type El Frontón, Shark Island, Teahupo'o)** est noté « dangereux / trop creux / fermant » pour un longboarder… alors que c'est **5★ Paradis Mondial pour un bodyboarder** grâce à l'absence de dérives et au décollage instantané dans la lèvre !
   - **Jargon authentique** : *Slab*, *shorebreak / bowl / wedge* (onde réfléchie contre une digue ou falaise qui double la hauteur en triangle creux !), *tube / barrel*, *ARS / El Rollo / Backflip*, *noyau planche PP (Polypropylène eau chaude rigide) vs NRG+ / PE (Polyéthylène eau froide souple !)*, *palmes asymétriques + leash de palmes (fin tethers)*, *leash biceps torsadé*.
   - **Faux-pas d'amateur à bannir** : Donner exactement la même note d'étoiles qu'à un longboard sur une vague molle et plate (ennuyeuse en bodyboard !) ou oublier l'impact de la **température de l'eau sur la rigidité du noyau PP/PE** de la planche !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustration unanime (`r/bodyboarding`)** : Surfline note tous les spots avec des lunettes de surfeur debout classique — aucun filtre ni algorithme ne valorise la **cambrure / creux de déferlement (nombre d'Iribarren $\xi_0$)** recherchée par les bodyboarders et bodysurfeurs !
   - **Killer Feature LKDV `0 €`** : **Indice de Creux / Tube (Paramètre d'Iribarren $\xi_0 = \frac{\tan \beta}{\sqrt{H_0 / L_0}}$)** distinguant vague *Spilling* (molle : top longboard, bof bodyboard) vs **Plunging / Tubulaire (`0,5 < \xi_0 < 3,3` : 5★ Bodyboard/Bodysurf !)** vs *Surging* !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Score Bodyboard (`1 à 5★`)** : Valorise fortement les périodes longues ($T_p \ge 12\text{ s}$), le vent offshore qui ouvre le tube, les **pics triangulaires (croisement houle primaire + secondaire ou réflexion de jetée)** et la hauteur de marée exacte qui fait marcher la dalle (*slab*) ou le *shorebreak*.

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Traumatisme cervical par plaquage tête la première sur le banc de sable (*Scorpion / Sandbar slam*)** en shorebreak à marée haute (toujours tendre un bras devant la tête en cas de *wipeout* dans peu d'eau !).
   - **Perte d'une palme au large dans les courants** : sans palmes, un bodyboarder perd `80 %` de sa propulsion pour sortir d'une baïne → **attache-palmes (*fin savers*) obligatoires** ! Crampes aux mollets/voûte plantaire en eau froide. Secours : `196` CROSS.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype OBLIGATOIRE** : `WATCH_FIRST_NO_PHONE` (montre portée sous le manchon de la combinaison pour ne pas être arrachée par la lèvre d'un shorebreak lourd, ou journal post-session parking).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vagues / Tubes pris` · `Énergie & Période de houle (kJ / s)` · `Durée dans l'eau & T° eau`.
   - **Métriques expertes post-session** : Croisement *Hauteur de marée au cm près × Qualité du tube* sur le spot (un slab de récif s'allume parfois sur un créneau de **90 minutes** seulement autour de la basse mer !).
   - **Métriques INTERDITES** : Distance parcourue à la rame comme objectif en soi (on reste assis au pic du slab !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `natural=reef|rock|beach` ``, `` `man_made=jetty|breakwater|groyne` `` (détecteur de *wedges* de jetée !), `` `sport=surfing|swimming` ``, `` `emergency=lifeguard` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Règle Thermique Noyau Planche (`LKDV_GEAR_TAXONOMY`)** :
     - Eau `< 16 °C` : **Noyau PE ou NRG+ basse densité** (garde son *flex* et son *recoil* en eau froide ; un PP haute densité devient une porte en bois incontrôlable à `11 °C` !) + chaussettes néoprène `2–3 mm` anti-ulcérations malléoles dans les palmes.
     - Eau `> 20 °C` : **Noyau PP haute densité `1.9 pcf` + Stringer carbone** (sinon un PE plie en deux *crease* au premier gros atterrissage !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Creux / Ça tube !* · *Mou (pas de lèvre)* · *Shorebreak brutal au bord* · *Méduses / Physalies*.
   - **Règles Compas** : Bagage avion beaucoup plus facile qu'un surf (`boardbag ~110 cm` passe souvent comme bagage standard ou sport compact sans surcoût hors-gabarit `300 cm` !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `★★★★★ (5/5 Creux & Tubulaire) · 1,8m @ 14s · Offshore 10 nds · Wedge actif`
    - `LiveEyePreview` : `Webcam Shorebreak + Fenêtre Marée Slab (10h30–12h15) + Iribarren`
    - `GearOfTheDayPill` : `Eau 13°C → Planche NRG+ + Combi 4/3 + Chaussons palmes + Attaches`
    - `SessionPrimaryKpis` : `Mode Sans Téléphone : Vagues/Tubes · Énergie 980 kJ · Marée`
    - `SafetyRedFlagBanner` : `Impact sable violent dans <80cm d'eau · Attache-palmes obligatoires`
    - `CommunitySpotPulse` : `Barrels propres sur le banc nord · Courant fort vers la digue`
    - `ShareTrophyCard` : `Session Bodyboard · 1h30 · 11 vagues (4 tubes) · 1,8m @ 14s Offshore`

---

### `surf_foil_downwind` — Surf Foil, SUP Foil, Pump Foil & Downwind

1. **Culture, Codes & Jargon d'Initié** :
   - **Révolution hydrodynamique (`r/foiling`)** : Une aile immergée en carbone au bout d'un mât (`70–90 cm`) permet de voler `50 cm` au-dessus de l'eau **sans aucun frottement de carène** sur des houles **non déferlantes** de `30 cm` où personne ne peut surfer, de remonter au pic en *pompant* avec les jambes pour connecter **4 vagues d'affilée**, de décoller en courant depuis un ponton sur un lac plat (**Dockstart / Pump foil**), ou de descendre `25 km` au large poussé par la houle du vent (**Downwind SUP / Prone Foil**) !
   - **Jargon authentique** : *Front wing (`cm²` + *Aspect Ratio AR `7 à 13+`* : *High Aspect HA* = glisse infinie)*, *Stabilisateur (`stab`) + Shims (cales d'angle `0,5°`)*, *Mât (`75 / 85 cm` carbone haut module)*, *Dockstart / Deadstart*, *Connecting bumps* (relier les trains de houle au large), *Breach / Ventilation* (sortir le bout d'aile hors de l'eau → décrochage instantané !).
   - **Faux-pas d'amateur à bannir absolument** : Envoyer un foiler au milieu d'un pic bondé de surfeurs classiques (**INTERDICTION ÉTHIQUE ET LÉGALE ABSOLUE** : un foil en carbone lancé à `30 km/h` est une lame tranchante mortelle pour les baigneurs et surfeurs autour ! Le foil cherche les **reformes molles, les chenaux vides et les bancs du large** !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Vide concurrentiel énorme** : Surfline dégrade la note d'un spot à `1★` quand la vague ne casse pas ou qu'il y a `22 nds` de vent le long de la côte — alors que pour un **Downwind Foiler**, `22–28 nds` side-shore générant des *bumps* de `1 m @ 6s` sur `15 km` est une journée **5★ légendaire** !
   - **Killer Feature LKDV `0 €`** :
     1. **Mode Météo « Bumps Downwind & Vagues Molles Hors Foule »** (inverse les critères du surf classique !).
     2. **Planificateur de Run Downwind Point A → Point B** calculant l'alignement exact `Axe Côte/Lac × Direction Vent & Houle de vent` + logistique retour bus/covoiturage club !
     3. **Carte mondiale des Pontons de Dockstart** (`man_made=pier` + profondeur d'eau `>= 1,20 m` !).

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **3 formules distinctes selon la sous-pratique** :
     - *Pump Foil / Dockstart* : Vent `< 8 nds`, plan d'eau lisse, ponton `20–40 cm` au-dessus de l'eau et **profondeur `> longueur mât + 40 cm` (`>= 1,25 m`)** !
     - *Surf Foil* : Houle `0,4 à 1,2 m @ 8–12s` molle ne fermant pas, marée donnant **`>= 1,30 m` de fond sur le récif/banc**.
     - *SUP Downwind* : Vent `18 à 35 nds` établi depuis `>= 2h` sur un *fetch* dégagé `>= 10 km`, aligné à `< 25°` de la trajectoire `Départ A → Arrivée B` !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Lacération artérielle par le bord de fuite rasoir du foil** : **Casque nautique (norme EN 1385) + Gilet d'impact anti-coupure** obligatoires (et ponçage léger du bord de fuite siffleur/coupant au grain 400).
   - **Casse matérielle ou épuisement à `3 km` au large en Downwind** (on ne peut **pas** remonter face à `25 nds` de vent à la rame sur une petite planche étroite !) : **téléphone étanche en pochette sur le gilet avec Live Tracking LKDV actif + fusée/VHF/binôme obligatoires en Downwind**, et ne jamais partir par vent *offshore* qui pousse vers la haute mer ! Secours : `196` CROSS.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype hybride** : `WATCH_FIRST_NO_PHONE` en Surf/Pump Foil près du bord, ET **`POCKET_VOICE_LOCKSCREEN` en pochette étanche poitrine obligatoire en Downwind au large** (pour la balise de sécurité Live Tracking suivie par les copains restés à terre + cap vocal vers la plage de sortie !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Temps continu sur le foil sans toucher l'eau (min:sec)` · `Distance du plus long vol / Nombre de vagues connectées` · `Vitesse moy & max (km/h / nds)`.
   - **Métriques expertes post-session** : En Pump Foil, **record de durée/distance en pompage pur** (`1 min` = solide, `5+ min` = expert) et cadence de pompage (~`1,8–2,2 Hz`). En Downwind, `km` de vol continu sans *touchdown*.
   - **Métriques INTERDITES** : Compter chaque vague pompée comme un trajet terrestre ou ignorer la dérive marine.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `man_made=pier` `` (`floating=yes|no` pour le Dockstart !), `` `seamark:type=rock|wreck|weed|kelp` `` (récifs et herbiers qui stoppent net le mât de `85 cm` et catapultent le rider vers l'avant !), `` `natural=shoal|reef` ``, lignes de bus côtières `transitousClient.ts` pour remonter au point A après un Downwind !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Quiver Modulaire Foil (`LKDV_GEAR_TAXONOMY`)** : Un foil n'est pas un objet unique, c'est un assemblage `Mât + Fuselage + Front Wing (ex. HA 1050 cm² AR 10) + Stab (180 cm²)` ! Rappel d'entretien critique : **graisse marine au téflon / Tef-Gel sur toutes les vis inox M6/M8 dans le carbone/alu** toutes les `5 sessions` en mer (sinon soudure par corrosion galvanique indémontable en 2 semaines !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Ponton libre & bonne hauteur d'eau* · *Zéro algues / sargasses* · *Bumps bien formés pour Downwind* · *Trop peu de fond à marée basse (touchette mât)*.
   - **Règles Compas** : Repérer les grands axes mythiques de Downwind (ex. Maui Maliko Run, Hood River, Crozon, Leucate, Lac Léman par bise, Almanarre) avec navette retour intégrée.

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Downwind Aligné · Vent NW 24 nds · Houle vent 1,1m @ 6s dans l'axe`
    - `LiveEyePreview` : `Couloir Downwind 14 km (A→B) + Bus retour ligne 12 + Fond >1,5m`
    - `GearOfTheDayPill` : `Front Wing HA 950 cm² + Mât 85cm · Casque + Impact Vest + Live Beacon`
    - `SessionPrimaryKpis` : `Temps en vol continu · Vitesse (nds / km/h) · Cap plage de sortie`
    - `SafetyRedFlagBanner` : `Distance stricte >50m des surfeurs/baigneurs · Graissage vis Tef-Gel`
    - `CommunitySpotPulse` : `Eau propre sans algues · Bumps connectables dès 300m du bord`
    - `ShareTrophyCard` : `Downwind 14,2 km en 36 min · Plus long vol continu : 28m40s (11,8 km)`

---

### `kitesurf` — Kitesurf (Twin-Tip, Strapless Wave & Big Air)

*(Conserve l'alias rétrocompatible `kite_wind_wing`.)*

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Freeride / Big Air Twin-Tip* (`sauts 8 à 25+ m`, *kiteloops*), *Wave Strapless* (planche de surf sans straps tractée dans les vagues), *Freestyle déhooké*, *Kitefoil* (vent ultra-léger dès `7–8 nds`).
   - **Jargon authentique** : *Fenêtre de vent (`midi / zénith`, `bord de fenêtre 9h–3h`, `pleine fenêtre / power zone`)*, *Side-onshore* (vent de biais vers la plage = **direction reine de sécurité** !), *Largueur rapide (`Quick Release QR` norme ISO 21853)*, * border / choquer*, *remonter au vent (`cap`)*, *trimmer*, *aile `3 lattes` vs `5 lattes Big Air`*, *hauteur de saut WOO / Surfr & Hangtime (s)* + *G-force à l'amerissage*.
   - **Faux-pas d'amateur à bannir absolument** : **Valider en vert un spot par vent pur OFFSHORE (vent de terre) !** Contrairement au surf où l'offshore est le paradis, en **kitesurf un vent offshore rafaleux sans bateau de sécurité est un PIÈGE MORTEL** (dévente au bord + dérive vers le large en cas de casse de ligne) !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Windguru Pro / Windy Premium / iKitesurf** (abonnements multiples pour avoir les modèles fins AROME `1,3 km` et les anémomètres temps réel), **WOO Sports** (capteur matériel coûteux `~250 €` + plaintes d'étanchéité/pins corrodés et abonnements analytiques Pro), **Surfr.** (paywall fonctionnalités Pro).
   - **Killer Feature LKDV `0 €`** : **Matrice Sécurité Orientation du Vent sur la Plage (`Side-On 5★` vs `Offshore ALERTE ROUGE 0★`)** + **AROME `1,3 km` gratuit + Balises Vent Live `FFVL / Pioupiou / METAR` (moyen vs rafales)** + **Calculateur exact de Taille d'Aile (`m²`) selon poids du rider & écart de rafales** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Taille d'Aile Twin-Tip & Sécurité Rafales** :
     $$\text{Surface Aile (m}^2\text{)} \approx \text{clamp}_{[5, 15]}\left(\frac{M_{\text{rider (kg)}} \times 2,35}{V_{\text{vent\_ref (nds)}}}\right) \quad \text{avec } V_{\text{vent\_ref}} = 0,65 V_{\text{moy}} + 0,35 V_{\text{rafale}}$$
     *(Ex. Rider `75 kg` par `18 nds` établis / rafales `22` → `~9 m²` ; par `13 nds` → `12 m²` ; par `28–35 nds` Big Air → `7 m²` !)*
   - **Filtre d'Écart de Rafale (*Gustiness*)** : Si $V_{\text{rafale}} - V_{\text{moy}} > 12\text{ nds}$ ou ratio $V_{\text{rafale}} / V_{\text{moy}} > 1,6$ (vent de terre turbulent ou grain d'orage `cape > 500` !) → **Alerte Rouge « Vent pourri / Front de rafale dangereux (Kitemare risk) »** !
   - **Vérification Marée Haute** : Sur de nombreux spots (ex. Wissant, Côte d'Opale, Bretagne), à marée haute de fort coeff, **il ne reste plus `25 m` de sable devant la digue/enrochement pour décoller une aile aux lignes de `22–24 m`** → alerte automatique de plage engloutie !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Grain d'orage (*Squall*) faisant passer le vent de `15` à `45 nds` en 90 secondes** alors que le rider a une `12 m²` en l'air = arrachement fatal sur la plage au décollage/atterrissage (90 % des accidents graves de kite ont lieu **à terre** dans les 30 premiers mètres sous le vent d'un obstacle dur !).
   - **Zones de baignade estivales (bande des 300 m balisée bouées jaunes)** : départ obligatoire uniquement par les **chenaux réservés kite** + **obligation légale française (Division 240)** d'inscrire **Nom + Téléphone sur l'aile** (pour éviter de déclencher un hélicoptère Dragon du CROSS `196` à `5 000 €/h` pour une aile perdue alors que le rider est rentré à la nage !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype hybride** : `WATCH_FIRST_NO_PHONE` (montre poignet pour vitesse en nœuds) OU **Mode Accéléromètre Saut « Surfr-like »** avec téléphone verrouillé dans une pochette étanche plaquée au centre de la poitrine sous la combinaison ou sur la planche (`100 Hz` IMU Web/Capacitor `DeviceMotion` calculant hauteur de saut par double intégration + durée d'apesanteur $h \approx \frac{1}{8} g t_{\text{air}}^2$ corrigée de la portance planeur de l'aile !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse en Nœuds (Vmax 2s & 5×10s)` · `Plus haut saut (m) & Hangtime (s)` · `Nombre de bords & Cap remonté au vent (°)`.
   - **Métriques expertes post-session** : Angle de remontée au vent (*Upwind VMG*), nombre de sauts `> 5 m / > 10 m`, ratio transitions réussies (*jibes / tacks*), distance totale glissée.
   - **Métriques INTERDITES** : `min/km` ou `D+` barométrique cumulé sur les vagues.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `sport=kitesurfing` ``, `` `seamark:type=recommended_track|restricted_area|swimming_zone` `` (chenaux des 300 m !), `` `power=line` `` près de la plage (lignes électriques = mort instantanée au décollage !), `` `man_made=groyne|seawall` ``, `` `natural=sand|mud` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Quiver Ailes & Barre (`LKDV_GEAR_TAXONOMY`)** : Enregistrement du quiver complet (ex. `7 m² + 9 m² + 12 m²`), contrôle d'usure des **lignes Dyneema de la barre (`stretching` asymétrique & effilochage des *pigtails* toutes les `80–100h`)**, test du **largueur QR** rincé du sable avant décollage (`epiControlMandatory: true`), coupe-ligne intégré au harnais, étiquette identité Division 240 sur chaque aile.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Ça plane en 9m² ! (indiquer la taille qui marche maintenant !)* · *Vent rafaleux / Irrégulier* · *Plage trop courte (marée haute)* · *Besoin d'un assistant décollage/posage*.
   - **Règles Compas Kite Trip** : Cibler les grandes saisons d'alizés thermiques réguliers (Dakhla, Brésil Nordeste sept–déc, Tarifa, Leucate, Cap-Vert, Sicile Stagnone lagune plate pied partout).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Side-Onshore Sécurisé · 19 nds (Rafales 23) · Plage large (BM+2h)`
    - `LiveEyePreview` : `Balise Vent Temps Réel (5 min) + Webcam Spot + Radar Grains`
    - `GearOfTheDayPill` : `Rider 76 kg → Aile 9 m² + Twin-Tip 138 · Combi 4/3 mm · Coupe-ligne`
    - `SessionPrimaryKpis` : `Vmax (26,4 nds) · Top Saut (9,8 m / 4,1s) · Distance (38 km)`
    - `SafetyRedFlagBanner` : `Zéro grain orageux · Chenal obligatoire (Juil-Août) · ID sur l'aile`
    - `CommunitySpotPulse` : `En 9m² bien toilé (14h10) · Clapot 60cm · Monde pour poser l'aile`
    - `ShareTrophyCard` : `Session Kite 2h10 · 18 sauts (Max 10,4 m) · Vmax 27,8 nds en 9m²`

---

### `wingfoil` — Wingfoil (Freeride, Wave/Freefly & Race)

1. **Culture, Codes & Jargon d'Initié** :
   - **Pourquoi le Wingfoil DOIT être séparé du Kitesurf** : Pas de lignes de `24 m` (on décolle depuis une cale rocheuse de `3 m` de large ou un bateau là où un kite est impossible !), **plage de vent d'une wing beaucoup plus étroite qu'une aile de kite** (pas de *trim/depower* de lignes hautes), mais **tirant d'eau critique de `75 à 95 cm` sous la planche** qui interdit les bancs peu profonds et les algues !
   - **Jargon authentique** : *Sinker board* (`litrage < poids du rider`, ex. `55 L` pour `75 kg` = départ à genoux immergé technique !) vs *flotteur positif (`poids + 15 à +40 L`)*, *pumping bras + jambes*, *Freefly / Flagging out* (tenir la wing par la poignée neutre avant *front handle* comme un drapeau mort pendant qu'on surfe la houle sur le foil !), *jibe / virement tack / 360*, *boom rigide vs poignées*, *harnais bout léger*.
   - **Faux-pas d'amateur à bannir** : Utiliser le calculateur de surface de kite pour une wing (à `18 nds`, un rider de `75 kg` met `9 m²` en kite mais **`4,5 à 5,0 m²` en wingfoil** !) ou envoyer un wingfoiler dans `50 cm` d'eau pleine de zostères/sargasses !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations (`r/wingfoil`)** : **Waterspeed** demande un abonnement Pro pour les statistiques VMG/jibes complètes et souffre de pointes de vitesse GPS fausses quand la montre plonge sous l'eau ; aucune app météo n'intègre simultanément **Vent + Profondeur marée pour le mât + Alerte algues/sargasses** !
   - **Killer Feature LKDV `0 €`** : **Calculateur Couplé « Surface Wing (`m²`) × Front Wing Foil (`cm²`) »** + **Vérificateur de Tirant d'Eau Marée (`Profondeur > Mât + 30 cm`)** + **Filtre Doppler Vmax `2s` & `5×10s` certifié sans pic fantôme** + taux de réussite des *Jibes & Tacks* sur foil !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Matrice Wingfoil (Rider `70–85 kg` intermédiaire)** :
     - `8–12 nds` (Lightwind) : Wing **`6,0–7,0 m²`** + Grande Front Wing **`1 350–1 800 cm²`** + planche glissante longue (*Downwind shape*).
     - `12–20 nds` (Sweet spot royal `5★`) : Wing **`4,5–5,5 m²`** + Front Wing **`950–1 250 cm²`**.
     - `20–27 nds` : Wing **`3,5–4,5 m²`** + Front Wing **`750–950 cm²`**.
     - `28–38+ nds` (Bastons) : Wing **`2,5–3,5 m²`** + Petite Front Wing **`550–750 cm²`**.
     *(Ajustement automatique : `±0,5 m²` par tranche de `12 kg` de poids rider ; `+0,8 m²` si débutant).*

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Double leash vital (Leash Planche ceinture/cheville + Leash Wing poignet)** : lâcher sa planche par `20 nds` sans leash, c'est la voir dériver sous le vent **plus vite qu'on ne nage** ! Mais un leash cheville droit s'emmêle dans le foil → **leash ceinture spiralé (waist coiled leash)** fortement recommandé pour éloigner la planche et le foil de la tête lors des chutes !
   - **Perforation de la spi de wing par le foil** au retournement dans les vagues → casque + impact vest obligatoires, et **Division 240 (identité sur flotteur/wing)**. Secours : `196` CROSS.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `WATCH_FIRST_NO_PHONE` (montre poignet lisible sur le *boom* de la wing !) ou téléphone en pochette étanche sous le gilet d'impact pour la balise Live Tracking sur les bords au large.

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (Nœuds : Vmax 2s & Moy 5×10s)` · `% de Jibes réussis sur le foil ("Foiling Jibe %")` · `Distance & Temps en vol`.
   - **Algorithme expert LKDV (« Foiling Jibe Detector »)** : Détecte chaque changement d'amure ($\Delta\text{cap} \approx 90°\text{–}130°$) et vérifie si la vitesse minimale pendant la courbe est restée **`> 8,5 nds`** (= jibe bouclé en vol sans toucher l'eau !) vs chute `< 3 nds` (= tombé dans l'eau) — la métrique n°1 qui obsède tous les wingfoilers en progression !
   - **Métriques INTERDITES** : Vmax brute sur 1 point GPS bruité (affiche `48 nds` irréalistes après une chute sous l'eau ! Filtrer par cohérence Doppler/accélération `< 0,6 G` horizontal).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `leisure=slipway` `` (cales de mise à l'eau sans rouleaux de bord !), `` `seamark:type=rock|weed|depth_contour` ``, `` `natural=shoal|sand` ``, lacs intérieurs autorisés à la glisse (le wingfoil explose sur les lacs alpins et gravières où le kite était interdit faute de plage !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Gestion pression PSI de la Wing & Visserie (`LKDV_GEAR_TAXONOMY`)** : Chaque taille de wing a sa pression précise (ex. `8,0 PSI` sur une `5 m²`, `9,5 PSI` sur une `3,5 m²` : sous-gonflée elle *flappe* et tire dans les bras !), graissage Tef-Gel visserie foil, rinçage valve haute pression.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Ça vole dès 5.0 m² !* · *Bancs d'algues / Sargasses (piège foil !)* · *Fond OK à la cale* · * Houle propre pour Freefly*.
   - **Règles Compas** : Fonctionne aussi bien sur les **lacs thermiques alpins** (Garde, Côme, Monteynard, Silvaplana, Serre-Ponçon) qu'en océan !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Vol garanti · 16 nds (Rafales 20) · Fond >1,8m · Zéro algues`
    - `LiveEyePreview` : `Balise Vent Live + Hauteur d'eau à la cale + Webcam plan d'eau`
    - `GearOfTheDayPill` : `Wing 5,0 m² (8 PSI) + Foil 1100 cm² · Casque + Leash ceinture`
    - `SessionPrimaryKpis` : `Vitesse (18,4 nds) · Foiling Jibes (14/18 · 78%) · Distance (31 km)`
    - `SafetyRedFlagBanner` : `Haut-fond rocheux à 150m Ouest de la cale à marée basse (<70cm)`
    - `CommunitySpotPulse` : `En 5m² parfait · Plan d'eau sans algues · Cale dégagée`
    - `ShareTrophyCard` : `Session Wingfoil · 31,4 km · Vmax 2s 23,6 nds · 82% Jibes volés`

---

### `windsurf` — Planche à Voile / Windsurf (Wave, Freeride, Slalom & Windfoil)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Wave* (`3,4 à 5,3 m²`, flotteur `70–95 L`, *bottom turn / aerial / forward loop*), *Freeride / Freerace* (`5,8 à 7,8 m²`, `105–135 L`), *Slalom / Speed* (voiles à *cambers* `5,5 à 8,6 m²`, run des `500 m` à `35–50+ nds` au canal de La Palme / Lüderitz !), *IQFoil / Windfoil*.
   - **Jargon authentique** : *Départ au planing*, *Waterstart* (indispensable sur flotteur *sinker* dont le volume en litres `L < Poids du rider + 15` !) vs *Tire-veille (`uphaul`)*, *pied de mât (diabolo caoutchouc)*, *wishbone (`boom`)*, *étarquer à l'amure (`downhaul` jusqu'au *loose leech* de la chute !) et à l'écoute (`outhaul`)*, *straps & bouts de harnais*, *spin-out* (décrochage d'aileron par cavitation), *Alpha 500* (vitesse moyenne sur un jibe complet aller-retour de `500 m` restant dans un couloir de `50 m` !).
   - **Faux-pas d'amateur à bannir** : Ignorer la métrique reine mondiale du windsurf GPS (**le `5×10s` + le `500 m` + l'`Alpha 500` du standard GPS-Speedsurfing.com**) ou conseiller un flotteur de `85 L` à quelqu'un qui ne maîtrise pas le *waterstart* !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **GPS-Speedsurfing / Waterspeed** (outils fragmentés entre prévision Windguru le matin, fichier `.SBN/.GPX` exporté le soir sur PC pour calculer son *Alpha Racing* et ses `5×10s` !).
   - **Killer Feature LKDV `0 €`** : **Moteur GPS-Speedsurfing Natif Intégré** calculant instantanément en fin de session les **5 meilleurs `10 secondes`, le `Vmax 2s`, le `500 m`, le `Mille Nautique (1 852 m)`, l'`Heure` et l'`Alpha 500` (qualité de relance au jibe !)** sans aucun export PC manuel !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Surface de Voile (`m²`) & Flotteur** :
     $$\text{Voile (m}^2\text{)} \approx \frac{M_{\text{rider (kg)}} \times 1,45}{V_{\text{vent (nds)}}} \quad (\text{Freeride : ex. } 75\text{ kg à } 20\text{ nds} \rightarrow 5,4\text{ m}^2\text{ ; Wave : } -0,5\text{ m}^2\text{ ; Slalom cambers : } +0,8\text{ m}^2)$$
     Avec alerte **Aileron Anti-Algues incliné `45°`** si le spot lagunaire (ex. Leucate, Gruissan, Étang de Thau) signale des herbiers qui provoquent des catapultes par l'avant à `30 nds` !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Rupture du diabolo en caoutchouc du pied de mât au large** (sépare le gréement du flotteur → sangle de sécurité autour du diabolo + **bout de secours `2 m` de Dyneema dans la pochette du harnais** obligatoire !).
   - **Catapulte pieds coincés dans les footstraps** (fracture de Lisfranc du pied si les straps sont réglés trop larges : seul le cou-de-pied doit entrer, jamais jusqu'à la cheville !), vent de terre type Tramontane/Mistral poussant vers la Sardaigne si casse matérielle. Secours : `196` CROSS + identité Division 240 sur voile/planche.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `WATCH_FIRST_NO_PHONE` (montre GPS haute précision Multi-GNSS Dual-Band au poignet ou boîtier GPS dans brassard haut du bras hors de l'eau pour un signal Doppler pur en slalom !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Moyenne 5×10s (Nœuds)` · `Vmax 2s & Meilleur 500 m (Nœuds)` · `Alpha 500 (Nœuds — vitesse dans le jibe)`.
   - **Formule exacte `Alpha 500`** : Plus grande vitesse moyenne sur une trajectoire continue d'au moins `250 m` avant le jibe + `250 m` après (`total <= 500 m`), dont la distance euclidienne entre le point d'entrée et le point de sortie est **`<= 50 m`** !
   - **Métriques INTERDITES** : `min/km` ou vitesse moyenne incluant les `20 minutes` passées à gréer sa voile sur le parking !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `sport=windsurfing` ``, `` `leisure=slipway` ``, zones d'herbe pour gréer sans sable dans les fourreaux de mât (`` `landuse=grass` `` jouxtant `` `amenity=parking` `` !), `` `seamark:type=weed|rock` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Matrice Mât / Voile (`LKDV_GEAR_TAXONOMY`)** : Courbure de mât (`Constant Curve` vs `Flex Top` vs `Hard Top` SDM/RDM) + notes personnelles de **réglage rallonge de pied de mât (`ex. +24 cm`) et wishbone (`ex. 178 cm`)** par voile (le pense-bête que tous les véliplanchistes écrivent au marqueur sur leur housse de voile !), et remplacement préventif du **diabolo pied de mât tous les `2 ans`** !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Planing plein pot en 5.3 m²* · *Algues (mettre aileron anti-algues !)* · *Plan d'eau flat (spot de speed)* · *Shorebreak casse-mât au bord*.
   - **Règles Compas** : Accès parking au bord de l'eau **indispensable** (on ne porte pas `3 flotteurs + 5 voiles + 3 mâts` sur `800 m` de sentier dunaire ! Vérifier distance `parking → eau < 100 m` et absence de portique `maxheight < 2,10 m` pour vans/remorques !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Tramontane établie 25-32 nds · Plan d'eau glissant · Parking à 30m`
    - `LiveEyePreview` : `Relevé Anémo Spot (5 min) + Webcam + Hauteur Portique Parking (2,20m)`
    - `GearOfTheDayPill` : `Voile 4,7 m² (Rallonge +18 / Wish 164) + Flotteur 86L + Bout secours`
    - `SessionPrimaryKpis` : `5×10s (29,4 nds) · Vmax 2s (31,8 nds) · Alpha 500 (21,2 nds)`
    - `SafetyRedFlagBanner` : `Vent Offshore fort (Tramontane) : ne pas naviguer seul · Check diabolo`
    - `CommunitySpotPulse` : `4.7 bien plein · Quelques algues au fond · Zone gréage herbe libre`
    - `ShareTrophyCard` : `Session Windsurf · 5×10s : 29,4 nds · Alpha 500 : 21,2 nds · 44 km`

---

### `land_sand_yachting` — Char à Voile, Landkite & Mountainboard

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Char à voile (*Sand yachting / Blokart / Classe 3–5–Standart–Promo*, FFCV)** où l'on roule à **2 à 3 fois la vitesse du vent réel** (`50 à 90+ km/h` !), **Char à cerf-volant (*Kite buggy*)**, **Landkite / Mountainboard**.
   - **Jargon authentique** : *L'estran* (zone découverte entre marée haute et marée basse), *bâche* (flaque d'eau peu profonde sur la plage qui éclabousse et aveugle à `60 km/h` !), *sable dur porteur vs sable mou sec en haut de plage* (plantage des roues avant !), *vent apparent (toujours quasi de face dès qu'on accélère !)*, *priorité tribord amure & dépassement sous le vent*, *zone de roulage balisée*.
   - **Faux-pas d'amateur à bannir** : Regarder uniquement le vent sans vérifier **l'heure de Basse Mer ET la largeur réelle de l'estran découvert selon le coefficient** ! Par marée haute de coeff `95`, la plage de char à voile est **100 % sous l'eau** !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Vide complet d'app dédiée** : Les pilotes FFCV croisent manuellement Windguru + l'annuaire des marées du SHOM + les arrêtés municipaux des bases nautiques (Berck, Hardelot, Oye-Plage, Cherrueix, Saint-Brevin, De Panne).
   - **Killer Feature LKDV `0 €`** : **Fenêtre Roulable Automatique « Basse Mer ± 2h30 × Vent 12–30 nds × Orientation Plage »** indiquant à la minute près le créneau praticable sur l'estran !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Formule Créneau Roulage (`1 à 5★`)** :
     - Fenêtre temporelle : $[T_{\text{BM}} - 2\text{h}30,\; T_{\text{BM}} + 2\text{h}00]$ (on arrête toujours **avant** que la mer montante n'encercle les bancs de sable !).
     - Vent optimal : `12 à 25 nds` orienté de travers (*cross-shore / cross-on*) par rapport à l'axe de la plage pour tirer de longs bords parallèles à l'eau sans virer tous les `80 m` !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Piégeage de matériel dans le sable mou face à la marée montante rapide** (Baie du Mont-Saint-Michel / Côte d'Opale : la mer remonte à la vitesse d'un cheval au galop ! Alerte sonore **« Fin de créneau estran : rentrer à la cale »** à `BM + 1h45` !).
   - **Collision avec promeneurs, chiens détachés ou pieux de bouchots/pêcheries**, **renversement latéral (*dessalage*)** → **casque intégral/jet homologué + ceinture en char + ne JAMAIS sortir les mains ni les pieds du cockpit en cas de bascule** !
   - **Protection écologique stricte du pied de dune** : interdiction absolue de rouler en haut de plage sèche où nichent au sol les **Gravelots à collier interrompu** (espèce protégée dont les œufs couleur sable sont invisibles !). Secours : `112` / `196`.

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` en pochette étanche anti-sable/sel fixée dans le cockpit ou `POCKET_VOICE_LOCKSCREEN` (le sable fin poussé à `60 km/h` + eau de mer des *bâches* détruit instantanément un port USB non protégé !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Vitesse (km/h)` · `Compte à rebours Fin d'Estran (Marée montante)` · `Ratio Vitesse Char ÷ Vitesse Vent réel (ex. 2,4×)`.
   - **Métriques expertes post-session** : Vmax `2s`, distance parcourue sur l'estran, nombre de bords, efficacité aérodynamique par taille de voile.
   - **Métriques INTERDITES** : `D+` ou `min/km`.

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `natural=beach|sand|wetland` `` (`tidal=yes`), `` `sport=sand_yachting|karting` ``, `` `club=sport` `` (`FFCV`), obstacles d'estran mortels `` `man_made=groyne|bunker` `` (blockhaus ensablés Côte d'Opale/Normandie !) et `` `aquaculture=shellfish` `` (pieux à moules de bouchot !).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Équipement spécifique (`LKDV_GEAR_TAXONOMY`)** : Casque + **masque de ski/moto incolore ou solaire étanche aux projections de sable mouillé** (indispensable !), gants grip écoutes, ciré/combinaison sèche étanche aux flaques d'hiver, **rinçage intégral roulements de roues et poulies à l'eau douce** après chaque session (alerte usure roulements sel/sable).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Sable dur billard* · *Beaucoup de bâches d'eau profondes* · *Sable mou / Creusé de stries* · *Zone club balisée active*.
   - **Règles Compas** : Planifier l'horaire de la journée entière autour de **l'heure de Basse Mer** (qui décale d'environ `+50 min` chaque jour !).

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Estran Large (Coeff 84 · BM 14h20) · Vent W 18 nds (Travers plage)`
    - `LiveEyePreview` : `Créneau Roulable 11h50–16h05 + Webcam Plage + Obstacles bouchots`
    - `GearOfTheDayPill` : `Voile 4,5 m² · Casque + Masque anti-sable + Ciré étanche + Rinçage`
    - `SessionPrimaryKpis` : `Vitesse (64,2 km/h · 1,9× vent) · Fin créneau marée (01h18) · Km (48)`
    - `SafetyRedFlagBanner` : `Interdiction pied de dune (Nidification Gravelots) · Rentrer avant 16h05`
    - `CommunitySpotPulse` : `Sable ultra-porteur · Peu de bâches · Club ouvert`
    - `ShareTrophyCard` : `Session Char à Voile · 52,4 km · Vmax 68,5 km/h (Vent 18 nds)`
