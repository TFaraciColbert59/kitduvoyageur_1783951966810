# Refonte UX, Fluidité, Drawers & GPU 60 FPS — Plan d'Implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Éliminer les coupures, temps d'attente au tap, saccades GPU/WebKit, collisions de drawers/`z-index` et artefacts visuels `390×844` sur toute l'app LKDV pour atteindre une fluidité native Apple Liquid Glass 60 FPS.

**Architecture:** Refonte transversale en 4 vagues autonomes et testables : (1) réactivité réseau/navigation/auth/chargements, (2) pile LIFO unique `OverlayStackManager` + échelle `z-index` et arbitrage swipes/clavier unifiés, (3) cure GPU `backdrop-filter` + animations 100 % GPU `transform` + hygiène WebKit, (4) source unique Motion + polish `390×844` + garde-fous `design:audit`.

**Tech Stack:** Next.js 15.5.25 App Router, React 19.3.1, TypeScript, Vitest, CSS Tokens (`src/design/bank.ts` → `npm run design:generate`), Capacitor 8 (`@capacitor/app`, `@capacitor/haptics`, `@capacitor/keyboard`), Cloudflare Workers (`vinext`).

**Spec:** [docs/superpowers/specs/2026-12-02-ux-fluidity-audit-and-architecture-design.md](../specs/2026-12-02-ux-fluidity-audit-and-architecture-design.md)

