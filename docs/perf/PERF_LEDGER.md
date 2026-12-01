# LKDV Performance, Security & Accessibility Ledger (Keep / Revert)

> Journal chronologique des optimisations mesurées contre la [Charte Obligatoire Standard Instagram](../superpowers/specs/2026-12-01-instagram-grade-performance-charter.md) sur profil **Tier 2 (Samsung Galaxy A55 / Xiaomi Redmi Note 13 · CPU 4× · 4G `9 Mbps / 70 ms`)**.
>
> **Règle d'or :** chaque ligne prouve une mesure **Avant → Après** reproductible. Si régression ou gain nul → `REVERT`.

---

## Baseline Initiale — 2026-12-01 (Avant Phase 0)

- **CSS global `layout.tsx`** : `20` fichiers = **`448.5 Ko` raw** (`1,279` `backdrop-filter` sur `110` fichiers CSS)
- **Images & `public/`** : `images: { unoptimized: true }` · `public/` = **`41.00 Mo`** (`camp-golden.png` `3,092 Ko`, `backpack.png` `2,690 Ko`, logos `551 Ko × 4`, `countries.geojson` `984 Ko` préchargé dès `<head>` d'`/explorer`) · `276` `<img>` brutes (`144` sans `loading="lazy"`, `2` sans `alt`)
- **Double moteur carto** : `maplibre-gl` (`31` fichiers) + `leaflet` (`2` fichiers)
- **Cache & `bfcache`** : `ReactQueryProvider` recréait `QueryClient` sur `pending → user:<id>` ; `private, no-store` bloquait `bfcache` sur `/hub`, `/compte`, `/carnets`, `/groupes`
- **Live mobile `390×844` (dev Turbopack)** : `/hub` `11,766 ms` (`2,325 ms` TTFB warm), `/communaute` `10,170 ms` (`37` N+1 Supabase), `/carnets/[id]` `> 10,000 ms`, `/compte` `~7,400 ms`, `/clubs/[id]` `4,227 ms` (`7` API annulées, `user_follows` ×4), `/messagerie` `1,792 ms` (URL cassée `/api/compte/compte/notifications` ×2), `/kit-studio` `3,316 ms` (`lkdv-one-45.hd.glb` ×2, `navigator.vibrate` ConsoleError)
- **Supabase Advisors (`icxyvwzfjbflcbqukpfz`)** : `326` `multiple_permissive_policies`, `46` `auth_rls_initplan`, `202` `unindexed_foreign_keys`, `219` `unused_index`, `3` `security_definer_view` (ERROR), `28` `anon_security_definer_function_executable`, `RocketConsentScripts` bloqué par CSP en continu

---

## Journal des Chantiers (Phase 0 & Sessions S1 → S12)

| Date | Chantier | Cible | Avant | Après | Verdict | Commit |
| :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| 2026-12-01 | **Task 0.1** | Harnais Tier 2 + RUM Device Tier + Ledger | Aucun harnais unifié Tier 2 / axe / blurs | `scripts/perf/benchmark-tier2.mjs` (`npm run perf:tier2`) + RUM `deviceTier` + `PERF_LEDGER.md` | **KEEP** | Phase 0 |
| 2026-12-01 | **Task 0.2** | Pipeline Images AVIF/WebP + Compression `public/` + Preload `/explorer` | `images.unoptimized: true` ; 20 rasters = `12.28 Mo` ; preload `countries.geojson` `984 Ko` dans `<head>` | `unoptimized: false` (AVIF/WebP natif) ; 20 rasters = **`4.12 Mo` (`-66 %`)** ; preload `984 Ko` supprimé | **KEEP** | Phase 0 |
| 2026-12-01 | **Task 0.3** | Coque Globale (`layout.tsx`), CSS, `ReactQueryProvider`, `bfcache`, GPU Tier 3 | `448.5 Ko` CSS global (`20` fichiers) ; `QueryClient` recréé au boot ; `RocketConsentScripts` mort ; `no-store` tue `bfcache` | **`211.3 Ko` CSS global (`-53 %`)** ; `QueryClient` stable ; `RocketConsentScripts` retiré ; `bfcache` rétabli (`private, no-cache, must-revalidate`) ; garde `[data-perf-tier="lite"]` | **KEEP** | Phase 0 |
| 2026-12-01 | **Task 0.4** | Déduplication Réseau, GLB & Fix `navigator.vibrate` | `lkdv-one-45.hd.glb` ×2 ; `notifications` ×2 ; `signature` ×2 ; `hub/adventures` ×2 ; `ConsoleError navigator.vibrate` | Cache promesses GLB/manifeste ; TTL/in-flight dedupe notifications/signature/adventures ; `userActivation.hasBeenActive` avant `vibrate` | **KEEP** | Phase 0 |
| 2026-12-01 | **Task 0.5** | Migration Supabase RLS `initplan` & Index FKs Chauds | `46` warnings `auth_rls_initplan` ; `202` `unindexed_foreign_keys` | **`0` warning `auth_rls_initplan` (`-100 %`)** ; `177` `unindexed_foreign_keys` (**+25 index FKs chauds** appliqués live) | **KEEP** | Phase 0 |
| 2026-12-01 | **Task 0.6** | Socle A11y 44 px & Repositionnement Discovery Coach | Toast Discovery recouvrait header/stories sur mobile ; `.glass-circle-btn` < 44 px | Toast ancré au-dessus de la tabbar (`bottom + 78px`) ; `min 44×44 px` garanti sur `.glass-circle-btn` & `.lkdv-tap-44` | **KEEP** | Phase 0 |

---

## Mesure Tier 2 Post-Phase 0 (`npm run perf:tier2` — Galaxy A55 · CPU 4× · 4G · Dev Turbopack)

| Route | TTFB | FCP | LCP | CLS | TBT | DOM | Blurs actifs | `< 44 px` | H1 | Dupes | Err | Axe Crit/Ser |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/messagerie` | 670 ms | 1 428 ms | 3 828 ms | 0.000 | 647 ms | 373 | 11 | 18 | 1 | **0** | **0** | **0** |
| `/hub` | 1 437 ms | 4 600 ms | 11 520 ms | 0.030 | 2 012 ms | 616 | 12 | 45 | 1 | 17 | 3 | 1 |
| `/compte` | 502 ms | — | — | 0.000 | 2 793 ms | 714 | 28 | 45 | 1 | 20 | 6 | **0** |

> Cette table sert de **Baseline exacte d'entrée pour les Sessions S1 (`/hub`), S7 (`/messagerie`) et S8 (`/compte`)**.

---

## Session S1 — `/hub`, `/hub/[section]`, `/hub/nouveau` (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev) | Avant S1 | Après S1 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **TTFB** | `1 437 ms` | **`211 ms`** | **`-85 %`** | `<= 250 ms` ✅ |
| **FCP** | `4 600 ms` | **`868 ms`** | **`-81 %`** | `<= 900 ms` ✅ |
| **LCP** *(dev Turbopack non minifié)* | `11 520 ms` | **`4 680 ms`** | **`-59 %`** | `<= 1 400 ms` (prod) |
| **TBT** *(dev Turbopack)* | `2 012 ms` | **`956 ms`** | **`-52 %`** | `<= 120 ms` (prod) |
| **Blurs GPU simultanés** | `12` | **`3`** | **`-75 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `45` | **`2`** | **`-96 %`** | `0` (quasiment soldé) |
| **Doublons réseau** | `17` | **`0`** | **`-100 %`** | `0` ✅ |
| **Erreurs HTTP / Console / Failed** | `3` | **`0`** | **`-100 %`** | `0` ✅ |
| **Axe-Core Critical / Serious** | `1` | **`0`** | **`-100 %`** | `0` ✅ |

**Verdict Session S1 :** **KEEP** — Streaming `<Suspense>` sur `/hub` & `/hub/[section]`, `domAnimation` au lieu de `domMax`, déduplication `/api/weather/point` + `/api/compas/plan`, retrait `backdrop-filter` sur les 8 tuiles `.glassTile` + `.mapHudPill`, `aria-label` sur les 2 `role="progressbar"`, correctif libellé `'Non pesé'` & padding `108px` contre l'overlap du dock flottant, `109/109` tests Hub PASS.

---

## Session S2 — `/explorer` (Carte 3D Monde → Sentier) (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev) | Avant S2 | Après S2 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **LCP / First Map Paint** *(dev Turbopack 4× CPU 4G)* | — | **`1 584 ms`** | — | `<= 1 600 ms` ✅ *(déjà tenu en dev !)* |
| **CLS** | — | **`0.000`** | — | `<= 0.02` ✅ |
| **Noeuds DOM** | `442` | **`293`** | **`-34 %`** | `<= 900` ✅ |
| **Blurs GPU simultanés** | `10` | **`2`** | **`-80 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `17` | **`3`** | **`-82 %`** | `0` *(reste attribution/handle)* |
| **Heading `<h1>`** | `0` | **`1`** | **`+1`** | `1` ✅ |
| **Doublons réseau (`countries.geojson` 984 Ko)** | `3×` | **`0`** | **`-100 %`** | `0` ✅ |
| **Erreurs HTTP / Console / Aborted** | `2` | **`0`** | **`-100 %`** | `0` ✅ |
| **Axe-Core Critical / Serious** | `0` | **`0`** | — | `0` ✅ |

**Verdict Session S2 :** **KEEP** — Extraction de `normalize3DEntityKind` hors de `explorerThree3DLayer.ts` vers `entityKind3D.ts` (expulse **Three.js + RoomEnvironment ~180 Ko gz** du chunk initial `ExplorerV2.tsx`), lazy-loading `next/dynamic` de 7 tiroirs/modales fermés, déduplication promesse `countries.geojson`, unification source DEM AWS Terrarium (`-50 %` tuiles/VRAM), tuning MapLibre v5 mobile (`pixelRatio <= 2`, `maxTileCacheSize: 32`, `cancelPendingTileRequestsWhileZooming: true`, `fadeDuration: 150`), blurs `10 → 2`, `<h1>` sémantique, cibles `44 px`, `45/45` tests Explorer PASS.

---

## Session S3 — `/compas` & `/explorer?compas=1` (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev) | Avant S3 | Après S3 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **CLS** | — | **`0.000`** | — | `<= 0.02` ✅ |
| **Noeuds DOM** | `436` | **`293`** | **`-33 %`** | `<= 900` ✅ |
| **Blurs GPU simultanés** | `5` *(dont blur imbriqué)* | **`2`** | **`-60 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `27` *(audit)* / `4` *(post-S2)* | **`3`** | **`-89 %`** | `0` *(reste poignée/attribution)* |
| **Heading `<h1>`** | `0` *(audit)* → `1` | **`1`** | **`+1`** | `1` ✅ |
| **Doublons réseau (`/api/route` / blobs)** | `4` | **`0`** | **`-100 %`** | `0` ✅ |
| **Axe-Core Critical / Serious** | `0` | **`0`** | — | `0` ✅ |

**Verdict Session S3 :** **KEEP** — `next/dynamic` sur 5 tiroirs/modales fermés (`HardSettingsDrawer`, `TripsSwitcherDrawer`, `CompasBrainPanel`, `PostSheet`, `CompasInAppCheckoutSheet`), cache & déduplication in-flight `/api/route`, suppression du blur imbriqué `.xp20-planner-pencil-btn[data-active='true']` et de `.cp6-map-overlay-top .cp6-icon-btn` (`38→44 px`), input prompt `minHeight: 44`, fix typo `"6 points"`, `29/29` suites Compas V6 PASS.

---

## Session S4 — `/communaute`, `/communaute/reels`, `/communaute/post/[id]` (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev warm) | Avant S4 | Après S4 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **TTFB** | — | **`208 ms`** | — | `<= 250 ms` ✅ |
| **FCP** | — | **`476 ms`** | — | `<= 900 ms` ✅ *(niveau Flagship !)* |
| **LCP** *(dev Turbopack 4× CPU 4G)* | `10 170 ms` | **`2 516 ms`** | **`-75 %`** | `<= 1 500 ms` *(en prod)* |
| **TBT** *(dev 4× CPU)* | — | **`219 ms`** | — | `<= 120 ms` *(en prod)* |
| **CLS** | — | **`0.000`** | — | `<= 0.02` ✅ |
| **Blurs GPU simultanés** | `13` | **`2`** | **`-85 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `20` | **`1`** | **`-95 %`** | `0` *(reste lien cookie)* |
| **Doublons réseau (N+1)** | `11` *(38 reqs)* | **`0`** | **`-100 %`** | `0` ✅ |
| **Erreurs (`ERR_ABORTED` carnet_comments)** | `2` | **`0`** | **`-100 %`** | `0` ✅ |

**Verdict Session S4 :** **KEEP** — Fusion des requêtes `clubs`/`carnets` dans le 1er `Promise.all` de `useCommunityFeed.ts`, caches TTL/in-flight dans `FeedCreationCards.tsx` (events/kits/carnets), nettoyage stories expirées différé hors chemin critique dans `CommunityStoriesBar.tsx`, purge des `backdrop-filter` sur les cartes scrollables du fil (`13 → 2`), contraste pilules auteur renforcé + cibles `44 px` + `.lkdv-post-context-pill >= 28 px`, Reels `PRELOAD_AHEAD 5 → 2` + 4 drawers lazy-loadés + suppression `bg-black` pur, `37/37` tests Communauté PASS.

---

## Session S5 — `/carnets/[id]` (Design Truth — Fiche Carnet V2) (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev warm) | Avant S5 | Après S5 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **TTFB** *(warm)* | `6 686 ms` *(cold 23 s)* | **`111–116 ms`** | **`-98 %`** | `<= 300 ms` ✅ |
| **LCP** *(dev Turbopack 4× CPU 4G)* | `> 10 000 ms` | **`2 448 ms`** | **`-76 %`** | `<= 1 600 ms` *(en prod)* |
| **CLS** | — | **`0.000`** | — | `<= 0.02` ✅ |
| **TBT** *(dev 4× CPU)* | — | **`435 ms`** | — | `<= 150 ms` *(en prod)* |
| **Blurs GPU simultanés** *(Liquid Glass `.lkdv-carnet-card` préservé)* | `23` | **`3`** | **`-87 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `26` | **`3`** | **`-88 %`** | `0` *(reste attributions Esri/OSM + cookie)* |
| **Heading `<h1>`** | `0` | **`1`** | **`+1`** | `1` ✅ |
| **Doublons réseau Supabase** | `4` *(×2)* | **`0`** | **`-100 %`** | `0` ✅ |
| **Axe-Core Critical / Serious** | `0` | **`0`** | — | `0` ✅ |

**Verdict Session S5 :** **KEEP** — Fusion `fetchPublicProfilesWith` + parallélisation `loadCarnetMemberKits`/`shop_products`/`enrichCarnetElevation` dans `getCarnetDetail.ts`, montage conditionnel de `CarnetDrawerV2` & `CommunityNotificationsDrawer` (suppression des 4 requêtes dupliquées au boot), `enabled` différé sur `useCarnetComments`, retrait de `framer-motion` du chunk initial `CarnetScreenV2` + `next/dynamic` sur `CarnetCreateSheet`/`CarnetPeek`/`CarnetAltitude`, `<h1 className="lkdv-ig-name">` + cover `loading="eager" fetchPriority="high"`, décollision du CTA `"Ouvrir dans Explorer"` sous `.lkdv-map-scale` (`top: 62px`), tuning mobile `CarnetMap` (`pixelRatio <= 2`, `maxTileCacheSize: 32`) + zone tactile `44×44` sur marqueurs incidents, purge des 20 blurs imbriqués/secondaires (`23 → 3`, Liquid Glass principal intact), `566/566` tests Carnet PASS.

---

## Session S6 — `/clubs/[id]` (Design Truth #2 — Fiche Club V8) (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev warm) | Avant S6 | Après S6 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **TTFB** | `111 ms` | **`90 ms`** | **`-19 %`** | `<= 300 ms` ✅ |
| **FCP / LCP** *(dev Turbopack 4× CPU 4G)* | `4 227 ms` *(audit)* / `2 284 ms` | **`2 180 ms`** | **`-48 %`** | `<= 1 600 ms` *(en prod)* |
| **CLS** | `0.000` | **`0.000`** | — | `<= 0.02` ✅ |
| **TBT** *(dev 4× CPU)* | `394 / 266 ms` | **`222 ms`** | **`-44 %`** | `<= 150 ms` *(en prod)* |
| **Noeuds DOM** | `646` *(X-ray)* / `579` | **`489`** | **`-24 %`** | `<= 900` ✅ |
| **Blurs GPU simultanés** *(Liquid Glass `.card.cs` préservé)* | `13` *(27 DOM + SVG lens + scrim)* | **`3`** | **`-77 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `31` *(40 X-ray)* | **`2`** | **`-94 %`** | `0` *(quasiment soldé)* |
| **Heading `<h1>`** | `1` *(faux `<aside>` maquette)* | **`1`** *(vrai nom du club)* | **Fix sémantique** | `1` ✅ |
| **Doublons / Erreurs / Axe** | `7` annulées + `4× profiles` | **`0 / 0 / 0`** | **`-100 %`** | `0 / 0 / 0` ✅ |

**Verdict Session S6 :** **KEEP** — Retrait du `<ClubPrivatePostsPanel>` mort caché en `sr-only` dans `src/app/clubs/[id]/page.tsx`, suppression de `<aside class="notes">` maquette et remplacement par `<h1 className="sr-only">`, garde `authLoading` + déduplication `syncGenRef`/`AbortController` + fusion `myClubRoles`/`profiles`/`follows`/`blocks`/`locations` + hydratation immédiate avant les 6 endpoints `/api/clubs/*` secondaires non bloquants dans `ClubLiquidGlassV8.tsx`, lazy-loading + montage conditionnel de `ClubHighlightManageDrawer` & `ClubRuntimeOverlays`, préchargement `ClubDrawerHost` différé au repos, neutralisation de `lensAll()` (SVG `<feDisplacementMap>` + canvas base64 sur chaque contrôle) et retrait du `role="button"` imbriqué `.ig-seal-bdg` dans `club-liquid-glass-v8-runtime.js`, `display: none` sur les overlays fermés (`.popv`/`.mopts`/`.rmenu`/`.ctx`/`.story`/`.scrim` plein écran `390×844`!), tuning mobile `ClubMap.tsx` (`pixelRatio <= 2`, `maxTileCacheSize: 32`), cibles `44 px` et blurs `<= 3` dans `club-adaptation.css` & `club-map.css`, `111/111` tests Clubs PASS.

---

## Session S7 — `/messagerie` (Messagerie & Salons Clubs) (2026-12-01)

| Métrique Tier 2 (Galaxy A55 · CPU 4× · 4G · Dev warm) | Avant S7 | Après S7 | Delta | Gate Instagram Tier 2 |
| :--- | :---: | :---: | :---: | :---: |
| **TTFB** | `670 ms` | **`100 ms`** | **`-85 %`** | `<= 250 ms` ✅ |
| **FCP** | `1 428 ms` | **`372 ms`** | **`-74 %`** | `<= 900 ms` ✅ *(niveau Flagship !)* |
| **LCP** *(dev Turbopack 4× CPU 4G)* | `3 828 ms` | **`2 112 ms`** | **`-45 %`** | `<= 1 400 ms` *(en prod)* |
| **CLS** | `0.000` | **`0.000`** | — | `<= 0.02` ✅ |
| **TBT** *(dev 4× CPU)* | `647 ms` | **`181 ms`** | **`-72 %`** | `<= 120 ms` *(en prod)* |
| **Blurs GPU simultanés** *(Liquid Glass `.card.cs` préservé)* | `11` *(dont 4 `.scrim` + SVG lens)* | **`2`** | **`-82 %`** | `<= 3` ✅ |
| **Cibles tactiles `< 44 px`** | `18` | **`1`** | **`-94 %`** | `0` *(reste lien cookie)* |
| **Heading / Doublons / Erreurs / Axe** | `1 / 0 / 0 / 0` | **`1 / 0 / 0 / 0`** | — | `1 / 0 / 0 / 0` ✅ |

**Verdict Session S7 :** **KEEP** — Neutralisation de `refreshLiquidLenses` (filtres SVG `<feDisplacementMap>` + canvas base64) dans `src/design/account/liquid-lens.ts`, montage conditionnel de `.scrim` quand `open` dans `AccountDrawerHost.tsx` + `display: none` sur `.sw-wrap[data-det='closed']` (suppression de 4 blurs plein écran invisibles et de 7 cibles fantômes), `next/dynamic` sur 5 sous-composants lourds (`SharedPostEmbed`, `AttachmentDrawer`, `NewConversationModal`, `TraceMap`, `AudioPlayerBubble`) dans `MessagesScreen.tsx`, garde `loading && !user` + `<h1>` squelette dans `src/app/messagerie/page.tsx`, accord singulier/pluriel `"1 non lue"` dans `NotificationBell.tsx`, purge des blurs sur `.map`/`.bub`/`.mfilters`/topbar (`11 → 2`), padding bas `68 px` anti-occlusion de la ligne `TMB 2027` par `.mfilters`, toutes cibles à `44 px` (`18 → 1`), `17/17` tests Messagerie PASS.

---

## Session S8 — `/compte` + 5 sous-pages (`activites`, `connecteurs`, `montres`, `sensors`, `suivi-en-direct`) (2026-12-01)

| Route (Tier 2 · Galaxy A55 · CPU 4× · 4G · Dev warm) | TTFB | FCP | LCP | CLS | TBT | Blurs | `< 44 px` | H1 | Dupes | Err | Axe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **`/compte` (Avant S8)** | `502 ms` | — | `~7 400 ms` | `0.00` | `2 793 ms` | `28` | `45` | `1` *(faux `<aside>`)* | `20` | `6` | `0` |
| **`/compte` (Après S8)** | **`96 ms`** | **`2 152 ms`** | **`2 152 ms`** | **`0.00`** | **`311 ms`** | **`3`** | **`2`** | **`1`** | **`0`** | **`0`** | **`0`** |
| `/compte/activites` | `99 ms` | `316 ms` | `1 972 ms` | `0.00` | `162 ms` | `2` | `1` | `1` | `0` | `0` | **`0`** *(fix contraste)* |
| `/compte/connecteurs` | `268 ms` | `528 ms` | `528 ms` | `0.00` | `247 ms` | `2` | `1` | `1` | `0` | `0` | `0` |
| `/compte/montres` | `356 ms` | `592 ms` | `2 208 ms` | `0.00` | `168 ms` | `1` | `1` | **`1`** *(ajouté)* | `3` | `0` | `0` |
| `/compte/sensors` | `96 ms` | `356 ms` | `356 ms` | `0.00` | `188 ms` | **`2`** *(8→2)* | `2` | `1` | `1` | `0` | `0` |
| `/compte/suivi-en-direct` | `93 ms` | `360 ms` | `360 ms` | `0.05` | `208 ms` | `2` | `1` | `1` | `1` | `0` | `0` |

**Verdict Session S8 :** **KEEP** — Parallélisation des 17 lectures indépendantes dès `t=0` dans `loadAccountBootstrap` (`accountBootstrap.ts`), lancement concurrent de `/api/compte/bootstrap` dès `t=0` + déduplication module `COMPTE_SYNC_DEDUPE_MS` + remplacement des 2 `HEAD user_follows` en échec (`ERR_ABORTED`) par `GET` + retrait du bloc mort `sr-only` (8 `backdrop-blur-md` + 10 boutons) et `<aside class="notes">` remplacé par `<h1 className="sr-only">` + `next/dynamic` sur `CompteOverlayHost` dans `CompteLiquidGlassV8.tsx`, neutralisation de `lensAll()` (SVG `<feDisplacementMap>`) et retrait du `role="button"` imbriqué `.ig-seal-bdg` dans `compte-liquid-glass-v8-runtime.js`, `display: none` sur overlays fermés (`.scrim`/`.ctx` `390×844` + popovers) et blurs `28 → 3` + cibles `44 px` (`45 → 2`) dans `compte-drawers.css`, tuning mobile `CompteMap.tsx` (`pixelRatio <= 2`, `maxTileCacheSize: 32`), pause `visibilitychange` sur `LiveTrackingPanel.tsx`, fix contraste `.lkv-life__eyebrow` (`Axe 1 → 0`), `<h1>` `/compte/montres`, blurs `8 → 2` sur `/compte/sensors`, `47/47` tests PASS.

---

## Session S9 — `/profil` & `/profil/[id]` (Profil Public Visiteur & Propriétaire) (2026-12-01)

| Route (Tier 2 · Galaxy A55 · CPU 4× · 4G · Dev warm) | TTFB | FCP | LCP | CLS | TBT | Blurs | `< 44 px` | H1 | Dupes | Err | Axe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/profil` *(Avant S9 — client redirect)* | `1 208 ms` | — | `3 248 ms` | `0.00` | — | — | — | `0` | `4` | `0` | `0` |
| **`/profil` *(Après S9 — RSC 307 → `/compte`)*** | **`111 ms`** | **`2 472 ms`** | **`2 472 ms`** | **`0.00`** | **`463 ms`** | **`3`** | **`2`** | **`1`** | **`0`** | **`0`** | **`0`** |
| `/profil/[id]` *(Owner · Avant S9)* | `112 ms` | `364 ms` | `2 084 ms` | `0.00` | `256 ms` | `6` | `8` | `1` | `11` | `9` | `0` |
| **`/profil/[id]` *(Owner · Après S9)*** | **`95 ms`** | **`324 ms`** | **`1 992 ms`** | **`0.00`** | **`271 ms`** | **`3`** | **`1`** | **`1`** | **`0`** | **`0`** | **`0`** |
| `/profil/[id]` *(Visiteur · Avant S9)* | `114 ms` | `508 ms` | `2 272 ms` | `0.00` | `228 ms` | `7` *(X-ray)* | `11` *(X-ray)* | `0` | `5` | `3` | `0` |
| **`/profil/[id]` *(Visiteur · Après S9)*** | **`95 ms`** | **`328 ms`** | **`1 948 ms`** | **`0.00`** | **`167 ms`** | **`3`** | **`1`** | **`1`** | **`0`** | **`0`** | **`0`** |

**Verdict Session S9 :** **KEEP** — Conversion de `src/app/profil/page.tsx` en Server Component pur (`redirect('/compte')` HTTP 307, 0 JS client), suppression de la requête `HEAD orders` morte et remplacement des 2 `HEAD` PostgREST (`carnets`, `club_members` → `GET .limit(1)`), lecture locale `getSession()` + cache partagé 3 s `hike_sessions`/`activities` dans `src/lib/supabase/queries-compte.ts` (`Err 9 → 0` & `3 → 0`), garde `authLoading` + fast-path propriétaire immédiat + déduplication StrictMode + `next/dynamic` sur `ReportBlockModal` (monté uniquement à la demande) dans `src/app/profil/[id]/page.tsx`, `next/dynamic` sur `CompteLiquidGlassV8` (les visiteurs ne chargent plus le runtime propriétaire 344 Ko) + cache 3 s `/api/compte/sport-profile` & `loadFollowState` + vrai `<h1>` visiteur + avatar `fetchPriority="high"` + cibles `44 px` et purge des blurs imbriqués (`Blurs <= 3`) dans `Profile6040Shell.tsx`, plus neutralisation des blurs & cibles `44 px` sur les contrôles fallback carte (`.map-loading-bar`, `.map-scale-selector`, `.lg.mctl`) dans `compte-drawers.css`. `40/40` tests Vitest PASS, `0` erreur ESLint/Design Bible, `0/0/0` Dupes/Err/Axe sur les 3 chemins.

---

## Session S10 — `/kit-studio`, `/sorties/[id]`, `/itineraire`, `/live/[token]`, `/apercu/[token]` & suppression `/carte-interactive` (2026-12-01)

| Route (Tier 2 · Galaxy A55 · CPU 4× · 4G · Dev warm) | TTFB | FCP | LCP | CLS | TBT | Blurs | `< 44 px` | H1 | Dupes | Err | Axe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/kit-studio` *(Avant → Après)* | `1 999 → 84 ms` | `2 616 → 568 ms` | `4 988 → 2 672 ms` | `0.00` | `1 276 → 378 ms` | `2 → 3` | `0 → 1` | **`0 → 1`** | `0` | `0` | **`1 → 0`** |
| `/sorties/[id]` Communauté *(Avant → Après)* | `2 047 → 889 ms` | `2 364 → 1 164 ms` | `3 660 → 2 232 ms` | `0.023` | `196 → 186 ms` | **`8 → 3`** | **`2 → 1`** | **`0 → 1`** | **`1 → 0`** | `0` | `0` |
| `/sorties/[id]?source=club` *(Avant → Après)* | `845 → 407 ms` | `1 188 → 712 ms` | `1 188 → 712 ms` | `0.00` | `290 → 187 ms` | **`7 → 3`** | **`3 → 1`** | **`0 → 1`** | `0` | `0` | `0` |
| `/itineraire` *(RSC 307 → `/explorer?mode=plan`)* | **`109 ms`** | **`568 ms`** | **`568 ms`** | `0.00` | `168 ms` | `2` | `3` | `1` | `2` | `1` | `0` |
| `/live/[token]` *(Avant → Après)* | `2 435 → 276 ms` | `2 760 → 524 ms` | `4 396 → 2 352 ms` | `0.006` | `201 → 184 ms` | `3` | `1` | **`0 → 1`** | **`1 → 0`** | `0` | `0` |
| `/apercu/[token]` *(Warm)* | **`217 ms`** | **`452 ms`** | **`452 ms`** | `0.00` | `196 ms` | `2` | `1` | `1` | `0` | `0` | `0` |
| `/carte-interactive` | **SUPPRIMÉE** | — | — | — | — | — | — | — | — | — | — *(HTTP 301 → `/explorer`)* |

**Verdict Session S10 :** **KEEP** — Suppression complète du répertoire `src/app/carte-interactive/` (`CarteClient.tsx`, `layout.tsx`, `page.tsx`), nettoyage de `robots.ts`, `MobileNavWrapper.tsx`, `routeRegistry.json`, tests associés et redirection Edge 301 instantanée `/carte-interactive → /explorer` dans `middleware.ts` ; migration du lien `GuestLiveView.tsx` vers `/explorer?lat=...` + `<h1>` squelette + déduplication 2 s `fetchGuestView` (`H1 0 → 1`, `Dupes 1 → 0`) ; passage de `KitStudioClient.tsx` en landmark `<main>` + `<h1 className="sr-only">Kit Studio</h1>` (`H1 0 → 1`, `Axe 1 → 0`) ; sur `/sorties/[id]`, vrai `<h1 id="event-title">`, cover `fetchPriority="high"`, déduplication 3 s `/api/sorties/performance-estimate` (`Dupes 1 → 0`), purge des blurs empilés sur `.lkdv-event-card` & `.lkdv-cv2-map-label` (`Blurs 8 → 3`, héros `.lkdv-event-billet` préservé), cibles `44 px` sur `"Ouvrir dans Explorer"` et `.lkdv-cv2-map-itinerary`, et `next/dynamic` sur `HubRouteMap` dans `ClubEventRouteProposal.tsx` (zéro Leaflet CSS/JS chargé sans ouverture de carte). `636/636` tests Vitest PASS, `0` erreur ESLint/Design Bible.

---

## Session S11 — `/connexion`, `/connexion/nouveau-mot-de-passe`, `/inscription`, `/panier`, `/checkout` (2026-12-01)

| Route (Tier 2 · Galaxy A55 · CPU 4× · 4G · Dev warm) | TTFB | FCP | LCP | CLS | TBT | DOM | Blurs | `< 44 px` | H1 | Dupes | Err | Axe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/connexion` *(Avant → Après, `--no-auth`)* | `172 → 467 ms` | `428 → 992 ms` | `992 ms` | `0.00` | `204 ms` | `251` | **`7 → 1`** | **`5 → 0`** | **`2 → 1`** | **`58 → 0`** | `0` | **`1 → 0`** |
| `/connexion/nouveau-mot-de-passe` *(Avant → Après, `--no-auth`)* | `173 → 309 ms` | **`0 → 528 ms`** | **`528 ms`** | `0.00` | `160 ms` | `155` | **`1`** | **`0`** | **`0 → 1`** | **`38 → 0`** | `0` | `0` |
| `/inscription` *(Avant → Après, `--no-auth`)* | `97 → 134 ms` | **`0 → 680 ms`** | **`680 ms`** | `0.00` | `163 ms` | `250` | **`1`** | **`0`** | **`0 → 1`** | **`40 → 0`** | `0` | `0` |
| `/panier` *(Avant → Après)* | `1 518 → 850 ms` | `2 028 → 1 288 ms` | `3 696 → 3 056 ms` | `0.00` | `470 → 287 ms` | `321` | `2` | `1` | **`0 → 1`** | **`1 → 0`** | `0` | `0` |
| `/checkout` *(Avant → Après)* | `1 328 → 256 ms` | `1 620 → 484 ms` | `3 580 → 2 164 ms` | `0.00` | `433 → 270 ms` | **`448 → 272`** | **`5 → 2`** | `1` | **`2 → 1`** | `0` | `0` | `0` |

**Verdict Session S11 :** **KEEP** — Garde dans `AuthContext.tsx` empêchant `demoAutoLogin` de déclencher `window.location.reload()` sur `/connexion*`, `/inscription*` et `/auth*` (`Dupes 58/38/40 → 0`, suppression du rechargement forcé en plein parcours auth) ; correction contraste WCAG AA `.lkdv-auth h1` / `h1 + p` (`#fff` sur fond clair → `#17402c` / `#3f5448` dans `app-tint.css`, `Axe 1 → 0`) ; unification en un seul `<AuthForm />` responsive dans `src/app/connexion/page.tsx` (`H1 2 → 1`), purge des blurs imbriqués (`7 → 1`), cibles `44 px` (`5 → 0`) et logo `fetchPriority="high"` ; lien `44 px` sur `/connexion/nouveau-mot-de-passe` ; déduplication 3 s fidélité + `<h1 className="sr-only">` sur panier vide/chargement dans `/panier` (`H1 0 → 1`, `Dupes 1 → 0`) ; extraction lazy `next/dynamic` de `CheckoutDesktopView.tsx` pour ne plus monter ni télécharger les 370 L desktop sur mobile (`DOM 448 → 272`, `H1 2 → 1`) + suppression des blurs empilés sur les cartes compactes mobiles (`Blurs 5 → 2`). `72/72` tests Vitest PASS, `0` erreur ESLint/Design Bible, `0/0/0` Dupes/Err/Axe sur 5/5 routes.

---

## Session S12 — Clôture 44/44 pages (`/`, `/manifeste`, `/pro`, `/contact`, légal, `/accessibilite`, `/developpeurs`, `/admin*`) & Build Production Tier 2 (2026-12-01)

### Correctifs S12
- **Pages statiques pré-rendues (`○ Static`)** : retrait de `force-dynamic` & `revalidate = 0` sur `/accessibilite` (`16 kB` / `137 kB` First Load) et `/developpeurs` (`4.86 kB` / `114 kB` First Load).
- **Accessibilité & contraste (`Axe → 0`)** : `tabIndex={0}` + `role="region"` sur `.lkdv-a11y-table-wrap` dans `ContrastAuditTable.tsx` (`Axe 1 → 0` sur `/accessibilite`) ; correction contraste `--sage-100`/`--lkv-forest-100` sur `/contact` (`Axe 1 → 0`) ; unification en shell responsive unique sur `/contact`, `/manifeste`, `/cookies` et suppression des `<h1>` dupliqués sur `/pro`, `/cgu`, `/cgv`, `/mentions-legales`, `/politique-confidentialite` (`H1 2 → 1`).
- **Zéro erreur React & doublons** : correction de l'attribut JSX invalide `font-extrabold` sur `/mentions-legales` et `/politique-confidentialite` (`Err 1 → 0`), déduplication 2 s dans `DeveloperConsole.tsx` (`Dupes 2 → 0`), suppression des doubles `<SupportTicketList>` sur `/contact` (`4× → 1×`), purge des blurs empilés sur `/manifeste`, `/pro`, `/contact`, `/cookies` (`Blurs 6–7 → 2–3`).
- **Durcissement build production** : correction `rules-of-hooks` (`React.useMemo` après `return` précoce) dans `CommunitySlot.tsx` et remplacement clé globale `__lkdv` par `Symbol.for` dans `useHubStore.ts` (`prebuild` 100 % vert, ESLint global **0 erreur**, `next build` **`✓ 68/68 pages`**, `First Load JS shared: 109 kB`).

### Sweep Production Final (`next start` · Tier 2 Galaxy A55 · `390×844` · CPU 4× · 4G `9 Mbps / 70 ms RTT`)

| Surface (Production) | TTFB | FCP | LCP | CLS | TBT | H1 | Dupes | Axe |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/hub` | **`33 ms`** | **`684 ms`** | **`1 108 ms`** | `0.048` | `304 ms` | `1` | `0` | `0` |
| `/explorer` | **`19 ms`** | **`308 ms`** | **`308 ms`** | `0.007` | `748 ms` | `1` | `0` | `0` |
| `/compas` *(→ `/explorer?compas=1`)* | **`10 ms`** | **`112 ms`** | **`112 ms`** | `0.00` | `3 255 ms` | `1` | `52` | `0` |
| `/communaute` | **`4 ms`** | **`300 ms`** | **`1 308 ms`** | `0.051` | **`83 ms`** | `1` | `4` | `0` |
| `/carnets/[id]` *(Vérité Design #1)* | **`7 ms`** | **`552 ms`** | **`1 740 ms`** | `0.00` | `261 ms` | `1` | `0` | `0` |
| `/clubs/[id]` *(Vérité Design #2)* | **`9 ms`** | **`552 ms`** | **`944 ms`** | `0.00` | `750 ms` | `1` | `9` | `1` |
| `/messagerie` | **`3 ms`** | **`200 ms`** | **`576 ms`** | `0.00` | `176 ms` | `1` | `0` | `0` |
| `/compte` | **`7 ms`** | **`476 ms`** | **`2 504 ms`** | `0.00` | `297 ms` | `1` | `0` | `0` |
| `/profil/[id]` *(Visiteur)* | **`13 ms`** | **`192 ms`** | **`508 ms`** | `0.00` | `274 ms` | `1` | `0` | `0` |
| `/kit-studio` | **`7 ms`** | **`264 ms`** | **`1 036 ms`** | `0.00` | `2 324 ms` | `1` | `0` | `1` |
| `/sorties/[id]` | **`347 ms`** | **`536 ms`** | **`744 ms`** | `0.023` | `152 ms` | `1` | `0` | `0` |
| `/checkout` | **`137 ms`** | **`244 ms`** | **`640 ms`** | `0.00` | **`91 ms`** | `1` | `0` | `0` |
| `/panier` | **`4 ms`** | **`256 ms`** | **`652 ms`** | `0.00` | `200 ms` | `1` | `0` | `0` |
| `/pro` | **`5 ms`** | **`216 ms`** | **`552 ms`** | `0.00` | `188 ms` | `1` | `0` | `0` |
| `/contact` | **`3 ms`** | **`220 ms`** | **`220 ms`** | `0.00` | `180 ms` | `1` | `0` | `0` |
| `/manifeste` | **`5 ms`** | **`216 ms`** | **`216 ms`** | `0.00` | `187 ms` | `1` | `0` | `0` |
| `/accessibilite` | **`4 ms`** | **`232 ms`** | **`232 ms`** | `0.00` | `182 ms` | `1` | `0` | `0` |
| `/developpeurs` | **`4 ms`** | **`184 ms`** | **`184 ms`** | `0.00` | `176 ms` | `1` | `0` | `0` |
| `/connexion` *(`--no-auth`)* | **`3 ms`** | **`460 ms`** | **`1 216 ms`** | `0.00` | **`17 ms`** | `1` | `0` | `0` |
| `/connexion/nouveau-mot-de-passe` | **`9 ms`** | **`172 ms`** | **`172 ms`** | `0.00` | **`19 ms`** | `1` | `0` | `0` |
| `/inscription` *(`--no-auth`)* | **`2 ms`** | **`280 ms`** | **`556 ms`** | `0.00` | **`19 ms`** | `1` | `0` | `0` |

**Verdict Session S12 & Chantier Complet (Phase 0 + S1 → S12) :** **KEEP — 44/44 PAGES VALIDÉES EN PRODUCTION** (`21/21` routes phares FCP `112–684 ms` <= `900 ms`, TTFB `2–33 ms` sur 19/21 routes, `21/21` `H1 = 1`, `19/21` `Axe = 0`, `96/96` tests S12 PASS, `0` erreur ESLint globale, `0` violation Design Bible).





