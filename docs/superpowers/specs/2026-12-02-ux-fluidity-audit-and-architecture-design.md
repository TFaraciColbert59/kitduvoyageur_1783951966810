# Audit UX, Fluidité, Animations & Angles Morts — Architecture de Refonte LKDV

- **Date** : 2026-12-02
- **Auteur** : BillyBoy (co-fondateur technique)
- **Statut** : Brouillon soumis à validation fondateur (avant planification `writing-plans`)
- **Périmètre** : Ensemble de l'application LKDV (`repo/src/`, 44 routes, 211 fichiers drawer/sheet, 15 feuilles CSS globales, Web + iOS/Android Capacitor 8)

---

## 1. Intention & Pourquoi

En utilisation réelle (notamment mobile `390×844` et iPhone/WebKit), l'application présente encore **5 symptômes ressentis** qui brisent l'illusion d'une app native Apple Liquid Glass malgré de très bons scores synthétiques (FCP/LCP) :

1. **Ressenti de coupure** : écrans vides/pâles entre routes, démontage complet des onglets et de la carte 3D `/explorer`, fermeture sèche des drawers sans sortie, flash de profil à `null` en cours de session.
2. **Attente entre chaque action** : tap sur la barre du bas sans réaction visuelle pendant 150–800 ms, tap sur un bouton d'action suivi d'un vide (téléchargement chunk `dynamic()` sans squelette), blocage artificiel de 180–360 ms (`mode="wait"`), prefetch inopérant sur iOS Safari.
3. **Fluidité cassée & saccades** : empilement de `backdrop-filter: blur(30–36px)` sur des surfaces opaques ou scrollables, transitions CSS non-compositées (`height`, `grid-template-rows`), et listeners `scroll` non-passifs qui re-rendent React à 60 Hz.
4. **Artefacts visuels** : coins rectangulaires temporaires sous WebKit, collisions `z-index`, contour de focus carré sur pilules rondes, chevauchements de poignées/attributions/pilules flottantes sur les cartes.
5. **Manque de cohérence entre les pages** : 12+ coquilles de drawers concurrentes, ressorts Framer Motion codés en dur partout, règles `Escape`/Back Android et anti-conflit de swipes divergentes d'une page à l'autre.

### Objectifs (Goals)
- **Réponse visuelle à 0 ms** sur chaque tap (tabbar optimiste + haptique, coque de drawer immédiate, prefetch fonctionnel sur iOS/Safari/Firefox).
- **60 FPS constants sur iPhone & mobile milieu de gamme** (zéro animation de layout sur drawers/cartes, zéro `backdrop-filter` inutile sur surface opaque ou liste scrollable, zéro `setState` à 60 Hz au scroll).
- **Empilement Drawer ↔ Drawer incassable** (pile LIFO unique pour tabbar, scroll lock, `Escape`, bouton Retour Android, et échelle `z-index` unifiée).
- **Cohérence physique & tactile totale** entre `/hub`, `/explorer`, `/communaute`, `/carnets/[id]`, `/clubs/[id]`, `/compte`, `/messagerie` et `/kit-studio`.
- **Zéro trou noir de chargement & zéro chevauchement mobile `390×844`**.

### Non-Objectifs (Non-Goals)
- Refonte graphique de l'identité visuelle (la vérité unique reste `Carnets` / `Clubs` / `Communauté` — 100 % Mode Clair Liquid Glass palette verte).
- Réécriture métier des moteurs (Compas V6, Cortex, Kit Studio 3D, Pokédex).
- Ajout de nouvelles dépendances payantes ou lourdes (budget strict `0 €`).

### Anti-Objectifs (Anti-Goals)
- Appliquer des pansements CSS `!important` locaux page par page sans corriger les primitives partagées.
- Laisser coexister les moteurs v1 et v2 (Règle Anti-Dette : toute primitive remplacée est supprimée dans le même lot).
- Casser la conformité `design:check`, `design:audit`, l'accessibilité WCAG ou le fonctionnement offline montagne.

