# Audit design system LKDV (commit 6ccf88a) - lecture seule

Racine : /home/user/kitduvoyageur_1783951966810. Tableau des composants : components.json (105 entrees : 84 reuse / 12 replace / 9 deprecate).

## 0. Cartographie des sources
- Docs : `docs/06-design-system/` = 5 volets (DESIGN_SYSTEM 112 l, DRAWERS_AND_NAVIGATION 79, CANONICAL_BLOCKS 85, GESTURES_MOTION_ICONS 92, SYSTEM_CHROME_AND_RESPONSIVE 53). `DESIGN_SYSTEM.md` racine (18 l) est un AUTRE document (composants canoniques) et DIFFERE du fichier docs/ homonyme.
- Source de verite des jetons : `src/design/bank.ts` (404 l, objet TS type `DesignBank`, PAS du DTCG). Generateur `scripts/generate-design-bank.mjs` (604 l).
- Autres couches : `src/styles/tokens.css` (CSS brut, ~830 l, importe `tokens.generated.css` en 1re ligne), `src/design/tokens.ts` (356 l, miroir `var(--...)`, zero hex), `src/design/motion.ts` (55 l), `src/design/breakpoints.ts` (151 l), facade `src/design/index.ts` (16 l), `src/design/layouts/` (6 layouts), `src/lib/ui/zIndex.ts`, `src/lib/ui/overlayStack.ts`.
- Constat : la facade `@/design` n'est importee que par 2 fichiers de src ; presque tout le code importe `@/components/ui` directement.

## 1. Tokens reels (bank.ts)
### Format, regeneration, verification
- Objet TS `bank: DesignBank` (bank.ts:193-391), export par groupe (:395-404). Cibles generees par `generate-design-bank.mjs:548-554` : `src/styles/tokens.generated.css`, `src/design/tokens.generated.ts`, `tailwind.preset.generated.js` + `.cjs` (racine), `ios/App/App/DesignTokens.generated.swift`, `android/.../design_tokens.generated.xml`, `android/.../LKDVTheme.generated.kt`.
- Regeneration : `npm run design:generate` ; auto dans `predev`, `prebuild`, `mobile:sync` (package.json:10,44,27). Verification : `npm run design:check` = `--check` compare octet a octet chaque cible (generate-design-bank.mjs:562-600), exit 1 si desync. `tokens.generated.css` est importe dans `src/app/layout.tsx:5` ET `tokens.css:1`.
- Ecart de type : `MotionTokens` (bank.ts:158-174) ne declare pas `springs`, alors que l'objet en contient (bank.ts:345-350) ; `bank: DesignBank` devrait donc echouer a la verification de propriete excedentaire, ou le type est contourne - a verifier par `tsc`. `GlassTokens` declare `g1/g2/g3/gc` optionnels (:72-75) mais l'objet n'expose que `clear/regular/prominent/capsule` (:237-259).