## Global Constraints
- **100 % Mode Clair Liquid Glass — Pure Palette Verte LKDV** (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`) ; zéro noir pur (`#000`, `#101010`, `#121815`) ; jamais `.xp20-root` dans un sub-drawer portaled (toujours `.xp20-exp-scope`).
- **Budget strict `0 €`** et zéro nouvelle dépendance npm externe.
- **100 % des modifications dans `repo/src/` et `repo/scripts/`** (aucune édition Swift/Kotlin dans `ios/` ou `android/`).
- **Règle Anti-Dette** : toute primitive v1 ou doublon remplacé (`TabSwipeNavigator`, `DrawerShell` doublon, `LensPager` doublon, `useClubDialog`, `useCarnetDialog`, 2 hooks clavier en trop) est supprimé dans le même commit.
- **Mac 8 Go RAM** : jamais de builds concurrents ; chaque tâche valide par tests Vitest ciblés + `npm run design:check && npm run design:audit` ; un seul build prod (`FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build`) en fin de chantier.
- **Conformité Design Bible** : après toute modification de `src/design/bank.ts`, exécuter `npm run design:generate` puis `npm run design:check`.

## Review Focus
1. **Fermeture non-LIFO d'une pile de 2+ drawers (A ouvert → B ouvert → A démonté par changement de route/état avant B)** : `body.style.overflow` et `lkdv-dialog-open` ne doivent jamais rester coincés ni se libérer prématurément tant qu'un overlay verrouillant reste actif (testé dans **Task 5**).
2. **Navigateur iOS Safari / Firefox sans `navigator.connection` mais avec `navigator.onLine === false` (mode avion montagne)** : `evaluateCurrentPrefetchPolicy()` doit couper tout prefetch hors ligne tout en autorisant le prefetch léger de routes en ligne sur Safari/iOS (testé dans **Task 1**).
3. **Double-tap ou changement rapide d'onglets sur `FloatingLiquidTabBar` (`A → B → A` avant commit Next.js)** : `optimisticId` doit toujours se réconcilier sur le `pathname` final sans rester bloqué sur un ancien onglet (testé dans **Task 2**).
4. **Session Supabase émettant `SIGNED_IN` puis `TOKEN_REFRESHED` pour le même `userId`, suivi d'un vrai changement de compte (`userA → userB`)** : zéro `setProfile(null)` ni purge sur même `userId`, mais purge complète garantie dès que `previousId !== nextId` (testé dans **Task 3**).
5. **Swipe horizontal initié sur un `input[type="range"]`, `.maplibregl-canvas` ou rail `[data-no-swipe]` à l'intérieur d'un drawer `SlotShell`** : `shouldBlockHorizontalSwipe` doit bloquer le changement de lentille `LensPager` sans bloquer le geste sur les zones libres du même drawer (testé dans **Task 8**).

---

## Vague 1 — P0 Réactivité, Prefetch iOS & Zéro Coupure

### Task 1: Réactiver le prefetch léger sur iOS/Safari/Firefox & compléter les candidats

**Files:**
- Modify: `src/lib/perf/networkPrefs.ts:26-83`
- Modify: `src/lib/perf/prefetchCandidates.ts`
- Modify: `src/components/PrefetchRoutes.tsx`
- Test: `src/lib/perf/__tests__/networkPrefs.test.ts` (créer ou compléter)

**Interfaces:**
- Produces: `evaluateCurrentPrefetchPolicy(): PrefetchDecision` (nouveau `PrefetchReason`: `'webkit-light-prefetch' | 'offline'`) ; `getLikelyPrefetchRoute(pathname: string | null): string | null` couvrant les 5 onglets racine.

- [ ] **Step 1: Écrire les tests unitaires en échec** dans `src/lib/perf/__tests__/networkPrefs.test.ts` :
  - `navigator.connection === undefined` et `navigator.onLine === true` → `{ allow: true, allowData: false, reason: 'webkit-light-prefetch' }`.
  - `navigator.onLine === false` (même sans `connection`) → `{ allow: false, allowData: false, reason: 'offline' }`.
  - `saveData: true` ou `effectiveType: '2g'` → `{ allow: false, allowData: false }`.
  - `getLikelyPrefetchRoute('/communaute')` et `getLikelyPrefetchRoute('/messagerie')` retournent une route cible non-nulle.
- [ ] **Step 2: Lancer les tests pour vérifier l'échec**
  Run: `npx vitest run src/lib/perf/__tests__/networkPrefs.test.ts`
  Expected: FAIL sur `'webkit-light-prefetch'` et `'offline'`.
- [ ] **Step 3: Implémenter la politique WebKit/offline**
  - Dans `src/lib/perf/networkPrefs.ts` : ajouter `'webkit-light-prefetch' | 'offline'` à `PrefetchReason` ; dans `evaluateCurrentPrefetchPolicy()`, retourner `offline` si `navigator.onLine === false`, et `{ allow: true, allowData: false, reason: 'webkit-light-prefetch' }` si `!nav.connection`.
  - Dans `src/lib/perf/prefetchCandidates.ts` : ajouter les routes suivantes probables pour `/communaute` (`'/explorer'`) et `/messagerie` (`'/communaute'`).
- [ ] **Step 4: Lancer les tests pour vérifier le passage**
  Run: `npx vitest run src/lib/perf/__tests__/networkPrefs.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "perf(nav): enable lightweight route prefetch on Safari/iOS and guard offline"`

---

### Task 2: `FloatingLiquidTabBar` optimiste 0 ms, haptique, SSR-stable, sans `framer-motion` & suppression `TabSwipeNavigator`

**Files:**
- Modify: `src/components/mobile-nav/FloatingLiquidTabBar.tsx`
- Modify: `src/styles/floating-liquid-tabbar.css`
- Modify: `src/components/mobile-nav/MobileNavWrapper.tsx:11-19`
- Modify: `src/components/mobile-nav/NavigationBar.tsx:169-173`
- Modify: `src/components/ui/PageTransition.tsx:10-34`
- Delete: `src/components/mobile-nav/TabSwipeNavigator.tsx`
- Delete: `src/components/mobile-nav/__tests__/TabSwipeNavigator.test.tsx`
- Test: `src/components/mobile-nav/__tests__/FloatingLiquidTabBar.test.tsx`

**Interfaces:**
- Consumes: `evaluateCurrentPrefetchPolicy` (Task 1), `triggerNativeHaptic` (`src/lib/native/haptics.ts`).
- Produces: événement `lkdv:tab-reselect` émis sur re-tap d'un onglet actif ; géométrie stable 5 icônes (bouton repli `×` détaché `44×44px` sur `/explorer`).

- [ ] **Step 1: Écrire les tests en échec** dans `src/components/mobile-nav/__tests__/FloatingLiquidTabBar.test.tsx` :
  - Clic sur un onglet inactif déplace immédiatement la pastille active (`optimisticId`) et appelle `triggerNativeHaptic('selection')`.
  - Double bascule rapide `A → B → A` avant changement de `pathname`, puis commit `pathname = A` réconcilie `optimisticId` sur `A` sans blocage.
  - Re-tap sur l'onglet actif émet `window` event `lkdv:tab-reselect`.
  - Passage `pathname: '/hub'` → `'/explorer'` conserve le même conteneur `.lkdv-floating-tabbar-track` (zéro démontage) et rend le bouton repli `×` hors de la piste des 5 onglets.
  - Le prefetch des 4 autres onglets racine ne s'exécute qu'1 seule fois par session (`sessionPrefetched` ref/module).
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/components/mobile-nav/__tests__/FloatingLiquidTabBar.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Refactorer `FloatingLiquidTabBar`, `MobileNavWrapper`, `NavigationBar` et supprimer `TabSwipeNavigator`**
  - Retirer `framer-motion` de `FloatingLiquidTabBar.tsx` : remplacer `layoutId` / `AnimatePresence mode="wait"` par transitions CSS `transform` + `opacity` dans `floating-liquid-tabbar.css`.
  - Ajouter `optimisticId` (réinitialisé via `useEffect` sur `pathname`), appeler `triggerNativeHaptic('selection')`, retirer `useState(dragging)` au profit de `:active` CSS, émettre `lkdv:tab-reselect` quand `active === true`, et n'exécuter le prefetch idle des 4 onglets qu'1 fois par session.
  - Unifier l'arbre JSX (`!isExplorerPage` / `isExplorerPage`) : rendre le bouton circulaire `×` détaché à gauche de la pilule sur `/explorer`.
  - Dans `floating-liquid-tabbar.css` : poser `--bottom-nav-height: 76px` par défaut, supprimer les règles mortes de `TabSwipeNavigator` (`:431-448`), et appliquer `:focus-visible` avec `border-radius: inherit` (supprime le contour carré observé live).
  - Dans `NavigationBar.tsx:169-173` : réduire le timeout fallback natif de `750 ms` à `220 ms` et mémoriser l'état du plugin au niveau module.
  - Supprimer `TabSwipeNavigator.tsx` et son test ; mettre à jour le commentaire de `PageTransition.tsx` ; ajouter la sauvegarde/restauration `sessionStorage` de `scrollY` sur `/communaute` (avec `lkdv:tab-reselect` qui remonte en haut de page).
- [ ] **Step 4: Lancer les tests + `design:check`**
  Run: `npx vitest run src/components/mobile-nav/__tests__/FloatingLiquidTabBar.test.tsx && npm run design:check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "perf(nav): make FloatingLiquidTabBar optimistic, haptic, framer-free and drop dead TabSwipeNavigator"`

---

### Task 3: `AuthContext` sans flash `profile = null` & hygiène réseau/erreur hors-ligne

**Files:**
- Modify: `src/contexts/AuthContext.tsx:150-205,350-395`
- Modify: `src/features/progression/client/progressionQuery.ts:30-60`
- Modify: `src/components/NativeAppBootstrap.tsx:98-112`
- Modify: `src/components/ErrorBoundaryWrapper.tsx:20-75`
- Modify: `src/hooks/useOnlineStatus.ts:15-40`
- Test: `src/contexts/__tests__/AuthContextSessionGuard.test.tsx`

**Interfaces:**
- Produces: `AuthContext` stable sur reconnexion/refresh du même `userId` ; `ErrorBoundaryWrapper` réinitialisé sur changement de `pathname`.

- [ ] **Step 1: Écrire les tests en échec** dans `src/contexts/__tests__/AuthContextSessionGuard.test.tsx` :
  - Émettre `SIGNED_IN` puis `TOKEN_REFRESHED` avec le même `user.id` → `profile` ne passe **jamais** à `null`, `invalidateAllAuthCaches` n'est pas appelé, et la référence `user` reste identique si `id`/`updated_at` sont inchangés.
  - Émettre `SIGNED_IN` avec un `user.id` différent (`userA → userB`) ou `SIGNED_OUT` → `invalidateAllAuthCaches` est bien appelé et `profile` est réinitialisé.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/contexts/__tests__/AuthContextSessionGuard.test.tsx`
  Expected: FAIL.
- [ ] **Step 3: Implémenter les garde-fous**
  - `src/contexts/AuthContext.tsx` : calculer `const identityChanged = previousId !== nextId;` ; n'exécuter `invalidateAllAuthCaches()`, `setMyTripsAuthUser(..., true)` et `setProfile(null)` que si `identityChanged` ; conserver la référence `prevUser` si `id`, `updated_at` et `email_confirmed_at` sont identiques ; remplacer `window.location.reload()` (ligne 353) par `await supabase.auth.refreshSession()`.
  - `src/features/progression/client/progressionQuery.ts` : passer `networkMode: 'online'` et `refetchOnWindowFocus: false`.
  - `src/components/NativeAppBootstrap.tsx` : garder `onAppActive` derrière `if (typeof navigator !== 'undefined' && navigator.onLine === false) return;`.
  - `src/components/ErrorBoundaryWrapper.tsx` : réinitialiser `{ hasError: false, error: null }` et `retried = false` sur changement de `pathname`.
  - `src/hooks/useOnlineStatus.ts` : ajouter un flag `let disposed = false` pour nettoyer proprement `unsub()` si unmount avant résolution de la Promise.
- [ ] **Step 4: Lancer les tests**
  Run: `npx vitest run src/contexts/__tests__/AuthContextSessionGuard.test.tsx`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "fix(auth,offline): preserve profile on same-user refresh and stop offline polling"`

---

### Task 4: Squelettes `loading.tsx` / `error.tsx` manquants, états invité `/messagerie` & `/compte`, et fallbacks `dynamic()`

**Files:**
- Create: `src/app/sorties/[id]/loading.tsx`, `src/app/sorties/[id]/error.tsx`
- Create: `src/app/clubs/[id]/loading.tsx`, `src/app/clubs/[id]/error.tsx`
- Create: `src/app/profil/[id]/loading.tsx`, `src/app/profil/[id]/error.tsx`
- Create: `src/app/communaute/reels/loading.tsx`, `src/app/communaute/reels/error.tsx`
- Create: `src/app/messagerie/error.tsx`
- Create: `src/app/live/[token]/loading.tsx`, `src/app/live/[token]/error.tsx`
- Create: `src/app/apercu/[token]/loading.tsx`, `src/app/apercu/[token]/error.tsx`
- Create: `src/components/shell/SheetChunkFallback.tsx`
- Modify: `src/app/clubs/[id]/page.tsx:21-27`, `src/app/compte/page.tsx:30-45`, `src/app/messagerie/page.tsx`, `src/app/profil/[id]/page.tsx:80-95,235-245`
- Modify: `src/components/mobile-nav/MobileNavWrapper.tsx:16-19`, `src/features/kits/KitSheetContext.tsx:6-8`, `src/app/communaute/page.tsx:49-59`, `src/app/hub/[section]/sectionViews.client.tsx:27-94`
- Test: `src/app/__tests__/routeLoadingAndGuestStates.test.tsx`

**Interfaces:**
- Produces: `<SheetChunkFallback label?: string />` (coque Liquid Glass immédiate avec shimmer pour les `dynamic()` déclenchés au clic) ; écrans invité Liquid Glass sur `/messagerie` et `/compte` quand `!authLoading && !user`.

- [ ] **Step 1: Écrire les tests en échec** dans `src/app/__tests__/routeLoadingAndGuestStates.test.tsx` :
  - Vérifier l'existence et le rendu sans erreur de `loading.tsx` et `error.tsx` sur `/sorties/[id]`, `/clubs/[id]`, `/profil/[id]`, `/communaute/reels`, `/messagerie` (`error.tsx`), `/live/[token]`, `/apercu/[token]`.
  - Vérifier que `<SheetChunkFallback />` rend un conteneur `role="status"` avec `aria-busy="true"` non vide.
  - Vérifier que l'état non-authentifié sur `/messagerie` et `/compte` affiche un CTA lien `/connexion?next=...` et **non** un squelette infini.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/app/__tests__/routeLoadingAndGuestStates.test.tsx`
  Expected: FAIL (fichiers manquants).
- [ ] **Step 3: Créer les `loading.tsx`/`error.tsx`, `SheetChunkFallback`, et corriger les états invité**
  - S'aligner sur le modèle géométrique Liquid Glass de `src/app/carnets/[id]/loading.tsx` et `error.tsx`.
  - Remplacer les `<Suspense fallback={<div .../>}>` vides dans `clubs/[id]/page.tsx` et `compte/page.tsx` par les squelettes dédiés.
  - Dans `messagerie/page.tsx` et `compte/page.tsx` : dès `!authLoading && !user`, afficher une carte Liquid Glass invité avec CTA `<Link href="/connexion?next=...">Se connecter</Link>`.
  - Dans `profil/[id]/page.tsx` : remplacer la redirection brutale vers `/communaute` sur erreur réseau par un état erreur avec bouton `Réessayer`.
  - Brancher `loading: () => <SheetChunkFallback />` sur `SearchOverlay`, `KitSheetModal`, `CreateSheetV2`, `CommunityNotificationsDrawer`, et `sectionViews.client.tsx`.
- [ ] **Step 4: Lancer les tests**
  Run: `npx vitest run src/app/__tests__/routeLoadingAndGuestStates.test.tsx`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(ux): add missing route loading/error boundaries, guest states and sheet chunk fallbacks"`

---

## Vague 2 — P0 Pile de Drawers, Z-Index & Arbitrage Swipes

### Task 5: Créer `OverlayStackManager` singleton LIFO + `useOverlayEntry` & raccorder `NavigationBar` / Back Android

**Files:**
- Create: `src/lib/ui/overlayStack.ts`
- Create: `src/hooks/useOverlayEntry.ts`
- Modify: `src/lib/native/app.ts:6-40`
- Modify: `src/components/mobile-nav/NavigationBar.tsx:74-88`
- Modify: `src/components/mobile-nav/FloatingLiquidTabBar.tsx:85-94`
- Test: `src/lib/ui/__tests__/overlayStack.test.ts`

**Interfaces:**
- Produces:
  - `overlayStack.push(entry: OverlayEntry): () => void` où `OverlayEntry = { id: string; locksScroll?: boolean; hidesTabbar?: boolean; onDismiss?: () => void }`
  - `overlayStack.dismissTop(): boolean` (retourne `true` si un overlay a été dépilé)
  - `overlayStack.subscribe(listener: (snapshot: OverlaySnapshot) => void): () => void` (`snapshot = { count: number; hidesTabbar: boolean; locksScroll: boolean; topId: string | null }`)
  - `useOverlayEntry(open: boolean, options: Omit<OverlayEntry, 'id'> & { id?: string }): void`

- [ ] **Step 1: Écrire les tests en échec** dans `src/lib/ui/__tests__/overlayStack.test.ts` :
  - Empilement `A (hidesTabbar, locksScroll)` → `B (hidesTabbar, locksScroll)` → retrait `B` : `body.classList.contains('lkdv-dialog-open') === true`, `body.style.overflow === 'hidden'`, `snapshot.hidesTabbar === true`. Retrait `A` → tout est restauré proprement.
  - **Fermeture non-LIFO (Review Focus #1)** : `A` poussé → `B` poussé → `A` retiré avant `B` → `body.style.overflow` reste `'hidden'` et `lkdv-dialog-open` reste `true` ; puis `B` retiré → `body.style.overflow` revient à `''` et `lkdv-dialog-open` devient `false`.
  - Touche `Escape` : appelle **uniquement** `B.onDismiss()` (sommet), jamais `A.onDismiss()`.
  - `dismissTop()` (utilisé par Back Android) : appelle `B.onDismiss()` et retourne `true` ; sur pile vide retourne `false`.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/lib/ui/__tests__/overlayStack.test.ts`
  Expected: FAIL (`overlayStack` inexistant).
- [ ] **Step 3: Implémenter `overlayStack.ts`, `useOverlayEntry.ts` et brancher `app.ts` / Tabbar**
  - Un seul listener `keydown` (`Escape`) en phase capture monté tant que `stack.length > 0`, qui appelle `top.onDismiss()` + `event.stopPropagation()`.
  - Dans `src/lib/native/app.ts` : au `backButton`, appeler d'abord `if (overlayStack.dismissTop()) return;` ; sinon, si on est sur un onglet racine autre que `/hub`, naviguer vers `/hub`, sinon `window.history.back()`.
  - Dans `NavigationBar.tsx` et `FloatingLiquidTabBar.tsx` : s'abonner à `overlayStack.subscribe` pour piloter `hiddenByOverlay` (tout en gardant compatibilité temporaire avec `lkdv-toggle-bottom-bar` le temps de la Task 6).
- [ ] **Step 4: Lancer les tests**
  Run: `npx vitest run src/lib/ui/__tests__/overlayStack.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(ui): add LIFO OverlayStackManager for scroll lock, tabbar, Escape and Android back"`

---

### Task 6: Migrer les drawers sur `useOverlayEntry`, supprimer les doublons exacts & corriger *Explorer la communauté*

**Files:**
- Modify: `src/components/carnet/v2/CarnetDrawerV2.tsx`, `src/components/clubs/drawer/ClubDrawerHost.tsx`, `src/features/explorer-v2/redesign/ExplorerGlassDrawer.tsx`, `src/features/explorer-v2/redesign/ExplorerNonModalSheet.tsx`, `src/features/explorer-v2/redesign/ExplorerRoutePlannerHud.tsx`, `src/features/explorer-v2/redesign/ExplorerMapFiltersDrawer.tsx`, `src/features/community/v2/shared/CommunitySheetShell.tsx`, `src/components/compte/overlay/OverlaySheet.tsx`, `src/components/accessibility/AccessibleDrawer.tsx`, `src/components/mobile-nav/MobileDrawer.tsx`, `src/features/compas/v6/components/CompasLivingWorkspace.tsx`, `src/features/compas/v6/components/CompasInAppCheckoutSheet.tsx`, `src/features/compas/v6/components/TripsSwitcherDrawer.tsx`, `src/features/compas/v6/components/ExplorerCompasHud.tsx`, `src/features/compas/v6/components/HardSettingsDrawer.tsx`, `src/features/discovery-activities/components/DiscoveryActivityDrawer.tsx`, `src/features/discovery-activities/components/DiscoveryActivitiesHubDrawer.tsx`, `src/features/discovery-activities/components/DiscoveryActivityCreateDrawer.tsx`, `src/features/hub/cockpit/HubCockpit.tsx`
- Modify: `src/components/community/CommunityExploreSheetV2.tsx` (ou son hôte `CommunitySheetShell` pour accepter `Escape` + clic backdrop)
- Delete: `src/components/carnet/v2/useCarnetDialog.ts`, `src/components/clubs/drawer/useClubDialog.ts`, `src/components/compte/drawer/LensPager.tsx`, `src/components/compte/drawer/shell/DrawerShell.tsx` (rediriger leurs imports vers `src/components/ui/drawer/LensPager.tsx`, `src/components/ui/drawer/DrawerShell.tsx` et `useOverlayEntry`)
- Test: `src/components/accessibility/__tests__/AccessibleDrawer.test.tsx`, `src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx`

**Interfaces:**
- Consumes: `useOverlayEntry` (Task 5).
- Produces: zéro mutation manuelle `body.classList.add('lkdv-dialog-open')` / `body.style.overflow =` hors `overlayStack.ts` ; 1 seul `DrawerShell` et 1 seul `LensPager` dans `src/components/ui/drawer/`.

- [ ] **Step 1: Écrire/étendre le test d'intégration pile Drawer A → Drawer B**
  - Tester qu'ouvrir `DiscoveryActivityDrawer` ou `OverlaySheet` par-dessus `CarnetDrawerV2` / `ExplorerGlassDrawer`, puis appuyer sur `Escape`, ferme uniquement l'enfant et laisse `lkdv-dialog-open` actif.
  - Tester qu'*Explorer la communauté* se ferme via `Escape` et clic sur le backdrop.
- [ ] **Step 2: Vérifier l'échec avant migration**
  Run: `npx vitest run src/components/accessibility/__tests__/AccessibleDrawer.test.tsx src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx`
  Expected: FAIL sur les nouvelles assertions.
- [ ] **Step 3: Migrer les drawers sur `useOverlayEntry` et supprimer les 4 fichiers doublons**
  - Remplacer tous les `classList.add/remove('lkdv-dialog-open')`, `document.body.style.overflow = ...` et `lkdv-toggle-bottom-bar` par `useOverlayEntry(isOpen, { hidesTabbar, locksScroll, onDismiss })`.
  - Retirer le `focusin` global agressif de `AccessibleDrawer.tsx:167` qui vole le focus aux sous-drawers.
  - Supprimer `useCarnetDialog.ts`, `useClubDialog.ts`, `compte/drawer/LensPager.tsx` et `compte/drawer/shell/DrawerShell.tsx` après mise à jour des imports.
- [ ] **Step 4: Lancer les tests + vérifier zéro résidu**
  Run: `npx vitest run src/components/accessibility/__tests__/AccessibleDrawer.test.tsx src/features/compas/v6/__tests__/tripSyncAndEscape.test.tsx`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(drawers): unify overlay locking on OverlayStackManager and remove duplicate shells"`

---

### Task 7: Unifier l'échelle `z-index` sur `src/design/bank.ts` (fin des collisions tabbar/toasts)

**Files:**
- Modify: `src/design/bank.ts:298-307` (ajouter `toast: 650`, `emergency: 750`)
- Modify: `src/lib/ui/zIndex.ts` (réexporter l'échelle 100-step de `bank.ts`)
- Modify: `src/styles/tokens.css:289,382-384,804-826`
- Modify: `src/features/explorer-v2/redesign/primitives/ExplorerNestedSubDrawer.tsx:41-46`, `src/components/compte/overlay/OverlaySheet.tsx:125`, `src/components/compte/drawer/ProfileSettingsSheet.tsx:1149`, `src/components/compte/overlay/compte-drawers.css:40`, `src/components/compte/compte-v8.css:841`, `src/styles/carnet-v2.css:1307`, `src/styles/lkdv-drawer-v2.css:1208`, `src/features/community/reels/freedom.css:12,347`, `src/features/community/reels/FreedomKitDrawer.tsx:203,213`, `src/features/community/reels/FreedomComposerMenuSheet.tsx:187`, `src/components/ui/ToastHost.tsx:28`
- Test: `src/lib/ui/__tests__/zIndexScale.test.ts`

**Interfaces:**
- Produces: échelle unique `base: 1 < sticky: 100 < subbar: 200 < tabbar/nav: 300 < hud: 400 < sheet: 500 < modal: 600 < toast: 650 < alert: 700 < emergency: 750`.

- [ ] **Step 1: Écrire le test de contrat `zIndex`** dans `src/lib/ui/__tests__/zIndexScale.test.ts` :
  - Vérifier strictement `zIndex.nav === 300`, `zIndex.sheet === 500`, `zIndex.modal === 600`, `zIndex.toast === 650`, `zIndex.alert === 700`, `zIndex.emergency === 750`, et `nav < sheet < modal < toast < alert < emergency`.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/lib/ui/__tests__/zIndexScale.test.ts`
  Expected: FAIL (`zIndex.nav` vaut `40`).
- [ ] **Step 3: Aligner `bank.ts`, `zIndex.ts`, `tokens.css` et les surfaces hors-échelle**
  - Mettre à jour `bank.ts` puis exécuter `npm run design:generate`.
  - Faire réexporter les valeurs 100-step par `src/lib/ui/zIndex.ts` (corrige automatiquement `CommunitySheetShell`, `AdventureSwitcher`, `OfflineBanner`).
  - Migrer `--z-drawer: 500`, `--z-popover: 550`, `--z-tooltip: 680`, `--z-emergency: 750` dans `tokens.css`.
  - Passer `ExplorerNestedSubDrawer` de `z-50` à `z-[var(--z-modal)]` (`600`), ramener `OverlaySheet` (`560`/`580`), `ProfileSettingsSheet` (`580`), `Carnet/ClubIsland` (`520`), `FreedomReels` (`590`/`610`/`620`) sous `ToastHost` (`650`) et `Alert` (`700`).
- [ ] **Step 4: Lancer les tests + `design:check && design:audit`**
  Run: `npx vitest run src/lib/ui/__tests__/zIndexScale.test.ts && npm run design:check && npm run design:audit`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "fix(ui): unify z-index scale on 100-step bank tokens so toasts and modals never collide"`

---

### Task 8: Arbitrage unique des swipes (`shouldBlockHorizontalSwipe`) & hook clavier unique (`useKeyboardInset`)

**Files:**
- Create: `src/hooks/gestures/shouldBlockHorizontalSwipe.ts`
- Create: `src/hooks/useKeyboardInset.ts`
- Modify: `src/components/ui/drawer/LensPager.tsx:185-210`
- Modify: `src/components/ui/drawer/DrawerShell.tsx:105-135`
- Modify: `src/app/messagerie/page.tsx:17`, `src/components/messaging/MessagesScreen.tsx:1226`
- Delete: `src/hooks/useKeyboardInsets.ts`, `src/features/messaging/hooks/useKeyboardInset.ts`, `src/features/community/card/shell/useKeyboardInset.ts` (migrer tous les imports vers `src/hooks/useKeyboardInset.ts`)
- Test: `src/hooks/gestures/__tests__/shouldBlockHorizontalSwipe.test.ts`, `src/hooks/__tests__/useKeyboardInset.test.ts`

**Interfaces:**
- Produces:
  - `shouldBlockHorizontalSwipe(target: Element | null, dx: number, options?: { respectDialogOpen?: boolean }): boolean`
  - `useKeyboardInset(options?: { cssVar?: string }): number`

- [ ] **Step 1: Écrire les tests en échec** :
  - `shouldBlockHorizontalSwipe.test.ts` (**Review Focus #5**) : bloque sur `[data-no-swipe]`, `[data-hscroll]`, `input[type="range"]`, `[role="slider"]`, `.maplibregl-canvas`, conteneur `overflow-x: auto` ayant du scroll restant dans la direction `dx`, et `body.lkdv-dialog-open` si `respectDialogOpen: true` ; retourne `false` sur un texte/carte libre.
  - `useKeyboardInset.test.ts` : calcule `window.innerHeight - vv.height - vv.offsetTop`, ignore les micro-variations `< 60 px` (barre d'URL Safari), réinitialise à `0` sous `<= 10 px`, et nettoie proprement les listeners Capacitor si unmount avant résolution.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/hooks/gestures/__tests__/shouldBlockHorizontalSwipe.test.ts src/hooks/__tests__/useKeyboardInset.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implémenter les deux utilitaires et supprimer les 3 anciens hooks clavier**
  - Brancher `shouldBlockHorizontalSwipe` dans `LensPager.tsx` et `DrawerShell.tsx`.
  - Supprimer l'appel dupliqué `useKeyboardInset()` dans `MessagesScreen.tsx:1226` (garder celui de `messagerie/page.tsx`).
  - Rediriger tous les imports vers `src/hooks/useKeyboardInset.ts` et supprimer les 3 anciens fichiers.
- [ ] **Step 4: Lancer les tests**
  Run: `npx vitest run src/hooks/gestures/__tests__/shouldBlockHorizontalSwipe.test.ts src/hooks/__tests__/useKeyboardInset.test.ts`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "refactor(gestures,keyboard): unify horizontal swipe blocker and keyboard inset hook"`

---

## Vague 3 — P0/P1 Budget GPU 60 FPS & Hygiène WebKit

### Task 9: Cure `backdrop-filter` (opaques + listes scrollables) & `data-perf-tier="lite"` compatible iOS WebKit

**Files:**
- Modify: `src/styles/community-feed.css:114-145,735-755`
- Modify: `src/styles/communaute-v2-shell.css:86-105,325-340,396-408`
- Modify: `src/styles/lkdv-drawer-v2.css:45-55`
- Modify: `src/features/compas/v6/compas-v6.css:495-510`
- Modify: `src/styles/liquid-glass.css:830-845,1115-1135`
- Modify: `src/features/hub/styles/hub-camp-option3.css` (remplacer `blur(28px) !important` par `var(--lg-blur-surface)`)
- Modify: `src/components/clubs/MobileClubCard.tsx`, `src/components/groupes/EquipementCard.tsx`, `src/components/groupes/VoyageursCard.tsx`
- Modify: `src/app/layout.tsx:200-220` (script boot `data-perf-tier` compatible WebKit)
- Test: `src/lib/perf/__tests__/perfTierDetection.test.ts`

**Interfaces:**
- Produces: tokens CSS `--lg-blur-surface: 16px`, `--lg-blur-bar: 20px`, `--lg-blur-card: 0px` (en mode `lite`/tactile) ; détection `data-perf-tier="lite"` fonctionnelle sur iOS (`hardwareConcurrency <= 4` ou `prefers-reduced-transparency: reduce` ou préférence utilisateur).

- [ ] **Step 1: Écrire le test de détection `data-perf-tier`** dans `src/lib/perf/__tests__/perfTierDetection.test.ts` :
  - Sur WebKit sans `deviceMemory` ni `connection` mais avec `hardwareConcurrency: 4` ou `prefers-reduced-transparency: reduce` → `'lite'`.
  - Sur desktop/iPhone Pro (`hardwareConcurrency: 6`, `reducedTransparency: false`, `saveData: false`) → `'full'`.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/lib/perf/__tests__/perfTierDetection.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Appliquer la cure `backdrop-filter` et la détection iOS**
  - Retirer `backdrop-filter` de `.lkdv-post-panel` (`#fcfbf8`), `.lkdv-cv2-sheet`, `.lkdv-cv2-detail`, `.lkdv-club-carnet-drawer`, `.cp6-sheet-main` (surfaces opaques `>= 0.92`).
  - Remplacer `backdrop-filter` sur `.lkdv-feed-post--text`, `MobileClubCard`, `EquipementCard`, `VoyageursCard` par un fond translucide pré-calculé + bordure spéculaire.
  - Étendre la règle anti-flou imbriqué dans `liquid-glass.css:833` à `.lkdv-cv2-sheet`, `.lkdv-club-carnet-drawer`, `.xp-sheet`, `.cp6-sheet-main` et piloter `[data-perf-tier="lite"]` via les tokens CSS racines.
  - Mettre à jour le script inline `data-perf-tier` dans `src/app/layout.tsx:206`.
- [ ] **Step 4: Lancer les tests + `design:check && design:audit`**
  Run: `npx vitest run src/lib/perf/__tests__/perfTierDetection.test.ts && npm run design:check && npm run design:audit`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "perf(gpu): strip opaque and list backdrop-filters and enable iOS WebKit lite tier"`

---

### Task 10: Zéro Layout Thrashing (scroll 60 Hz → `ResizeObserver`, drawers/mapbig en `translate3d`, WebKit CSS & polices)

**Files:**
- Modify: `src/components/compte/overlay/OverlaySheet.tsx:70-95`
- Modify: `src/components/clubs/map/ClubMapHud.tsx:185-210`
- Modify: `src/components/clubs/drawer/ClubDrawerHost.tsx:855-875`
- Modify: `src/components/carnet/v2/CarnetDrawerV2.tsx:495-515`
- Modify: `src/styles/explorer-v2.css:375-390`, `src/features/compas/v6/compas-v6.css:505-530`
- Modify: `src/components/compte/compte-v8.css:35-65,235-255,350-430,985-1000`, `src/styles/carnet-v2.css:8-22`, `src/features/compas/compas.css:80-95`
- Modify: `src/styles/tailwind.css:55-62`, `src/styles/liquid-glass.css:264,434,611,975,1027`, `src/styles/liquid-ios27.css:375-465`
- Modify: `src/features/community/reels/freedom.css:9`, `src/features/kit-studio/ui/route.css:5`, `src/components/clubs/map/club-map.css:1343`
- Modify: `src/app/layout.tsx:5-19,44-82,195-250`
- Modify: `src/components/Header.tsx:184-228`, `src/components/ui/DynamicIslandHost.tsx:48-62`
- Test: `src/components/compte/overlay/__tests__/OverlaySheetScrollPerf.test.tsx`

- [ ] **Step 1: Écrire le test anti-layout-thrashing** dans `src/components/compte/overlay/__tests__/OverlaySheetScrollPerf.test.tsx` :
  - Monter `OverlaySheet`, déclencher 20 événements `scroll` sur un conteneur enfant → vérifier que le nombre de re-renders du composant enfant reste `1` (zéro re-render sur scroll interne).
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/components/compte/overlay/__tests__/OverlaySheetScrollPerf.test.tsx`
  Expected: FAIL (re-renders multiples au scroll).
- [ ] **Step 3: Appliquer les optimisations compositeur & hygiène CSS**
  - `OverlaySheet.tsx` & `ClubMapHud.tsx` : remplacer `window.addEventListener('scroll', measure, true)` par `ResizeObserver` + comparaison des bornes avant `setBounds`.
  - `ClubDrawerHost.tsx` & `CarnetDrawerV2.tsx` : `{ passive: true, capture: true }` + `prevScrolledRef` avant `setAttribute`.
  - Migrer `.xp-sheet` (`explorer-v2.css`) et `.cp6-sheet-main` (`compas-v6.css`) de `transition: height` + `will-change: height` vers hauteur fixe `92dvh` + `transform: translate3d(0, var(--sheet-y), 0)`.
  - Migrer `.phone.mapbig` (`compte-v8.css`, `carnet-v2.css`, `compas.css`) pour ne plus animer `grid-template-rows` sur le canvas MapLibre (superposer la carte profil en `transform: translateY(...)`).
  - Retirer `html { scroll-behavior: smooth }` (`tailwind.css:58`), migrer `100vh` → `100dvh` (avec fallback `100vh`), migrer `.glass` de `overflow: hidden` → `overflow: clip`, nettoyer les `background-blend-mode` morts dans `liquid-ios27.css`, remplacer `transition-all` par `transition-[transform,opacity]` dans `Header.tsx` & `DynamicIslandHost.tsx`.
  - Dans `layout.tsx` : passer `manrope` en `preload: true`, `instrumentSerif` & `ibmPlexMono` en `display: 'optional'`, dédupliquer les variables font entre `<html>` et `<body>`, et sortir `account-glass.css`, `post-system.css` et `social-kit.css` dans leurs layouts/composants dédiés.
- [ ] **Step 4: Lancer les tests + `design:check && design:audit`**
  Run: `npx vitest run src/components/compte/overlay/__tests__/OverlaySheetScrollPerf.test.tsx && npm run design:check && npm run design:audit`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "perf(rendering): eliminate scroll layout thrashing, migrate sheets to translate3d and clean global CSS"`

---

## Vague 4 — P1/P2 Cohérence Motion, Polish `390×844` & Garde-Fous

### Task 11: Source unique Motion (`bank.ts` springs), fin des `mode="wait"` & démontages secs, et sobriété grabber

**Files:**
- Modify: `src/design/bank.ts:326-342` (ajouter `motion.springs: { sheet, tabbar, tactile, gentle }`)
- Modify: `src/design/motion.ts` (aligner `DURATION` sur `bank.ts` et réexporter `SPRINGS`)
- Modify: `src/lib/native/haptics.ts` (mettre en cache `@capacitor/haptics` et `MediaQueryList` au boot)
- Modify: `src/features/community/feed/usePostInteractions.ts:75-104`, `src/contexts/WishlistContext.tsx:59-71` (ajouter `triggerNativeHaptic('selection')`)
- Modify: `src/components/carnet/v2/CarnetDrawerMotion.tsx`, `src/components/clubs/drawer/ClubDrawerMotion.tsx`, `src/features/explorer-v2/redesign/ExplorerSummarySheet.tsx:672`, `src/features/hub/components/HubWeatherTile.tsx:240` (retirer `mode="wait"`, consommer `bank.motion.springs` & `pressScale = 0.97`)
- Create: `src/components/ui/drawer/SheetPresence.tsx` (machine à états CSS `opening → open → closing` réutilisable)
- Modify: `src/components/carnet/v2/CarnetDrawerV2.tsx:529`, `src/components/accessibility/AccessibleDrawer.tsx:171,224`, `src/components/highlights/DrawerFrame.tsx:59,83`, `src/features/explorer-v2/redesign/primitives/ExplorerNestedSubDrawer.tsx:66-102` (brancher `SheetPresence`, supprimer le `×` redondant sur grabber, remplacer `×`/`✕` texte par Lucide `X`)
- Test: `src/design/__tests__/motionConsistency.test.ts`

- [ ] **Step 1: Écrire le test de cohérence Motion** dans `src/design/__tests__/motionConsistency.test.ts` :
  - `motion.ts` `DURATION` correspond exactement à `bank.motion.duration` (`100/200/300/450`).
  - `bank.motion.springs` expose `sheet`, `tabbar`, `tactile`, `gentle`.
  - `<SheetPresence open={false}>` garde l'enfant monté pendant la durée de sortie avant démontage.
- [ ] **Step 2: Vérifier l'échec**
  Run: `npx vitest run src/design/__tests__/motionConsistency.test.ts`
  Expected: FAIL.
- [ ] **Step 3: Implémenter la source unique Motion, `SheetPresence` et le cache haptique**
  - Mettre à jour `bank.ts` → `npm run design:generate`, aligner `motion.ts`, retirer `mode="wait"` dans les 4 composants listés, brancher `SheetPresence` sur les démontages secs prioritaires, retirer le `×` redondant de `ExplorerNestedSubDrawer`, et cacher le module `@capacitor/haptics` dans `haptics.ts`.
- [ ] **Step 4: Lancer les tests + `design:check`**
  Run: `npx vitest run src/design/__tests__/motionConsistency.test.ts && npm run design:check`
  Expected: PASS.
- [ ] **Step 5: Commit**
  `git commit -m "feat(motion): unify springs in bank.ts, remove blocking mode=wait and add SheetPresence exit transitions"`

---

### Task 12: Polish visuel live `390×844` (zéro chevauchement) & garde-fous automatisés `design:audit`

**Files:**
- Modify: `src/components/CookieConsentBanner.tsx` (affichage flottant sans reflow `--cookie-banner-h` + réévaluation sur `pathname`)
- Modify: `src/features/hub/cockpit/HubCockpit.tsx` & `src/features/hub/cockpit/HubCockpitMap.tsx` (bandeau découverte au-dessus de la tabbar, pilule `1 étape` dégagée de `Fond cartographique indisponible`, pied du switcher cohérent avec l'activité active)
- Modify: `src/styles/communaute-v2-shell.css`, `src/styles/explorer-v2.css`, `src/components/messaging/MessagesScreen.tsx` (`padding-bottom >= 80px` sous les pilules flottantes basses + scrim de contraste sur pilules auteur sur photos sombres + carte flip commentaires non coupée)
- Modify: `src/components/clubs/map/club-map.css`, `src/styles/carnet-v2.css` (dégager la poignée du sélecteur carte sur `/clubs/[id]` et de l'attribution Esri/OSM sur `/carnets/[id]`, placer l'astuce Carnet au-dessus du calque bas)
- Modify: `src/app/kit-studio/page.tsx` (supprimer le `<main>` imbriqué dans `<main>`)
- Modify: `scripts/audit/design-bible-audit.mjs` (ou script `design:audit` référencé dans `package.json`) + baseline ratchet JSON pour bloquer tout nouveau `lkdv-dialog-open`/`body.style.overflow` brut, `z-index > 750`, `will-change: height` et `mode="wait"`
- Test: vérification navigateur live `390×844` sur `/hub`, `/communaute`, `/explorer`, `/messagerie`, `/compte`, `/clubs/[id]`, `/carnets/[id]`, `/kit-studio` + `npm run design:check && npm run design:audit`

- [ ] **Step 1: Appliquer les correctifs de mise en page `390×844` et `CookieConsentBanner`**
  - Corriger chaque chevauchement listé en Axe D de la spec (`D1` → `D6`).
- [ ] **Step 2: Ajouter les 4 nouvelles règles de garde-fou dans `design:audit` (avec ratchet baseline)**
  - Vérifier qu'une violation volontaire échoue bien le script, puis rétablir.
- [ ] **Step 3: Vérification globale complète (Tests + Audit Design + Build Prod + Preuve Live `390×844`)**
  - Run: `npm run design:check && npm run design:audit`
  - Run: `npm test` (suites touchées)
  - Run: `FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build && rm -rf .next/cache/webpack`
  - Vérification visuelle live via subagent `browser` (`390×844`) sur les 8 surfaces phares : `0` erreur console, `0` chevauchement, tabbar stable, `Escape`/backdrop fonctionnels, zéro squelette infini.
- [ ] **Step 4: Commit & mise à jour `memory/STATE.md` + `memory/LESSONS.md`**
  `git commit -m "fix(mobile-ux): resolve 390x844 overlaps and add automated fluidity guardrails to design:audit"`
