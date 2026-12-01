# Plan Directeur & Feuille de Route Page par Page — Performance, Sécurité & Accessibilité Standard Instagram

> **Pour l'agent / l'équipe d'exécution :** Ce chantier s'exécute en **deux temps stricts** :
> 1. **Phase 0 (Fondations App-Wide — 6 chantiers transverses)** : éliminer les goulots globaux qui plombent les 45 pages en même temps.
> 2. **Phases S1 → S12 (Audit & Optimisation Unitaire Page par Page)** : parcourir **ensemble avec Tony** chaque page de l'application (100 % des 45 routes) selon un protocole 8 piliers identique, avec preuve chiffrée avant/après (Keep/Revert) pour ne rien louper.
>
> **Architecture de contrôle :** Aucune optimisation n'est validée sans mesure **Avant / Après** sur le profil **Tier 2 — Milieu de gamme (Galaxy A55 / Redmi Note 13 · CPU 4× · 4G `9 Mbps / 70 ms`)** + vérification visuelle mobile `390×844` + `npm run design:audit` + tests Vitest ciblés.

**Goal :** Amener 100 % des 45 pages de LKDV au minimum au standard de rapidité, fluidité (60/120 FPS), fiabilité hors-ligne, accessibilité (WCAG 2.2 AA) et sécurité d'Instagram sur les smartphones les plus utilisés (France / Europe / Monde), à budget strict `0 €`.