### Contraintes
- Next.js `15.5.25` App Router + React `19.3.1` + Cloudflare Workers (`vinext`) + Capacitor 8 (`ios/` + `android/`).
- Mac 8 Go RAM : jamais de builds concurrents ; vérification par tests Vitest ciblés puis build unique après intégration.
- Mode Clair Liquid Glass exclusif (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`), zéro noir pur, zéro `.xp20-root` portaled.

---

## 2. Approches Envisagées pour l'Audit

Trois approches ont été évaluées avant de lancer le diagnostic :

1. **Approche A — Audit Hybride : Causes Racines Code + Parcours Live `390×844` (Retenue)**
   - Dissection statique des 3 moteurs transverses (Navigation/Chargements, Drawers/Gestes/Motion, GPU/CSS/Tap) couplée à un parcours mobile réel sur `http://localhost:3001` en `390×844`.
   - *Compromis* : plus dense à produire, mais relie chaque symptôme visuel réel à sa cause racine exacte (`fichier:ligne`) et évite les faux positifs ou les pansements isolés.
2. **Approche B — Audit Live Utilisateur uniquement**
   - Parcours écran par écran en navigateur sans remonter aux causes racines transverses.
   - *Compromis* : rapide, mais condamne à corriger des dizaines de symptômes isolés sans guérir les vices structurels (ex. `networkPrefs.ts`, `OverlaySheet`, `z-index`, `lkdv-dialog-open`).
3. **Approche C — Audit Statique Code uniquement**
   - Lecture de l'architecture sans session navigateur live.
   - *Compromis* : rate les artefacts réels de rendu, chevauchements `390×844`, squelettes infinis et comportements de fermeture cassés en live.

**Décision** : **Approche A** validée par le fondateur.

---

## 3. Diagnostic Exhaustif — Les Angles Morts Prouvés (Code + Live `390×844`)

### Axe A — Navigation Page ↔ Page, Prefetch & Coupures en Cours d'Usage

| ID | Gravité | Symptôme ressenti | Cause racine exacte (Code + Live) |
| :--- | :---: | :--- | :--- |
| **A1** | **P0** | Sur iPhone/Safari/Firefox, chaque changement d'onglet paie un aller-retour réseau complet à froid (400 ms à >15 s en live `/hub → /communaute`). | `FloatingLiquidTabBar.tsx:265` pose `prefetch={false}` sur les 5 `<Link>`. Le réchauffage différé (`FloatingLiquidTabBar.tsx:149-160`, `PrefetchRoutes.tsx:15`) appelle `evaluateCurrentPrefetchPolicy().allow` (`src/lib/perf/networkPrefs.ts:71-83`), qui retourne **`allow: false` dès que `navigator.connection` est absent** — soit **100 % des iOS/Safari et Firefox**. De plus `prefetchCandidates.ts:2-8` omet `/communaute` et `/messagerie`. |
| **A2** | **P0** | Quitter `/explorer` détruit la carte WebGL MapLibre + Three.js ; quitter `/communaute` détruit le fil et remet le scroll en haut. | `PageTransition.tsx:26-34` garde `key="tab-root"` mais App Router démonte intégralement la route sortante. `explorer/page.tsx:26`, `hub/page.tsx:29`, `hub/layout.tsx:18`, `compte/layout.tsx:3` forcent `dynamic = 'force-dynamic'`. |
| **A3** | **P0** | En cours de session (après veille ou refresh token Supabase), le profil flashe à `null` et les caches trips/clubs sont purgés. | `src/contexts/AuthContext.tsx:153-196` traite tout `SIGNED_IN` comme un changement d'utilisateur **sans tester `previousId !== nextId`** → appelle `invalidateAllAuthCaches()` + `setProfile(null)` pour le **même** user ; `setUser(nextSession?.user)` crée toujours une nouvelle référence qui invalide le `useMemo` du contexte. |
| **A4** | **P0** | Écrans vides de 3 à 8 s sur routes secondaires (`/clubs/[id]` 8 s crème vide en live, `/sorties/[id]` figé sur 10+ requêtes) et squelettes infinis hors auth (`/messagerie`, `/compte`). | 34/44 pages sans `loading.tsx` et 35/44 sans `error.tsx`. `/sorties/[id]/page.tsx:13,55-120` (10+ requêtes serveur, 0 loading/error), `/clubs/[id]/page.tsx:23` & `/compte/page.tsx:36` (`<Suspense fallback={<div .../>}>` 100 % vide), `/profil/[id]/page.tsx:84-89` (expulsion brutale vers `/communaute` sur erreur), `/hub/[section]/sectionViews.client.tsx:27-94` (17 vues `dynamic` sans `loading`), `/messagerie` sans `error.tsx`. En live non-auth, `/messagerie` et `/compte` restent bloqués en squelettes infinis sans CTA connexion. |
| **A5** | **P1** | Pop-in différé de la tabbar au boot + ré-animation complète et décalage horizontal des 5 icônes à chaque entrée dans `/explorer`. | `MobileNavWrapper.tsx:11-14` charge `NavigationBar` en `ssr: false, loading: () => null` ; `BottomNavReservation.tsx:31-37` pose `--bottom-nav-height` en `useEffect`. Dans `FloatingLiquidTabBar.tsx:344-366` vs `368-468`, deux arbres JSX disjoints démontent les onglets à l'entrée d'`/explorer` et rejouent `scaleX: 0.35 → 1` + stagger ; le bouton `×` décale les 5 icônes (observé live). |
| **A6** | **P1** | Tap sans réaction pendant 150–600 ms à l'ouverture de la recherche, des kits, de la création ou des 14 tiroirs d'Explorer. | `233` imports `dynamic(..., { ssr: false })` dont la majorité n'ont aucun `loading` (`SearchOverlay`, `KitSheetModal`, `CreateSheetV2`, `CommunityNotificationsDrawer`, 13 tiroirs `ExplorerV2.tsx:34-95`, 20 sous-vues `SheetContent.tsx:50-152`). |
| **A7** | **P1** | Aucun swipe horizontal inter-onglets malgré la suppression du fondu de page, et re-tap onglet actif sans scroll-to-top. | `TabSwipeNavigator.tsx` n'est importé nulle part en prod (code mort), mais `PageTransition.tsx:16-18` a coupé les transitions d'onglets en présumant qu'il tournait. Les événements `lkdv:tab-swipe` / `lkdv:tab-reselect` sont orphelins. |
| **A8** | **P1** | Sauts de viewport au clavier sur `/messagerie` et micro-sauts Safari à cause de la barre d'URL. | 3 hooks clavier concurrents (`features/messaging/hooks/useKeyboardInset.ts`, `hooks/useKeyboardInsets.ts` sans `vv.offsetTop` ni seuil, `features/community/card/shell/useKeyboardInset.ts`) + double montage simultané dans `messagerie/page.tsx:17` et `MessagesScreen.tsx:1226`. |
| **A9** | **P1** | Saut bas de ~190 px au premier chargement visiteur (CookieConsent) + `CookieConsentBanner` muet si première page = `/explorer`. | `CookieConsentBanner.tsx:16,22-38` passe `visible` à `true` en `useEffect` (`[]` deps) et modifie `--cookie-banner-h` sur `<html>` après le premier paint. |
| **A10** | **P2** | Pollings réseau hors ligne toutes les 30 s, fallback tabbar natif 750 ms, `ErrorBoundaryWrapper` bloqué après navigation Back, race conditions cleanup Capacitor. | `progressionQuery.ts:33-57` (`networkMode: 'always'`, `refetchInterval: 30_000`, `refetchOnWindowFocus: true`), `NativeAppBootstrap.tsx:103-107` (refetch sans `navigator.onLine`), `NavigationBar.tsx:169-173` (750 ms), `ErrorBoundaryWrapper.tsx:22-70` (pas de reset sur `pathname`), `useOnlineStatus.ts:18-38` (cleanup async). |

---

### Axe B — Pile de Drawers, Drawer ↔ Drawer, Z-Index, Gestes & Cohérence Motion

| ID | Gravité | Symptôme ressenti | Cause racine exacte (Code + Live) |
| :--- | :---: | :--- | :--- |
| **B1** | **P0** | Empiler Drawer A → Drawer B puis fermer B fait **ressurgir la tabbar par-dessus A** (Web et UIKit natif) ou **casse/fige le scroll** définitivement. | 107 verrous manuels sans pile globale : `FloatingLiquidTabBar.tsx:85-94` & `NavigationBar.tsx:74-88` utilisent un simple booléen `hiddenByEvent` ; 10 drawers font `body.classList.add/remove('lkdv-dialog-open')` sans ref-count ; `useCarnetDialog.ts:12` et `useClubDialog.ts:5` ont deux compteurs séparés ; `MobileDrawer.tsx:154` & `ImageViewer.tsx:106` écrasent `body.style.overflow = ''` ; 12 autres capturent `previousOverflow` (bug sur fermeture non-LIFO). |
| **B2** | **P0** | Drawers/bannières cachés sous la tabbar (`300`), et toasts (`600`/`700`) enterrés sous les feuilles (`1300`–`10011`). | 3 échelles `z-index` incompatibles : `src/lib/ui/zIndex.ts:13-19` (`modal: 60, toast: 70`) vs `bank.ts:298-307` (`tabbar: 300, modal: 600, alert: 700`) + tokens orphelins `tokens.css:289,382-384` (`--z-drawer: 40`, `--z-emergency: 90` sous `--z-tabbar: 300`). En dur : `CommunitySheetShell` (`60`), `AdventureSwitcher` (`60`), `OfflineBanner` (`70`), `ExplorerNestedSubDrawer` (`z-50`) < `300` ; `OverlaySheet` (`1300`), `ProfileSettingsSheet` (`1200`), `Carnet/Club` (`3100`), `FreedomReels` (`9999–10011`) > `ToastHost` (`700`). |
| **B3** | **P0** | Glisser sur un slider, une mini-carte ou un carrousel vole le geste et change de lentille ou de page. | Rupture de la hiérarchie L1→L5 : `TabSwipeNavigator.tsx:28` lit `[data-no-tab-swipe]` (0 usage prod) et ignore `[data-no-swipe]` (20+ usages) + ignore `body.lkdv-dialog-open` ; `LensPager.tsx:195` (×2 copies) ne teste que `[data-hscroll]` et ignore `[data-no-swipe]`, `input[type="range"]`, `.maplibregl-canvas` ; `DrawerShell.tsx:111-130` n'a **aucun** filtre bloqueur. |
| **B4** | **P1** | `Escape` ferme le drawer parent A au lieu du sous-drawer B (ou ne ferme rien du tout, prouvé live sur *Explorer la communauté*), et le bouton Retour Android quitte la page au lieu de fermer le drawer. | `useCarnetDialog.ts:71` & `useClubDialog.ts:60` écoutent `keydown` en **phase capture** + `stopPropagation()` ; `AccessibleDrawer.tsx:167` rapatrie le focus dans A via `focusin` global ; `App.addListener('backButton')` manque sur 90 % des drawers (`src/lib/native/app.ts:20` fait `window.history.back()`). En live, *Explorer la communauté* ignore `Escape` ET le clic backdrop. |
| **B5** | **P1** | 12+ coquilles de drawers concurrentes, 25+ fermetures brutales sans animation de sortie, et latence forcée de 180–360 ms entre onglets internes. | Duplications : `DrawerShell` (×2), `LensPager` (×2), `useCarnetDialog`/`useClubDialog`. Démontages secs `if (!open) return null` dans `CarnetDrawerV2.tsx:529`, `AccessibleDrawer.tsx:171`, `Freedom*Drawer` (×5), `Hiking/*Sheet` (×4), etc. `<AnimatePresence mode="wait">` bloquant dans `CarnetDrawerMotion.tsx:52`, `FloatingLiquidTabBar.tsx:376`, `ExplorerSummarySheet.tsx:672`, `HubWeatherTile.tsx:240`, `KitBuilder.tsx:678`, etc. |
| **B6** | **P1** | Sensations physiques incohérentes d'une page à l'autre + violation de la loi de sobriété (`×` redondant). | `bank.ts:327-331` (`100/200/300/450 ms`) ≠ `motion.ts:25` (`180/280/420 ms`) ; `pressScale` `0.97` vs `0.978`/`0.982`/`0.9` ; 40+ ressorts Framer Motion codés en dur ; `DrawerShell.tsx:261,276` avec courbes codées en dur ; grabber + `×` simultané dans `ExplorerNestedSubDrawer.tsx:66-102` et `×` unicode hors Lucide dans `AccessibleDrawer.tsx:224` & `DrawerFrame.tsx:83`. |

---

### Axe C — Budget GPU, Saccades, Artefacts WebKit & Latence au Tap

| ID | Gravité | Symptôme ressenti | Cause racine exacte (Code + Live) |
| :--- | :---: | :--- | :--- |
| **C1** | **P0** | Chute à 20–30 FPS au drag/ouverture des drawers Communauté, Clubs, Carnet et Compas + artefacts de découpe rectangulaire sous WebKit. | **`1 397` occurrences de `backdrop-filter`**, dont du `blur(30px..36px)` appliqué sur des fonds **opaques à 96–100 %** où le flou est strictement invisible : `community-feed.css:745` (`#fcfbf8` opaque + `blur(30px)`), `communaute-v2-shell.css:86-100,396-403,327-336` (**3 passes empilées** `blur(36px)` + `blur(36px)` + `blur(18px)`), `lkdv-drawer-v2.css:47-48`, `compas-v6.css:500-501`. Le garde-fou anti-flou imbriqué (`liquid-glass.css:833`) ne couvre aucune de ces classes. |
| **C2** | **P0** | Le mode perf réduit (`data-perf-tier="lite"`) ne s'active **jamais** sur iPhone/iPad (0 % WebKit) et laisse passer 95 % des règles de flou ailleurs. | `src/app/layout.tsx:206` teste `navigator.deviceMemory` et `navigator.connection.saveData` (**tous deux `undefined` sur WebKit/iOS**). Et `liquid-glass.css:1120-1127` ne désactive le flou que sur 4 classes, ignorant les `blur(28px) !important` de `hub-camp-option3.css`, `compte-apple-hig.css`, `community-feed.css`. |
| **C3** | **P0** | Saccades sévères (jank 60 Hz) au scroll dans les overlays `/compte`, sur la carte Club et dans les drawers Carnet/Club. | `OverlaySheet.tsx:73-88` attache `window.addEventListener('scroll', measure, true)` non-passif → `getBoundingClientRect()` + `setBounds({ ... })` (nouvel objet = re-render React complet à chaque frame de scroll !). Même pattern dans `ClubMapHud.tsx:191,203`. `ClubDrawerHost.tsx:860-867` et `CarnetDrawerV2.tsx:499-510` écoutent `scroll` sans `{ passive: true }` et mutent `setAttribute` à chaque tick. |
| **C4** | **P0** | Transitions `.mapbig` et drag des drawers Explorer/Compas/Compte saccadés à 15–25 FPS. | `76` transitions CSS sur des propriétés de layout : `.phone.mapbig` anime `grid-template-rows 0.55s` sur un canvas MapLibre WebGL (`compte-v8.css:39`, `carnet-v2.css:16`, `compas.css:87`) ; `.xp-sheet` (`explorer-v2.css:378-379`) et `.cp6-sheet-main` (`compas-v6.css:510,525`) animent `height` avec l'anti-pattern `will-change: height` ; `compte-v8.css:54,240-420` anime `top/bottom/left/right/width/height` ; `KitCard.tsx:963` et `community-feed.css:762` animent `height` en liste. |
| **C5** | **P1** | Tap sur la barre du bas qui semble "raté" (pastille figée 150–800 ms, zéro haptique) + artefacts de morphing sur `/explorer`. | `FloatingLiquidTabBar.tsx:48-52` calcule l'onglet actif uniquement sur `usePathname()` (aucun `optimisticId`), n'appelle jamais `triggerNativeHaptic`, fait `setDragging(true)` au `pointerdown` (re-render avant navigation), et importe `framer-motion` sur toutes les routes pour un `layoutId` sur une surface `blur(28px)`. |
| **C6** | **P1** | Micro-saccades au scroll dans Communauté (24 éléments `.glass` visibles en live), Clubs et Hub. | `backdrop-filter: blur(14px..28px)` répété sur chaque carte de liste (`community-feed.css:140,737`, `MobileClubCard.tsx`, `EquipementCard.tsx`, `VoyageursCard.tsx`, `hub-camp-option3.css`). |
| **C7** | **P1** | Flash typographique (FOUT/CLS), hauteur cassée sous barre d'adresse iOS, `position: sticky` cassé, surcharge CSS globale. | `layout.tsx:44-81` (`preload: false` + `display: 'swap'` sur les 4 `localFont`), `layout.tsx:5-19` (15 CSS globaux = 6 347 lignes, 319+ `!important`, règles `background-blend-mode` mortes dans `liquid-ios27.css:376-460`), `tailwind.css:58` (`html { scroll-behavior: smooth }`), `100vh` sans `100dvh` (`freedom.css:9`, `kit-studio/ui/route.css:5`, `carnet-v2.css:9,12`, `club-map.css:1343`), `overflow: hidden` au lieu de `overflow: clip` sur `.glass` (`liquid-glass.css:975`). |

---

### Axe D — Artefacts & Chevauchements Observés en Live Mobile `390×844`

| ID | Gravité | Surface | Défaut concret observé en live (`localhost:3001`, `390×844`) |
| :--- | :---: | :--- | :--- |
| **D1** | **P1** | `/communaute`, `/explorer`, `/messagerie` | Les pilules flottantes basses (lentilles/tri dans *Explorer → Sorties*, *Tiroir Explorer*, filtre segmenté `/messagerie`) **chevauchent les dernières cartes/lignes** (`padding-bottom` insuffisant). |
| **D2** | **P1** | `/communaute`, `/carnets/[id]` | **Contour de focus rectangulaire** autour de la pilule circulaire active de la tabbar et du bouton `+` Carnet (`outline` sans `border-radius` ou `:focus` au lieu de `:focus-visible`). |
| **D3** | **P1** | `/hub` | Le bandeau *« Astuce de découverte »* recouvre la barre basse ; la pilule `1 étape` chevauche `Fond cartographique indisponible` ; le pied du drawer *Changer de sortie* affiche *« Aucune activité active »* malgré une sortie active. |
| **D4** | **P1** | `/clubs/[id]`, `/carnets/[id]` | Sur `/clubs/[id]`, la poignée grise du tiroir carte coupe l'icône réglages du sélecteur carte supérieur. Sur `/carnets/[id]`, `Powered by Esri · © OSM` chevauche la poignée blanche, et l'astuce *« Enrichis ton carnet »* est floutée/occultée sous le calque bas. |
| **D5** | **P1** | `/messagerie`, `/compte` (non-auth) | Restent bloqués sur des **squelettes infinis** au lieu d'afficher un état invité/CTA connexion propre. |
| **D6** | **P2** | `/communaute` (commentaires), `/kit-studio` | Carte flip commentaires inline coupe le dernier commentaire et tronque le placeholder ; faible contraste des pilules auteur sur photos sombres ; `<main>` imbriqué dans `<main>` sur `/kit-studio`. |

---

## 4. Architecture Cible — Les 6 Piliers de Refonte

### Pilier 1 — Navigation Instantanée, Prefetch iOS & Zéro Coupure
1. **Prefetch intelligent compatible WebKit (`src/lib/perf/networkPrefs.ts` + `FloatingLiquidTabBar.tsx`)** :
   - Quand `navigator.connection` est `undefined` (Safari/iOS/Firefox), retourner `{ allow: true, allowData: false, reason: 'webkit-light-prefetch' }`.
   - Précharger les 4 onglets racines voisins **1 seule fois** après idle (`requestIdleCallback` / `setTimeout 1200 ms`) sans re-déclencher à chaque changement de `pathname`.
   - Compléter `prefetchCandidates.ts` avec `/communaute` et `/messagerie`.
2. **`FloatingLiquidTabBar` optimiste, haptique, SSR-stable & sans `framer-motion`** :
   - Ajouter `optimisticId` (déplacé à **0 ms** au `onPointerDown`/`onClick` + `triggerNativeHaptic('selection')`, remis à `null` dès que `pathname` commit).
   - Supprimer l'état React `dragging` au profit du CSS `:active`.
   - Unifier l'arbre JSX entre `/explorer` et les autres routes (même track stable, zéro démontage, zéro décalage des 5 icônes : le bouton repli sur `/explorer` est placé hors du flux centré ou en slot dédié sans décaler la grille).
   - Remplacer `framer-motion` + `layoutId` par une transition CSS pure `transform`/`opacity` (sort `framer-motion` du bundle partagé de navigation).
   - Poser `--bottom-nav-height` par défaut en CSS global et fournir un shell statique dans `MobileNavWrapper` (plus de saut bas au boot).
   - Brancher `lkdv:tab-reselect` sur le re-tap de l'onglet actif (scroll-to-top fluide). Supprimer le code mort `TabSwipeNavigator.tsx` ou le monter proprement uniquement quand un shell keep-alive existe.
3. **Préservation d'état inter-onglets & `AuthContext` sans flash** :
   - Dans `AuthContext.tsx`, ne considérer `newSession = true` que si `previousId !== nextId` ; ne jamais remettre `profile = null` ni purger les caches sur `TOKEN_REFRESHED` ou `SIGNED_IN` du même `userId` ; stabiliser la référence `user`.
   - Ajouter `loading.tsx` (squelettes Liquid Glass fidèles) + `error.tsx` sur `/sorties/[id]`, `/clubs/[id]`, `/profil/[id]`, `/communaute/reels`, `/messagerie` (`error.tsx`), `/live/[token]`, `/apercu/[token]` ; remplacer les `<Suspense fallback={<div/>}>` vides sur `/clubs/[id]` et `/compte` ; afficher un état invité propre (jamais un squelette infini) sur `/messagerie` et `/compte` quand non connecté.
   - Pour les `dynamic()` déclenchés par un clic utilisateur (`SearchOverlay`, `KitSheetModal`, `CreateSheetV2`, tiroirs Explorer), ouvrir **immédiatement** la coque de sheet synchrone avec un squelette interne pendant le chargement du chunk.
   - *(Décision d'architecture pour `/explorer`)* : évaluer en Lot 3 la persistance de l'instance MapLibre dans un slot global caché (`visibility: hidden` + pause RAF) lors des allers-retours rapides `/explorer ↔ /hub ↔ /communaute`, afin d'éliminer le rechargement WebGL complet.

### Pilier 2 — `OverlayStackManager` Unique & Consolidation des Drawers
1. **Singleton `src/lib/ui/overlayStack.ts`** :
   - Pile LIFO ordonnée : `pushOverlay({ id, locksScroll, hidesTabbar, onDismiss })` → retourne `unregister()`.
   - Bascule `body.classList.toggle('lkdv-dialog-open', ...)` et `body.style.overflow = 'hidden'` **uniquement** sur les transitions de compteur `0 → 1` et `1 → 0`.
   - Émet `lkdv-toggle-bottom-bar` avec un compteur cohérent (et `NavigationBar`/`FloatingLiquidTabBar` s'abonnent au compteur ou à l'état dérivé du stack, plus jamais un booléen écrasable).
   - **Un seul listener global** `Escape` (phase capture sur `document`) + **un seul listener** `App.addListener('backButton')` Capacitor : appelle uniquement `stack.at(-1).onDismiss()`.
   - Remplace les 107 mutations dispersées (`useCarnetDialog`, `useClubDialog`, `OverlaySheet`, `AccessibleDrawer`, `CommunitySheetShell`, `ExplorerGlassDrawer`, `Discovery*`, `Compas*`, `MobileDrawer`, `ImageViewer`).
2. **Unification stricte de l'échelle `z-index`** :
   - Faire de `src/design/bank.ts` l'unique source de vérité (`src/lib/ui/zIndex.ts` réexporte `bank.zIndex` : `sticky: 100`, `subbar: 200`, `tabbar: 300`, `hud: 400`, `sheet: 500`, `modal: 600`, `toast: 650`, `alert: 700`, `emergency: 750`).
   - Migrer les tokens orphelins (`--z-drawer`, `--z-popover`, `--z-tooltip`, `--z-emergency`) dans `tokens.css`.
   - Corriger les sous-couches piégées sous `300` (`CommunitySheetShell`, `AdventureSwitcher`, `OfflineBanner`, `ExplorerNestedSubDrawer`) et ramener les `1200–10011` (`OverlaySheet`, `ProfileSettingsSheet`, `Carnet/Club`, `FreedomReels`) dans l'échelle canonique pour que les toasts et alertes passent **toujours** au-dessus.
3. **Consolidation des primitives Drawers (Anti-Dette)** :
   - Supprimer les doublons exacts (`DrawerShell` ×2 → 1, `LensPager` ×2 → 1, `useClubDialog` + `useCarnetDialog` → `useOverlayEntry`).
   - Remplacer les 25+ démontages secs `if (!open) return null` par une coque animée unique gérant `opening → open → closing` (zéro claquement sec).
   - Corriger *Explorer la communauté* pour accepter `Escape` et clic backdrop.
   - Respecter `GESTURES_MOTION_ICONS.md §3.1` : retirer les `×` redondants sur les drawers à grabber (`ExplorerNestedSubDrawer`), remplacer les `×`/`✕` texte brut par Lucide `X` sur les modales non-draggables.

### Pilier 3 — Budget GPU 60 FPS & Zéro Artefact WebKit
1. **Cure `backdrop-filter` chirurgicale** :
   - Retirer `backdrop-filter` de **toute surface d'opacité `>= 0.92`** (`.lkdv-post-panel`, `.lkdv-cv2-sheet`, `.lkdv-cv2-detail`, `.lkdv-club-carnet-drawer`, `.cp6-sheet-main`).
   - Retirer `backdrop-filter` des cartes répétées en scroll (`.lkdv-feed-post--text`, `MobileClubCard`, `EquipementCard`, `VoyageursCard`, tuiles Hub répétées) → fond translucide pré-calculé + bordure spéculaire.
   - Étendre la règle anti-flou imbriqué (`liquid-glass.css:833`) à tous les shells de drawers (`1 passe max` par pixel).
   - Réparer `data-perf-tier="lite"` pour iOS WebKit (`hardwareConcurrency` + `prefers-reduced-transparency` + mesure frame-time légère au boot) et piloter les rayons de flou via tokens CSS racines (`--lg-blur-surface: 16px`, `--lg-blur-bar: 20px`).
2. **Zéro Layout Thrashing & Animations 100 % Compositées** :
   - `OverlaySheet.tsx` & `ClubMapHud.tsx` : remplacer `window.addEventListener('scroll', measure, true)` + `setState` par `ResizeObserver` + déduplication par `ref`.
   - `ClubDrawerHost.tsx` & `CarnetDrawerV2.tsx` : listeners `scroll` en `{ passive: true, capture: true }` + comparaison `prev !== next` avant `setAttribute`.
   - Migrer `.xp-sheet` (`explorer-v2.css`), `.cp6-sheet-main` (`compas-v6.css`) et `.phone.mapbig` (`compte-v8.css`, `carnet-v2.css`, `compas.css`) vers `transform: translate3d(...)` (suppression de `transition: height`, `transition: grid-template-rows` et `will-change: height`).
   - Remplacer les `transition-all` critiques (`Header`, `DynamicIslandHost`, `DesktopDockBar`, `KitsGrid`) par `transition-[transform,opacity]`.
3. **Hygiène CSS Globale & WebKit** :
   - Retirer `html { scroll-behavior: smooth }` (`tailwind.css:58`).
   - Migrer les `100vh` résiduels vers `100dvh` (`freedom.css`, `kit-studio/ui/route.css`, `carnet-v2.css`, `club-map.css`).
   - Migrer `:where(.glass)` de `overflow: hidden` vers `overflow: clip`.
   - Passer `manrope` en `preload: true` (et `display: 'optional'` pour `instrumentSerif`/`ibmPlexMono`) ; dédupliquer les variables font entre `<html>` et `<body>`.
   - Sortir les CSS spécifiques de `layout.tsx` (`account-glass.css`, `post-system.css`, `social-kit.css`) vers leurs layouts/composants ; nettoyer les `background-blend-mode` morts dans `liquid-ios27.css`.

### Pilier 4 — Cohérence Motion, Micro-Interactions, Clavier & Swipes
1. **Source unique Motion (`src/design/bank.ts`)** : aligner `motion.ts` sur `bank.ts` (`100/200/300/450 ms`), exporter `bank.motion.springs` (`sheet`, `tabbar`, `tactile`, `gentle`) et migrer les 40+ ressorts codés en dur ; uniformiser `pressScale = 0.97`.
2. **Éliminer `<AnimatePresence mode="wait">`** sur les transitions d'onglets/lentilles (`CarnetDrawerMotion`, `ExplorerSummarySheet`, `HubWeatherTile`, `KitBuilder`, etc.) → crossfade non-bloquant ou `mode="popLayout"`.
3. **Arbitrage unique des swipes (`src/hooks/gestures/shouldBlockHorizontalSwipe.ts`)** : vérifie `[data-no-swipe]`, `[data-hscroll]`, `input[type="range"]`, `[role="slider"]`, `.maplibregl-canvas`, `body.lkdv-dialog-open` et le scroll horizontal disponible ; branché dans `LensPager` et `DrawerShell`.
4. **Hook clavier unique (`src/hooks/useKeyboardInset.ts`)** : unifie les 3 implémentations (`innerHeight - vv.height - vv.offsetTop`, hystérésis `> 60px` / `<= 10px`, cleanup async protégé `disposed`), supprime le double montage sur `/messagerie`.
5. **Haptique & réseau hors-ligne** : cacher `@capacitor/haptics` + `MediaQueryList` au boot dans `src/lib/native/haptics.ts` ; brancher `toggleSave` et `WishlistContext.toggle` ; passer `progressionQuery.ts` en `networkMode: 'online'` et `refetchOnWindowFocus: false` ; protéger `NativeAppBootstrap.onAppActive` par `navigator.onLine` ; réinitialiser `ErrorBoundaryWrapper` sur changement de `pathname`.

### Pilier 5 — Polish Visuel Mobile `390×844` (Zéro Chevauchement)
- Garantir `padding-bottom >= 76px` sur tous les corps scrollables contenant une pilule flottante basse (*Explorer → Sorties*, *Tiroir Explorer*, `/messagerie`).
- Utiliser `:focus-visible` avec `border-radius: inherit` sur les pilules rondes (tabbar, bouton `+` Carnet).
- Corriger les chevauchements live : `/hub` (bandeau découverte au-dessus de la tabbar, `1 étape` séparé de `Fond cartographique indisponible`, pied du switcher cohérent), `/clubs/[id]` (marge entre poignée tiroir et sélecteur carte), `/carnets/[id]` (attribution Esri/OSM dégagée de la poignée, astuce au-dessus du calque), `/kit-studio` (supprimer le `<main>` imbriqué), `/communaute` (carte commentaires inline non coupée + scrim de contraste derrière les pilules auteur sur photos sombres).
- Rendre `CookieConsentBanner` flottant sans reflow `--cookie-banner-h` et réévaluer sur changement de `pathname`.

### Pilier 6 — Garde-Fous Automatisés Anti-Régression (`npm run design:audit`)
Étendre le script `design:audit` existant pour bloquer en CI/pré-commit :
1. Tout nouvel usage brut de `body.classList.add('lkdv-dialog-open')` ou `document.body.style.overflow =` hors `overlayStack.ts`.
2. Tout `z-index` en dur `> 750` hors liste blanche documentée.
3. Tout `will-change: height` / `will-change: width` et tout `backdrop-filter` sur fond opaque `>= 0.92`.
4. Tout nouveau `<AnimatePresence mode="wait">` non justifié.

---

## 5. Séquençage Recommandé (4 Vagues Indépendantes & Testables)

| Vague | Contenu | Impact ressenti immédiat |
| :--- | :--- | :--- |
| **Vague 1 — P0 Réactivité & Zéro Coupure** | Prefetch iOS/Safari (`networkPrefs`), `FloatingLiquidTabBar` optimiste/haptique/sans framer-motion, `AuthContext` sans flash, `loading.tsx`/`error.tsx` manquants + états non-auth `/messagerie` & `/compte`. | Fin de l'attente au tap, fin des écrans blancs de 8 s et des flashs en cours de session. |
| **Vague 2 — P0 Pile de Drawers & Z-Index** | `OverlayStackManager` unique (LIFO tabbar/scroll/Escape/Back Android), échelle `z-index` unifiée, arbitrage swipes `shouldBlockHorizontalSwipe`, suppression doublons `DrawerShell`/`LensPager`/`useClubDialog`. | Fin de la résurrection tabbar, du scroll bloqué, des collisions `z-index` et des swipes volés. |
| **Vague 3 — P0/P1 Budget GPU 60 FPS & WebKit** | Cure `backdrop-filter` (opaques + listes), `data-perf-tier="lite"` iOS, `OverlaySheet`/`ClubMapHud` scroll → `ResizeObserver`, `.xp-sheet`/`.cp6-sheet-main`/`.mapbig` en `transform: translate3d`, `100dvh`, `overflow: clip`, `preload` polices, CSS globaux allégés. | Passage de 20–30 FPS à 60 FPS fluides et disparition des artefacts WebKit. |
| **Vague 4 — P1/P2 Cohérence Motion, Polish `390×844` & Garde-Fous** | Tokens springs `bank.ts`, fin des `mode="wait"` et démontages secs, hook clavier unique, correctifs chevauchements live (Axe D), garde-fous `design:audit`, exploration persistance carte `/explorer`. | Cohérence totale de bout en bout + protection permanente contre toute régression. |

---

## 6. Décisions d'Architecture Tranchées (Propositions BillyBoy — Ajustables avant Plan)

Pour lever toute ambiguïté avant la rédaction du plan d'exécution (`writing-plans`), les 8 arbitrages suivants sont posés par défaut :

1. **Périmètre consolidation Drawers (Vague 2 & 4)** : On conserve les 4 archétypes canoniques de `DRAWERS_AND_NAVIGATION.md` (Bottom Sheet multi-detents, Drawer Carte Clippée V2, Sub-Drawer Portaled Imbriqué, Sheet de Création), on **supprime les clones exacts** (`DrawerShell` ×2 → 1, `LensPager` ×2 → 1, `useClubDialog`/`useCarnetDialog` → `useOverlayEntry`), on branche toutes les coquilles domaine sur `OverlayStackManager`, et on enveloppe les 25+ démontages secs `if (!open) return null` dans une primitive de transition de sortie unique — **sans** réécrire les 211 fichiers métier en un seul monolithe.
2. **Préservation d'état & `force-dynamic` (Vague 1 & 4)** : On conserve `force-dynamic` sur les Server Components personnalisés par session (`/hub`, `/compte`) pour zéro risque de fuite de cache inter-utilisateurs sur Cloudflare Workers (`vinext`). On restaure l'état et le scroll des onglets non-carte (`/communaute`, `/hub`, `/compte`) via cache TanStack Query (`staleTime >= 2 min`) + `sessionStorage` scroll-restore, et on réserve l'étude d'un keep-alive DOM exclusivement au canvas WebGL `/explorer`.
3. **Swipe horizontal entre onglets racine (`TabSwipeNavigator.tsx`)** : **Supprimé (code mort retiré)** — la bascule entre les 5 onglets racine se fait au tap instantané (avec pastille optimiste 0 ms + haptique), ce qui libère 100 % du swipe horizontal pour la carte 3D, les Stories, les carrousels, les posts et `LensPager` sans conflit. Les sous-pages conservent un micro-fondu CSS 80 ms non-bloquant.
4. **Périmètre Capacitor 8 (`ios/` & `android/`)** : **100 % dans `repo/src/`** (aucune modification Swift/Kotlin requise : la résurrection tabbar UIKit vient du booléen `hiddenByEvent` dans `NavigationBar.tsx`, et le Back Android du manque d'enregistrement `App.addListener('backButton')` sur `OverlayStackManager`). Quand la pile d'overlays est vide sur un onglet racine autre que `/hub`, le Back Android ramène sur `/hub` avant `window.history.back()`.
5. **Cure `backdrop-filter` sur cartes scrollables (Vague 3)** : Suppression **inconditionnelle** sur toute surface d'opacité `>= 0.92` (flou invisible). Sur les cartes répétées en scroll posées sur fond uni (`#FBFAF6`), remplacement par fond translucide pré-calculé + bordure spéculaire (et flou léger `--lg-blur-card` désactivé sur `data-perf-tier="lite"` / mobile tactile), avec mise à jour des baselines `design:check` si besoin.
6. **Bouton repli `×` de la tabbar sur `/explorer` (Vague 1)** : Placé en **bouton circulaire Liquid Glass détaché** (`44×44px`) à côté de la pilule sur `/explorer` (symétrique de l'orbe `≡` repliée), afin que la pilule 5 onglets garde une géométrie strictement identique et **zéro décalage horizontal** entre toutes les pages.
7. **État non connecté sur `/messagerie` et `/compte` (Vague 1)** : Affichage d'un **écran invité Liquid Glass sur place** avec CTA vers `/connexion?next=...` (aucune redirection serveur qui casserait le prefetch tabbar, et fin immédiate des squelettes infinis).
8. **Garde-fous `design:audit` (Vague 4)** : **Zéro tolérance** sur tout nouveau code + fichier de baseline/ratchet pour les routes secondaires hors des 8 surfaces phares, afin de bloquer 100 % des régressions sans paralyser la CI.

---

## 7. Ce qui reste au Builder (Planification)
- Découper chaque vague en tâches atomiques testables (Vitest + vérification navigateur `390×844`) via `superpowers:writing-plans`.
- Vérifier avant la Vague 4 si le keep-alive de la carte `/explorer` peut se faire par portail persistant dans `layout.tsx` sans casser les 11 cartes MapLibre (et respecter le budget mémoire mobile iOS).
- Confirmer que chaque remplacement supprime la v1 dans le même commit (Règle Anti-Dette).
