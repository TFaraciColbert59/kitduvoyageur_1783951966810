# RESEARCH_LOG.md — Journal des Recherches Scientifiques, Universitaires & GitHub
<!-- Budget max : 120 lignes | Synthèse max 5 lignes par sujet pour ne jamais refaire deux fois la même recherche -->

## Physiologie & Science du Sport (Validées dans Explorer v2)
- **Minetti et al. (2002) — Coût énergétique de la marche/course en pente** : polynôme degré 5 (`Cr(i)`) utilisé dans `computeSlopeAdjustedPace` (GAP) pour convertir allure en côte/descente en allure équivalente sur plat.
- **Banister (1975) — Fitness-Fatigue (CTL / ATL / TSB)** : moyennes exponentielles 42j (CTL) / 7j (ATL) et delta Avant→Après session dans `computeTrainingLoad`.
- **EWMA ACWR & DOMS Excentriques** : fenêtre métabolique 96h, pic DOMS excentriques 18–48h en D-, acclimatation altitude 21j dans `computeExplorerReadiness`.
- **Riegel (1981)** : prédictions de temps de course $T_2 = T_1 \cdot (D_2/D_1)^{1.06}$ dans `computeRacePredictions`.
- **NOAA Solar Calculations (offline)** : éphémérides lever/coucher/crépuscule civil sans appel réseau dans `computeOfflineDaylight`.

## Cartographie & Open-Data 0 €
- **Waymarked Trails / OSM** : API publique gratuite (`hiking`, `cycling`, `mtb`, `slopes`) branchée sur `/api/explorer/v2/outdoor-routes` avec polylignes GeoJSON live.
- **AWS Terrarium DEM** : tuiles RGB PNG publiques (`0 €`) décodées en pur JS (compatible Cloudflare Workers, 0 binaire natif).
- **Cloudflare Workers + Next.js 15 (`vinext`)** : `@vinext/cloudflare` + `empty-stub.js` remplace Vercel sans coût serverless supplémentaire.

## Génération d'itinéraire (2026-11-29)
- **LLM seul = 4,4 % de plans valides** (TravelPlanner, arXiv 2402.01622) ; LLM-Modulo (critiques + réparation) → 20,6 % ; LLM→SMT/solveur → 94–97 % (NAACL 2025). Règle : le LLM extrait et raconte, un solveur décide.
- **Formulation outdoor** : Orienteering multi-jours à nœuds-nuitée (refuges/campings) avec budget/jour et continuité fin(j)=début(j+1) ; DP sur tracé fixe, beam search/ILS sinon (HutHop, TREK sur GitHub).
- **Effort/jour** : SAC 4 km/h · 400 m/h D+ · 800 m/h D− (DIN 300/500), temps = max + min/2 ; Munter effort-km = d + |dh|/100 ; WMS : nuit +500 m max au-dessus de 3 000 m, repos tous les 3–4 j.

## Taxonomie Universelle Matériel, Vêtements & Nécessités Physiques (2026-11-30)
- **Système multicouches 3→6 niveaux** (Base mérinos/synthétique → Mid polaire/active → Doudoune duvet/synthétique humide → Hardshell 3L/Softshell → Parka relais expédition + 3 couches mains/extrémités).
- **Wilderness First Aid & Nécessités Physiques** : irrigation plaie 20–60 ml, Steri-Strips, Compeed/Moleskin, SAM Splint, ordonnance +3j cabine, soins menstruels & LNT pack-out (pelle 15–20 cm, > 60 m eau), vision/Cat. 4 glacier, règles IATA lithium/gaz/lames (`cabinAllowed`).
- **Source unique codée** : `src/lib/materiel/taxonomy/` (20 catégories, 64 sous-catégories, 39 sous-sous-catégories, 200 items canoniques) + `docs/05-modules-produit/GEAR_TAXONOMY.md`.

## Agents Auto-Distillants & Économie Composée (2026-12-02)
- **Compilation Système 2 → Système 0 (SkillCache / SKILL-KD, arXiv 2025–2026)** : compiler toute trajectoire/réponse LLM validée en capsule symbolique paramétrée réduit les tokens de 70–80 % sans perte de précision.
- **Cascades Frugales (FrugalGPT / RouteLLM)** : escalier `Cache Système 0 (0 ms) → Solveur WASM/TS (< 40 ms) → Modèle rapide 1-passe (< 800 ms) → Modèle ZDR` (-90 à -98 % de coût d'inférence).
- **Sélection Naturelle Bêta-Binomiale + Distillation Contrastive** : borne inférieure de crédibilité sur retours terrain (`[Appliquer]/[Ignorer]`, écarts GPS/dépenses) pour promouvoir en `gold_offline` ou purger/recompiler les règles défaillantes.

## Encyclopédie Mondiale des 88 Activités — « Opération Caméléon » (2026-12-03)
- **Formules métier validées `0 €`** : Surf `1–5★` type MSW ($E_{\text{kJ}} \approx 2,45 H_{s,\text{eff}}^2 T_p^2$ + nombre d'Iribarren $\xi_0$ + marées harmoniques TICON-3) ; Piste World Athletics $L(n) = 2S + 2\pi(R + \delta_n + (n-1)w)$ ; Cani-cross seuils IFSS (`<18°C` Vert, `>=22°C` Interdit + *Cool First*) ; Aviron Concept2 $W = 2,80/v^3$ & Windsurf `Alpha 500` ; Plongée Nitrox MOD & `SAC/RMV` + No-Fly 24h ; Glisse/Grimpe séchage géologique grès 24–72h vs granit 2–4h + regel radiatif nocturne ; Astro règle `NPF` $t=(35N+30p)/(f\cos\delta)$ + écran rouge `620 nm` ; Champignons choc thermohydrique `J+6..11`.
- **6 Archétypes de Capture & 7 Slots Polymorphes** : `LIVE_PHONE_HUD`, `POCKET_VOICE_LOCKSCREEN`, `WATCH_FIRST_NO_PHONE` (eau), `STATIONARY_SPOT_LOGGER`, `UNDERGROUND_NO_GPS` (veille SSF), `ITINERANT_BASECAMP` → `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md` + `activities/00..12-*.md`.
