# STATE.md — État Vivant & Pile de Pivots LKDV
<!-- Budget max : 80 lignes | Mis à jour automatiquement en fin de tâche ou lors d'un pivot -->
_Dernière mise à jour : 2026-11-29_

## Focus Actuel
- **Admin Command V2 Desktop (`/admin`)** refondu de zéro, audité et vérifié en `1440×900` (`8/8` tests Vitest PASS, `0` erreur TS/ESLint/Design Bible) :
  - Reproduction 100 % fidèle du Design System de référence Ron Design (`Urbanist` auto-hébergée OFL, `#D0CCFF`, `#F39E9E`, `#242424`, `#FFFFFF`, Bento Glass + panneau droit `1 Flux live` / `2 Liaisons`) scopée sous `.lkdv-admin-root`.
  - Unification de `/admin`, `/admin/produits` et `/admin/progression` (suppression du monolithe v1 `AdminProductsManager.tsx` de 2 789 L) + masquage du dock consommateur sur `/admin` + lien `Admin` auto dans `Header.tsx` pour `is_admin()`.
  - 100 % vraies données Supabase via `/api/admin/snapshot` & `/api/admin/entities` (`67` produits, `3` kits + `11` items, `104` commandes + confirmation virement `T38`, `514` membres, `40` clubs, `195` pays traduits FR + pagination, `16` guides, `club_reports` + `post_reports` + `20` contributions, `reward_config`, `53` `ops_daily_reports`, journal `admin_audit_logs` auto).
  - Moteur de préremplissage croisé `prefillEngine.ts` (Produit SKU/TVA/marge/SEO, Constructeur de Kit auto depuis catalogue ou Pays, Pays → Guide/Kit en 1 clic, Transporteur → URL suivi). *Prochaine étape naturelle : déclinaison Mobile dédiée Phase 2.*
- **Compas V6 Ultime (`/compas`)** livré, audité et vérifié (**500/500 scénarios mondiaux PASS**, 0 erreur ESLint/Design Bible) :
  - Accueil façon ChatGPT + 4 recommandations personnalisées + Drawer Réglages en dur sans `×` + auth stricte obligatoire.
  - Pipeline SSE temps réel `POST /api/compas/generate` + persistance auto debouncée `PATCH/GET/DELETE /api/compas/plan` + Undo `Ctrl/⌘+Z` + cache offline local.
  - Données 100 % réelles : vrai routage géométrique (`routeAttempt`), vrais hébergements & POIs terrain OSM (`referentialPoisAround`), météo jour par jour (MET Norway), altitude DEM (AWS Terrarium), FX live (Frankfurter), alertes officielles (MeteoAlarm/NWS), aéroports (`OurAirports`), visas (`EntryRequirements`), prises/tension (`plugs.ts`), usure inventaire + offres abonnés & co-membres de clubs, biomécanique **Rust/WASM** (`lkdv-route-core`).
  - Offres réservables live (`POST /api/compas/offers`) + checkout intégré (`POST /api/compas/checkout`), multi-voyages (`TripsSwitcherDrawer`), dictée vocale, carte 100 % interconnectée (`flyTo` + highlight pins), `CapsuleTabs` icônes pures, Timelines (`Jours`, `Budget`, `Résas`), blocs produit 2 colonnes (`Sac`), cartes visuelles pliables (`Sécurité`) et Desktop Split 2 colonnes (`1440×900`).
- **Hub 2100 (`/hub`)** validé en live (`390×844` + `1440×900`, 81/81 tests PASS).

## Tâches en Pause (Reprise Rapide après Pivot)
- **Cerveau Compas (plan)** : plan enrichi dans `docs/superpowers/plans/2026-11-29-cerveau-compas-plan-enrichi.md`. Constat clé : 5 cerveaux déconnectés (V6 `route.ts`, `autofillActions`, `adventure-intelligence` A1–A9/P1–P6, `hiking/intelligence`, `/api/planning`) — V6 n'en utilise aucun. Prochaine étape : lot 1 (TripSpec + contrôles + 30 golden routes), puis unification anti-dette.
- **Explorer v2** (en pause volontaire) : 6 onglets + Studio Analyse Avancée 6 volets + Handoff universel livrés & vérifiés. Améliorations naturelles futures : ouvrir `*FormV2` / `PostSharePanel` **en drawer sur place** depuis `ExplorerSummarySheet`, et mapper `'rando'` sans `variantId` dans `resolveActivityProfile`.
- **Supabase revue ultérieure** : 5 tables sans appelant `src/` contenant des données (`activity_catalog_metrics`, `user_documents`, `user_addresses`, `segment_condition_buckets`, `club_reports`) + optimisation Draco/WebP des 6 GLB lourds dans `bag-models` (208 Mo).

## Slots Multi-Agents Actifs (`~/LKDV/worktrees/`)
- _(Aucun slot parallèle ouvert — utiliser `~/LKDV/scripts/spawn-agent-slot.sh <nom>` pour en créer un.)_
