# SKILLS_REGISTRY.md — Routeur de Skills & Auto-Promotion LKDV
<!-- Budget max : 100 lignes | L'agent choisit automatiquement les skills ici sans que le fondateur ait à les nommer -->

## Skills de Démarrage (Déclenchement Automatique)

| Situation détectée | Skill / Outil à activer automatiquement | Quand |
| :--- | :--- | :--- |
| Nouvelle feature, refonte, idée créative ou architecture | **`/brainstorming`** + **`/plan`** | Toujours avant d'écrire du code non trivial |
| Librairie, framework, API (Next 15, React 19, MapLibre, Supabase, Three.js, Capacitor) | **`context7-mcp`** (`resolve-library-id` + `query-docs`) | Avant d'écrire/debugger du code dépendant d'une lib |
| Algorithme complexe, physio sport, GIS, perf, concurrence, pattern avancé | **Recherche Web / Papiers scientifiques / GitHub** (`search_web`) | Avant d'inventer dans le vide — apprendre des meilleurs |
| UI, écran, composant, design polish ou audit visuel | **`docs/06-design-system/DESIGN_SYSTEM.md`** (`Carnets` + `Clubs`) + `frontend-ui-engineering` / `impeccable` | Systématiquement pour toute touche UI |
| Bug, régression, test cassé ou comportement inattendu | **`systematic-debugging`** / **`debugging-and-error-recovery`** | Cause racine d'abord, jamais de patch aveugle |
| Vérification visuelle live d'une page/app web | **`browser` subagent** (`Model="flash"`) | Après tout changement UI/route sur `http://localhost:3001` |
| Tâche complexe nécessitant validation avant clôture | **`verification-before-completion`** | Preuve réelle (tests/build/QA) avant d'affirmer "fini" |
| Travail parallèle sur plusieurs modules | **`~/LKDV/scripts/spawn-agent-slot.sh`** (`~/LKDV/worktrees/`) | Dès que 2+ chantiers indépendants tournent en même temps |

## Skills & Patterns Promus (Auto-Découverts)
<!-- Règle d'auto-promotion (Hermes) :
Quand une tâche complexe amène à découvrir un excellent skill (marketplace, GitHub, doc) ou un pattern qui fait gagner un temps majeur sur LKDV :
1. Le tester et valider sur un cas réel LKDV.
2. Stocker sa fiche courte dans ~/LKDV/library/skills/ ou ~/LKDV/library/patterns/.
3. Ajouter une ligne ici (nom, source, déclencheur). Purger si inutilisé > 60 jours. -->

- **`lkdv-3d-map-assets`** (local) — Pipeline Meshy AI + `gltf-transform` Draco/WebP + Three.js r186 pour dioramas 3D carte.
- **`explorer-gis-architecture`** (local) — Hiérarchie multi-échelles, budgets GPU 60 FPS et déchargement HUD GPS temps réel.
- **`global-open-apis-catalog`** (local) — Catalogue strict `0 €` (Waymarked Trails, Overpass, Open-Meteo, AWS Terrarium DEM, NOAA).
- **`glisse`** (`.claude/skills/glisse`, npm `glisse@1.0.2`, MIT, github 0kzh/glisse @91ea5e9) — Liquid Glass React (Glass, TabBar, SegmentedControl, Sheet, Switch…). **Installé, pas encore validé sur un écran LKDV.** Garde-fous : forcer `data-theme="light"` (sinon suit le dark système → viole 100 % clair), thémer via `--lg-fill: #226148` / `--lg-on`, ne pas remplacer les 7 blocs canoniques ni `CapsuleTabs` sans arbitrage, marquer la carte/photo `data-glisse-backdrop`.
- **`impeccable`** (`.claude/skills/impeccable` + 5 agents `impeccable-*` + hooks `.claude/settings.json`, pbakaus/impeccable v4.13.1 @fd00b34, Apache-2.0) — `/impeccable critique|audit|polish|harden…` + détecteur anti-slop (moteur Rust local, téléchargé au 1er run, SHA-256 épinglé). Hooks : PostToolUse Edit/Write (5 s) + Stop (30 s). Garde-fou : notre vérité design reste `docs/06-design-system/` — avant `/impeccable init|document`, lui faire lire ces 5 volets, ne pas laisser un `DESIGN.md` racine concurrent.