### Surfaces (bank.ts:194-207)
canvas `#FBFAF6` | sauge `#F5F7F3` | canvasFallback `#F5F7F3` | canvasVoile `rgba(242,246,243,0.78)` | surfaceElevated `#FFFFFF` | surfaceGrouped `#F0F5EE` | surfaceMuted `#EDF1EA` | border `rgba(23,43,36,0.12)` | borderSubtle `...0.06` | borderStrong `...0.24` | fieldBg `rgba(255,255,255,0.70)` | fieldBorder `rgba(23,43,36,0.15)`.
### Encres (bank.ts:208-217)
labelPrimary `#172B24` | labelSecondary `#56665D` | labelTertiary `#46584D` | labelQuaternary `#8C9790` | onBrand/onAction/onMedia `#FFFFFF` | scrim `rgba(16,28,23,0.42)`.
### Marque et statuts (bank.ts:218-236)
primary `#17402C` (hover `#205238`, soft `#365233`) | action `#226148` (hover `#1B4F3A`) | secondary `#5B7F55` (hover `#4A6B44`) | primarySubtle `#D3EBD9` | secondarySubtle `#D8E5D5` | onSecondarySubtle `#17402C` | onAction `#FFFFFF`.
Statuts (fg/bg/border) : success `#3D6038/#EAF3E9/#B4D4B0` ; warning `#8F671E/#FBF1DC/#E8CF96` ; danger `#85261E/#F5DDD9/#DFA8A1` ; info `#2C4C5E/#DDE7EE/#A3BDCC`.
### Verre (bank.ts:237-266) - 4 niveaux + finitions
| Niveau (cle bank) | bg | blur | saturation |
|---|---|---|---|
| g1 `clear` (:238) | rgba(255,255,255,0.65) | 12px | 180% |
| g2 `regular` (:243) | rgba(255,255,255,0.85) | 24px | 180% |
| g3 `prominent` (:248) | rgba(235,242,236,0.88) (reducedBg `#EBF2EC`, text `#172B24`) | 36px | 190% |
| gc `capsule` (:255) | rgba(255,255,255,0.72) | 20px | 180% |
Bordure/finition (:260-265) : rimColor `rgba(23,43,36,0.14)` ; rimShadow `0 0 0 0.5px rgba(23,43,36,0.14)` ; rimInner `inset 0 0 0 0.5px rgba(255,255,255,0.65)` ; highlight `inset 0 1px 0 rgba(255,255,255,0.75)` ; shadow `0 10px 32px rgba(23,64,44,0.12)` ; shadowElevated `0 16px 48px rgba(23,64,44,0.16)`.
Fantomes (:353-390) utiles : `--glass-bg-subtle rgba(240,245,238,0.70)`, `--glass-bg-prominent rgba(235,242,236,0.95)`, `--glass-bg-base rgba(255,255,255,0.72)`, `--white-glass rgba(255,255,255,0.78)`, `--glass-specular inset 0 1px 0 rgba(255,255,255,0.85), 0 2px 8px rgba(23,64,44,0.06)`, `--lkv-warn #D97706`, `--lkv-like #E11D48` (hors palette statuts), `--forest-500 #3D6038`.
### Typographie (bank.ts:267-288)
Echelle Dynamic Type (size/lineHeight/weight/tracking px) : largeTitle 34/41/700/0.37 ; title1 28/34/700/0.36 ; title2 22/28/700/0.35 ; title3 20/25/600/0.38 ; headline 17/22/600/-0.41 ; body 17/22/400/-0.41 ; callout 16/21/400/-0.32 ; subheadline 15/20/400/-0.24 ; footnote 13/18/400/-0.08 ; caption1 12/16/400/0 ; caption2 11/13/400/0.07.
Familles : sans `-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', system-ui, sans-serif` ; display `-apple-system, ..., 'SF Pro Display'` ; brand `'Manrope', -apple-system, sans-serif` ; serif `var(--font-serif,'Instrument Serif',Georgia,serif)` ; mono `'IBM Plex Mono', SFMono-Regular, Menlo, Monaco, Consolas, monospace`. Graisses autorisees : 400/500/600/700 (type `weight`, :87).
### Spacing (bank.ts:312-329)
0,1=4,2=8,3=12,4=16,5=20,6=24,8=32,10=40,12=48,16=64 ; touchMinApple 44 ; touchMinAndroid 48 ; navHeight 60 ; tabBarHeight 64 ; bottomClearance 88. Ghost `--space-7: 28px` (:385). Glove mode 60 px (docs DESIGN_SYSTEM:103).
### Rayons (bank.ts:289-299)
xs 12 | sm 16 | md 20 | lg 24 | card 28 | hero 38 | sheet 44 | pill 9999 | concentricFloor 20. Loi concentrique : interne = externe - padding, plancher 20 (docs DESIGN_SYSTEM:102).
### Ombres : uniquement `glass.shadow/shadowElevated` + rims/highlight ci-dessus (pas de famille `shadow` separee dans bank).
### Z-index (bank.ts:300-311) - echelle 100-step
base 1 | sticky 100 | subbar 200 | tabbar 300 | hud 400 | sheet 500 | modal 600 | toast 650 | alert 700 | emergency 750. `src/lib/ui/zIndex.ts:30-38` re-exporte et ajoute `debug: 800`. tokens.css:287-292 puis 379-384 ajoute `--z-popover 550`, `--z-tooltip 680`, `--z-dropdown 10`, `--z-fab 30`, `--z-command 600`.
### Motion (bank.ts:330-352) - voir section 5.

