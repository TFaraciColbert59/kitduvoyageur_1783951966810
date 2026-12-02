# Spécification Maîtresse — LKDV Cortex & L'Armée des 13 Agents Auto-Distillants

> **Date** : 2026-12-02  
> **Auteurs** : Tony (Fondateur) & BillyBoy (Co-fondateur technique)  
> **Statut** : Spécification d'architecture soumise à validation fondateur (zéro code applicatif modifié)  
> **Documentation technique compagnon** : [docs/01-architecture/CORTEX_AND_13_AGENTS.md](../../01-architecture/CORTEX_AND_13_AGENTS.md)  
> **Périmètre** : Vision globale des **13 Agents + Cortex** sur l'ensemble des 46 pages LKDV + spécification d'implémentation détaillée du **Chantier 1 (Socle `LKDV Cortex`)** et feuille de route séquencée des **Chantiers 2 à 5**.

---

## 1. Intention Fondatrice & Le « Pourquoi »

### 1.1 L'Étoile Polaire Produit
> **« Que la seule chose à laquelle l'utilisateur ait à penser, ce soit d'avoir hâte de partir. »**

Aujourd'hui, **Le Kit du Voyageur (LKDV)** possède un patrimoine technique et scientifique unique (plus de 80 fichiers moteurs, télémétrie de laboratoire, `crates/lkdv-route-core` en Rust/WASM, `LKDV_GEAR_TAXONOMY` à 200 types d'objets, carnets, clubs, Pokédex, réservations), mais ces moteurs fonctionnent **par page et en silos** :
- 5 cerveaux d'itinéraire coexistent sans partager leurs calculs ;
- 3 moteurs de groupe, 3 moteurs de budget et 2 moteurs de sac (`shakedownEngine`) se dupliquent ;
- plusieurs modules utilisent encore des règles figées ou des expressions régulières là où toute l'empreinte réelle de l'app devrait rendre la réponse chirurgicale.

Nous inversons le paradigme : **plus de petits moteurs isolés par écran, mais une fédération de 13 Agents-Cerveaux experts transverses**, coordonnés par un **Cortex central**, nourris par **100 % des données légitimes récoltées par l'app**, nos **recherches scientifiques universitaires** et un **maillage mondial d'APIs open-data/affiliées**, avec une loi économique radicale : **chaque jour et chaque sortie rendent LKDV à la fois plus intelligente et plus économe.**

### 1.2 Loi d'Autonomie & Souveraineté Utilisateur (Confirmation 1-Tap)
1. **Proactivité silencieuse en coulisses** : les agents surveillent d'eux-mêmes les sorties prévues, les voyages en préparation, l'état du matériel, la fatigue et les aléas terrain/météo, et préparent la solution complète d'avance.
2. **Zéro modification dans le dos du membre** : aucun agent ne réécrit silencieusement un itinéraire, un sac, un événement de club ou une réservation confirmée.
3. **Validation 1-Tap sobre** : lorsqu'un changement utile franchit le seuil de pertinence, le Cortex dépose une proposition concise présentée en pilule Liquid Glass (**1 phrase de constat factuel + impact chiffré + `[ Appliquer ]` / `[ Ignorer ]`**). Le clic de l'utilisateur exécute l'action sur place et sert simultanément de signal d'apprentissage gratuit.

---

## 2. Objectifs, Non-Objectifs & Anti-Objectifs

### 2.1 Objectifs mesurables
- **Unification & Anti-dette** : remplacer les ~80 moteurs fragmentés par **1 Cortex + 13 Agents canoniques** dans `src/brains/`, en supprimant systématiquement l'ancien moteur remplacé dans le même commit.
- **Performance niveau Instagram conservée** : chemin critique synchrone `< 40 ms` (p95) hors appel LLM, `< 1 200 ms` lorsqu'une passe cognitive `Muse Spark 1.3` est requise, et fonctionnement **100 % opérationnel hors-ligne** en montagne pour la navigation, la sécurité, la physiologie et le sac.
- **Économie composée vers `0 €`** : réduction asymptotique de `80 % à 95 %` des appels LLM et APIs externes répétés grâce à la compilation `Système 2 → Système 0`, au cache par cellules géographiques et au déport de calcul sur le téléphone.
- **Précision terrain mesurée** : convergence de l'erreur d'ETA individuelle sous `±8 %` dès 5 sorties GPS, `0 %` de violation sur les invariants de sécurité/légalité, et élimination automatique des règles contredites par le terrain.

### 2.2 Non-Objectifs
- Transformer LKDV en « chatbot bavard » omniprésent : l'interface reste visuelle, sobre, fidèle à la Bible Liquid Glass (`Carnets` / `Clubs`).
- Déployer des serveurs GPU payants, des microservices Python externes ou entraîner nos propres poids de LLM : toute l'adaptation repose sur des solveurs exacts, des modèles statistiques en ligne légers et la compilation symbolique de capsules JSON/règles.
- Automatiser un paiement ou une réservation ferme (`Nuitée`, `RouteStack`, `Viator`, `Stripe`) sans validation explicite dans le tunnel de paiement (`D-03`, `D-22`).