**Architecture :**
- Coque globale ultra-légère (`<= 20 Ko` CSS gz + `NavigationBar` SSR + `QueryClient` stable sans annulation au boot + `bfcache` actif).
- Streaming RSC + `<Suspense>` + cache local-first L1/L2 (`< 100 ms` perçu au changement d'onglet) + mutations optimistes (`< 50 ms`).
- Pipeline médias natif Next.js (`unoptimized: false`, AVIF/WebP dimensionnés), un seul moteur cartographique (MapLibre GL JS v5, suppression `leaflet`), budgets GPU stricts (`<= 3` `backdrop-filter` simultanés).
- Base Supabase Postgres/RLS assainie (`(select auth.uid())`, réduction `multiple_permissive_policies`, indexation FKs chauds, `0` vue `SECURITY DEFINER`, `CSP_MODE=enforce`).

**Tech Stack :** Next.js 15.5 App Router · React 19 · TypeScript · Tailwind CSS v4 · TanStack Query v5 + Virtual · MapLibre GL JS v5 · Three.js r186 · Supabase Postgres/PostGIS · Capacitor 8 (iOS WKWebView / Android WebView) · Vitest · Playwright + axe-core · `web-vitals`.

**Spec :** [2026-12-01-instagram-grade-performance-charter.md](file:///Users/fr168256/LKDV/repo/docs/superpowers/specs/2026-12-01-instagram-grade-performance-charter.md)

**Global Constraints :**
- Identité visuelle Mode Clair Liquid Glass (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`, **0 `#000000` pur**) et pages de vérité `/carnets/[id]` & `/clubs/[id]` préservées.
- Budget `0 €` strict (aucun SaaS payant).
- Mac 8 Go RAM : jamais deux `next build` ou `tsc` concurrents ; dev server plafonné `768–1024 Mo`.
- Discipline Keep / Revert : chaque tâche enregistre son delta dans `docs/perf/PERF_LEDGER.md`. Si régression → revert immédiat.

**Review Focus :**
- Pas de régression fonctionnelle sur l'authentification, les droits RLS, les paiements Stripe/LiteAPI ou le mode hors-ligne terrain.
- Vérification réelle sur **build production** (`next build && next start`) et pas uniquement en mode dev Turbopack.

---

## PARTIE A — PHASE 0 : LES 6 FONDATIONS APP-WIDE (AVANT LE PAGE PAR PAGE)

> **Pourquoi commencer par ces 6 chantiers ?** Aujourd'hui, **toutes les 45 pages** paient les mêmes taxes globales : `448.5 Ko` de CSS global, `images: { unoptimized: true }`, `QueryClient` réinitialisé au boot, `bfcache` désactivé par `no-store`, `RocketConsentScripts` mort, doublons d'appels API, et `46 + 326` alertes RLS Postgres. Traiter la Phase 0 d'abord va immédiatement diviser par 2 à 5 les temps de chargement de toute l'app, et nous donnera un harnais propre pour affiner chaque page une par une.

### Task 0.1 — Harnais de Mesure Tier 2, RUM `web-vitals` & Ledger Keep/Revert

**Objectif :** Mettre en place l'instrument de mesure unique (reproductible en local & CI) sur le profil **Tier 2 (Galaxy A55 / Redmi Note 13, 4× CPU, 4G)** + suivi RUM réel, afin que chaque optimisation suivante soit prouvée par des chiffres.

**Files :**
- Create: `scripts/perf/benchmark-tier2.mjs` (Playwright headless + CDP CPU 4× + réseau 4G `9 Mbps / 70 ms` + collecte TTFB/FCP/LCP/INP/CLS/TBT/JS-KB/CSS-KB/DOM-nodes/backdrop-filter-live/RAM-heap + `axe-core` critical/serious)
- Create: `docs/perf/PERF_LEDGER.md` (journal Keep/Revert horodaté des baselines et deltas)
- Modify: `src/components/WebVitalsReporter.tsx` (enregistrer p75 LCP/INP/CLS/TTFB/FCP par route + classe d'appareil `navigator.deviceMemory` / `hardwareConcurrency` / `connection.effectiveType`)
- Modify: `package.json` (scripts `perf:bench`, `perf:budget`, `perf:analyze`)

**Verify :**
- `npm run perf:bench -- --routes=/hub,/explorer,/communaute,/messagerie,/compte` produit un tableau JSON + Markdown reproductible sur build prod (`next build && next start -p 3005`).
- Baseline initiale commitée dans `docs/perf/PERF_LEDGER.md`.

---

### Task 0.2 — Pipeline Images AVIF/WebP & Purge des Assets Multi-Mégaoctets (`41 Mo → <= 15 Mo`)

**Objectif :** Supprimer le goulot réseau n°1 de l'app : images non optimisées et PNG/GeoJSON géants.

**Files :**
- Modify: `next.config.mjs` (`images: { unoptimized: false }` + `formats: ['image/avif', 'image/webp']` + validation `remotePatterns` + cache long terme sur `/assets/` et `/models/`)
- Compress & replace in `public/`:
  - `camp-golden.png` (`3,092 Ko`) & `backpack.png` (`2,690 Ko`) → WebP/AVIF optimisés `< 150 Ko`
  - `logo.png`, `icon.png`, `apple-icon.png` (`551 Ko × 4`) → optimisés `< 35 Ko` chacun
  - Audit des `10.63 Mo` `.glb` (vérifier Draco + textures WebP `<= 512px`, chaque GLB `<= 400 Ko`)
- Modify: `src/app/explorer/page.tsx` (supprimer le `<link rel="preload">` bloquant sur `countries.geojson` `984 Ko` ; servir un topojson/geojson simplifié `<= 120 Ko` gz chargé paresseusement après le 1er frame carte)
- Audit & fix: les `2` balises `<img>` sans `alt` + ajout `loading="lazy" decoding="async"` sur les `144` `<img>` hors-viewport + migration progressive des images LCP/Hero vers `next/image` avec `priority` / `sizes`.

**Verify :**
- `public/` réduit d'au moins `-40 %` sur les images raster.
- `0` image `> 150 Ko` transférée sur les 5 onglets Tier S.
- `0` `<img>` sans `alt` dans `src/`.

---

### Task 0.3 — Cure d'Amaigrissement de la Coque Globale (`layout.tsx`), CSS (`448 Ko → <= 80 Ko`) & Plafond GPU `backdrop-filter`

**Objectif :** Supprimer la taxe payée par toutes les 45 routes au boot, éliminer la chute de FPS GPU sur Android/iOS et réactiver `bfcache`.

**Files :**
- Modify: `src/app/layout.tsx` :
  - Sortir les CSS spécifiques de route (`community-feed.css` `104 Ko`, `carnet-profile.css` `58.6 Ko`, `community-social.css` `51.4 Ko`, `community-post-polish.css` `14.4 Ko`, `account-glass.css` `7 Ko`, `native-account-tabbar.css`, `post-system.css`, `social-kit.css`, `discovery-coach.css`) vers leurs layouts/pages respectifs !
  - Garder dans `layout.tsx` uniquement le socle tokens + tailwind + shell nav (`<= 90 Ko` raw / `<= 20 Ko` gz).
  - Isoler les providers métier (`ActiveTripProvider`, `ActiveAdventureProvider`, `WishlistProvider`, `KitSheetProvider`) dans un layout groupe `(app)` pour que `/connexion`, `/inscription`, `/cgu`, `/manifeste`, `/pro` ne les paient plus.
- Modify: `src/components/ReactQueryProvider.tsx` :
  - **Fix critique** : ne PAS recréer un nouveau `QueryClient` lors de la transition `pending → user:<id>` (conserver une seule instance stable et ne purger que lors d'un vrai changement `previousUserId !== null && previousUserId !== userId` ou `signOut`). Fin de l'annulation en cascade des requêtes au démarrage !
- Modify: `src/components/mobile-nav/MobileNavWrapper.tsx` :
  - Rendre la coque statique de `NavigationBar` en SSR (ou placeholder exact `height` réservée) pour supprimer le CLS et l'apparition tardive de la barre basse.
- Modify: `src/components/DeferredGlobalHosts.tsx` :
  - **Supprimer `RocketConsentScripts`** (`static.rocket.new` bloqué par CSP et mort) et vérifier le zéro-bruit CSP.
- Modify: `next.config.mjs` :
  - Remplacer `Cache-Control: private, no-store` par `private, no-cache, must-revalidate` sur `/hub/:path*`, `/compte/:path*`, `/carnets/:path*`, `/groupes/:path*` → **réactivation immédiate du `bfcache` (retour arrière `< 50 ms`)**.
- Modify: `src/styles/liquid-glass.css`, `src/styles/liquid-ios27.css` et utilitaires glass :
  - Instaurer la règle **Plafond GPU** : `backdrop-filter` réservé aux surfaces fixes persistantes (max 3 simultanées : top bar, bottom bar, sheet actif), `0` `backdrop-filter` sur les cartes répétées dans des listes scrollables, support global `@media (prefers-reduced-transparency: reduce)` + fallback Tier 3 low-memory (`data-perf-tier="lite"`).

**Verify :**
- CSS global dans `layout.tsx` : `448.5 Ko` → `<= 95 Ko` raw (`<= 22 Ko` gz).
- `npm run design:audit` + `npm run design:check` PASS (`0` violation, mode clair intact).
- Retour arrière `/hub → /carnets/[id] → Back` restauré via `bfcache` (`navigation.type === 'back_forward'`, `< 80 ms`).

---

### Task 0.4 — Isolation des Librairies Lourdes, Suppression Doublon `leaflet` & Déduplication Réseau

**Objectif :** Couper le gras JS initial et supprimer tous les appels API/GLB dupliqués repérés dans l'audit live.

**Files :**
- Remove duplicate map engine: localiser et migrer les `2` fichiers qui importent encore `leaflet` vers `maplibre-gl` (un seul moteur carto, retrait `leaflet` de `package.json`).
- Audit & lazy-load :
  - `three` (`20` fichiers) : jamais importé dans le chunk initial d'une page ; uniquement derrière `next/dynamic(..., { ssr: false })` après interaction ou après 1er frame.
  - `recharts` (`14` fichiers) : toujours lazy-loaded à l'entrée du viewport (`IntersectionObserver`).
  - `framer-motion` (`120` fichiers) : remplacer les animations simples (fade/slide/press) par transitions CSS GPU (`transform`/`opacity`) et utiliser `<LazyMotion features={domAnimation} strict>` là où Framer Motion reste justifié (gestes spring complexes).
- Fix live network duplicates & broken paths :
  - Corriger l'URL malformée `/api/compte/compte/notifications` → `/api/compte/notifications` (doublée sur `/messagerie`).
  - Dédupliquer via TanStack Query (`staleTime` + clés canoniques partagées) : `/api/hub/adventures`, `/api/compas/plan`, `/api/identity/signature`, `/api/discovery-activities`, `user_follows` (4× sur `/clubs`), `lkdv-one-45.hd.glb` (2× sur `/kit-studio`).
  - Corriger le `ConsoleError: Blocked call to navigator.vibrate` (ne jamais appeler `vibrate` sans geste utilisateur actif).

**Verify :**
- `rg "from ['\"]leaflet" src/` retourne `0` résultat.
- `0` appel réseau dupliqué au chargement initial des 5 onglets Tier S.
- `0` `ConsoleError` sur l'ensemble des 10 parcours audités.

---

### Task 0.5 — Turbo Serveur, Base Supabase (RLS & Indexation) & Sécurité (`CSP_MODE=enforce`)

**Objectif :** Ramener les APIs sous `150 ms` p95 et passer les Supabase Security & Performance Advisors au vert.

**Files :**
- Create SQL migrations in `supabase/migrations/` (testées + appliquées via `supabase_mcp` `apply_migration`) :
  1. **RLS Performance** : convertir les **`46` policies `auth_rls_initplan`** (`auth.uid()` → `(select auth.uid())`, priorité absolue : `clubs`, `club_members`, `club_join_requests`, `trips`, `community_posts`, `messages`, `user_profiles`).
  2. **Consolidation Permissive Policies** : fusionner les doublons parmi les **`326` `multiple_permissive_policies`** sur les tables les plus scannées (`group_members`, `trips`, `alerts`, `product_ownership`, `user_profiles`, `community_posts`, `club_members`, `carnet_collaborators`).
  3. **Indexation Ciblée** : créer les index manquants sur les foreign keys chaudes (parmi les `202` `unindexed_foreign_keys`) et supprimer les index strictement redondants/inutilisés sûrs après contrôle (`219` `unused_index`).
  4. **Sécurité SQL** : corriger les **`3` erreurs `security_definer_view`** (`hike_sessions_participant`, `public_profiles`, `hike_sessions_public` → `security_invoker = true` + RLS propre), restreindre les **`28` fonctions `anon_security_definer_function_executable`** inutiles en anon, sécuriser les `6` `materialized_view_in_api`, activer `auth_leaked_password_protection`.
- Refactor APIs chaudes : éliminer les `.select('*')` critiques (sur les `213` recensés) au profit de projections explicites + pagination curseur (`limit <= 25`).
- Security Hardening :
  - Auditer les `41` usages de `dangerouslySetInnerHTML` (autoriser uniquement JSON-LD sérialisé via `serializeJsonLd` ou HTML sanitisé strictement).
  - Vérifier `public.csp_report_summary(7)` après retrait `RocketConsentScripts` + autorisation propre images → préparer la bascule **`CSP_MODE=enforce`** + ajout `object-src 'none'; base-uri 'self'; form-action 'self'`.
  - Bloquer `/dev/carnet-v2` en production (`notFound()` si `NODE_ENV === 'production'`).

**Verify :**
- Supabase Advisors : `0` `ERROR`, `0` `auth_rls_initplan`, réduction `> 70 %` de `multiple_permissive_policies` sur les tables chaudes.
- `EXPLAIN (ANALYZE, BUFFERS)` sur les 5 requêtes les plus chaudes (`hub`, `feed`, `clubs`, `messagerie`, `compte`) : `Index Scan`, `< 25 ms` DB time.
- `0` violation CSP sur 10 parcours en mode enforce.

---

### Task 0.6 — Socle Accessibilité WCAG 2.2 AA & Optimisation Native Capacitor 8 (iOS / Android)

**Objectif :** Corriger d'un coup les ~100 cibles tactiles `< 44 px` venant des composants partagés + supprimer les overlays qui recouvrent l'UI + durcir l'expérience native WKWebView.

**Files :**
- Shared UI components (`src/components/mobile-nav/`, `src/components/ui/`, `src/features/discovery/DiscoveryHost.tsx`) :
  - Garantir `min-width: 44px; min-height: 44px` (ou hitbox étendue `::after` 44×44 sans grossir visuellement les icônes) sur tous les boutons d'en-tête, pills d'onglets, contrôles carte et fermetures de drawers.
  - Repositionner les toasts `DiscoveryHost` pour qu'ils **ne recouvrent jamais** le header, les stats ou les stories (`top` calculé sous safe-area + dismiss tactile 44×44).
  - Vérifier l'ordre de focus, `aria-label` complets, zéro `<button>` imbriqué dans `<button>`.
- Native Capacitor (`capacitor.config.ts`, `src/components/NativeAppBootstrap.tsx`, Service Worker `public/sw.js`) :
  - Configurer precaching intelligent des assets statiques critiques + shell offline résilient (hors données privées).
  - Optimiser le Masquage SplashScreen dès le premier paint hydraté (`< 800 ms`), scroll momentum natif, pause WebGL/timers sur `appStateChange` (background) pour économiser la batterie et la RAM iOS/Android.
  - Documenter la procédure de test **production build** sur l'iPhone de Tony (`next build && next start` sur LAN au lieu de `next dev --turbopack`, qui faussait la fluidité sur téléphone !).

**Verify :**
- `axe-core` : `0` Critical/Serious sur la coque globale.
- Test réel sur l'iPhone 16 Pro de Tony connecté à un **build production** (`next start`) : fluidité 120 Hz + lancement `< 1.2 s`.

---

## PARTIE B — PHASES S1 → S12 : PARCOURS GUIDÉ PAGE PAR PAGE (45 / 45 PAGES)

> **Comment nous allons travailler ensemble avec Tony :**
> Une fois la Phase 0 validée, nous avancerons **session par session (S1 → S12)**. Pour **CHAQUE** session, BillyBoy pilote un **Protocole Unitaire Implacable en 5 étapes** :
> 1. **Mesure Baseline Live** (`390×844` + profil Tier 2 `4× CPU / 4G` + screenshot + waterfall réseau + `axe-core` + DOM/RAM).
> 2. **Dissection 8 Piliers** (Vitesse/CWV · GPU/FPS · Bundle/Médias/RAM · Réseau/API/DB · Cache/Offline · WCAG 2.2 AA · Sécurité · UX/Overlays).
> 3. **Implémentation Chirurgicale** (découpage monolithes, RSC streaming, virtualisation, fix bugs UX/A11y/réseau repérés).
> 4. **Re-Mesure & Preuve Visuelle** (avant/après chiffré dans `PERF_LEDGER.md` + capture mobile vérifiée avec Tony).
> 5. **Verrouillage & Commit** (`design:audit` + Vitest + gate Tier 2 PASS → passage à la session suivante).

---

### Session S1 — Hub & Cockpit (`3` pages : `/hub`, `/hub/[section]`, `/hub/nouveau`)
- **Baseline actuelle** : `/hub` = **`11,766 ms`** usable (`2,325 ms` TTFB warm sans `<Suspense>`), lag clics `336–664 ms`, pilule flottante recouvre la checklist, bug `Poids total = 0 g` après cochage, doublons `/api/hub/adventures` & `/api/compas/plan`.
- **Plan d'attaque ciblé** :
  - Découper `src/app/hub/page.tsx` et `src/app/hub/[section]/page.tsx` en **Shell instantané + `<Suspense>` parallèles** (TTFB `2,325 ms → <= 250 ms`).
  - Peinture instantanée `< 100 ms` depuis `criticalQuerySnapshot` + revalidation silencieuse.
  - Corriger le bug `Poids total 0 g`, l'overlap de la pilule flottante, la latence des clics `J2 / Sac & Kit / checkbox` (`<= 60 ms` optimiste) et le chargement lazy des étapes de `/hub/nouveau` (`create-v2.css` `174 Ko` scindé).
- **Gate de sortie** : LCP `<= 1.4 s` (`<= 300 ms` chaud), INP `<= 70 ms`, TTFB `<= 250 ms`, `0` bug UI/A11y.

---

### Session S2 — Explorer Carte 3D (`1` page majeure : `/explorer`)
- **Baseline actuelle** : `ExplorerV2.tsx` (`269 Ko / 7,688L`) + `SheetContent.tsx` (`165 Ko`) + `MapStage.tsx` (`123 Ko`) + `ExplorerCategoryLenses.tsx` (`106 Ko`) + `explorer-glass.css` (`147 Ko`) ; `countries.geojson` `984 Ko` ; drawer `824 ms`, recherche `765 ms`, **11 cibles `< 44 px`**, `h1:0`, doublons tuiles AWS `terrarium`.
- **Plan d'attaque ciblé** :
  - Appliquer les optimisations officielles MapLibre GL JS v5 (`setWorkerCount`, `maxTileCacheSize` borné par tier appareil, `cancelPendingTileRequestsWhileZooming: true`, `pixelRatio` plafonné à `2` sur Tier 2/3, déduplication sources DEM).
  - Scinder `ExplorerV2.tsx` et `SheetContent.tsx` en modules lazy par lentille/tiroir (chargement à l'ouverture du tiroir uniquement).
  - Passer les `11` contrôles carte à `>= 44×44 px` hitbox, ajouter `<h1 className="sr-only">`, faire tomber l'ouverture drawer/recherche de `824 ms → <= 80 ms`.
  - Vérifier le nettoyage GPU strict (`map.remove()` + `Three.js dispose`) et plafond RAM `<= 280 Mo` sur 20 navigations.
- **Gate de sortie** : First Map Frame `<= 1.6 s`, 60 FPS pan/zoom/sheet, INP `<= 90 ms`, RAM `<= 280 Mo`, `0` cible `< 44 px`.

---

### Session S3 — Compas IA & Préparation (`1` page + mode intégré : `/compas` & `/explorer?compas=1`)
- **Baseline actuelle** : `CompasLivingWorkspace.tsx` (`144 Ko / 3,717L`) + `CompasSheets.tsx` (`139 Ko / 3,925L`) + `adventure-prep.css` (`175 Ko / 4,518L`) ; **27 cibles `< 44 px`** (`J1/J2/J3` `32×22 px`), `h1:0`, lag `Sac` `685 ms` / zoom `626 ms`, doublons `/api/route` annulés, bug typo `"6 point s"`.
- **Plan d'attaque ciblé** :
  - Code-splitting des 6 onglets Compas (`Aperçu`, `Jours`, `Sac`, `Hébergement`, `Transport`, `Budget`) + scission `adventure-prep.css`.
  - Annulation propre via `AbortController` + cache de route `/api/route` (fin des doublons `status: 0`).
  - Re-calibration de tous les `27` boutons/pills à `>= 44×44 px` hitbox, `<h1 className="sr-only">`, fix espace `"6 points"`, réactivité onglets `<= 70 ms`.
- **Gate de sortie** : LCP `<= 1.6 s`, INP `<= 80 ms`, 60 FPS gestes 3 detents, `0` requête annulée parasite, `0` cible `< 44 px`.

---

### Session S4 — Communauté, Reels & Post Détail (`3` pages : `/communaute`, `/communaute/reels`, `/communaute/post/[id]`)
- **Baseline actuelle** : **`/communaute` = `10,170 ms`** à cause de **37 requêtes N+1 Supabase + `OPTIONS`**, `community-feed.css` (`104 Ko`, **98 `backdrop-filter`!**), **20 cibles `< 44 px`**, toast recouvre le header, faible contraste pilules auteur. `/communaute/reels` sans fenêtre vidéo bornée.
- **Plan d'attaque ciblé** :
  - **Refonte majeure du feed (standard Instagram)** : créer **1 seule vue/RPC ou route SSR agrégée** `/api/communaute/feed` (posts + auteurs + compteurs likes/commentaires + statut liké en **1–2 requêtes** au lieu de **37 N+1 !**).
  - Passer `/communaute` en **RSC hybride** livrant les 5 premiers posts + stories dans le HTML initial (plus aucun blank-then-spinner), puis virtualisation stricte `@tanstack/react-virtual` pour le scroll infini à 60/120 FPS.
  - Purger les `98` `backdrop-filter` des cartes du feed (garder max `2` blurs fixes : topbar + tabbar), corriger contraste pilules auteur et les `20` tap targets.
  - `/communaute/reels` : implémenter la fenêtre glissante **3 vidéos max (`N-1`, `N`, `N+1`)** avec préchargement du segment suivant (`<= 150 ms` swipe), un seul décodeur actif, et libération mémoire stricte.
  - `/communaute/post/[id]` : SSR du post + `<Suspense>` commentaires + OG image AVIF.
- **Gate de sortie** : `/communaute` LCP `<= 1.5 s` (`<= 300 ms` chaud), `<= 3` requêtes au boot (vs 37), 60/120 FPS scroll, Reels TTFF `<= 600 ms`, `0` overlap UI.

---

### Session S5 — Fiche Carnet (`1` page de vérité design : `/carnets/[id]`)
- **Baseline actuelle** : **`> 10,000 ms` timeout navigation** (!), toast recouvre header/stats, CTA `Ouvrir dans Explorer` recouvre l'échelle carte, **22 cibles `< 44 px`**, `h1:0`, lag `D+` `642 ms`, `no-store` tue bfcache.
- **Plan d'attaque ciblé** :
  - Profiler `getCarnetDetail(id)` (éliminer les cascades séquentielles, paralléliser via `Promise.all`, streamer les jours/commentaires via `<Suspense>`).
  - Isoler `carnet-profile.css` uniquement sur cette route, passer cover + galerie en `next/image` AVIF (`priority` sur la cover LCP), lazy-loader la carte et le profil altimétrique `D+` (`642 ms → <= 70 ms`).
  - Corriger le `<h1>`, les `22` tap targets et la collision bouton/échelle carte — **tout en préservant à 100 % le design de vérité `/carnets/[id]`**.
- **Gate de sortie** : TTFB `<= 250 ms`, LCP `<= 1.4 s`, INP `<= 70 ms`, `bfcache` ON, `design:check` PASS.

---

### Session S6 — Fiche Club (`1` page de vérité design : `/clubs/[id]`)
- **Baseline actuelle** : `club-liquid-glass-v8-runtime.js` (**`287 Ko / 4,990L`**) + `ClubMap.tsx` (`95 Ko`), **7 `/api/clubs/*` annulés (`status: 0`)** causant un écran `0 sorties · 0 membres`, **`user_follows` ×4**, switcher club **`2,223 ms`**, **nested `<button>` invalide**, `21` cibles `< 44 px`, `ClubPrivatePostsPanel` caché en `sr-only`.
- **Plan d'attaque ciblé** :
  - Diagnostiquer et réparer les `7` appels `/api/clubs/*` avortés (unifier en 1 endpoint bootstrap club + SSR initial via RSC).
  - Supprimer `<div className="sr-only"><ClubPrivatePostsPanel .../></div>`, réparer le `<button>` imbriqué et les `aria-label` incomplets.
  - Découper le monolithe `club-liquid-glass-v8-runtime.js` et charger `ClubMap.tsx` (`95 Ko`) uniquement quand l'onglet Carte est visible.
  - Accélérer `Changer de club` (`2,223 ms → <= 150 ms` via prefetch/cache) — **design de vérité `/clubs/[id]` 100 % préservé**.
- **Gate de sortie** : LCP `<= 1.5 s`, `0` appel `/api/clubs/*` échoué, INP `<= 75 ms`, `0` violation HTML/axe.

---

### Session S7 — Messagerie Temps Réel (`1` page Tier S : `/messagerie`)
- **Baseline actuelle** : `MessagesScreen.tsx` (`103 Ko / 2,473L`), bloque le rendu sur `useAuth().loading`, doublons `conversation_members` & `/api/compte/compte/notifications`, barre filtre flottante **recouvre `TMB 2027`**, `9` cibles `< 44 px`, lag `279–332 ms`.
- **Plan d'attaque ciblé** :
  - Rendu instantané `< 100 ms` de la liste conversations depuis cache L1/IndexedDB + hydratation SSR initiale (ne plus bloquer tout l'écran sur `useAuth().loading`).
  - Scinder `MessagesScreen.tsx` en 3 chunks (Inbox, Thread virtualisé, Composer/Audio vocal lazy).
  - Corriger l'overlap de la barre filtre, les `9` tap targets (`25 px → 44 px`), l'`aria-label` masquant l'expéditeur, et garantir l'envoi optimiste `< 50 ms` avec file d'attente offline.
- **Gate de sortie** : Inbox `< 100 ms` chaud / `<= 1.3 s` froid, INP `<= 50 ms`, 60 FPS scroll thread, `0` overlap UI.

---

### Session S8 — Compte & Écosystème Capteurs (`6` pages : `/compte`, `/compte/activites`, `/compte/connecteurs`, `/compte/montres`, `/compte/sensors`, `/compte/suivi-en-direct`)
- **Baseline actuelle** : `compte-liquid-glass-v8-runtime.js` (**`344 Ko / 6,074L`**) + `232 Ko` CSS (`compte-v8.css` + `compte-apple-hig.css`), **stall vide > 5.4 s** sur `/api/compte/bootstrap`, doublon `/api/identity/signature`, `63` hits CSP/jour Unsplash, `7` cibles `< 44 px`.
- **Plan d'attaque ciblé** :
  - **Éclater `/api/compte/bootstrap`** en un payload critique léger (`< 150 ms` : identité + stats) + onglets secondaires chargés à la demande + cache L1 instantané.
  - Découper `compte-liquid-glass-v8-runtime.js` (`344 Ko`) en modules par onglet (lazy-load).
  - Optimiser les 5 sous-pages (`/activites` virtualisée + `recharts` lazy, `/connecteurs` parallélisé, `/montres`, `/sensors`, `/suivi-en-direct` avec pause `visibilitychange`).
  - Résoudre les `63` hits CSP Unsplash et les `7` cibles `< 44 px`.
- **Gate de sortie** : `/compte` LCP `<= 1.4 s` (`<= 250 ms` chaud), JS initial `<= 150 Ko` gz, `0` stall > 300 ms, `0` violation CSP.

---

### Session S9 — Profils Utilisateurs (`2` pages : `/profil`, `/profil/[id]`)
- **Baseline actuelle** : 100 % `'use client'` (`266L`), waterfalls client, redirection client sur `/profil`, vue SQL `public_profiles` en `SECURITY DEFINER`.
- **Plan d'attaque ciblé** :
  - Convertir `/profil` en redirection serveur RSC instantanée (`<= 150 ms`, 0 flash) et `/profil/[id]` en **RSC + `<Suspense>`** (en-tête profil SSR immédiat, onglets posts/carnets/stats streamés + `recharts` lazy).
  - Vérifier l'accès sécurisé via `public_profiles` (`security_invoker = true`) et avatars AVIF `<= 8 Ko`.
- **Gate de sortie** : TTFB `<= 220 ms`, LCP `<= 1.4 s`, INP `<= 70 ms`, JS `<= 150 Ko` gz.

---

### Session S10 — Studio 3D, Sorties & Outils Terrain (`6` pages : `/kit-studio`, `/sorties/[id]`, `/itineraire`, `/carte-interactive`, `/live/[token]`, `/apercu/[token]`)
- **Baseline actuelle** : `/kit-studio` télécharge **`lkdv-one-45.hd.glb` en double (×2)**, `ConsoleError navigator.vibrate`, `25 px` tabs, `h1:0`, lag mode `504 ms`. `/sorties/[id]` `259L` SSR sans `<Suspense>`. `/itineraire` & `/carte-interactive` à unifier sans `leaflet`.
- **Plan d'attaque ciblé** :
  - `/kit-studio` : singleton loader GLB avec cache mémoire/CacheStorage (1 seul téléchargement), poster 2D instantané `< 700 ms` avant WebGL, `renderer.dispose()` vérifié, hitbox `>= 44 px`, `<h1 className="sr-only">`, fix `navigator.vibrate`.
  - `/sorties/[id]` : streaming `<Suspense>`, carte lazy, vues SQL sécurisées.
  - `/itineraire` & `/carte-interactive` : 100 % MapLibre unifié, RAM `<= 250 Mo`.
  - `/live/[token]` & `/apercu/[token]` : légèreté maximale sur 4G faible (proches/partage externe), validation stricte token + rate-limit.
- **Gate de sortie** : Kit Studio 3D prêt `<= 1.8 s` (`1` seul fetch GLB, 60 FPS), `0` `ConsoleError`, toutes pages `< 1.6 s` LCP.

---

### Session S11 — Authentification & Tunnel Commerce (`5` pages : `/connexion`, `/connexion/nouveau-mot-de-passe`, `/inscription`, `/panier`, `/checkout`)
- **Baseline actuelle** : `/connexion` contraste insuffisant blanc sur fond clair, `5` cibles `15–32 px` ; `/checkout` monolithe client `748L` (`42.9 Ko`) ; `/panier` client `442L` (`25.7 Ko`) avec images produits brutes.
- **Plan d'attaque ciblé** :
  - Sortir les pages Auth du layout lourd (CSS/JS minimal `<= 110 Ko` gz), corriger le **contraste `>= 4.5:1`** sur `/connexion` (voile de contraste ou encre `#172B24`) et passer tous les liens/boutons à `>= 44×44 px` hitbox.
  - Scinder `/checkout` (`748L`) en étapes lazy-loaded, Stripe/LiteAPI chargés uniquement à l'étape paiement, idempotence & CSP strictes vérifiées.
  - Optimiser `/panier` (images AVIF `<= 30 Ko`, calculs mémoïsés, CLS `0.00`).
- **Gate de sortie** : Auth LCP `<= 1.0 s`, Checkout LCP `<= 1.3 s`, INP `<= 50–60 ms`, `0` erreur axe-core contraste/tap-targets.

---

### Session S12 — Institutionnel, Légal, Pro, Admin & Dev (`15` pages : `/`, `/manifeste`, `/pro`, `/contact`, `/cgu`, `/cgv`, `/cookies`, `/mentions-legales`, `/politique-confidentialite`, `/accessibilite`, `/developpeurs`, `/admin`, `/admin/produits`, `/admin/progression`, `/dev/carnet-v2`)
- **Baseline actuelle** : `/accessibilite` et `/developpeurs` en `force-dynamic` inutile ; `/contact` tout-client (`276L`) ; pages légales/manifeste/pro paient la coque applicative complète ; `/dev/carnet-v2` potentiellement atteignable en prod.
- **Plan d'attaque ciblé** :
  - Passer les 10 pages publiques/légales/pro en **SSG statique pur (Edge CDN)** avec layout léger (`TTFB <= 80 ms`, `LCP <= 900 ms`, `JS <= 90 Ko` gz, **Lighthouse >= 98/100** sur les 4 scores).
  - `/contact` : passer la coque en RSC, n'hydrater que le formulaire.
  - `/admin*` : pagination DB stricte, isolation complète des bundles admin, double contrôle RBAC serveur.
  - `/dev/carnet-v2` : garde `if (process.env.NODE_ENV === 'production') notFound();`.
- **Gate de sortie** : 100 % des 45/45 pages de LKDV validées `PASS` dans `docs/perf/PERF_LEDGER.md` !

---

## Récapitulatif de Couverture (100 % de l'App)

| Phase / Session | Périmètre | Nb Pages |
| :--- | :--- | :---: |
| **Phase 0 (Tasks 0.1 → 0.6)** | Socle global (Harnais Tier 2, Images/Assets, Layout/CSS/GPU, Libs/Réseau, Supabase RLS/Sécurité, A11y/Capacitor) | **Transverse (45/45)** |
| **S1** | `/hub`, `/hub/[section]`, `/hub/nouveau` | 3 |
| **S2** | `/explorer` | 1 |
| **S3** | `/compas` (+ `/explorer?compas=1`) | 1 |
| **S4** | `/communaute`, `/communaute/reels`, `/communaute/post/[id]` | 3 |
| **S5** | `/carnets/[id]` | 1 |
| **S6** | `/clubs/[id]` | 1 |
| **S7** | `/messagerie` | 1 |
| **S8** | `/compte` + 5 sous-pages (`activites`, `connecteurs`, `montres`, `sensors`, `suivi-en-direct`) | 6 |
| **S9** | `/profil`, `/profil/[id]` | 2 |
| **S10** | `/kit-studio`, `/sorties/[id]`, `/itineraire`, `/carte-interactive`, `/live/[token]`, `/apercu/[token]` | 6 |
| **S11** | `/connexion`, `/connexion/nouveau-mot-de-passe`, `/inscription`, `/panier`, `/checkout` | 5 |
| **S12** | `/`, `/manifeste`, `/pro`, `/contact`, `/cgu`, `/cgv`, `/cookies`, `/mentions-legales`, `/politique-confidentialite`, `/accessibilite`, `/developpeurs`, `/admin`, `/admin/produits`, `/admin/progression`, `/dev/carnet-v2` | 15 |
| **TOTAL** | **100 % des routes `src/app/**/page.tsx`** | **45 / 45** |