### Incoherences constatees entre sources
- Docs DESIGN_SYSTEM.md:104 liste z-index jusqu'a alert 700 (pas toast 650/emergency 750).
- Docs SYSTEM_CHROME:28 place toasts/DynamicIsland a z-index 700 ; code reel : `ToastHost` `var(--z-toast,650)` (ui/ToastHost.tsx:28), `.lkdv-island-host` `var(--cv2-z-island,70)` (ui/drawer/DynamicIsland.tsx:118).
- Durees : bank 100/200/300/450 ms (:331-336) vs tokens.css `--dur-xfast 120, --dur-fast 180, --dur-med 280, --dur-slow 420` (tokens.css:260-263) et `--dur-instant 80ms` (:515). Les deux cohabitent (le CSS gagne selon l'ordre de cascade).
- Rayons : tokens.css:200-208 (`--lkv-radius-sheet 36px`, md 18, sm 14) vs bank/tokens.css:808-815 (sheet 44, hero 38) - redefinis plus bas.
- Tab bar : `--tabbar-h: 72px` (tokens.css:830) vs bank `tabBarHeight 64` / `--lkv-native-bar-height 64px` (bank.ts:359) vs CSS reel 60 px (floating-liquid-tabbar.css:131) vs `--bottom-nav-height: 76px` (floating-liquid-tabbar.css:9).
- OverlaySheet utilise z 560/580 en dur (compte/overlay/OverlaySheet.tsx:143), hors echelle ; baseline audit : 22 fichiers avec z>750.
- Icones : docs imposent Lucide strokeWidth 1.9/2.2 (GESTURES:71) ; `Icon` defaut 1.75 (solid 2.5) (ui/Icon/Icon.tsx:275).
- Doc CapsuleTabs 56 px (DRAWERS:48) vs composant `SegmentedControl` 48 px / sm 30 px (ui/SegmentedControl.tsx:33) ; le 56 px vient d'un override CSS `!important` (styles/drawer-selectors-tabbar.css:151-160, boutons 48 px).
- Doc : detent `half` ; code Explorer : `'peek' | 'mid' | 'full'` (explorer-v2/redesign/mapContext.ts:21).

## 2. Regles du design-audit (`scripts/agent/design-audit.mjs`, `npm run design:audit`, package.json:80)
Verifie, ~300 ms, sur src/ (ts,tsx,js,jsx,css ; hors __tests__, *.test/spec). Baseline ratchet `scripts/agent/design-audit-baseline.json` (compteurs ne peuvent que baisser ; `--write-baseline` pour reecrire) : rawBodyLock 8 fichiers, highZIndex 22, layoutWillChange 0, animatePresenceWait 5.
1. INTERDIT noir pur `#000`, `#000000`, `#101010`, `#121815` (regex :26) uniquement dans 4 feuilles V2 : `styles/carnet-v2.css`, `carnet-v2-lenses.css`, `components/clubs/drawer/club-drawers-v2.css`, `styles/communaute-v2.css` (:19-24) ; commentaires et declarations `mask-image` exemptes (:71-79). Zero tolerance.
2. INTERDIT `xp20-root` dans `features/explorer-v2/redesign/summary/SummaryExpertAnalysisSubDrawer.tsx` (un seul fichier controle, :84-95) ; utiliser `.xp20-exp-scope`.
3. INTERDIT `body.classList.add/remove/toggle('lkdv-dialog-open')` et `document.body.style.overflow =` hors `src/lib/ui/overlayStack.ts` (:27-28,35,119) ; passer par `useOverlayEntry`/`pushOverlay` (ratchet baseline).
4. INTERDIT z-index code en dur > 750 (`z-index:`, `zIndex:`, `z-[`) (:29,124-128) (ratchet baseline).
5. INTERDIT `will-change: height|width` (CSS ou JS `willChange`) (:30-31) - zero tolerance (pas de baseline).
6. INTERDIT `<AnimatePresence mode="wait">` y compris multiligne (:32-33) ; utiliser `popLayout` ou crossfade (ratchet baseline).
Non couvert par l'audit mais exige par la doc (tests vitest `tests/design/unification.spec.ts`, `motion-unique.spec.ts`, `tokens-sync.spec.ts`) : zero hex/rgb/font/cubic-bezier en dur dans les feuilles V2 ; reduce-motion scope `[data-reduce-motion='true']` (jamais `*`) ; zero fond plein fonce hors drawer ; pas de `x` redondant sur les drawers.
Regles obligatoires de la doc : voir sections 4-7.

## 3. Composants (resume ; detail dans components.json)
Familles : sheet/drawer 23, feedback 15, media 13, form 11, navigation 11, social 9, commerce 8, card 7, layout 4, identity 4.
Primitives `src/components/ui/` (barrel `ui/index.ts`, exporte Modal, Tabs, Button, IconButton, Card, ListItem, ConfirmDialog, PromptDialog, LoadingState, SearchField, FloatingPageControls, Switch, Sheet, Badge, EmptyState/ErrorState, Chip, Skeleton*, Spinner, Divider, Section, Page*, PriceTag, StepIndicator, InsetGroupedList, SubTabBar, CapsuleTabs/SubCapsuleTabs, CountryFlag...). Usages reels (fichiers importeurs) : Icon 246, Card 174, Button 173, Badge 104, IconButton 63, EmptyState 68, Sheet 38, Chip 32, AppIcon 32, ActionPill 24, Modal 15, CapsuleTabs 14.
Canoniques cites par la doc :
- Pilule utilisateur : `features/community/feed/PostAuthorPill.tsx` (PostAuthorPill, IdentityPill, PostContextPill) - 2 importeurs seulement -> clones locaux probables.
- Stories : `communaute/CommunityStoriesBar.tsx` (1031 l), `StoriesViewer.tsx` (981 l, 12 importeurs).
- Produits : `ui/ProductGlassCard.tsx` (19 l, props name/imageUrl/price/sponsored/href, 1 usage), `clubs/drawer/ClubGearProductCard.tsx` (181 l, 3 usages).
- Creation : `features/community/v2/create/CreateSheetV2.tsx` (754 l, framer-motion + supabase) ; doc cite aussi `CommunityFormDrawer` (135 l).
- Barre : `mobile-nav/FloatingLiquidTabBar.tsx` (404 l).
- Overlays : `lib/ui/overlayStack.ts` (`OverlayStackManager`, singleton `overlayStack`, hook `hooks/useOverlayEntry.ts`) ; `ui/drawer/SheetPresence.tsx` ; `compte/overlay/OverlaySheet.tsx`.
- Gestes : `hooks/gestures/shouldBlockHorizontalSwipe.ts`, `hooks/useKeyboardInset.ts`.
Dependances lourdes : framer-motion ^12.43 (CreateSheetV2, ExplorerGlassDrawer, FreedomComments/Share, ImageViewer) ; @radix-ui/react-dialog (Sheet, Modal) ; maplibre-gl ^6.4 / three 0.186 (hors perimetre composants UI) ; next/image ; @capacitor (NavigationBar, useKeyboardInset) ; react-dom portals (OverlaySheet, CommunitySheetShell, CloseDraftConfirm, StepPager).

## 4. Doublons et recommandations
1. Sheets/drawers (au moins 7 implementations de coque) :
   `ui/Sheet.tsx` (Radix, 38 importeurs, detents 18/55/90 dvh, bouton X visible), `compte/overlay/OverlaySheet.tsx` (18, z 560/580), `features/community/v2/shared/CommunitySheetShell.tsx` (11, detents card/large, drag-close 0.3/0.55, z via bank), `ui/drawer/DrawerShell.tsx` (17) + `compte/drawer/SlotShell.tsx` (24), `accessibility/AccessibleDrawer.tsx` (4), `features/kit-studio/ui/SheetHost.tsx`, `ExplorerGlassDrawer` (seul a 3 crans). README `src/design/README.md:27-28` annonce la convergence vers `GlassModal` unique et la suppression de `Sheet`/`PremiumBottomSheet` : ni `GlassModal` ni `PremiumBottomSheet` n'existent (grep nul).
   Reco : une coque unique `Sheet` basee sur `CommunitySheetShell` (detents + drag + `useSheetPresence` + `overlayStack`), SlotShell/DrawerShell comme contenu (topnav+lenses), supprimer AccessibleDrawer et OverlaySheet apres migration ; Modal Radix reste pour les dialogues centres.
2. Selecteurs d'onglets : `SegmentedControl` (moteur), `CapsuleTabs/SubCapsuleTabs` (wrappers), `Tabs`, `SubTabBar` (0 importeur), `ClubVerticalTabs`, `groupes/TabsGroupe`, `CommunityTabSelector`, `materiel/.../CategoryTabs`, `LoanTabs`. Reco : tout sur CapsuleTabs ; deprecate SubTabBar, replace Tabs.
3. Cartes produit : `ProductGlassCard` (boutique), `ClubGearProductCard` (coffre), `messaging/ProductCard`, `materiel/cards/GearCard{Dispo,Forget,Inventaire,Kits,Depart,Alertes,Suivi}`, `KitProductSheetV2`. Reco : `ClubGearProductCard` comme base (variantes compact/rail/grille + slot action), absorber ProductGlassCard et ProductCard ; GearCard* a evaluer.
4. KitCard x3 : `compte/drawer/cards/KitCard.tsx` (1057 l, canonique), `messaging/components/KitCard.tsx` (0 importeur applicatif), `compas/components/CompasCards.tsx`.
5. Feedback : `ToastHost` + `DynamicIslandHost` (ui/) + `DynamicIsland` (ui/drawer/) = 3 canaux ; z 650 / 70 / doc 700. Reco : un bus unique.
6. Images : `AppImage` (15) vs `SmartImage` (1) ; icones : `Icon` (246) vs `AppIcon` adapter legacy (32) vs `LkvIcon` (9) vs imports directs `lucide-react` (424 fichiers).
7. Code mort / v1 a supprimer (regle Anti-Dette) : `features/community/card/` (create, explore, shell, sections ; aucun importeur externe) dont `WearBar.tsx` (copie identique de `features/community/create/kit/WearBar.tsx`, cmp OK) et `explore/CarnetTile.tsx` ; `features/community/sections/CarnetTile.tsx` (remplace par `v2/explore/tiles/CarnetTileV2.tsx`) ; `mobile-nav/MobileDrawer.tsx` (0 importeur) ; `glass/LiquidGlass.tsx` (579 l, 0 importeur) ; `ui/ImageViewer`, `ui/SubTabBar`, `ui/StepIndicator`, `ui/PriceTag`, `ui/InsetGroupedList` (0 importeur applicatif, seulement le barrel).
8. Confirmation de brouillon : `CloseDraftConfirm` (portal propre) vs `ConfirmDialog`.

## 5. Grammaire de mouvement
### Tokens (bank.ts:330-352 ; motion.ts)
- Durees : instant 100 ms, fast 200 ms, med 300 ms, slow 450 ms ; `DURATION` (motion.ts:33-39) = {instant, fast, med, base=med, slow} lu depuis bank. Attention tokens.css redefinit 120/180/280/420 (cf. section 1).
- Easings (bank:337-344, valeurs CSS dans tokens.css:266-283) : `--ease-glass cubic-bezier(0.22,1,0.36,1)` ; `--ease-spring (0.34,1.56,0.64,1)` ; `--ease-smooth` et `--ease-out (0.16,1,0.3,1)` ; `--ease-emphasis (0.2,0.8,0.2,1)` ; `--motion-ease-standard (0.32,0.72,0,1)` ; `--motion-ease-decelerate (0.16,1,0.3,1)` ; `--motion-ease-accelerate (0.55,0,1,0.45)`. `EASE_CSS` (motion.ts:15-26) : sheet=motion-ease-standard, out=ease-glass, spring=ease-spring, standard=lkv-ease, in=motion-ease-accelerate.
- Springs Framer (bank:345-350) : sheet {stiffness 380, damping 34, mass 0.85} ; tabbar {460, 34, 0.8} ; tactile {420, 28, 0.75} ; gentle {280, 30, 0.9} (type 'spring'). Export `SPRINGS` motion.ts:42.
- pressScale 0.97 (`PRESS_SCALE`), `SHEET_EXIT_MS = DURATION.base` (300) (motion.ts:48) ; `DEFAULT_SHEET_EXIT_MS = 220` dans SheetPresence.tsx:7 (autre valeur !). `prefersReducedMotion()` motion.ts:51.
### Table doc (GESTURES_MOTION_ICONS.md:56-65)
Appui 100 ms ease-emphasis scale .97 + Haptics.impact light | pastille glissante 300 ms ease-spring + selectionChanged | cran/ouverture drawer 300-450 ms ease-glass/spring + impact medium au cran | masquage tabbar 250-350 ms motion-ease-standard (opacity 0, translateY(120%), reel : opacity .25s / transform .35s, carnet-v2.css:69-77) | `.mapbig` 450 ms | succes 200 ms ease-spring + notification success.
### Gestes
- Hierarchie (GESTURES:21-39) : 1 carte MapLibre/sliders/crop/carrousel photo > 2 rails natifs (stories, produits) > 3 swipe post (commentaires/partage) > 4 LensPager drawer > 5 swipe pages principales. Verrou d'axe a 10 px. Drawer ouvert bloque la priorite 5. Souris : swipes de pages desactives.
- `shouldBlockHorizontalSwipe(target, dx, {respectDialogOpen, boundary})` (hooks/gestures/shouldBlockHorizontalSwipe.ts) ; selecteur `[data-no-swipe], [data-hscroll], input[type="range"], [role="slider"], .maplibregl-canvas` ; remonte le DOM et bloque si un ancetre `overflow-x:auto|scroll` a encore du scroll dans le sens ; `respectDialogOpen` bloque si `body.lkdv-dialog-open`.
- Seuils (hooks/gestures/gestureMath.ts) : swipe 48 px, ratio d'axe 1.2, double tap 300 ms, long press 450 ms, tolerance 8 px, dismiss 80 px / 500 px/s. LensPager : seuil 48, snap 450 ms, `--ease-glass`. Sheet communautaire : fermeture si drag > 30 % de hauteur ou vitesse > 0.55 (CommunitySheetShell.tsx:28-30). Explorer : bascule detent selon dy 220/240 + vitesse (ExplorerGlassDrawer.tsx:94-99).
- Haptique via Capacitor (doc) ; `DynamicIsland` repos auto 3800 ms (ui/drawer/DynamicIsland.tsx:50) vs doc 2,5-4 s.

## 6. Safe areas, tab bar, drawers, clavier
### Safe areas
- Tokens : `--safe-top/right/bottom/left = env(safe-area-inset-*, 0px)` (tokens.css:387-390) ; `--page-top-inset = safe-top + space-2` (:401) ; `--shell-top-padding calc(env(safe-area-inset-top,0px)+12px)` (bank.ts:369) ; `--nav-height 60px`, `--nav-offset = nav-height + safe-bottom` (tokens.css:395-397) ; `--header-height 44px`, `--header-height-large 96px` (:399-400).
- Doc : haut `calc(max(env(safe-area-inset-top,0px),10px)+8px)`, bas `calc(env(safe-area-inset-bottom,0px)+12px)` (SYSTEM_CHROME:44-46). Cible mobile de reference 390x844 / 402x874 (doc) ; largeurs de test 375, 393, 768, 1024, 1440 (design/breakpoints.ts:74-113) ; `--bp-sm 640, md 768, lg 1024, xl 1280, 2xl 1536` (tokens.css:424-428).
### Tab bar flottante (`.lkdv-floating-tabbar`, src/styles/floating-liquid-tabbar.css)
- Mobile < 768 px (:115) : `position: fixed; left:0; right:0; bottom: calc(env(safe-area-inset-bottom,0px) + 6px)` ; z `var(--z-nav,1250)` mais `--z-nav = 300` (tokens.css:804) ; surface `width min(440px, 100vw-24px)`, `height 60px`, padding 4, rayon 999, `blur(28px) saturate(180%)`, bg `rgba(255,255,255,0.72)` (:131-150). Replie (/messagerie) : orbe 48x48, `bottom safe+10px`, padding 0 12px (:130-133).
- Tablette/desktop >= 768 px (:12-62) : `bottom: 16px`, surface 392 x 58 px, bg `rgba(255,255,255,0.78)`.
- 5 onglets egaux (lens `width: calc(100%/5)`) : hub `/hub` (icone `home`), communaute `/communaute` (`users`), explorer `/explorer` (`compass`), messages `/messagerie` (`send`), compte `/compte` (`user-circle`) ; icones 24 px (FloatingLiquidTabBar.tsx:19-28 ; destinationRegistry.ts:46-90). Pastille active `rgba(23,64,44,0.11)`, transform .28 s ease-glass.
- Masquage : `body.lkdv-dialog-open .lkdv-floating-tabbar {opacity:0; pointer-events:none; transform: translateY(120%)}` (carnet-v2.css:69-77 ; aussi lkdv-drawer-v2.css:55) ; la classe est posee uniquement par `overlayStack` (overlayStack.ts:~118-122, option `hidesTabbar`).
- Docs : 64 px, `bottomClearance 88px` (SYSTEM_CHROME:25) ; `--content-pb = tabbar-h(72)+safe-bottom+28` (tokens.css:832) -> 3 valeurs de reserve coexistent (60/64/72/76).
### Drawers
- Grabber 38x5 px `rgba(23,43,36,0.22)` (doc DRAWERS:14 ; CSS `.lkdv-mgrab span` width 38, club-drawers-v2.css:67-85). Pas de croix redondante (GESTURES:45) - or `ui/Sheet.tsx:185` affiche un bouton Fermer.
- Haut : `.lkdv-slot-topnav` / `.lkdv-slot-selector.lkdv-capsule` 56 px, padding 4, boutons 48 px (drawer-selectors-tabbar.css:151-171). Bas droite : lenses `.lkdv-lens-tabs` icones 44 px/slot + tri `right:10px; bottom:10px; z-index:15` ; contenu `padding-bottom >= 68px` (DRAWERS:54-57).
- Verre drawer V2 : `linear-gradient(180deg, rgba(255,255,255,.98), rgba(251,250,246,.96))`, `blur(36px) saturate(1.1)`, ombre `0 18px 48px rgba(16,32,25,.16)` (DRAWERS:28-30).
- Detents doc : Explorer 3 crans peek ~18-22 % / half(=`mid`) ~48-52 % / full 88-92 dvh ; carte clippee `min(430px,100vw)` radius 24 ; sous-drawer portal 92 dvh (`.xp20-exp-scope`) ; sheets creation 75 -> 92 dvh. Code `ui/Sheet.tsx:35-42` : collapsed 18 dvh, medium/half 55 dvh, large/expanded 90 dvh. `CommunitySheetShell` : `card` -> `large`. Desktop : panneau lateral g3 380-430 px marge 16 radius 24 ; Explorer panneau gauche 400 px ; sous-drawer max-width 720 / max-height 88 dvh radius 28 (SYSTEM_CHROME:13-15).
- Modes terrain : outdoor `--ga .9; --gb 30px; --label2 #2F3F37; 15px` ; gants cibles 60 px ; night-red (DRAWERS:74-78 ; carnet-v2.css:60-65).
- Pile d'overlays : `OverlayStackManager` LIFO (lib/ui/overlayStack.ts) : `push({id, locksScroll, hidesTabbar, onDismiss})`, Escape en capture sur le sommet, `dismissTop()` pour Back Android, `subscribe/getSnapshot` ({count, hidesTabbar, locksScroll, topId}), verrou scroll via body.overflow, bascule `lkdv-dialog-open`. Hook `useOverlayEntry` (hooks/useOverlayEntry.ts:17) ; 30 fichiers .tsx y font reference.
- `useSheetPresence(open,{exitMs=220,onExited})` -> `{mounted, state: opening|open|closing}` (reduced-motion = demontage immediat).
### Clavier
- `useKeyboardInset({cssVar='--kb-inset', enabled})` (hooks/useKeyboardInset.ts) retourne px ; ecoute Capacitor Keyboard `keyboardWillShow/Hide` (natif) + fallback VisualViewport (`innerHeight - vv.height - vv.offsetTop`, ouverture si >= 60 px, fermeture <= 10 px, via rAF) ; pose/retire `--kb-inset` sur `<html>`. Ghosts bank : `--kb-inset: env(keyboard-inset-height, 0px)` et `--lkdv-cd-kb` (bank.ts:368,386). Footers sticky : `bottom: var(--kb-inset, env(keyboard-inset-height,0px))` (SYSTEM_CHROME:43).

## 7. Icones
- Librairie : lucide-react ^1.7.0 (package.json:118). Doc : Lucide, strokeWidth 1.9 (2.2 actif), un concept = une icone (tableau 18 lignes GESTURES:69-92 : Compass, Layers/Map, LocateFixed, Play, Pencil/Route, Mountain/TrendingUp, Leaf, ShieldAlert, Users, BookOpen, Backpack, SlidersHorizontal/ArrowUpDown, MessageCircle, Share2/Send, Heart/Bookmark, Activity, Settings, Trash2).
- Import reel : deux voies. (a) primitive `ui/Icon/Icon.tsx` (`<Icon name="x" size variant source strokeWidth/>`, 246 importeurs) qui resout des noms (kebab semantiques, Heroicons, Instagram, masques PNG/SVG Phosphor) vers `ui/Icon/lucide.generated.ts` (~399 l, imports nommes generes par `scripts/icons/build-lucide-map.mjs` pour eviter ~204 Ko gzip d'un `import *`), `heroicons.generated.ts`, `instagram.generated.ts`, `registry.generated.ts` ; script prebuild package.json:44 ; `ui/Icon.tsx` re-exporte. (b) imports directs `from 'lucide-react'` : 424 fichiers de src - contourne le registre.
- Legacy : `AppIcon` (adapter source="pack", 32 importeurs), `LkvIcon` (glyphes marque, 9).
- Defaut stroke : 1.75 (solid 2.5) vs doc 1.9/2.2.

## 8. Synthese des risques / actions
1. Aligner docs et code (durees, rayons, tab bar 60/64/72/76, capsule 56 vs 48, detent mid/half, z toast/island).
2. Unifier la coque Sheet (section 4.1) et brancher OverlaySheet/Sheet/AccessibleDrawer sur `overlayStack` ; supprimer les z 560/580.
3. Purger le code mort liste en 4.7 (regle Anti-Dette) avant toute refonte.
4. Faire passer les imports d'icones par `Icon` ou imposer un lint ; fixer le defaut stroke.
5. Etendre design-audit : les regles 1-2 ne couvrent que 4 CSS et 1 TSX ; aucune regle sur hex/rgb/cubic-bezier en dur, ni sur la croix redondante.
