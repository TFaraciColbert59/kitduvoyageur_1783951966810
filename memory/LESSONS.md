# LESSONS.md — Mémoire Technique Auto-Apprenante LKDV
<!-- Budget max : 120 lignes | Ne garder que les leçons durables à fort impact ; purger via npm run agent:hygiene -->

## Architecture & Build (Mac 8 Go RAM)
- **[DEV-RAM-01]** **Règle stricte utilisateur (< 1 Go RAM pour le serveur dev)** : TOUJOURS lancer le serveur Next.js local avec `NODE_OPTIONS="--max-old-space-size=768" npx next dev --turbopack -p 3001` (jamais Webpack non plafonné). `onDemandEntries` est réglé sur `maxInactiveAge: 15s`, `pagesBufferLength: 1`.
- **[BUILD-01]** Toujours compiler avec `FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build && rm -rf .next/cache/webpack`. Sans purge du cache webpack, `.next/cache` consomme ~1,2 Go et peut figer le build.
- **[BUILD-02]** Ne jamais lancer deux builds Next.js ou deux `tsc --noEmit` en parallèle sur cette machine (OOM garanti à 2–3 Go).
- **[CF-01]** Cible web unique : **Cloudflare Workers (`vinext`)**. Ne jamais recréer `vercel.json` ni `.vercel/`. Conserver `empty-stub.js` à la racine (requis par `vite.config.ts`).
- **[MOBILE-01]** `CAPACITOR_SERVER_URL` doit toujours être en `https://` (`https://lekitduvoyageur.com` en prod) — sinon `capacitor.config.ts` échoue volontairement pour éviter de livrer le placeholder.

## Design System & CSS (Vérité : `Carnets` + `Clubs`)
- **[UI-01]** **Zéro noir pur** (`#000`, `#101010`, `#121815`) sur toute l'app — uniquement la pure palette verte LKDV (`#FBFAF6` canvas, `#172B24` encre primaire, `#17402C` vert marque, `#226148` action).
- **[UI-02]** Ne **JAMAIS** poser `.xp20-root` dans un sub-drawer portaled (`ExplorerNestedSubDrawer`) : son `position: fixed; inset: 0; overflow: hidden;` effondre la hauteur à 131 px. Utiliser `.xp20-exp-scope` et réinitialiser `scrollTop = 0` sur `.xp20-nested-body` au changement d'onglet.
- **[UI-03]** `scripts/generate-design-bank.mjs` génère BOTH `tailwind.preset.generated.js` ET `.cjs` à chaque `predev`/`prebuild` — ne jamais supprimer l'un sans modifier le générateur, et toujours valider avec `npm run design:check`.
- **[UI-04]** Les masques alpha CSS (`mask-image`) utilisent légitimement `#000` (non rendu) — `npm run design:audit` les ignore tout en bloquant tout `#000` rendu.
- **[UI-05]** Sobriété drawers : pas de croix `×` redondante quand l'encoche (`38×5px`) contrôle déjà les crans/fermeture ; respecter la hiérarchie 5 niveaux des swipes (`data-no-swipe` sur carte, sliders et rails Stories).
- **[UI-06]** `/admin` possède son propre Design System scopé (`.lkdv-admin-root` dans `src/styles/admin-command.css`, police `Urbanist`, `#D0CCFF`/`#F39E9E`/`#242424`/`#FFFFFF`) et exclut `MobileNavWrapper` (`isNoNavRoute`).
- **[UX-01]** `CarnetCommunityCreateBridge` + `CommunitySheetShell` + `CreateSheetContext` permettent de monter `*FormV2` en drawer **sur place** (`dynamic(..., { ssr: false })`) sans rediriger ; `PostSharePanel` (`usePostShareTargets`) partage directement dans Messagerie.

## Base de Données Supabase & Sécurité
- **[DB-01]** Avant tout `DROP TABLE`, toujours croiser `src/`, `pg_proc.prosrc`, `pg_views`/`pg_matviews`, `scripts/` et `SELECT count(*)` en direct. Toujours utiliser `DROP TABLE IF EXISTS ... RESTRICT` (jamais `CASCADE`). *(Preuve terrain : sur 38 candidates, 6 avaient des lignes et `route_points` avait une dépendance → 31 supprimées proprement, 0 régression.)*
- **[DB-02]** Ne jamais supprimer un bucket Storage via SQL direct (`DELETE FROM storage.buckets` bloqué par `storage.protect_delete()`) — passer par l'API `supabase.storage.deleteBucket()`.
- **[RGPD-01]** Toute donnée biométrique/santé (FC, VMA, fatigue, RPE) relève de l'Art. 9 RGPD → partage IA strictement opt-in (`buildAiActivityInsightPayload`).