### 2.3 Anti-Objectifs (Échec critique même si le code compile)
- **Hallucination physique ou géographique** : laisser un LLM inventer une coordonnée GPS, un dénivelé, une ouverture de refuge, un prix ou lever un veto de sécurité montagne.
- **Violation légale ou contractuelle** : envoyer des données issues de **Strava** à un LLM ou les utiliser pour entraîner un modèle collectif ; envoyer des données biométriques/santé **RGPD Art. 9** vers un fournisseur externe sans consentement explicite ; envoyer une donnée personnelle brute sur un modèle non-ZDR (`training: true`) ; ou révéler un spot de bivouac flouté (`250 m`).
- **Spam proactif** : envoyer des notifications ou pilules pour des variations mineures (ex. température qui bouge de `1 °C`) qui fatiguent l'utilisateur au lieu de l'aider.
- **Accumulation de dette** : ajouter `src/brains/` par-dessus les anciens moteurs sans supprimer les doublons v1.

---

## 3. Contraintes Invariantes LKDV

1. **Stack & Hébergement** : Next.js `15.5.25` App Router, React `19.3.1`, TypeScript strict, **Cloudflare Workers (`@vinext/cloudflare`)** exclusivement (zéro dépendance binaire Node incompatible `workerd`), Capacitor `8.5` (`ios/` + `android/`), Supabase Postgres `17.6` + PostGIS (`eu-west-3`), Rust/WASM (`crates/lkdv-route-core`).
2. **Machine de build (Mac 8 Go RAM)** : aucun processus lourd concurrent ; empreinte mémoire dev `< 1 Go` ; WebGL mono-contexte sur mobile (`WebGLArbiter`, `D-25`).
3. **Design System** : 100 % Mode Clair Liquid Glass palette verte LKDV (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`, verres `g1`/`g2`/`g3`/`gc`), **zéro noir pur**, **zéro fond plein foncé hors drawer**, montage sur place dans `.xp20-exp-scope` / `SlotShell`.
4. **Vérité Matériel Unique** : tout raisonnement matériel, vêtement, outil, kit ou recommandation boutique pioche obligatoirement dans **`LKDV_GEAR_TAXONOMY`** (`src/lib/materiel/taxonomy/index.ts`, 20 catégories → 200 types canoniques).
5. **Confidentialité OpenCode Go & Passerelle `brainAiGateway` vérifiées** (`src/lib/ai/providers/opencodeGo.ts`) — **`[Décision BillyBoy]`** :
   - `muse-spark-1.3-contributor` (`training: true, zdr: false`, max `4 096` tokens) : **strictement limité à `dataClass: 'public'`** — c'est-à-dire aux requêtes canonisées/structurées **sans aucune prose libre saisie par un membre** (enrichissement géographique mondial, barèmes coûts locaux, recettes `LKDV_GEAR_TAXONOMY`, arbitrages sur vecteurs numériques abstraits `{ maxKm, maxSlopePct, budgetMaxEur, tags }` générés par le système).
   - `glm-5.3-flash` (`training: false, zdr: true`) : **obligatoire** dès qu'une requête contient du **texte libre saisi par l'utilisateur** (notamment la passe d'entrée Système 2 `Texte libre flou → MissionGraph symbolique sans PII`, car un texte libre peut contenir un prénom ou *« j'ai mal au genou »*) ou un contexte `'personal'`. Une fois le `MissionGraph` symbolique extrait sans PII, la capsule `Système 0` produite est 100 % générique et partageable.
   - **Fail-closed sans repli tiers sur `'personal'`** : contrairement à l'ancien `askAI.ts` générique, `brainAiGateway` n'autorise **aucun repli** vers `nvidiaProvider` ou `openrouterProvider` sur `'personal'` ; si `glm-5.3-flash` ou `OPENCODE_GO_API_KEY` est indisponible, bascule directe et transparente sur les marches déterministes `0` et `1` (`0 €`).

---

## 4. Approches Considérées & Arbitrage Architectural

| Approche évaluée | Fonctionnement | Ce qu'on gagne | Pourquoi retenue ou écartée |
| :--- | :--- | :--- | :--- |
| **Option 1 enrichie (RETENUE)** — *Tableau Noir Isomorphe + Traducteur Système 1/2 + Compilation Système 0* | Jumeau Numérique `< 8 Ko` + 13 Agents posant leurs calculs exacts sur un `Blackboard` mémoire (`< 40 ms` online/offline) + 1 micro-passe `Muse Spark 1.3` uniquement sur demande floue ou arbitrage final, dont le résultat est compilé en capsule `Système 0` gratuite et validée par le terrain. | Vitesse `< 40 ms`, 100 % offline montagne, souplesse créative sur demandes atypiques, coût marginal tendant vers `0 €`, zéro hallucination. | **Choix validé** : combine la rigueur temps réel/offline de l'Option 1, la souplesse d'entrée de l'Option 2 et le pré-calcul de l'Option 3 sans leurs défauts. |
| **Option 2 pure (ÉCARTÉE)** — *Orchestrateur LLM Tool-Calling multi-tours* | Le LLM pilote chaque requête côté serveur en appelant séquentiellement 3 à 6 outils (`météo`, `budget`, `trace`, `sac`). | Souplesse immédiate sur requêtes inédites sans écrire de routeur. | **Rejetée en cœur de boucle** : latence `5–12 s` par action, explosion des quotas tokens, et paralysie totale hors réseau 4G. *(Conservée uniquement sous forme d'une passe unique d'entrée compilée vers le Tableau Noir.)* |
| **Option 3 pure (ÉCARTÉE)** — *Essaim 100 % Pré-calculé par Crons/Triggers* | Tous les agents tournent uniquement en arrière-plan et remplissent des tables matérialisées lues par l'UI. | Lecture `< 10 ms` et lissage parfait des appels IA. | **Rejetée seule** : aveugle dès que l'utilisateur improvise en direct ou dévie sur le terrain. *(Conservée pour la veille proactive et le cycle nocturne de consolidation.)* |

---

## 5. Architecture du Socle : `LKDV Cortex` (Chantier 1)

### 5.1 Vue d'ensemble du flux (« L'Escalier Frugal & Le Tableau Noir »)

```mermaid
flowchart TD
    Req["Action Membre OU Événement Veille Proactive"] --> Twin["Lecture Jumeau Numérique (< 8 Ko, IDB local ou Supabase)"]
    Twin --> Gate{"Détecteur d'Ambiguïté\n& Cache Système 0"}

    Gate -- "Demande floue en texte libre (~10 %)" --> S2In["Passe d'Entrée ZDR (glm-5.3-flash, < 800 ms)\nTexte libre → MissionGraph symbolique sans PII"]
    S2In --> CrystIn["Auto-Cristallisation Générique (Probation)\ndans cortex_system0_capsules (+ enrichissement public Muse Spark)"]
    CrystIn --> BB

    Gate -- "Intention connue OU Capsule Système 0 existante (~90 %)" --> BB["Tableau Noir Partagé (CortexBlackboard)\n2 à 3 passes déterministes (< 40 ms, Offline-safe)"]

    subgraph Squad["Les 13 Agents Spécialisés (Seuls ceux pertinents s'activent)"]
        A1["1. Géographe & Traces"]
        A2["2. Météo & Risques"]
        A3["3. Découverte & Pokédex"]
        A4["4. Budget & Résas"]
        A5["5. Bivouac, Eau & Lois"]
        A6["6. Corps & 48 Sports"]
        A7["7. Matériel & Sac 3D"]
        A8["8. Sécurité & SOS"]
        A9["9. Social, Fil & Clubs"]
        A10["10. Carnets & Médias"]
        A11["11. Confiance & Privacy"]
        A12["12. Progression XP & Shop"]
        A13["13. Ops & Admin"]
    end

    BB <--> Squad
    Squad <--> GeoCache["Cellules Géographiques Mutualisées\n(cortex_geo_cells_cache + IDB)"]

    BB --> Lex["Arbitre Lexicographique Dur\nSécurité > Légalité/RGPD > Contraintes Dures > Préférences"]
    Lex --> NeedNarrative{"Besoin de synthèse\nhumaine inédite ?"}
    NeedNarrative -- "Non (Marche 0 / Marche 1)" --> Out["Résultat Immédiat OU Pilule 1-Tap\n[ Appliquer ] / [ Ignorer ]"]
    NeedNarrative -- "Oui (Marche 2 / 3)" --> S2Out["Synthèse Copilote (Muse Spark public/anonyme\nou GLM 5.3 ZDR si privé) → Compilation Système 0"]
    S2Out --> Out

    Out --> Feedback["Sélection Naturelle par le Terrain\n(Clic 1-Tap, trace GPS réelle, dépenses, votes)"]
    Feedback --> Night["Cycle Nocturne 'Sommeil du Cortex'\nPromotion OrOffline / Purge règles fausses"]
```

### 5.2 Le Moteur d'Intérêts Composés (« Plus Intelligente et Plus Économe Chaque Jour »)

Ce mécanisme est **obligatoire et partagé par les 13 Agents** via `src/brains/capsules/` :

1. **Escalier Frugal à 4 Marches** :
   - **Marche 0 (`0 ms`, `0 €`, local/cache)** : lecture directe d'une capsule `cortex_system0_capsules` déjà validée (`verified` ou `gold_offline`) ou d'une cellule `cortex_geo_cells_cache` fraîche.
   - **Marche 1 (`< 40 ms`, `0 €`, WASM + TS)** : exécution des équations physiques/biomécaniques et des modèles statistiques en ligne (Kalman, Bayésien, Weibull, LinUCB) sur le `CortexBlackboard`.
   - **Marche 2 (`< 800 ms`, quasi-gratuit)** : 1 appel court `Muse Spark 1.3` (`max_tokens <= 900`, `temperature: 0.2`) sur données publiques ou portrait anonymisé, **dont la sortie structurée (validée par Zod) est immédiatement enregistrée en capsule `probation`** pour ne plus jamais repayer ce cas.
   - **Marche 3 (Exception privée / Contradiction terrain)** : appel `glm-5.3-flash` ZDR sur texte privé consenti, ou re-compilation contrastive d'une capsule défaillante.

2. **Sélection Naturelle par le Terrain (Modèle Bêta-Binomial Auto-Guérissant)** :
   Chaque capsule `c` maintient deux compteurs bayésiens $(\alpha_c, \beta_c)$ initialisés à $(\alpha_0 = 2, \beta_0 = 1)$ (confiance initiale prudente `0.67`) :
   - **Signaux positifs ($\Delta \alpha$)** : proposition 1-tap `[ Appliquer ]` (`+1.0`), étape/budget/sac réalisé sur le terrain à `±15 %` de la prévision (`+1.5`), vote communautaire positif (`+1.0`).
   - **Signaux négatifs ($\Delta \beta$)** : proposition `[ Ignorer ]` (`+0.8`), édition manuelle systématique en sens inverse par le membre (`+1.2`), écart terrain `> 30 %` sur durée/coût ou incident matériel (`+2.5`).
   - **Score de survie (borne inférieure de crédibilité à 90 %)** :
     $$S_{\text{trust}}(c) = \frac{\alpha_c}{\alpha_c + \beta_c} - 1.28 \sqrt{\frac{\alpha_c \beta_c}{(\alpha_c + \beta_c)^2 (\alpha_c + \beta_c + 1)}}$$
   - **Transitions automatiques** :
     - `probation` $\to$ `verified` dès que $\alpha_c + \beta_c \ge 6$ et $S_{\text{trust}}(c) \ge 0.72$ ;
     - `verified` $\to$ `gold_offline` dès que $\alpha_c + \beta_c \ge 15$ et $S_{\text{trust}}(c) \ge 0.82$ (embarquée automatiquement dans les packs offline téléphone des membres concernés !) ;
     - Toute capsule dont $S_{\text{trust}}(c) < 0.40$ passe en `deprecated` : elle est **immédiatement désactivée**, et si le sujet est fréquent ($\ge 5$ demandes), le job nocturne relance `Muse Spark 1.3` en lui injectant le résumé chiffré de l'erreur terrain (*Distillation Contrastive*) pour produire une v2 corrigée.

3. **Mutualisation Spatiale par Cellules Géographiques** :
   - Le monde est indexé par clés de grille hiérarchiques (`grid_level`: `macro_region` `~100 km`, `meso_valley` `~15 km`, `micro_spot` `~1.5 km`) combinées à la fenêtre temporelle (heure pour radar pluie/vent, jour pour météo/ouverture refuges, saison pour coûts/biodiversité/réglementation).
   - Le premier appel d'un membre hydrate la cellule dans `cortex_geo_cells_cache` ; tous les membres suivants sur la même cellule lisent le cache en `< 3 ms` à `0` appel externe.
   - **Enrichissement citoyen (`k >= 5` membres distincts, `D-13`)** : les vitesses médianes réelles par segment, l'état réel des points d'eau et les dépenses moyennes anonymisées enrichissent la cellule et surpassent la précision des APIs publiques.

4. **Déport sur le Téléphone (`Edge-to-Device`) & Consolidation Nocturne (« Sommeil du Cortex »)** :
   - Sur mobile/web, IndexedDB (`lkdv_cortex_idb`) conserve le `ExplorerTwinV1` du membre (`< 8 Ko`), `lkdv-route-core.wasm` et les capsules `gold_offline` de ses zones actives : 90 % des évaluations courantes tournent localement sur l'appareil à `0 €` serveur.
   - Chaque nuit via `/api/cron/daily` (`cortex-nightly-sleep` ajoutée à `DAILY_CRON_TASKS`), LKDV exécute **exclusivement des opérations déterministes SQL/TS à `0` appel LLM (`< 5 s`)** conformément à l'invariant de `src/lib/cron/dailyTasks.ts` : (a) promotion `probation → verified → gold_offline` ou dépréciation `< 0.40` des capsules selon les preuves terrain du jour, (b) purge des capsules `probation` orphelines non réutilisées depuis `30 jours`, et (c) calcul déterministe des propositions proactives à `72 h`.
   - **`[Décision BillyBoy]`** La re-compilation LLM (*Distillation Contrastive* via `Muse Spark 1.3` sur capsules publiques dépréciées) est isolée dans une route séparée déclarée dans `MANUAL_ONLY_CRON_ROUTES` (`recompile-deprecated-capsules`), activable automatiquement uniquement derrière le flag `CORTEX_AUTO_DISTILL_ENABLED=true` après validation multi-utilisateurs OpenCode Go.

---

## 6. Contrat Universel des 13 Agents & Protocole du Tableau Noir

### 6.1 Arborescence cible dans le dépôt (`src/brains/`)
```text
src/brains/
├── cortex/
│   ├── types.ts                 # Contrats ExplorerTwinV1, Blackboard, Fact, Veto, Proposal
│   ├── blackboard.ts            # Exécuteur multi-passes déterministe (< 40 ms, 0 I/O réseau)
│   ├── ambiguityRouter.ts       # Détecteur Système 1 vs Système 2 + matching capsules d'intention
│   ├── lexicographicArbiter.ts  # Arbitrage strict Sécurité > Légalité > Contraintes > Préférences
│   ├── twinBuilder.ts           # Agrégation incrémentale du Jumeau Numérique (< 8 Ko)
│   └── nightlySleep.ts          # Consolidation nocturne, promotion Or & purge anti-gras
├── capsules/
│   ├── capsuleStore.ts          # Lecture/écriture Marche 0 + synchronisation IDB gold_offline
│   └── naturalSelection.ts      # Scoring Bêta-Binomial + déclencheur de distillation contrastive
├── geo-cells/
│   └── geoCellCache.ts          # Maillage spatial mutualisé + fusion agrégats citoyens (k >= 5)
├── proposals/
│   ├── proposalEngine.ts        # Anti-spam, déduplication, seuils d'utilité & application 1-tap
│   └── CortexProposalPill.tsx   # Composant UI Liquid Glass unique [ Appliquer ] / [ Ignorer ]
├── gateway/
│   └── brainAiGateway.ts        # Routage strict Muse Spark 1.3 (public/anonyme) vs GLM 5.3 ZDR
└── agents/                      # Les 13 Agents canoniques (1 dossier pur + tests par agent)
    ├── 01-geographer-traces/
    ├── 02-weather-hazards/
    ├── 03-discovery-pokedex/
    ├── 04-budget-bookings/
    ├── 05-regulations-bivouac-water/
    ├── 06-body-biomechanics/
    ├── 07-gear-kit-lifecycle/
    ├── 08-safety-sos-live/
    ├── 09-social-feed-matching/
    ├── 10-storytelling-carnets-media/
    ├── 11-trust-moderation-privacy/
    ├── 12-progression-xp-shop/
    └── 13-admin-ops/
```

### 6.2 Contrat TypeScript strict de chaque Agent
Chaque agent implémente exactement la même interface isomorphe (exécutable dans un navigateur offline, un Web Worker ou un Cloudflare Worker) :
- `id` & `version` : identifiant stable versionné (ex. `'agent-04-budget@1.0.0'`).
- `triggers` : événements et intentions qui réveillent l'agent (un agent non concerné coûte `0 ms`).
- `sense(ctx)` : lit uniquement le `ExplorerTwinV1`, les cellules `geoCellCache` et ses capsules `Système 0` préchargées.
- `solve(blackboard)` : fonction **100 % pure et déterministe (`< 5 ms`, zéro appel réseau)** qui lit les faits déjà posés par les autres agents sur le `Blackboard`, exécute ses équations scientifiques et y dépose :
  - des `BrainFact[]` typés avec intervalle de confiance et provenance (`measured` | `estimated` | `capsule_gold` | `unavailable`),
  - d'éventuels `HardVeto[]` non négociables (ex. nuit sous `T_limit` du duvet, parc national interdit au bivouac, pente avalancheuse, violation RGPD/Strava),
  - des `CandidateAction[]` chiffrées.
- `learn(feedbackEvent)` : met à jour ses paramètres mathématiques (Kalman, Weibull, LinUCB, Bêta-Binomial) en `< 1 ms`.
- `distillPrompt(unsolvedCase)` *(optionnel, serveur)* : génère le prompt anonymisé minimal permettant à `Muse Spark 1.3` de compiler une nouvelle capsule `Système 0` validée par schéma Zod.

### 6.3 Protocole de négociation inter-agents sur le Tableau Noir (Max 3 passes, `< 40 ms`)
Au lieu de faire dialoguer des LLMs lentement, le `CortexBlackboard` exécute jusqu'à **3 passes déterministes** :
- **Passe 1 (Perception & Contraintes Physiques)** : *Météo (02)*, *Géographe (01)*, *Réglementation/Eau (05)*, *Corps (06)* et *Confiance/Privacy (11)* posent la réalité du terrain, de la physiologie et des droits.
- **Passe 2 (Adaptation Équipement, Activités, Sécurité & Budget)** : *Matériel (07)* réagit à la météo et à la durée ; *Corps (06)* ajuste l'effort au poids réel du sac ; *Découverte (03)*, *Budget (04)* et *Sécurité (08)* proposent ou adaptent les options selon les vetos posés en Passe 1.
- **Passe 3 (Résolution des Conflits & Arbitrage)** : si un conflit subsiste (ex. *duvet insuffisant pour `-6 °C`*), `lexicographicArbiter` compare les solutions réparatrices chiffrées posées en Passe 2 (ex. *Option A : refuge gardé à `22 €` à `+1,8 km`* vs *Option B : emprunter un duvet `-5 °C` au Club*) et prépare soit le résultat optimal, soit la proposition 1-tap.

---

## 7. Synthèse des 13 Agents & Carte d'Unification Anti-Dette

> Le détail complet par agent (équations exactes, tables lues, 35+ APIs et exemples de capsules) figure dans [CORTEX_AND_13_AGENTS.md](../../01-architecture/CORTEX_AND_13_AGENTS.md).

| # | Agent-Cerveau | Cœur Scientifique & Modèles (`0 €`) | APIs Externes Clés (Mutualisées) | Anciens moteurs absorbés & supprimés (Règle Anti-Dette) |
| :-: | :--- | :--- | :--- | :--- |
| **01** | **Géographe, Traces & Multimodal** | `lkdv-route-core` WASM (A*, pentes), TDTOPTW-FR + ALNS, DP sentiers nommés, HMM map-matching | OSM/Overpass, Waymarked Trails, IGN RGE ALTI, AWS Terrarium DEM, Valhalla/BRouter, Transitous GTFS, OpenAIP, OpenSeaMap | `compas/engine/{trailRoute,rail}`, `explorer-v2/routing/tsFallbackEngine`, `navigation/rerouteEngine`, `trips/engine/segmentEngine` |
| **02** | **Météo, Ciel & Risques Naturels** | Gradient adiabatique, vent crête, stress thermique WBGT/Windchill, NOAA solaire offline, pentes `> 30°`, indice Bortle/Kp | Open-Meteo (AROME/ECMWF/GFS), RainViewer, Blitzortung, GloFAS/Vigicrues, NASA FIRMS/EONET, BERA/EAWS, MeteoAlarm, NASA VIIRS | `explorer-v2/adaptive/environment` (extrait vers `brains/02`), `/api/planning/weather` logique dupliquée |
| **03** | **Découverte, Activités & Pokédex** | Bandit contextuel LinUCB 16D, saisonnalité phénologique bayésienne, déduplication spatiale POI | iNaturalist, GBIF, Xeno-canto, Wikidata/IUCN, DATAtourisme, OpenTripMap, Ticketmaster, Viator, Travelpayouts, Awin/Manawa, Tiqets, Civitatis | `pays/recommendations/recommendationEngine`, `compas/v6/engine/recommendationsEngine`, `compas/v6/brain/corridorEnrichmentEngine` |
| **04** | **Budget, Coût Réel & Réservations** | Solveur d'allocation multi-paliers (`0 €` / `Calibré` / `Confort`), parité pouvoir d'achat, péages/carburant, arbitrage prêt/loc/achat | Nuitée Connect (LiteAPI), RouteStack, Viator/affiliés, Frankfurter (devises), Radical Storage / Bounce | `trips/engine/budgetEngine`, `hub/mobile/budgetEngine`, `compas/v6/brain/bookingAutoSelector` |
| **05** | **Réglementation, Bivouac, Eau & Formalités** | Graphe d'autonomie hydrique, règles légales géospatiales par polygone/pays, filtre IATA cabine (`cabinAllowed`) | WDPA / Parcs Nationaux, `refuges.info`, OSM `drinking_water`/`spring`, référentiels visas/prises/courant | `compas/v6/engine/bivouacRegulations`, `explorer-v2/redesign/proximityResupplyEngine`, `hub/mobile/docsEngine` |
| **06** | **Corps, Biomécanique & Capteurs (48 Sports)** | Minetti, Looney, Weyand, Vecchiato MOVE, Banister CTL/ATL/TSB + DOMS excentrique 60h, Kalman 1D montée/descente/sac, UIAA acclimatation, déduplication FIT 3-niveaux | Apple HealthKit, Health Connect, Garmin/Coros/Suunto, Web/Native BLE GATT *(Strava isolé hors IA/collectif)* | `hiking/intelligence/HikerProfileEngine`, `compas/v6/brain/coupledFatigue`, doublons de `adventure-intelligence/domain/fatigue` |
| **07** | **Matériel, Kit Studio 3D & Cycle de Vie** | `LKDV_GEAR_TAXONOMY`, thermique multicouches, masse sac dynamique $W_d^{\text{pack}}$, survie d'usure **Weibull**, partage kit groupe (`D-24`) | Catalogue `shop_products`, stocks prêts `materiel_loans` / clubs | **Les 2** `shakedownEngine.ts` (`materiel/domain` & `gear/services`), `trips/engine/{contextualKitEngine,kitCompletenessEngine}`, `hub/mobile/gearEngine` |
| **08** | **Sécurité, Waze Outdoor & SOS** | Point de non-retour solaire/météo, détection véhicule `> 35 km/h` / chute / immobilité, Mode Survie `< 15 %`, conversion DD/DMS/MGRS offline | Secours OSM (`mountain_rescue`, `defibrillator`), SMS 114 / appel 112 natif, Beacon Supabase | `hiking/safety/SafetyEngine`, `hiking/engine/HikeAlertEngine`, `hub/mobile/safetyEngine` |
| **09** | **Pertinence Sociale, Fil, Reels & Clubs** | Scoring d'affinité multi-objectifs sain (inspiration × proximité × sport × fraîcheur, zéro rage-bait), matching de cordée compatible en allure/niveau | Graphe interne `community_posts`, `stories`, `clubs`, `club_events`, `user_follows` | Tris chronologiques/ad-hoc dispersés, **les 3 moteurs de groupe** (`compas/v6/engine/groupEngine`, `hub/mobile/{groupeEngine,teamEngine}`) |
| **10** | **Storytelling, Carnets & Médias** | Détection de temps forts (sommets, pauses panoramas, Pokédex), clustering spatio-temporel photos, `stripImageMetadata` EXIF | `outingHandoff.ts`, médias `carnet-media` / `outing-media` | `trips/engine/carnetConversionEngine`, `hub/mobile/journalEngine`, services narratifs dispersés (`HikeNarrativeService`) |
| **11** | **Confiance, Modération, Anti-Triche & Vie Privée** | Physique segment multi-sports (`antiCheatEngine`), consensus bayésien pondéré par fiabilité membre, masquage `epzEngine` + floutage `250 m` + garde Art. 9 / Strava | Règles `discovery-activities`, `club_reports`, `post_reports`, `adventure_data_consents` | Filtres de modération isolés, duplications de gardes de visibilité |
| **12** | **Progression, Défis XP & Boutique** | Calibrage adaptatif de difficulté des défis (`flow zone` +10–15 % au-dessus du niveau courant), attribution XP sans double comptage, pertinence `ProductGlassCard` | `docs/progression/2.0/rules-registry.json`, `loyalty_*`, `affiliationRanking` | Logiques d'éligibilité XP dupliquées hors `compte/progression` |
| **13** | **Back-Office, Catalogue & Tour de Contrôle (`/admin`)** | Pré-remplissage déterministe + `Muse Spark` public (SKU/TVA/kits/guides pays), détection de dérive (`MAE > 15 %`), audit économie tokens/APIs | `/api/admin/snapshot`, `ai_usage_daily`, `cortex_system0_capsules`, `ops_daily_reports` | Anciens helpers admin dispersés (en extension propre de `admin/engine/prefillEngine.ts`) |

---

## 8. Modèle de Données, Effacement RGPD Art. 17 & Sécurité (Chantier 1)

### 8.1 Réutilisation maximale de l'existant & Alignement AIPD A14 (`[Décision BillyBoy]`)
Le Cortex **réutilise directement** :
- `public.user_performance_profiles` & `public.performance_observations` (profils Kalman & observations terrain) ;
- `public.compas_user_learning_state` & `public.compas_feedback_events` (état LinUCB 16D, Bradley-Terry et journal de feedback) ;
- `public.adventure_data_consents` & les verrous SQL existants (`adventure_data_consents_external_readiness_disabled` et `activity_sessions_rgpd_art9_guard` de la migration `20261201090000`), **maintenus intacts** : conformément à l'AIPD A14 et à `ConsentSettingsSheet.tsx`, aucune donnée médicale/santé Art. 9 (FC, VFC/HRV, sommeil, séances `rgpd_art9_sensitive` / réhab douleur) n'est stockée dans `cortex_explorer_twins` ni transmise à un LLM externe (même ZDR) ; ces grandeurs restent **100 % confinées au calcul déterministe local/personnel de Marche 1** ;
- `public.ai_usage_daily` (suivi des quotas `heavy` / `fast`).

### 8.2 Les 4 seules nouvelles tables du Socle Cortex (RLS stricte + Conformité `gdprDelete` / `gdprExport`)
> **Note DDL vs FK utilisateur (`[Décision BillyBoy]`)** : conformément à `[DB-01]`, tout `DROP TABLE ... CASCADE` est strictement interdit dans les migrations. En revanche, pour garantir le droit à l'effacement RGPD Art. 17 (`src/server/gdprDelete.ts` qui exécute `supabase.auth.admin.deleteUser(userId)` puis vérifie `0` ligne résiduelle), les tables liées à `auth.users(id)` utilisent `ON DELETE CASCADE` comme les 31 tables de `GDPR_USER_TABLES`, sont enregistrées dans `GDPR_USER_TABLES` + `GDPR_OPTIONAL_TABLES` (`GDPR_EXPORT_SCHEMA_VERSION = 'a14-v4'`), et `gdprDelete.ts` est enrichi pour purger explicitement avant `deleteUser` les 3 tables préexistantes `compas_*` en `RESTRICT`.

1. **`public.cortex_explorer_twins`** (`user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE`) :
   - `twin_version integer`, `twin_payload jsonb` (plafonné `< 8 192 octets`, **zéro donnée santé Art. 9**, séparé en deux sous-vues : `localMetrics` toutes sources perso pour la Marche 1 vs `aiCleanMetrics` excluant strictement `source_origin = 'strava_api'` pour les Marches 2/3 et le collectif), `etag text`, `updated_at timestamptz`.
   - **RLS** : `SELECT` uniquement par `(select auth.uid()) = user_id` ; écriture via service serveur vérifié.
2. **`public.cortex_system0_capsules`** (`id uuid PRIMARY KEY`) :
   - `agent_id text`, `capsule_kind text`, `scope_key text UNIQUE`, `trust_tier text CHECK (trust_tier IN ('probation','verified','gold_offline','deprecated'))`, `alpha double precision DEFAULT 2.0`, `beta double precision DEFAULT 1.0`, `trust_score double precision`, `compiled_payload jsonb` (**100 % public / zéro PII / zéro texte libre utilisateur**), `source_model text`, `tokens_saved_count bigint DEFAULT 0`, `last_used_at timestamptz`, `expires_at timestamptz`.
   - **RLS** : `SELECT` autorisé pour `authenticated` et `anon` uniquement sur `trust_tier IN ('verified', 'gold_offline')` ; écriture/mutation exclusivement `service_role`.
3. **`public.cortex_geo_cells_cache`** (`cell_key text PRIMARY KEY`) :
   - `grid_level text`, `layer_kind text`, `window_bucket text`, `payload jsonb` (coordonnées sensibles bivouacs déjà floutées `>= 250 m`, agrégats collectifs calculés hors Strava et uniquement si `distinct_users >= 5`), `distinct_users integer DEFAULT 0`, `fetched_at timestamptz`, `expires_at timestamptz`.
   - **RLS** : `SELECT` public sur lignes non expirées ; écriture `service_role`.
4. **`public.cortex_proactive_proposals`** (`id uuid PRIMARY KEY`) :
   - `user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE`, `surface text`, `target_entity_type text`, `target_entity_id uuid`, `agent_ids text[]`, `priority text CHECK (priority IN ('safety','high_value','tip'))`, `headline text`, `impact_summary text`, `action_patch jsonb`, `capsule_id uuid REFERENCES public.cortex_system0_capsules(id) ON DELETE SET NULL`, `status text CHECK (status IN ('pending','applied','ignored','expired')) DEFAULT 'pending'`, `created_at timestamptz`, `resolved_at timestamptz`, `expires_at timestamptz`.
   - **RLS** : `SELECT` et `UPDATE (status, resolved_at)` strictement réservés à `(select auth.uid()) = user_id` ; budget anti-spam dur : **maximum 2 propositions `pending` simultanées par voyage/sortie** (hors priorité `'safety'`).

---

## 9. Garde-Fous Légaux, Éthiques & Résilience

1. **Cloisonnement Strava double-vue sans pénaliser les membres multi-sources (`[Décision BillyBoy]`)** : si un membre possède à la fois des activités Strava (`source_origin = 'strava_api'`) et des sorties natives LKDV / Garmin / HealthKit / GPX, son `ExplorerTwinV1` maintient deux agrégats étanches : `localMetrics` (toutes sources, utilisé uniquement par la Marche 1 déterministe personnelle) et `aiCleanMetrics` (calculé exclusivement sur les sessions hors Strava, seul autorisé vers les Marches 2/3, les capsules et les cellules citoyennes). Ainsi, un membre ayant connecté Strava conserve toute la magie IA sur ses activités natives sans jamais contaminer un prompt ou un modèle avec une donnée Strava.
2. **Verrou RGPD Art. 9 & Séances sensibles** : les verrous existants (`activity_sessions_rgpd_art9_guard` et `adventure_data_consents_external_readiness_disabled`) restent strictement appliqués : FC, VFC/HRV et douleur réhab sont traités à **100 % en Marche 1 déterministe** (0 envoi LLM externe, 0 présence dans `cortex_explorer_twins`, conformité totale `TEST-A14-GDPR-EXPORT-01`).
3. **Protection anti-surtourisme & vie privée spatiale** : l'Agent 11 s'exécute en verrou final obligatoire du Tableau Noir — aucune capsule ni cellule géo ne peut persister un point dans une `user_privacy_zone` (`epzEngine`) ni un bivouac non officiel à une précision `< 250 m`.
4. **Anti-empoisonnement des capsules** : un seul utilisateur ne peut faire varier $(\alpha_c, \beta_c)$ d'une capsule partagée qu'une seule fois par `scope_key` et par période de 30 jours (déduplication par hash `HMAC(user_id, capsule_id)` côté serveur), empêchant toute manipulation coordonnée.

---

## 10. Feuille de Route des 5 Chantiers & Validation

### 10.1 Découpage séquencé (chaque chantier livre de la valeur prouvée en prod)
1. **Chantier 1 — Socle `LKDV Cortex` + Agent Pilote `02-weather-hazards` (`[Décision BillyBoy]`)** :
   - Migration SQL des 4 tables `cortex_*` + intégration `gdprExport` (`a14-v4`) & `gdprDelete` ;
   - `ExplorerTwinV1` double-vue (`localMetrics` / `aiCleanMetrics`, `< 8 Ko`, cache IndexedDB offline) ;
   - `CortexBlackboard` (`< 40 ms`), `lexicographicArbiter`, `ambiguityRouter` (Système 1 / Système 2 ZDR) et `brainAiGateway` (`Muse Spark 1.3` public structuré + `GLM 5.3 ZDR` texte libre, fail-closed sans NVIDIA sur privé) ;
   - Moteur d'Intérêts Composés (`capsuleStore`, sélection Bêta-Binomiale `naturalSelection`, `geoCellCache`, tâche déterministe `cortex-nightly-sleep` dans `/api/cron/daily` + route manuelle/flaggée `recompile-deprecated-capsules`) ;
   - **Agent Pilote de bout en bout = `02-weather-hazards`** (avec absorption/suppression immédiate de la logique météo dupliquée dans `/api/planning/weather` et extraction propre de `explorer-v2/adaptive/environment.ts`, + 3 adaptateurs légers lecture-seule *Géographe*, *Corps*, *Matériel* pour valider l'arbitrage inter-agents à 4 agents `< 25 ms`) ;
   - Composant Liquid Glass `CortexProposalPill` (`[ Appliquer ] / [ Ignorer ]`) branché sur `/hub` (mutation réelle d'horaire/étape via `PATCH /api/compas/plan` en harmonie avec `CompasFieldCockpitCard`) et sur `/explorer` (workspace `?compas=1` & préparation de trace).
   - *Règle Anti-Dette séquencée* : les anciens moteurs v1 des 12 autres domaines restent actifs tant que leur agent remplaçant n'est pas livré, et sont **obligatoirement supprimés dans le commit exact du Chantier (2, 3, 4 ou 5) qui livre cet agent**.
2. **Chantier 2 — Escouade Aventure (Agents 01, 02, 03, 04)** : fusion dans Compas, Explorer et Hub + suppression des 5 anciens cerveaux d'itinéraire et des 3 anciens moteurs budget/recommandations.
3. **Chantier 3 — Escouade Terrain, Corps & Sac (Agents 05, 06, 07, 08)** : couplage des 48 sports, usure Weibull sur `LKDV_GEAR_TAXONOMY`, bivouac légal/eau et sécurité SOS/Waze outdoor + suppression des anciens `shakedownEngine` et moteurs dupliqués.
4. **Chantier 4 — Escouade Social, Création & Rétention (Agents 09, 10, 11, 12)** : classement intelligent du Fil/Stories/Reels, matching Clubs/cordées, pré-montage Carnets, anti-triche/modération et défis XP adaptatifs.
5. **Chantier 5 — Agent Back-Office & Tour de Contrôle `/admin` (Agent 13)** : cockpit temps réel de précision des 13 agents, taux de hit Marche 0 (tokens/APIs économisés), capsules promues/dépréciées et pré-remplissage catalogue/pays.

### 10.2 Banc d'Oracles & Critères d'Acceptation du Chantier 1
- **Latence** : exécution complète d'un cycle `CortexBlackboard` à 4 agents `< 25 ms` en test de charge local et `< 5 ms` sur hit Marche 0.
- **Économie prouvée** : une demande atypique soumise 2 fois de suite appelle `Muse Spark 1.3` à l'essai #1, compile la capsule, et s'exécute en **`0` appel HTTP IA** à l'essai #2.
- **Auto-guérison prouvée** : après simulation de 5 retours terrain contradictoires / clics `[ Ignorer ]`, la capsule passe automatiquement en `deprecated` et cesse d'être servie.
- **Sécurité & Conformité** : tests unitaires bloquants prouvant `0` fuite `strava_tainted`, `0` envoi `personal`/`health` vers `muse-spark-1.3-contributor`, `0` violation Design Bible (`npm run design:check && npm run design:audit`).

---

## 11. Ce qui est laissé à l'appréciation de l'implémenteur (Décisions Builder)

Les détails purement techniques suivants sont délégués à la phase de planification/code tant qu'ils respectent les invariants ci-dessus :
- Le format exact de hachage spatial des clés `cell_key` (grille géohash 5/6/7 caractères ou index tuile `z/x/y` aligné sur nos tuiles DEM Terrarium `z10`/`z13`) ;
- Le schéma interne d'indexation IndexedDB (`Dexie` déjà présent ou store IDB natif léger comme dans Explorer v2) pour le miroir offline de `ExplorerTwinV1` et des capsules `gold_offline` ;
- Les seuils exacts de tokens/caractères déclenchant `ambiguityRouter` entre intention structurée directe et passe Système 2, tant que le budget global reste sous les plafonds de `aiBudget.ts`.
