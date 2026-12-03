# Escouade 11 — Force, Prépa Physique, Multisport & Import Universel (`11-strength-multisport-indoor.md`)

> **Couverture** : 5 activités canoniques (`multisport_enchainement`, `strength_weights`, `hiit_cardio`, `yoga_pilates`, `manual_generic_import`).
> **Sources d'infiltration croisées** : `r/triathlon`, `r/swimrun`, `r/weightroom`, `r/bodyweightfitness`, `r/hyrox`, `r/yoga`, formules 1RM d'Epley & Brzycki, tonnage neuromusculaire & `RIR` (*Reps in Reserve*), protocole HRV/cohérence respiratoire 6 cycles/min, standards Garmin `.FIT` SDK / GPX 1.1 / TCX / UDDF / Apple HealthKit / Android Health Connect, avis 1★–3★ Hevy / Strong / TrainingPeaks.

---

### `multisport_enchainement` — Triathlon, Swimrun, Duathlon & Raid Multisport

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **Triathlon** (*Sprint `S`, Olympique `M`, Half `70.3`, Full Ironman `140.6 : 3,8 km nage + 180 km vélo + 42,2 km course`*), **Swimrun (type *ÖtillÖ*)** (`15 à 40 transitions` eau ↔ terre **SANS jamais se changer** : on court en combinaison néoprène coupée aux cuisses avec ses chaussures mouillées aux pieds, et on nage avec un *pull-buoy* retourné à la cuisse + plaquettes géantes aux mains, relié à son binôme par une longe élastique !), **Duathlon** (CAP-Vélo-CAP), **Raid Multisport Nature** (VTT + Trail + Kayak + CO + Tir/Corde).
   - **Jargon authentique** : **`T1` (Transition Nage → Vélo) & `T2` (Transition Vélo → Course : « le 4e sport gratuit du triathlon » !)**, *Séance « Brick »* (enchaîner `20–30 min` de course immédiatement en descendant du vélo avec les « jambes en béton » !), *Drafting interdit (`règle des 12 m` sur Half/Ironman sous peine de carton bleu `5 min` sous la tente de pénalité !)*, *Nutrition vélo « l'estomac du marathon se prépare sur le vélo » (`80–100 g glucides/h` sur les `180 km` vélo !)*, *ceinture porte-dossard (dos à vélo → ventre à pied en 1 seconde !)*.
   - **Faux-pas d'amateur à bannir** : Couper une course en 3 activités séparées sans enregistrer **`T1` et `T2`**, ou appliquer en course à pied post-vélo les mêmes zones d'allure que sur un 10 km frais !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **TrainingPeaks** (`~120–130 $/an` rien que pour planifier à plus de 48h et voir son graphe PMC `CTL/ATL/TSB` !), **Best Bike Split** (`~120 $/an` pour calculer la puissance cible vélo d'un Ironman selon le vent).
   - **Killer Feature LKDV `0 €` (« TrainingPeaks PMC + Best Bike Split Gratuit »)** :
     1. **Bouton Unique `TRANSITION SUIVANTE` (Dynamic Island / Montre / Écran verrouillé `mark_transition`)** basculant instantanément `Natation (/100m)` → `T1 (chrono parc)` → `Vélo (km/h & W)` → `T2` → `Course (min/km)` dans un seul et même événement continu !
     2. **Mode Swimrun Auto-Détection Amphibie** (reconnaît tout seul l'entrée et la sortie de l'eau sans appuyer 34 fois sur un bouton les mains dans des plaquettes !).
     3. **Planificateur de Puissance Vélo Spécial Triathlon (`IF cible 0,68–0,73 sur Ironman / 0,78–0,83 sur 70.3`)** pour garantir de ne jamais exploser au km 15 du marathon !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Briefing Parc à Vélos Complet** : T° eau officielle (`< 16 °C` combi obligatoire, `> 24,5 °C` combi interdite → *speedsuit* !), vent sur la boucle vélo (choix hauteur de jantes carbone `50 mm` vs `80 mm` lenticulaire interdite à Kona/grand vent !), et WBGT à `14h00` au départ du marathon !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Panique de départ groupé en natation (*Mass start washing machine* + Œdème pulmonaire d'immersion SIPE)** : s'échauffer dans l'eau 5 min avant le coup de canon pour déclencher le *Mammalian Dive Reflex* facial !
   - **Disqualification stupide en parc `T1/T2`** : toucher son vélo **AVANT** d'avoir bouclé la jugulaire de son casque (`casque sur la tête jugulaire clipsée = 1er geste en T1 et dernier geste après avoir posé le vélo en T2` !).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `WATCH_FIRST_NO_PHONE` en course officielle (téléphone interdit d'usage en course par la FFTRI/World Triathlon sur de nombreuses épreuves !) + `LIVE_PHONE_HUD` cintre sur entraînements *Brick* et Raids Multisports (où l'orientation carte est permise).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Discipline active (ex. Vélo — IF 0.72)` · `Chronos Transitions T1 / T2` · `Temps global cumulé & Projection Finish`.
   - **Métriques expertes post-session** : Dégradation d'allure course « Off-the-bike » vs allure à sec, équilibre de charge d'entraînement hebdomadaire entre les 3 sports (`% Nage / % Vélo / % Course` dans `computeTrainingLoad`).
   - **Métriques INTERDITES** : Mélanger les moyennes de vitesse des 3 sports en un seul chiffre global absurde !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags multi-couches** : Superposition couleur distincte par jambe (`Bleu = Eau`, `Vert = Vélo`, `Orange = Course`, `Jaune = Zone de Transition Parc`) ; en Swimrun : sentiers côtiers `` `highway=path` `` reliant les mises à l'eau rocheuses douces `` `natural=beach|slipway` `` !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Checklist Sac de Transition `T1 / T2` Zéro Oubli (`LKDV_GEAR_TAXONOMY`)** : Trifonction, ceinture porte-dossard 3 points, lacets élastiques rapides autobloquants sur les chaussures de course (gain de `30 s` en T2 !), élastiques de maintien chaussures clipsées sur les pédales (départ pieds nus sauté !), lunettes natation + paire de secours. En Swimrun : combi néoprène zip avant, pull-buoy cuisse, plaquettes, longe binôme.

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *T° eau mesurée ce matin (Combi autorisée !)* · *Parcours vélo venteux sur le retour* · *Parc à vélos sec / boueux* · *Binôme dispo pour Brick / Swimrun*.
   - **Règles Compas** : Logistique valise vélo rigide avion + hôtel avec local vélo fermé ou acceptant le vélo dans la chambre la veille de la course !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Eau 18,8°C (Combi autorisée !) · Vélo : Vent 14 km/h · Marathon : 21°C`
    - `LiveEyePreview` : `Carte 3 Couleurs (Nage / Vélo / Course) + Plan Entrée/Sortie T1-T2`
    - `GearOfTheDayPill` : `Checklist T1/T2 (18/18 cochés) · Pible Vélo : IF 0.78 (205 W NP) + 85g glucides/h`
    - `SessionPrimaryKpis` : `Nage 29'10 · T1 02'04 · Vélo 2h28 · T2 01'18 · Course 1h29`
    - `SafetyRedFlagBanner` : `RÈGLE PARC : Casque attaché AVANT de décrocher le vélo · Drafting 12m interdit`
    - `CommunitySpotPulse` : `Eau calme sans courant · Ravitaillements tous les 2,5 km à pied`
    - `ShareTrophyCard` : `Triathlon 70.3 · 4h30'12" (T1+T2 : 3'22") · Marathon / Semi tenu sans craquer`

---

### `strength_weights` — Musculation, Prépa Physique Outdoor (PPG) & Calisthénie

1. **Culture, Codes & Jargon d'Initié** :
   - **Pourquoi c'est un pilier vital de LKDV** : **Tous les grands coureurs, traileurs, grimpeurs, surfeurs, skieurs et alpinistes modernes font `1 à 3 séances/semaine` de renforcement spécifique (*PPG — Préparation Physique Générale/Spécifique*)** pour prévenir les blessures (tendinopathies d'Achille, syndrome de l'essuie-glace TFL, LCA genou skieur, épaules rameur/nageur) ! Plus la **Calisthénie / Street Workout en plein air** sur les parcs de barres gratuits !
   - **Jargon authentique (`r/weightroom`, `r/bodyweightfitness`)** : *Séries × Répétitions × Charge (`3×8 @ 80 kg`)*, **Tonnage / Volume Load ($\sum \text{Séries} \times \text{Reps} \times \text{Charge kg}$)**, **`RIR` (*Reps In Reserve* : ex. `RIR 2` = il restait 2 répétitions propres avant l'échec = `RPE 8` — le standard scientifique moderne supérieur à l'échec systématique qui grille le système nerveux d'un athlète d'endurance !)**, **1RM estimé (Formule d'Epley : $1\text{RM} = w \cdot (1 + \frac{r}{30})$ pour $r \le 10$)**, *Travail Excentrique lourd lent (`tempo 4-0-1-0` protocole Alfredson/HSR pour guérir et blinder les tendons !)*, *Unilatéral (Split squat bulgare, Step-down excentrique trail)*, *Muscle-up / Front lever / L-sit* en Street Workout.
   - **Faux-pas d'amateur à bannir** : Séparer la musculation de l'endurance ! Si un traileur a fait `5×6 Squats lourds + Fentes bulgares` le mardi soir, l'envoyer faire une descente casseuse de fibres ou un fractionné VMA le mercredi matin sans ajuster `computeExplorerReadiness` (fatigue neuromusculaire membres inférieurs `48h`) le blesse à coup sûr !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **Hevy** & **Strong** (les 2 meilleures UI minimalistes de log muscu, mais **limitées à 3–4 routines gratuites puis paywall `~30–60 €/an`**, et **100 % aveugles aux sports outdoor** : elles ignorent que tu prépares l'UTMB, une saison de ski ou du surf !).
   - **Killer Feature LKDV `0 €` (« Hevy Illimité Gratuit × Prépa Spécifique Sport Outdoor + Carte Mondiale des Parcs Street Workout »)** :
     1. **Logger Ultra-Rapide `strength_logger_hevy` illimité à `0 €`** (pré-rempli avec les charges/reps de la séance précédente, chrono de repos auto en Dynamic Island, calcul 1RM & Tonnage, tempo excentrique).
     2. **Bibliothèque Gratuite de Programmes PPG par Sport LKDV** (*« Genoux Blindés Ski & Descente Trail », « Rame Explosif Épaules Surf », « Gainage & Antagonistes Grimpeur », « Puissance Force Max Vélo »*).
     3. **Couplage Direct au Cerveau `computeExplorerReadiness`** (déduit la fatigue musculaire localisée Jambe vs Haut du corps pour protéger la sortie outdoor du lendemain !).
     4. **Carte Mondiale des Spots de Street Workout / Parcours Santé gratuits plein air** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Arbitrage Interférence (« Concurrent Training Effect »)** : Espacer d'au moins **`6 à 24h`** une séance de force lourde bas du corps et une séance clé de course/vélo qualité ; en Street Workout extérieur : barres acier glacées ou brûlantes/glissantes sous la pluie (`magnésie liquide` conseillée !).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Développé couché lourd en solo avec colliers bloque-disques SANS barres de sécurité (*Spotter arms*)** : si le pratiquant reste coincé sous la barre sur la gorge, avec des colliers il ne peut même pas faire glisser les poids d'un côté = asphyxie mortelle ! (**Règle d'or en solo sans cage : régler les *safety pins* ou ne pas mettre de colliers au couché !**).
   - **Manœuvre de Valsalva prolongée** chez hypertendus, perte de neutralité lombaire (*butt wink* lourd en fatigue).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` (`cockpit: 'strength_logger_hevy'`, `gpsRequired: false` en salle ou `gps_outdoor` léger sur parc calisthénie) : **1 seul tap sur la coche `✓` entre deux séries lance automatiquement le compte à rebours de repos (`90s / 2min / 3min`) avec vibration finale** sans interrompre la musique du pratiquant !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Charge × Reps & RIR de la série` · `Chrono de Repos actif` · `Tonnage total (kg) & Records 1RM estimés`.
   - **Métriques expertes post-session** : Équilibre Agoniste / Antagoniste (ex. les grimpeurs et surfeurs tirent énormément en *Pull* dorsal : LKDV surveille le ratio *Push / Rotateurs externes* pour éviter le conflit d'épaule !), progression de force relative (`1RM ÷ Poids de corps`, bien plus pertinente en montagne/grimpe que l'hypertrophie lourde !).
   - **Métriques INTERDITES** : Juger une séance de force maximale nerveuse (`5×3 @ 88% 1RM`, repos 3 min, FC moyenne `98 bpm`) sur les calories cardio brûlées (`loadModelPrimary: 'volume_load_tonnage'` et jamais `banister_trimp_hr` seul !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Spots Outdoor Gratuits & Salles** : `` `leisure=fitness_station` `` (**barres de traction, barres parallèles *dips*, espaliers gratuits en plein air partout dans le monde !**), `` `fitness_station=horizontal_bar|parallel_bars|push-up` ``, `` `leisure=fitness_centre` `` (`indoor=yes`).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Petit Matériel Nomade PPG (`LKDV_GEAR_TAXONOMY`)** : **Anneaux de gymnastique bois à sangles** (`900 g` dans le van ou le sac : transforment n'importe quelle branche d'arbre solide ou portique en salle de sport complète partout dans le monde !), bandes élastiques de résistance (réveil fessiers/coiffe rotateurs), magnésie, chaussures plates dures (*drop 0 / pieds nus*) pour squat/soulevé de terre (ne jamais squatter lourd sur la mousse molle instable d'une chaussure de running !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap (Parc Street Workout)** : *Barres hautes traction propres & solides* · *Barres parallèles (dips) présentes* · *Éclairé le soir* · *Sol amortissant sec*.
   - **Règles Compas Voyage** : Maintenir ses `2×25 min` de PPG sans salle payante grâce aux parcs `leisure=fitness_station` proches de l'hébergement ou une sangle d'anneaux !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Prêt Nerveux 94% · Parc Street Workout à 350m (ou Salle) · Sec 16°C`
    - `LiveEyePreview` : `Programme "PPG Trail & Genoux" (5 exos · 38 min) + Photos Barres du Parc`
    - `GearOfTheDayPill` : `Chaussures semelle plate · Élastique activation · Anneaux bois (si parc)`
    - `SessionPrimaryKpis` : `Série 3/4 : 8 reps @ 70 kg (RIR 2) · Repos 01:42 · Tonnage 4 680 kg`
    - `SafetyRedFlagBanner` : `Séance Jambes Lourde enregistrée → Sortie course demain adaptée en EF douce`
    - `CommunitySpotPulse` : `Parc de barres libre à midi · Barre haute inox impeccable`
    - `ShareTrophyCard` : `PPG Spécifique Montagne · 18 séries · Tonnage 4,68 t · Ratio Force 1,45× PDC`

---

### `hiit_cardio` — HIIT, Cross-Training & Hyrox (Fitness Hybride)

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : **HYROX** (le phénomène mondial standardisé : **`8 × [1 km Course + 1 Station fonctionnelle]`** dans l'ordre immuable : *1. SkiErg 1000m → 2. Sled Push 50m → 3. Sled Pull 50m → 4. Burpee Broad Jumps 80m → 5. Row 1000m → 6. Farmers Carry 200m → 7. Sandbag Lunges 100m → 8. Wall Balls 100 reps* ! Catégories *Open / Pro / Doubles / Relay*), **Cross-Training / WOD** (*AMRAP, EMOM, For Time, Tabata 20s/10s*), Circuits cardio poids du corps.
   - **Jargon authentique** : *Compromised Running* (courir `1 km` les jambes gorgées de lactate juste après des fentes marchés ou un *Sled Push* de `152–202 kg` !), *Roxzone* (zone de transition entre la piste de course et les ateliers — où les amateurs perdent `4 à 7 minutes` rien qu'en marchant désorientés !), *Unbroken vs séries cassées (`10×10` aux Wall Balls)*, *Seuil anaérobie / Tolérance lactate*.
   - **Faux-pas d'amateur n°1 en Hyrox (`r/hyrox`)** : Partir à son allure de `10 km` frais sur le **Run 1** et sprinter le *SkiErg* (`4 s` gagnées au 1000m SkiErg pour exploser et perdre **`6 minutes`** sur les *Lunges* et les *100 Wall Balls* finaux !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Frustrations** : **SmartWOD** (bon simple timer EMOM/Tabata mais zéro suivi de charge ni splits Hyrox), **Roxfit** (niche isolée).
   - **Killer Feature LKDV `0 €`** :
     1. **Mode Simulateur & Pacer Officiel HYROX 16 Segments (`Run 1 → Station 1 → … → Station 8` + `Roxzone`)** avec **calculateur d'allure de course « Compromised Run » (`Allure 10k + 15 à 25 s/km`)** !
     2. **Chronomètre Vocal Universel de Terrain (`Tabata / EMOM / AMRAP / For Time` avec bips `3-2-1 GO`)** utilisable dehors dans un parc comme en salle sans publicité !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Vigilance Récupération Système Nerveux** : Maximum `2 à 3 vraies séances HIIT/Z5` par semaine — LKDV avertit si l'athlète empile du HIIT haute intensité sur une dette de sommeil ou un `TSB < -25` (risque de surentraînement sympathique et blessure).

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Rhabdomyolyse d'effort** sur WOD extrêmes à haut volume excentrique (*GHD sit-ups, 100+ pull-ups kipping* à la reprise après coupure : urines foncées couleur thé/cola = **urgence médicale hospitalière immédiate !**).
   - **Dégradation technique sous fatigue cardio** sur mouvements techniques barre (ne jamais mettre d'arraché olympique lourd en fin d'AMRAP épuisant pour un non-spécialiste ; privilégier *Sled, Ergs, Kettlebell, Sandbag*).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `LIVE_PHONE_HUD` posé au sol/mur en **Grand Chrono Mural Haute Visibilité (`chiffres de 8 cm` lisibles à `4 mètres` en plein burpee !)** + capteur ceinture pectorale BLE `0x180D` (beaucoup plus réactif sur les pics courts de `20 secondes` qu'un capteur optique poignet crispé sur une Kettlebell !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires** : `Chrono Géant Intervalle / Round (#k/N)` · `FC & Temps en Zone 4–5` · `Splits par Station (Hyrox / WOD)`.
   - **Métriques expertes post-session** : Analyse radar **Force Stations vs Endurance Course** en Hyrox (identifie immédiatement si l'athlète doit travailler sa course compromise ou son *Sled Pull* !), récupération cardiaque `HRR60`.
   - **Métriques INTERDITES** : GPS actif dans un hall d'exposition indoor (les courses Hyrox se déroulent dans des halls couverts où le GPS est faux : utiliser les tours comptés ou le podomètre calibré !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Tags OSM exacts** : `` `leisure=fitness_centre|fitness_station|track` ``, `` `indoor=yes` ``.

8. **Matériel, Quiver & Usure Intelligente** :
   - **Chaussure Hybride Hyrox (`LKDV_GEAR_TAXONOMY`)** : Le piège matériel célèbre d'Hyrox ! Une chaussure carbone ultra-molle mais lisse dérape sur le tapis synthétique en poussant le *Sled Push* de `152 kg` ; une chaussure plate de CrossFit type *Metcon/Nano* rigide détruit les mollets sur les `8 km` de course → **chaussure running à semelle extérieure gomme ultra-adhérente (*Pumagrip* / crampons route accrocheurs) et stack stable** !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Simulation Hyrox Club samedi 10h* · *Cherche partenaire Doubles !* · *SkiErg & Sled dispos dans cette salle* · *WOD Parc plein air*.
   - **Règles Compas** : Séance cardio haute densité idéale en voyage quand on n'a que **`25 minutes`** devant soi !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Forme Haute Intensité OK (TSB +4) · Salle / Parc sec · Ceinture FC connectée`
    - `LiveEyePreview` : `Grand Chrono Mural EMOM / Pacer Hyrox 16 Blocs (Cible 1h14)`
    - `GearOfTheDayPill` : `Chaussures Running Grip Fort (Sled + 8km) + Ceinture Cardio Thoracique`
    - `SessionPrimaryKpis` : `Bloc 9/16 (Row 1000m : 1:56/500m) · FC 171 bpm · Roxzone cumul 3'40"`
    - `SafetyRedFlagBanner` : `Ne pas sprinter le Run 1 (Tenir Z3/Z4 basse jusqu'après le Burpee Broad Jump)`
    - `CommunitySpotPulse` : `4 binômes Doubles à l'entraînement ce matin`
    - `ShareTrophyCard` : `Simu HYROX · 1h13'42" (Runs : 36'10" · Stations + Roxzone : 37'32")`

---

### `yoga_pilates` — Yoga Plein Air, Pilates, Mobilité Articulaire & Breathwork

1. **Culture, Codes & Jargon d'Initié** :
   - **Sous-disciplines** : *Vinyasa / Ashtanga* (dynamique), **Yin Yoga & Mobilité fonctionnelle type FRC / Kinstretch** (tenues longues `2–5 min` tissus conjonctifs & contrôle articulaire actif pour ouvrir les hanches des coureurs/cyclistes et la colonne thoracique des surfeurs/grimpeurs !), **Pilates Core** (transverse profond), **Breathwork / Cohérence Cardiaque (`365` : `5s inspiration / 5s expiration` = `6 cycles/min` résonance baroréflexe VFC/HRV) & Assouplissement diaphragmatique apnée** !
   - **Jargon authentique** : *Asana*, *Pranayama*, *Savasana*, *Mobilité active (force en fin d'amplitude) vs souplesse passive*, *Tonus parasympathique / RMSSD (Variabilité de la Fréquence Cardiaque)*, *Salutation au soleil face au lever réel*.
   - **Faux-pas d'amateur à bannir absolument** :
     1. Compter une séance de Yin Yoga ou de Cohérence Cardiaque comme une « séance ratée à 0 km et 0 charge » : elle doit **créditer positivement la récupération parasympathique dans `buildRecoveryProgram`**, et **JAMAIS** faire culpabiliser l'utilisateur avec des jauges rouges d'intensité !
     2. Briser le calme d'une séance avec une voix synthétique robotique criarde ou un écran clignotant : l'interface doit être un **guide respiratoire haptique yeux fermés** (vibration douce au poignet/main : croissante à l'inspiration, décroissante à l'expiration !).

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Leaders & Paywalls** : **Down Dog / Pliability (ex-ROMWOD) / GOWOD / Petit Bambou / Respirelax** (`~40 à 100 €/an` chacun !).
   - **Killer Feature LKDV `0 €` (« Pliability + Cohérence Cardiaque Haptique Yeux Fermés Gratuit, Adapté à TA Sortie du Jour »)** :
     Quand tu rentres d'un trail de `1 500 m D-` ou de `4h` de vélo de route plié sur les cocottes, LKDV génère **gratuitement la routine exacte de `15 minutes` qui déverrouille les muscles raccourcis par CE sport** (*Psoas-iliaque & ouverture thoracique après vélo ; Mollets/ischios/hanches après course ; Épaules/poignets après surf/grimpe*) + **Guide Haptique de Cohérence Cardiaque sans regarder l'écran** !

3. **Le « Go / No-Go » Avant Départ & L'Œil sur le Spot** :
   - **Yoga Plein Air (`1 à 5★`)** : Pour dérouler son tapis sur une pelouse alpine, une plage ou un ponton au lever du soleil : vent faible (`< 12 km/h`), sol sec (point de rosée bas le matin ou serviette isolante), `T_apparente >= 16 °C` (ou couverture chaude pour *Savasana*), UV doux avant `10h00` !

4. **Les « Tueurs Silencieux » (Sécurité Critique, Légalité & Éthique)** :
   - **Étirements passifs intenses à froid ou immédiatement sur des micro-déchirures excentriques sévères** (juste après un marathon ou un gros `D-`, un étirement passif forcé aggrave la déchirure myofibrillaire → LKDV oriente vers la **respiration parasympathique + mobilité douce articulaire sans douleur**, et reporte les étirements profonds à `J+2` !).
   - **Breathwork hyperventilatoire type Wim Hof / Tummo** : **Bannière vitale absolue : « À PRATIQUER UNIQUEMENT ASSIS OU ALLONGÉ SUR LA TERRE FERME — INTERDICTION MORTELLE DANS OU PRÈS DE L'EAU (baignoire, lac, piscine, mer = noyade par syncope !), ni au volant »** !

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `STATIONARY_SPOT_LOGGER` minimaliste en **Mode Zen / Ne Pas Déranger** (sons de cloche tibétaine douce ou **vibrations haptiques pures `useHapticFeedback`** pour pratiquer les yeux fermés face aux montagnes !).

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires (discrets, lus à la fin uniquement)** : `Durée de pratique sereine (min)` · `Détente FC (Début → Fin en bpm) / VFC RMSSD` · `Zones corporelles déliées`.
   - **Métriques expertes post-session** : **Régularité hebdomadaire (*Consistency streak* doux)**, corrélation avec la baisse des courbatures (`DOMS`) et l'amélioration du sommeil/Readiness.
   - **Métriques INTERDITES** : Vitesse, distance, classements compétitifs !

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Spots Zen Plein Air & Studios** : `` `Natural=beach|grassland` ``, `` `tourism=viewpoint` `` calmes à l'aube, `` `leisure=park|garden|sports_centre` `` (`sport=yoga|pilates`, `indoor=yes|no`).

8. **Matériel, Quiver & Usure Intelligente** :
   - **Kit Mobilité Voyageur (`LKDV_GEAR_TAXONOMY`)** : Tapis de yoga voyage pliable en caoutchouc naturel fin `1,5 mm` (`900 g` dans le sac à dos ou `4–5 mm` confort au van), **balle de massage liège / lacrosse (`70 g` : miraculeuse sous la voûte plantaire et le piriforme fessier en refuge de trek !)**, sangle de yoga (ou sa ceinture/serviette !).

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 boutons 1-tap** : *Pelouse plate & calme au soleil levant* · *Herbe couverte de rosée (prendre bâche sous tapis)* · *Session groupe ouverte au parc* · *Ponton bois sec*.
   - **Règles Compas (« Rituel Soir & Matin d'Expédition »)** : Intégrer sur chaque grand trek, surf trip ou bikepacking une carte optionnelle de **`10 min` de décompression articulaire & cohérence cardiaque `365`** le soir au bivouac !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `5★ Aube Douce sans vent · Post-Vélo détecté → Routine Psoas & Thorax 15'`
    - `LiveEyePreview` : `Sphère Respiratoire Fluide (5s Inspi / 5s Expi) + Guidage Haptique Yeux Fermés`
    - `GearOfTheDayPill` : `Tapis pliable + Balle liège voûte plantaire + Couche chaude Savasana`
    - `SessionPrimaryKpis` : `20 min Mobilité & Souffle · FC apaisée : 72 → 54 bpm · Readiness +8%`
    - `SafetyRedFlagBanner` : `Jambes courbaturées D- hier : Mobilité douce sans forcer · Breathwork hors eau`
    - `CommunitySpotPulse` : `Clairière du lac déserte & calme à 07h30`
    - `ShareTrophyCard` : `Rituel Aube · 20 min Mobilité & Cohérence Cardiaque · Apaisement -18 bpm`

---

### `manual_generic_import` — Import Universel Montres, Compteurs, Ordis Plongée & Saisie Libre

1. **Culture, Codes & Jargon d'Initié** :
   - **Pourquoi cet outil transversal est la clé d'adoption sans friction n°1** : Pour **déloger Strava, Garmin Connect, Surfline, Subsurface ou Komoot**, un sportif qui possède `8 ans` d'archives `.FIT / .GPX / .TCX / .IGC / .UDDF / Archive Zip Strava` ou une montre Garmin/COROS/Suunto/Apple Watch/Wahoo/Hammerhead/Shearwater **ne migrera vers LKDV que s'il récupère instantanément 100 % de sa vie sportive sans perdre une seule métrique** !
   - **Formats standards maîtres à supporter nativement à `0 €` côté client/WASM** :
     - **`.FIT` (ANT+ / Garmin Flexible and Interoperable Data Transfer)** : le standard binaire roi contenant puissance seconde par seconde, dynamique de course (oscillation verticale, temps de contact au sol `GCT`), température, tours piscine `lengths`, paliers plongée !
     - **`.GPX 1.1` (+ extensions `gpxtpx:TrackPointExtension` cardio/cadence/température + `pwr:PowerExtension`)**.
     - **`.TCX`** (Garmin Training Center : activités indoor sans GPS avec tours/watts/FC).
     - **`.IGC`** (vol libre parapente/planeur certifié 3D pression + GNSS).
     - **`.UDDF` / XML Subsurface** (carnets de plongée bouteille/apnée).
     - **Ponts natifs iOS HealthKit & Android Health Connect** (0 serveur tiers coûteux requis !).
   - **Faux-pas d'amateur à bannir** : Importer un fichier `.FIT` de natation ou de ski alpin et **recalculer naïvement le `D+` ou la vitesse moyenne par-dessus les résumés certifiés du capteur**, écrasant les vraies longueurs piscine ou ajoutant les télésièges !

2. **Apps Concurrentes & Angle de Détrônement (`0 €`)** :
   - **Frustrations de l'enfermement propriétaire (*Vendor Lock-in*)** : Strava restreint ses APIs vis-à-vis des assistants IA tiers (d'où l'architecture propre LKDV déjà hors Strava dans `buildExplorerTwinV1` !), Garmin/Apple/Polar ne se parlent pas directement, et importer une archive historique de `1 500 sorties` plante la plupart des sites !
   - **Killer Feature LKDV `0 €`** :
     1. **Parseur Binaire `.FIT / .GPX / .IGC / .UDDF` Ultra-Rapide Local (TS / Rust WASM)** qui **auto-détecte laquelle des 88 activités canoniques LKDV correspond au code `sport + sub_sport`** du fichier et déclenche automatiquement le bon moteur d'analyse métier !
     2. **Importateur d'Archive Complète en Masse (Zip d'export RGPD Strava / Garmin / Apple Santé)** reconstruisant en 2 minutes toute la carte de chaleur personnelle (*Lifetime Heatmap*), le Passeport Sommets et le profil ADN Voyageur Compas !
     3. **Réparateur 1-Tap de Trace Abîmée** : recalibrage d'altitude barométrique ratée via AWS Terrarium DEM (`dem_elevation_fix`) + rognage automatique du retour oublié en voiture (`auto_crop_vehicle`) !

3. **Le « Go / No-Go » &Contrôle d'Intégrité Avant Import** :
   - **Détection de Doublons Multi-Sources (`Idempotency Hash`)** : Si la même course du dimanche matin arrive à la fois via Apple Santé et via un fichier `.FIT` COROS (`chevauchement temporel > 80 %` dans un rayon de départ `< 200 m`), LKDV **fusionne intelligemment sans jamais compter double** les kilomètres ni la charge `TSS/TRIMP` !

4. **Les « Tueurs Silencieux » (Sécurité des Données, Vie Privée & Fair-Play)** :
   - **Fuite d'adresse personnelle lors d'un import massif de 5 ans d'archives** : appliquer rétroactivement et automatiquement le **masquage de confidentialité domicile/bureau (`EPZ 400 m`)** sur toutes les anciennes traces importées avant toute visibilité abonnés/communauté !
   - **Anti-triche segments** (`antiCheat` par activité : une trace `.GPX` éditée à la main ou contenant un trajet TGV à `180 km/h` oublié en fin de rando est automatiquement isolée des classements avec proposition de rognage `auto_crop_vehicle` en 1 clic !).
   - **Respect RGPD Art. 9** : les champs biométriques sensibles (FC, VFC, douleur) restent strictement sous contrôle opt-in de l'utilisateur (`aiInsightAllowedDefault`).

5. **Réalité Physique de Capture (Téléphone / Montre / Sans Écran)** :
   - **Archétype principal** : `ITINERANT_BASECAMP` / Synchronisation transparente arrière-plan (`HealthKit / Health Connect`) + glisser-déposer fichier ou saisie manuelle propre en **15 secondes** quand la batterie de la montre est tombée à plat au milieu de la sortie !

6. **Métriques Vraies Pendant & Après (Formules & Interdits)** :
   - **3 KPIs prioritaires à l'import** : `Activité LKDV auto-reconnue (1 des 88 slugs)` · `Intégrité Capteurs (GPS + Baro + FC + Puissance détectés)` · `Attribution automatique au Matériel par défaut (usure mise à jour !)`.
   - **Métriques expertes post-session** : Recalcul complet des 20+ moteurs `summaryAnalysisEngine.ts` (GAP, cols, MMP, zones, Readiness) sur n'importe quel fichier externe importé !
   - **Métriques INTERDITES** : Compter deux fois la même séance dans la charge hebdomadaire ou rejeter un fichier sous prétexte qu'il ne contient pas de coordonnées GPS (ex. muscu, tapis, piscine, rameur, spéléo !).

7. **Cartographie 2D/3D & Requêtes OpenStreetMap (`Overpass`)** :
   - **Enrichissement Géographique Rétroactif** : Sur toute trace GPS importée (`indoor=no`), LKDV identifie automatiquement le **massif, les sommets/cols franchis (`natural=peak|saddle`), la commune et les conditions météo historiques exactes (`Open-Meteo Historical Archive ERA5` gratuit !)** du jour où la sortie a eu lieu !

8. **Matériel, Quiver & Usure Intelligente** :
   - **Règle d'Attribution Automatique par Sport (`LKDV_GEAR_TAXONOMY`)** : Chaque activité a son équipement par défaut (ex. `road_cycling` → Vélo Canyon Aeroad ; `running` → Paire Daily Trainer ; `surf_shortboard_longboard` → Shortboard 5'10) : chaque import incrémente automatiquement les `km` ou `heures` d'usure sans saisie fastidieuse !

9. **Check-in Communautaire Live & Planification Voyage** :
   - **4 actions rapides post-import** : *Rogner la fin en voiture (Auto-detect)* · *Corriger l'altitude bruitée (DEM)* · *Rattacher à mon Carnet de Voyage* · *Transformer cette trace en itinéraire Compas*.
   - **Règles Compas ADN** : Les archives importées nourrissent immédiatement le **Mineur d'ADN Voyageur (`travelerDnaEngine.ts`)** : dès la 1re minute sur LKDV, Compas connaît déjà ton vrai rythme en montée, tes distances favorites et tes régions de rêve !

10. **Résumé des Slots de Données Polymorphes (Clé → Valeur)** :
    - `SpotConditionBadge` : `Import .FIT Certifié (Garmin/COROS/Apple) · Auto-mappé → 1 des 88 Sports`
    - `LiveEyePreview` : `Aperçu 3D instantané + Détection Fin en Voiture / Dédoublonnage OK`
    - `GearOfTheDayPill` : `Matériel par défaut auto-assigné (+42 km ajoutés à l'usure Chaîne/Paire)`
    - `SessionPrimaryKpis` : `Métriques natives préservées + Enrichissement Météo Archive ERA5`
    - `SafetyRedFlagBanner` : `Zone Privée Domicile (EPZ 400m) appliquée · Données Santé Art. 9 protégées`
    - `CommunitySpotPulse` : `3 Sommets & 1 Col automatiquement validés dans votre Passeport`
    - `ShareTrophyCard` : `Carte Polymorphe du Sport détecté · Prête à partager ou lier au Carnet`