## Tests & Fixtures Protégées
- **[TEST-01]** 5 fichiers dans `docs/` sont lus par des tests actifs et ne doivent jamais être supprimés : `docs/design-system/maquettes/compte-ios27-v8.html`, `docs/progression/2.0/{economie.md,rules-registry.json}`, `docs/kit-studio/reference/kit-studio.html`, `docs/audit/communaute-v2-2026-11-08/integration/fixtures.mjs`, `docs/coverage/*`.
- **[ROUTE-01]** `/carnets` (hub) redirige en `308` vers `/communaute` ; ne pas ré-ajouter `/carnets` dans `APP_ROUTES` de `src/middleware.ts` sinon les visiteurs non connectés sont interceptés vers `/connexion` avant la redirection `308`.
- **[GEAR-01]** **Source de vérité unique Matériel/Vêtements/Outils/Nécessités** : toujours piocher en priorité dans `LKDV_GEAR_TAXONOMY` (`src/lib/materiel/taxonomy`) pour les IA, Compas, Kits, Boutique, Admin Produits et suivi d'usure — ne jamais recréer de liste de catégories ad-hoc.
- **[MAP-01]** **MapLibre GL JS v5 — 3 règles anti-crash** : (1) ne JAMAIS appeler `map.setProjection()` dans un listener `zoom` synchrone (sinon `getRayDirectionFromPixel: Not implemented.`) — différer sur `zoomend`/`moveend` hors geste ; (2) ne JAMAIS ré-entrer dans `panBy`/`easeTo` depuis `moveend` sans macrotask + annulation du lock précédent ; (3) toujours passer par `applySmoothMapPhysics(map)` (`createMapStyle.ts`) qui garde `_renderFrameCallback`, `_renderTaskQueue.run` (`finally`) et `map.on('error')`, et utiliser le worker `/maplibre/maplibre-gl-worker.mjs`.

- **Mac 8 Go + vidéo** : jamais dev server + capture @3x + panneau navigateur + rendu en même temps (OOM → app tuée) ; un process lourd à la fois, rendu `video.mjs --workers 2`. Proxy Zscaler : Python qui épingle certifi (edge-tts, urllib) → wrapper `with_ca.py` + bundle certifi+zscaler.
- **Films produit** : avant d'écrire la voix, vérifier dans le code ce que le bouton fait vraiment (le « pack carte hors ligne » du Hub n'enregistre que trace + étapes, pas les fonds de carte ; « Eau & abris » renvoie 0 résultat au Lac Blanc) et filmer un voyage rempli, jamais le compte démo vide.
- **Captures avec horloge décalée** : bloquer d'abord TOUTES les écritures (BDD, storage, `/api`), sinon le nettoyage des stories expirées supprime de vraies données ; répondre en local à `/auth/v1/token?grant_type=refresh_token`, sinon la session tombe. Tailwind : `bg-white/92` n'existe pas (pas de 5) → fond absent sans erreur, écrire `bg-white/[0.92]`.

- **Drawers, `z-index` & `OverlayStackManager`** : toujours enregistrer tout overlay via `useOverlayEntry` (`src/lib/ui/overlayStack.ts`) au lieu de muter `body.classList` / `body.style.overflow` ; si un parent rend un sheet enfant simultanément, ne pas dupliquer `useOverlayEntry` sur le parent (React exécute le `useEffect` enfant avant le parent → le parent éclipserait `Escape`). Échelle unique `z-index` 100-step (`bank.ts` : `tabbar: 300`, `sheet: 500`, `modal: 600`, `toast: 650`, `alert: 700`).
- **GPU WebKit & Safari/iOS** : jamais de `backdrop-filter` sur surface opaque `>= 92 %` ni sur cartes scrollables répétées ; `navigator.connection` et `deviceMemory` sont `undefined` sur 100 % des iOS/Safari (utiliser `webkit-light-prefetch` + `hardwareConcurrency`/`prefers-reduced-transparency` pour `data-perf-tier="lite"`) ; animer les drawers via `transform: translate3d` + contre-translation des contrôles bas (jamais `height`/`will-change: height`).
