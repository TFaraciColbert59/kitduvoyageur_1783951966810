# Charte Obligatoire de Performance, Sécurité & Accessibilité — Standard Instagram (45 Pages LKDV)

> **Date** : 2026-12-01  
> **Projet** : Le Kit du Voyageur (LKDV — Next.js 15.5 App Router · React 19 · Tailwind v4 · MapLibre GL JS v5 · Three.js r186 · Supabase Postgres/PostGIS · Capacitor 8 iOS/Android)  
> **Ambition** : **Au minimum la réactivité, la fluidité et la fiabilité perçue d'Instagram sur les smartphones les plus utilisés en France, en Europe et dans le monde — budget strict `0 €`.**  
> **Périmètre** : **100 % de l'application — les 45 routes `src/app/**/page.tsx` + coque globale + APIs + Supabase + Capacitor natif.**

---

## 1. Philosophie d'Ingénierie (Standard Instagram / Meta Mobile)

Ce qui fait qu'Instagram paraît instantané — même sur un téléphone milieu de gamme en 4G — ne vient pas d'un miracle matériel, mais de **6 règles d'ingénierie strictes** que LKDV doit adopter comme loi interne :

1. **« Typical Phone First » (Milieu de gamme comme porte d'acceptation)** : un écran validé uniquement sur iPhone 16 Pro en Wi-Fi échoue en production. Le gate PASS/FAIL est un **Samsung Galaxy A55/A56** ou **Xiaomi Redmi Note 13/14** en 4G (CPU bridé 4×).
2. **Cache L1/L2 avant le réseau (`< 100 ms` perçu)** : au basculement d'onglet ou au retour arrière, l'écran peint immédiatement les dernières données connues (cache mémoire / IndexedDB / `bfcache`), puis revalide silencieusement en arrière-plan. Aucun écran blanc, aucun skeleton de 2 secondes sur un onglet déjà visité.
3. **Scroll « zéro-allocation » à 60/120 FPS verrouillés** : virtualisation stricte des flux longs, recyclage DOM, animations exclusivement sur `transform` et `opacity`, plafond strict sur les surfaces `backdrop-filter` simultanées pour ne jamais saturer le GPU mobile (WKWebView / Skia).
4. **Démarrage étagé & Lazy-Loading agressif** : seules les données et le JS visibles au-dessus de la ligne de flottaison (First Screen) sont chargés avant LCP. Tout le reste (drawers fermés, 3D Three.js, graphiques Recharts, éditeurs, télémétrie, scripts tiers) est différé après le premier paint utile ou à la demande.
5. **Médias calibrés au pixel près** : formats AVIF/WebP responsifs (`srcset`/`sizes`), dimensions exactes au viewport (jamais un PNG de 3 Mo dans une vignette de 360 px), décodage asynchrone (`decoding="async"`), `fetchPriority="high"` uniquement sur l'image LCP, `loading="lazy"` ailleurs, et préchargement prédictif des 2–3 cartes suivantes uniquement.
6. **Mesurer avant, mesurer après, rejeter toute régression** : aucune optimisation n'est gardée sur une impression. Chaque changement est validé par métriques reproductibles (LCP, INP, CLS, FPS, transfert KB, TTFB, RAM, axe-core, CSP).

---

## 2. Matrice des Smartphones de Référence (2025–2026)

Ancrée sur les parts de marché réelles (**France** : Apple ~36 %, Samsung ~34 %, Xiaomi ~15 % → ~85 % du parc ; **Europe** : Samsung ~35 %, Apple ~31 %, Xiaomi ~15 % ; **Monde** : Samsung ~22 %, Apple ~21–28 %, Xiaomi ~11 %).

| Tier | Smartphones Représentatifs | Profil Matériel | Profil de Simulation (Audit & CI) | Rôle dans le Gate Qualité |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 1 — Flagship** | iPhone 16 Pro / 15 Pro / 15, Galaxy S24/S25 | A17–A18 / Snapdragon 8 Gen 3, 6–12 Go RAM, OLED 60–120 Hz | `390×844` (3× DPR), CPU 1×, Wi-Fi / 5G (`30 Mbps`, `20 ms RTT`) | Validation **120 Hz ProMotion**, confort natif iOS (iPhone de Tony). |
| **Tier 2 — Milieu de Gamme (GATE PRINCIPAL)** | **Samsung Galaxy A55 / A56**, **Xiaomi Redmi Note 13 / 14 (Pro)** | Exynos 1480–1580 / Snapdragon 685–7s / Dimensity 7025, 6–8 Go RAM, 120 Hz AMOLED | `390×844` (2.75–3× DPR), **CPU 4× throttle**, **4G réelle (`9 Mbps down / 1.5 Mbps up`, `70 ms RTT`)** | **PORTE OBLIGATOIRE PASS/FAIL** : aucune page n'est déclarée validée si elle échoue sur Tier 2. |
| **Tier 3 — Plancher Terrain / Entrée de Gamme** | **Samsung Galaxy A15 / A17**, **iPhone SE 3 / iPhone 13** | Helio G99 / A15, **4 Go RAM**, 60–90 Hz | `360×800` / `375×667`, **CPU 6× throttle**, **4G lente (`1.6 Mbps`, `150 ms RTT`)** + **Mode Hors-Ligne** | **Plancher de survie & sécurité montagne** : zéro crash OOM, zéro page bloquée, dégradation fluide (glass réduit, mode terrain offline). |

---

## 3. Diagnostic Complet de l'Application Actuelle (Baseline au 2026-12-01)

> **Distinction cruciale Dev vs Prod** : Sur l'iPhone en test local (`http://192.168.1.34:3001`), Next.js tourne en mode **dev Turbopack** (JS non minifié, React StrictMode double-renders, `_next/static` en `no-store`). Cela amplifie la lenteur ressentie — **MAIS** l'audit statique, serveur et base de données prouve **10 causes racines structurelles de production** qui expliquent pourquoi l'app est aujourd'hui loin du niveau Instagram même en build prod.

### 3.1 Les 10 Causes Racines Globales Mesurées

| # | Domaine | Mesure Exacte Actuelle (Baseline) | Preuve / Fichier | Impact Utilisateur |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Images non optimisées** | **`images: { unoptimized: true }`** + **`276` balises `<img>` brutes** (`144` sans `loading="lazy"`, `2` sans `alt`) vs seulement `23` fichiers `next/image`. **`public/` pèse `41.00 Mo`** (912 fichiers), dont `camp-golden.png` (**`3,092 Ko`**), `backpack.png` (**`2,690 Ko`**), `logo.png`/`icon.png`/`apple-icon.png` (**`551 Ko × 4`**). | [next.config.mjs](file:///Users/fr168256/LKDV/repo/next.config.mjs#L41-L52) | Téléchargement multi-mégaoctets en 4G, pics RAM de décodage image, LCP détruit. |
| **2** | **Taxe CSS Globale** | **`20` feuilles CSS importées dans le Root Layout = `448.5 Ko` raw** payés sur **TOUTES les 45 routes** (dont `community-feed.css` `104 Ko`, `carnet-profile.css` `58.6 Ko`, `community-social.css` `51.4 Ko`, `tokens.css` `52.4 Ko`, `liquid-ios27.css` `36.2 Ko`, `liquid-glass.css` `35.5 Ko`). Total repo : `110` fichiers CSS = **`2,627 Ko` raw**. | [layout.tsx](file:///Users/fr168256/LKDV/repo/src/app/layout.tsx#L5-L24) | Parsing CSS bloquant le FCP, recalcul de style lourd à chaque interaction DOM sur chaque page. |
| **3** | **Saturation GPU (`backdrop-filter`)** | **`1,279` déclarations `backdrop-filter`** dans 110 fichiers CSS (`98` dans le seul `community-feed.css`, `51` dans `liquid-glass.css`, `44` dans `liquid-ios27.css`). Seulement `17/110` fichiers gèrent `prefers-reduced-transparency` et `71/110` `prefers-reduced-motion`. | `src/styles/*.css` | Chutes sous 25–35 FPS au scroll sur Galaxy A55/A15 et chauffe GPU sur WKWebView iOS. |
| **4** | **Monolithes JS Clients & Double Moteur Carto** | **`1,350 / 3,735` fichiers (`36 %`) en `"use client"`**. Monolithes massifs : `compte-liquid-glass-v8-runtime.js` (**`344 Ko / 6,074L`**), `club-liquid-glass-v8-runtime.js` (**`287 Ko / 4,990L`**), `ExplorerV2.tsx` (**`269 Ko / 7,688L`**), `SheetContent.tsx` (`165 Ko`), `CompasLivingWorkspace.tsx` (`144 Ko`), `CompasSheets.tsx` (`139 Ko`), `MapStage.tsx` (`123 Ko`), `MessagesScreen.tsx` (`103 Ko`). Librairies lourdes : `framer-motion` (`120` fichiers), `maplibre-gl` (`31`), `three` (`20`), `recharts` (`14`), **`leaflet` (`2` fichiers — double moteur carto!)**. | `src/features/explorer-v2/`, `src/components/compte/`, `src/components/clubs/` | Long Tasks > 200 ms à l'hydratation, INP lent, pression mémoire JS. |
| **5** | **Annulation en cascade du Cache React Query & Providers globaux** | **11 Context Providers** imbriqués dans `layout.tsx`. Surtout, `ReactQueryProvider` recrée un nouveau `QueryClient` quand `identity` passe de `'pending'` à `'user:<id>'` (`useMemo(..., [identity])`) → **annule toutes les requêtes lancées pendant l'hydratation et relance un cycle réseau complet !** + `NavigationBar` en `ssr: false` (barre basse absente du SSR HTML). | [ReactQueryProvider.tsx](file:///Users/fr168256/LKDV/repo/src/components/ReactQueryProvider.tsx#L22-L43), [MobileNavWrapper.tsx](file:///Users/fr168256/LKDV/repo/src/components/mobile-nav/MobileNavWrapper.tsx#L11-L14) | Double waterfall au chargement à froid + saut visuel de la tab bar. |
| **6** | **Cascades SSR & Pages Pure-Client** | `/hub` bloque `2,325 ms` warm TTFB (`173.4 Ko` HTML) sans aucun `<Suspense>` (`await getHubCockpitAdventureData()` puis `await loadCockpit(data)`). `/explorer` précharge **`countries.geojson` (`984 Ko`)** dès le `<head>` ! Les routes phares `/communaute`, `/compte`, `/clubs/[id]`, `/messagerie`, `/profil`, `/profil/[id]`, `/panier`, `/checkout` sont 100 % `'use client'` sans données initiales SSR. `/clubs/[id]` monte un `<ClubPrivatePostsPanel>` caché dans `.sr-only`. | [hub/page.tsx](file:///Users/fr168256/LKDV/repo/src/app/hub/page.tsx#L53-L73), [explorer/page.tsx](file:///Users/fr168256/LKDV/repo/src/app/explorer/page.tsx#L54), [clubs/[id]/page.tsx](file:///Users/fr168256/LKDV/repo/src/app/clubs/[id]/page.tsx#L20-L22) | TTFB catastrophique sur `/hub`, blank-then-spinner sur les onglets sociaux/compte, parse 1 Mo sur `/explorer`. |
| **7** | **`bfcache` tué par `Cache-Control: private, no-store`** | `/hub/:path*`, `/compte/:path*`, `/carnets/:path*`, `/groupes/:path*` envoient `private, no-store`, empêchant iOS Safari/WKWebView et Chrome Android de restaurer instantanément la page précédente au swipe-back (contrairement à `/messagerie` qui utilise déjà `private, no-cache, must-revalidate`). | [next.config.mjs](file:///Users/fr168256/LKDV/repo/next.config.mjs#L184-L205) | Chaque retour arrière recharge entièrement la page au lieu d'être instantané (`< 50 ms`). |
| **8** | **Base de Données Supabase (RLS & Indexation)** | Audit live sur `icxyvwzfjbflcbqukpfz` (384 tables) : **`326` warnings `multiple_permissive_policies`** (RLS réévaluée en `OR` multiple par ligne), **`46` warnings `auth_rls_initplan`** (`auth.uid()` évalué par ligne au lieu de `(select auth.uid())`), **`202` `unindexed_foreign_keys`**, **`219` `unused_index`**, **`213` appels `.select('*')`** dans le code. `seq_scan` massifs sur `group_members` (`196k`), `trips` (`151k`), `alerts` (`148k`), `product_ownership` (`69k`). | Supabase Advisors (2026-12-01) | Latence DB croissante sous charge, surconsommation CPU/RAM Postgres et payload JSON obèse. |
| **9** | **Sécurité & Scripts Morts** | **`3` erreurs `security_definer_view`** (`hike_sessions_participant`, `public_profiles`, `hike_sessions_public`), **`154` fonctions `SECURITY DEFINER` exécutables** (`28 anon`, `126 authenticated`), **`6` `materialized_view_in_api`**, **`auth_leaked_password_protection` désactivée**, `CSP_MODE` encore en `Report-Only` avec `RocketConsentScripts` (`static.rocket.new`) générant encore des violations CSP sur toutes les pages, **`41` `dangerouslySetInnerHTML`** à auditer. | [csp.config.mjs](file:///Users/fr168256/LKDV/repo/csp.config.mjs), [DeferredGlobalHosts.tsx](file:///Users/fr168256/LKDV/repo/src/components/DeferredGlobalHosts.tsx#L34), Supabase Security Advisors | Surface d'attaque exposée + requêtes tierces mortes gaspillant du réseau mobile. |
| **10** | **Coque Capacitor & Hors-Ligne** | `capacitor.config.ts` charge intégralement via `server.url` distant sans précaching applicatif des chunks statiques critiques, et le basculement offline n'est pas homogène sur les 5 onglets. | [capacitor.config.ts](file:///Users/fr168256/LKDV/repo/capacitor.config.ts) | Démarrage dépendant du réseau, ressenti « site web » au lieu d'app native sur iOS/Android. |

### 3.2 Mesures Live Navigateur Mobile (`390×844` — Session Authentifiée Démo sur `http://localhost:3001`)

Audit temps réel exécuté sur 10 parcours clés (vérifié sur `http://localhost:3001`, zéro origine bloquée). Les temps ci-dessous incluent le mode dev Turbopack, mais les **waterfalls N+1, appels dupliqués, requêtes annulées, cibles tactiles `< 44 px` et superpositions d'UI** sont 100 % présents en production :

| Parcours Mesuré (`390×844`) | Rendu Utilisable | Interactions Mesurées | Anomalies Réseau & Console | Défauts A11y / Layout Critiques |
| :--- | :---: | :---: | :--- | :--- |
| **`/hub`** | **`11,766 ms`** (spinner bloquant > 11.5 s) | `J2` `664 ms`, `Sac & Kit` `336 ms`, checkbox `342 ms` (`Poids total` reste `0 g`) | Doublons `/api/hub/adventures` (×2), `/api/compas/plan` (×2) ; `/api/weather/point` `ERR_ABORTED` | 1 cible `< 44 px` (`42×48`) ; pilule flottante recouvre la checklist |
| **`/explorer`** | **`1,493 ms`** (carte) / `3,001 ms` (settled) | Drawer `824 ms`, recherche `765 ms`, pan `332 ms` | Doublons tuiles élévation AWS `terrarium` (×2) ; police OpenFreeMap `.pbf` `status: 0` | **`h1:0`**, **11 cibles `< 44 px`** (`30–38 px`) sur contrôles principaux |
| **`/explorer?compas=1`** | **`697 ms`** | `Jours` `365 ms`, `Sac` `685 ms`, zoom `Alentours` `626 ms` | Doublons & abandons `/api/route` (×2), `/api/voyages/mine` (`0`), `maplibre-gl-worker.mjs` (`0`) | **`h1:0`**, **27 cibles `< 44 px`** (`22–38 px` : `J1/J2/J3`, toolbar) |
| **`/communaute`** | **`10,170 ms`** (`dom: 9,183 ms`) | Scroll `43 ms` (fluide une fois chargé) | **37 requêtes N+1 Supabase + `OPTIONS`** ; doublons `events`, `materiel_kits`, `carnet_comments`, `carnet_likes`, `public_profiles` | **20 cibles `< 44 px`** (`31 px`) ; toast Découverte **recouvre le header & stories** ; faible contraste pilules auteur |
| **`/carnets/[id]`** | **`> 10,000 ms`** (timeout navigation) | `J1` `371 ms`, `D+` `642 ms`, scroll `43 ms` | Doublon `/api/discovery-activities` (×2) ; 2 tuiles Esri `ERR_ABORTED` | **`h1:0`**, **22 cibles `< 44 px`** (`25–34 px`) ; toast recouvre header ; CTA `Ouvrir dans Explorer` recouvre l'échelle carte |
| **`/clubs/[id]`** | **`4,227 ms`** (repli vide `0 sorties · 0 membres`) | `Sorties` `357 ms`, **`Changer de club` `2,223 ms`** | **7 `/api/clubs/*` annulés (`status: 0`)** ; **`user_follows` ×4 + ×4 `OPTIONS`** ; doublons `public_profiles` & `mapterhorn` | **21 cibles `< 44 px`** ; **`<button>` imbriqué invalide** ; `aria-label` tronqué |
| **`/messagerie`** | **`1,792 ms`** | Filtre `Directs` `279 ms`, ouverture thread `332 ms` | Doublons `conversation_members` (×2) & **URL malformée `/api/compte/compte/notifications` (×2 !)** | **9 cibles `< 44 px`** (`25 px`) ; barre filtre flottante **recouvre la 1re ligne** (`TMB 2027`) ; `aria-label` masque l'expéditeur |
| **`/compte`** | **`~7,400 ms`** (carte vide > 5.4 s) | Scroll `8 ms` | `/api/compte/bootstrap` bloqué > 5.4 s ; doublon `/api/identity/signature` (×2) | **7 cibles `< 44 px`** (`34–39 px`) |
| **`/connexion`** | **`2,067 ms`** (Démo login `1,218 ms`) | Formulaire fluide | `HEAD notifications` `ERR_ABORTED` au redirect | **Contraste insuffisant** (`h1`/sous-titre blanc sur fond brumeux) ; **5 cibles `< 44 px`** (`15–32 px`) |
| **`/kit-studio`** | **`3,316 ms`** (scène 3D) | Onglet `333 ms`, mode `504 ms`, Bilan `278 ms` | **Doublon `lkdv-one-45.hd.glb` (×2 !)**, `manifest.json` (×2), `/api/hub/adventures` (×2) ; **ConsoleError `navigator.vibrate`** avant interaction | **`h1:0`**, boutons/onglets bas `25 px` (`< 44 px`) |

---

## 4. Les 8 Piliers Obligatoires — Seuils d'Acceptation (Standard Instagram)

Toute page (et toute PR future) doit satisfaire **tous les 8 piliers** sur **Tier 2 (Galaxy A55 / Redmi Note 13, 4× CPU, 4G)** avant d'être marquée `VALIDÉE`.

| Pilier | Métrique / Critère | Tier 1 (Flagship 5G) | **Tier 2 — GATE OBLIGATOIRE (Milieu de gamme 4G)** | Tier 3 (Entrée de gamme / Terrain) |
| :--- | :--- | :---: | :---: | :---: |
| **P1. Vitesse & Core Web Vitals** | **TTFB** (HTML initial streamé) | `<= 150 ms` | **`<= 250 ms`** (static/ISR `<= 100 ms`) | `<= 400 ms` |
| | **FCP** (First Contentful Paint) | `<= 500 ms` | **`<= 900 ms`** | `<= 1.4 s` |
| | **LCP** (froid / chaud cache L1-L2) | `<= 1.0 s` / `<= 300 ms` | **`<= 1.8 s` froid / `<= 500 ms` chaud** | `<= 2.5 s` froid |
| | **INP** (p75 toutes interactions) | `<= 50 ms` | **`<= 80 ms`** (plafond absolu `<= 120 ms` carte 3D) | `<= 150 ms` |
| | **CLS** (Cumulative Layout Shift) | `<= 0.01` | **`<= 0.02`** (jamais > `0.05`) | `<= 0.05` |
| | **Changement d'onglet (5 tabs)** | `<= 50 ms` | **`<= 100 ms`** (instantané type Instagram, zéro flash blanc) | `<= 150 ms` |
| **P2. Fluidité 60/120 FPS & GPU** | **Frame time scroll / pan / sheet** | `<= 8.3 ms` (120 FPS) | **`<= 16.6 ms` (60 FPS constants, < 1 % frames droppées)** | `<= 16.6 ms` (mode verre allégé) |
| | **Long Tasks (> 50 ms) après FCP** | `0` | **`0` > 100 ms** (`TBT <= 120 ms`) | `TBT <= 250 ms` |
| | **Surfaces `backdrop-filter` simultanées** | `<= 4` | **`<= 3` à l'écran en même temps** (`blur <= 16px`, `0` sur cartes scrollables) | `<= 1` (repli opaque haute lisibilité) |
| | **Animations CSS/JS** | Exclusivement `transform` & `opacity` | **Zéro animation de `top/left/width/height/box-shadow/blur`** | Idem + respect `prefers-reduced-motion` |
| **P3. Poids Bundle, Médias & Mémoire** | **JS initial par route (gzip)** | `<= 180 Ko` | **`<= 180 Ko`** (standard) / **`<= 380 Ko`** (routes WebGL `/explorer`, `/kit-studio`) | Idem |
| | **CSS initial chargé par route (gzip)** | `<= 40 Ko` | **`<= 35 Ko`** (coque globale `<= 20 Ko` gz + CSS route `<= 15 Ko` gz) | Idem |
| | **Images / Médias** | AVIF/WebP dimensionnées DPR | **`unoptimized: false`**, Hero `<= 120 Ko`, Vignette `<= 35 Ko`, Avatar `<= 8 Ko`, `0` PNG > `150 Ko` | Idem + `Save-Data` respecté |
| | **Mémoire RAM (JS Heap + GPU WebView)** | `<= 180 Mo` (`<= 300 Mo` 3D) | **`<= 180 Mo`** (pages standard) / **`<= 280 Mo`** (carte 3D) · **0 fuite mémoire sur 20 navigations** | `<= 140 Mo` (`<= 220 Mo` 3D) |
| | **Noeuds DOM actifs** | `<= 1 000` | **`<= 900` noeuds** (listes > 20 items virtualisées via `@tanstack/react-virtual`) | `<= 800` noeuds |
| **P4. Réseau, API & Base Supabase** | **Latence API p95** | `<= 100 ms` | **`<= 150 ms`** (read) / **`<= 250 ms`** (write) | `<= 350 ms` |
| | **Requêtes au boot d'une page** | `<= 3` (parallèles, 0 cascade) | **`<= 4` requêtes parallèles**, `0` waterfall auth→data, `0` `.select('*')` | Idem |
| | **Santé Postgres / RLS** | `0` seq scan sur table > 1 000 lignes | **`0` warning `auth_rls_initplan`**, réduction `multiple_permissive_policies`, FKs chauds indexés, payload paginé (`limit <= 25`) | Idem |
| | **`bfcache` & HTTP Caching** | `bfcache` 100 % éligible | **`private, no-cache, must-revalidate`** (jamais `no-store` sur pages navigables), assets statiques `immutable` | Idem |
| **P5. Local-First, Prefetch & Offline** | **Rendu instantané depuis cache** | `< 50 ms` | **`< 100 ms`** sur `/hub`, `/communaute`, `/messagerie`, `/compte`, `/carnets/[id]` | **`< 150 ms` même sans réseau** |
| | **Mutations optimistes** | `< 30 ms` | **`< 50 ms`** (like, sauvegarde, check matériel, envoi message) avec rollback propre | File d'attente offline auto-sync |
| | **Résilience hors-ligne (Montagne)** | Aucun crash | **Fallback lisible + données critiques (kit, sortie active, tuiles/traces cachées) utilisables offline** | Obligatoire (sécurité terrain) |
| **P6. Accessibilité (WCAG 2.2 AA)** | **Audit automatisé `axe-core`** | `0` Critical / Serious | **`0` violation Critical / Serious** sur chaque page | Idem |
| | **Cibles tactiles & Contraste** | `>= 44×44 px`, `>= 4.5:1` | **100 % boutons/liens `>= 44×44 px`**, contraste texte `>= 4.5:1` (`>= 3:1` UI/icônes), **0 `#000000` pur** | Idem |
| | **Navigation & Préférences OS** | Clavier + VoiceOver/TalkBack | Landmarks (`main`/`nav`/un seul `h1`), `alt` sur 100 % des images, focus visible, `prefers-reduced-motion` + `prefers-reduced-transparency` respectés | Idem |
| **P7. Sécurité, Vie Privée & Conformité** | **Headers & CSP** | `CSP_MODE=enforce` actif | **`0` violation CSP**, `0` script tiers mort (`RocketConsentScripts` supprimé), HSTS + `X-Frame-Options: DENY` | Idem |
| | **Supabase RLS & SQL** | `0` erreur Advisor | **`0` `security_definer_view`**, `SECURITY DEFINER` verrouillées (`REVOKE PUBLIC/anon`), `auth_leaked_password_protection` ON, `0` secret côté client | Idem |
| | **XSS & Validation** | Zod strict partout | Audit & assainissement des `41` `dangerouslySetInnerHTML`, rate-limiting actif sur toutes routes mutantes/IA | Idem |
| **P8. Observabilité & Anti-Régression** | **Budgets CI & RUM** | `web-vitals` p75 suivi | **CI échoue** si JS route > budget, `design:audit` != 0, ou axe Critical > 0 · Journal `docs/perf/PERF_LEDGER.md` tenu à chaque optimisation | Idem |

---

## 5. Matrice Complète & Objectifs Obligatoires des 45 Pages

Chaque page de `src/app/**/page.tsx` est classée par priorité business/trafic (**Tier S → Tier C**) avec sa baseline mesurée et son contrat obligatoire de sortie.

### Tier S — Les 5 Onglets Cœur (Navigation Permanente · Exigence Maximale Type Instagram)

| # | Route | Actuel (Type / Taille / Baseline) | Causes Racines Principales | Objectifs Obligatoires (Tier 2 Gate) | Session Plan |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 1 | **`/hub`** | RSC `170L` · **Warm TTFB `2,325 ms`**, HTML `173.4 Ko`, `no-store` | `await` séquentiels sans `<Suspense>`, `private, no-store` tue bfcache, 448 Ko CSS global, images brutes, QueryClient recréé. | **TTFB `<= 250 ms`**, **LCP `<= 1.4 s`** (`<= 300 ms` chaud), **INP `<= 70 ms`**, **CLS `<= 0.01`**, **JS `<= 160 Ko` gz**, **60 FPS**, `bfcache` ON, `0` axe Crit/Ser. | **S1** |
| 2 | **`/explorer`** | RSC `101L` (`force-dynamic`) + `ExplorerV2.tsx` (**`269 Ko / 7,688L`**) · Warm TTFB `235 ms`, HTML `148.9 Ko` | **Précharge `countries.geojson` (`984 Ko`) dans `<head>`**, monolithe 7.6k lignes + `SheetContent` (`165 Ko`) + `MapStage` (`123 Ko`), `Three.js` + `MapLibre` + `10.6 Mo` GLB, `explorer-glass.css` (`147 Ko`). | **TTFB `<= 200 ms`**, **First Map Frame `<= 1.6 s`**, **INP `<= 90 ms`**, **60 FPS pan/zoom/sheet**, **RAM `<= 280 Mo`**, `countries.geojson` découpé/simplifié (`<= 120 Ko` gz ou PMTiles), `<= 3` blurs GPU. | **S2** |
| 3 | **`/communaute`** | **CLIENT** `340L` · Warm TTFB `140 ms` (coque vide) | 0 donnée SSR (waterfall Auth → QueryClient reset → Feed/Stories), `community-feed.css` (`104 Ko`, **98 `backdrop-filter`!**), images `unoptimized`, pas de recyclage strict sur scroll infini. | **LCP `<= 1.5 s`** (`<= 300 ms` chaud), **INP `<= 60 ms`**, **60/120 FPS scroll zéro-jank**, **CLS `<= 0.01`**, SSR/hydration initial 5 posts + stories, `<= 2` blurs simultanés, images AVIF `<= 80 Ko`. | **S4** |
| 4 | **`/messagerie`** | **CLIENT** `61L` + `MessagesScreen.tsx` (`103 Ko / 2,473L`) · Warm TTFB `239 ms` | Bloque le montage sur `useAuth().loading`, 0 pré-chargement SSR/L1 conversations, monolithe 2.4k lignes non découpé (liste + thread + vocal + pièces jointes). | **Ouverture inbox `<= 100 ms`** (cache L1) / **LCP `<= 1.3 s`** froid, **INP `<= 50 ms`** (clavier + envoi optimiste `< 50 ms`), **60 FPS** scroll messages virtualisé, `bfcache` maintenu. | **S7** |
| 5 | **`/compte`** | **CLIENT** `41L` + **`compte-liquid-glass-v8-runtime.js` (`344 Ko / 6,074L`)** · Warm TTFB `216 ms`, `no-store` | Runtime impératif JS géant de 6 074 lignes, `compte-v8.css` (`116 Ko`) + `compte-apple-hig.css` (`116 Ko`), 0 SSR, `private, no-store`, violations CSP Unsplash (`63` hits/j). | **LCP `<= 1.4 s`** (`<= 250 ms` chaud), **INP `<= 70 ms`**, **JS `<= 150 Ko` gz** (découpage onglets lazy), **60 FPS**, `bfcache` ON, `0` violation CSP. | **S8** |

### Tier A — Parcours Clés à Fort Trafic & Immersion (Compas, Carnets, Clubs, Reels, Sorties, Profils)

| # | Route | Actuel (Type / Taille / Baseline) | Causes Racines Principales | Objectifs Obligatoires (Tier 2 Gate) | Session Plan |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 6 | **`/compas`** (et `/explorer?compas=1`) | RSC `28L` (`force-dynamic`) + `CompasLivingWorkspace` (`144 Ko`) + `CompasSheets` (`139 Ko`) · Warm `311 ms` | Deux monolithes > 280 Ko + `adventure-prep.css` (`175 Ko / 4,518L`), appels IA/API non streamés ou redondants, zoom/pan carte + sheets concurrents. | **TTFB `<= 250 ms`**, **LCP `<= 1.6 s`**, **INP `<= 80 ms`**, **60 FPS** gestes sheets & carte, JS initial découpé par onglet (`<= 200 Ko` gz hors carte). | **S3** |
| 7 | **`/communaute/reels`** | **CLIENT** `27L` · Cold `3,427 ms` / Warm `119 ms` | Préchargement vidéo non borné (risque OOM), absence de fenêtre glissante N-1 / N / N+1 (modèle Instagram Media3), pas de contrôleur de décodage unique. | **TTFF vidéo `<= 600 ms`** (1er reel) / **`<= 150 ms`** swipe suivant, **60 FPS** snap vertical, **RAM `<= 200 Mo`** (max 3 vidéos montées), mute/sous-titres A11y. | **S4** |
| 8 | **`/communaute/post/[id]`** | RSC `12L` (`auto`) | Dépend du client feed/lightbox lourd, métadonnées OG/images brutes, pas de `<Suspense>` commentaires. | **TTFB `<= 200 ms`**, **LCP `<= 1.3 s`**, **INP `<= 70 ms`**, **CLS `<= 0.01`**, OG image optimisée, SSR du post principal. | **S4** |
| 9 | **`/carnets/[id]`** | RSC `95L` (`force-dynamic`) · `no-store` | `private, no-store` tue bfcache, `carnet-profile.css` (`58.6 Ko`) dans layout global, galerie photos `unoptimized`, chargement complet au lieu de stream jours/commentaires. | **TTFB `<= 250 ms`**, **LCP `<= 1.4 s`** (cover AVIF `priority`), **INP `<= 70 ms`**, **60 FPS**, `bfcache` ON, vérité design préservée à 100 %. | **S5** |
| 10 | **`/clubs/[id]`** | **CLIENT** `34L` + **`club-liquid-glass-v8-runtime.js` (`287 Ko / 4,990L`)** + `ClubMap.tsx` (`95 Ko`) | Runtime impératif 5k lignes, `ClubPrivatePostsPanel` caché en `sr-only`, **46 warnings `auth_rls_initplan` sur `clubs`/`club_members`**, 0 SSR, `ClubMap` non différé. | **LCP `<= 1.5 s`**, **INP `<= 75 ms`**, **JS `<= 170 Ko` gz** (`ClubMap` lazy-loaded), `sr-only` supprimé, RLS `clubs`/`club_members` corrigée, vérité design préservée à 100 %. | **S6** |
| 11 | **`/hub/[section]`** | RSC `248L` (`auto`) | 248 lignes de dispatch serveur séquentiel sans `<Suspense>`, importe des sous-vues lourdes (`materiel`, `voyage`, `groupe`, `depart`). | **TTFB `<= 250 ms`**, **LCP `<= 1.5 s`**, **INP `<= 75 ms`**, **JS `<= 160 Ko` gz** par section via dynamic imports stricts. | **S1** |
| 12 | **`/hub/nouveau`** | RSC `11L` (`auto`) | Charge le wizard complet + CSS `create-v2.css` (`174 Ko`) d'un bloc. | **LCP `<= 1.2 s`**, **INP `<= 60 ms`**, **CLS `<= 0.01`**, chargement progressif des étapes. | **S1** |
| 13 | **`/profil`** | **CLIENT** `20L` | Redirection/résolution entièrement client après attente `AuthContext`. | **TTFB `<= 150 ms`** (redirection serveur RSC 307 vers `/profil/[id]` ou rendu SSR direct), **0 flash blanc**. | **S9** |
| 14 | **`/profil/[id]`** | **CLIENT** `266L` | 100 % client, waterfall profil + stats + badges + posts + carnets, `recharts` potentiellement tiré tôt. | **TTFB `<= 220 ms`** (passage RSC + Suspense), **LCP `<= 1.4 s`**, **INP `<= 70 ms`**, **JS `<= 150 Ko` gz**, `public_profiles` view sécurisée. | **S9** |
| 15 | **`/sorties/[id]`** | RSC `259L` (`force-dynamic`) | 259 lignes de fetchs serveur sans streaming, `hike_sessions_participant`/`public` en `SECURITY DEFINER` view, carte trace non lazy. | **TTFB `<= 250 ms`**, **LCP `<= 1.5 s`**, **INP `<= 75 ms`**, vues SQL sécurisées (`security_invoker = true`), carte chargée à la visibilité. | **S10** |
| 16 | **`/kit-studio`** | RSC `63L` (`force-dynamic`) · Warm `406 ms`, HTML `141.6 Ko` | Charge `Three.js` + modèles `.glb` (`10.6 Mo` total dans `public/`), pas de budget LOD/Draco strict ni cleanup GPU garanti au démontage. | **LCP `<= 1.8 s`** (poster/shell instantané `< 800 ms`), **60 FPS** rotation 3D, **RAM `<= 260 Mo`**, `renderer.dispose()` vérifié, GLB `<= 400 Ko` chacun. | **S10** |

### Tier B — Sous-Pages Compte, Outils Terrain, Auth & Commerce

| # | Route | Actuel (Type / Taille) | Causes Racines Principales | Objectifs Obligatoires (Tier 2 Gate) | Session Plan |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 17 | **`/compte/activites`** | CLIENT `36L` | Liste non virtualisée, graphiques `recharts` non différés, 0 SSR. | **LCP `<= 1.4 s`**, **INP `<= 70 ms`**, **60 FPS**, `recharts` lazy-loaded. | **S8** |
| 18 | **`/compte/connecteurs`** | RSC `76L` (`dyn`) | Appels connecteurs (Strava/Garmin/Health) séquentiels côté serveur. | **TTFB `<= 250 ms`**, **LCP `<= 1.3 s`**, OAuth/tokens strictement côté serveur. | **S8** |
| 19 | **`/compte/montres`** | RSC `25L` (`dyn`) | Taxe CSS globale + sync état montres. | **TTFB `<= 200 ms`**, **LCP `<= 1.2 s`**, **INP `<= 60 ms`**. | **S8** |
| 20 | **`/compte/sensors`** | RSC `23L` (`dyn`) | Capteurs natifs/BLE à isoler hors bundle SSR. | **TTFB `<= 200 ms`**, **LCP `<= 1.2 s`**, permissions explicites + A11y. | **S8** |
| 21 | **`/compte/suivi-en-direct`** | RSC `15L` (`dyn`) | Polling/realtime GPS + carte potentiellement active en arrière-plan. | **LCP `<= 1.5 s`**, **batterie/CPU minimal**, pause auto si onglet caché (`visibilitychange`). | **S8** |
| 22 | **`/itineraire`** | RSC `28L` (`auto`) | Charge moteur carto/routing complet (à vérifier suppression `leaflet`!). | **LCP `<= 1.6 s`**, **INP `<= 80 ms`**, **0 `leaflet`** (100 % MapLibre unifié), **60 FPS**. | **S10** |
| 23 | **`/carte-interactive`** | RSC `12L` (`auto`) | Risque de doublon moteur avec `/explorer` ou import `leaflet`. | **LCP `<= 1.6 s`**, **0 `leaflet`**, **RAM `<= 250 Mo`**, **60 FPS**. | **S10** |
| 24 | **`/live/[token]`** | RSC `34L` (`dyn`) | Partage live public (souvent ouvert sur 4G faible par proches). | **TTFB `<= 200 ms`**, **LCP `<= 1.5 s`**, **JS `<= 220 Ko` gz**, validation stricte token + rate-limit. | **S10** |
| 25 | **`/apercu/[token]`** | RSC `30L` (`dyn`) | Aperçu partagé externe (non authentifié) payant toute la coque auth/CSS. | **TTFB `<= 200 ms`**, **LCP `<= 1.3 s`**, **JS `<= 140 Ko` gz**, expiration token vérifiée. | **S10** |
| 26 | **`/connexion`** | **CLIENT** `434L` (`23.1 Ko`) · Warm `98 ms` | Paye `448.5 Ko` CSS global + 11 providers inutiles avant login + hCaptcha/assets. | **FCP `<= 500 ms`**, **LCP `<= 1.0 s`**, **INP `<= 50 ms`**, **JS `<= 110 Ko` gz**, login Démo/Email `< 800 ms`, WCAG AA formulaires. | **S11** |
| 27 | **`/connexion/nouveau-mot-de-passe`** | RSC `82L` (`dyn`) | Même taxe coque globale. | **LCP `<= 1.0 s`**, **INP `<= 50 ms`**, validation mot de passe fort + `auth_leaked_password_protection`. | **S11** |
| 28 | **`/inscription`** | RSC `21L` (`dyn`) | Même taxe coque globale + formulaire lourd. | **LCP `<= 1.1 s`**, **INP `<= 50 ms`**, **JS `<= 120 Ko` gz**, hCaptcha lazy, A11y erreurs. | **S11** |
| 29 | **`/panier`** | **CLIENT** `442L` (`25.7 Ko`) · Warm `99 ms` | 100 % client, images produits brutes, calculs/re-renders non mémoïsés. | **LCP `<= 1.2 s`**, **INP `<= 60 ms`**, **CLS `<= 0.01`**, images produits AVIF `<= 30 Ko`. | **S11** |
| 30 | **`/checkout`** | **CLIENT** `748L` (`42.9 Ko`) · Warm `215 ms` | Monolithe client 748L, Stripe/LiteAPI + middleware `getUser()` bloquant, zéro découpage d'étapes. | **TTFB `<= 250 ms`**, **LCP `<= 1.3 s`**, **INP `<= 60 ms`**, **CSP strict Stripe**, idempotence paiement vérifiée. | **S11** |

### Tier C — Pages Institutionnelles, Légales, Pro, Admin & Outils Dev

| # | Route(s) | Actuel (Type / Taille) | Causes Racines Principales | Objectifs Obligatoires (Tier 2 Gate) | Session Plan |
| :-: | :--- | :--- | :--- | :--- | :---: |
| 31 | **`/`** | RSC `6L` (`auto`) | Redirigée en 302 par `middleware.ts` vers `/hub`. | **Edge Redirect `<= 20 ms`**, zéro rendu SSR inutile. | **S12** |
| 32–39 | **`/manifeste`**, **`/pro`**, **`/contact`**, **`/cgu`**, **`/cgv`**, **`/cookies`**, **`/mentions-legales`**, **`/politique-confidentialite`** (`8` pages — note: `/contact` est CLIENT `276L`) | RSC `125–392L` (sauf `/contact` CLIENT `276L`) | Payent `448.5 Ko` CSS global + 11 providers client alors que ce sont des pages statiques/éditoriales ! | **Static/SSG pur (CDN Edge)** : **TTFB `<= 80 ms`**, **LCP `<= 900 ms`**, **CLS `0.00`**, **JS `<= 90 Ko` gz**, **Lighthouse Perf/A11y/Best-Practices/SEO `>= 98/100`**. | **S12** |
| 40–41 | **`/accessibilite`**, **`/developpeurs`** | RSC `20–25L` (`force-dynamic`!) | `force-dynamic` inutile empêchant le cache statique CDN. | Passage **Static/ISR**, **TTFB `<= 80 ms`**, **LCP `<= 900 ms`**, **WCAG 2.2 AA `100/100`**. | **S12** |
| 42–44 | **`/admin`**, **`/admin/produits`**, **`/admin/progression`** | RSC `6–11L` (`auto`) | Protégées par `middleware` (`is_admin` RPC), bundles tableaux/éditeurs non isolés. | **TTFB `<= 300 ms`**, **LCP `<= 1.6 s`**, vérification RBAC serveur stricte (zéro fuite côté client), pagination DB obligatoire. | **S12** |
| 45 | **`/dev/carnet-v2`** | RSC `37L` (`dyn`) | Route dev exposée si non gardée en production. | **Bloquée (`404`) en production (`NODE_ENV === 'production'`)** ; réservée au dev local. | **S12** |

*(Total vérifié : `1 + 4 + 11 + 14 + 1 + 8 + 2 + 3 + 1` = **45 / 45 routes `src/app/**/page.tsx`**, 100 % couvertes.)*

---

## 6. Règles Non-Négociables de Gouvernance

1. **Identité Visuelle Intouchable** : le Mode Clair Liquid Glass LKDV (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`, zéro `#000000` pur) et les pages de vérité (`/carnets/[id]`, `/clubs/[id]`) ne sont jamais dégradés visuellement — optimiser le GPU signifie remplacer les blurs redondants ou invisibles hors-écran, pas casser l'esthétique.
2. **Budget `0 €` Strict** : zéro service payant (pas de Datadog, pas de Sentry payant, pas de CDN images payant externe). Tout repose sur Next.js, Vercel/Cloudflare free tier, Supabase Postgres, `web-vitals` maison, Playwright + Lighthouse CI.
3. **Protocole Keep / Revert** : chaque chantier est mesuré **avant** et **après** sur le même harnais Tier 2 (`4× CPU`, `4G`). Toute modification qui n'améliore pas la métrique cible ou qui régresse un autre pilier est annulée immédiatement.
4. **Discipline Mémoire Locale (Mac 8 Go RAM)** : un seul `next build` ou `tsc` à la fois ; serveur dev plafonné (`768–1024 Mo`).
