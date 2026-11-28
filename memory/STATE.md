# STATE.md — État Vivant & Pile de Pivots LKDV
<!-- Budget max : 80 lignes | Mis à jour automatiquement en fin de tâche ou lors d'un pivot -->
_Dernière mise à jour : 2026-11-28_

## Focus Actuel
- **Compas V6 (`/compas`)** refondu de bout en bout (Copilote façon ChatGPT + Dossier Vivant 100 % Bible Design Liquid Glass) : recommandations personnalisées au-dessus de l'invite, drawer Réglages en dur sans `×`, pipeline SSE temps réel `POST /api/compas/generate` (remplace `after()` + polling 5 min), relais IA NVIDIA → OpenRouter `:free` → déterministe, moteur fusionnel usure/entretien/péremption + offres abonnés/clubs (prêt/location/vente avec lien Messagerie), noyau biomécanique **Rust/WASM** (`lkdv-route-core`), réservation & paiement intégrés `POST /api/compas/checkout`, auth stricte obligatoire, et purge anti-dette de `v5/` + `LegacyCompasClient`.
- **Hub 2100 (`/hub`)** validé en live (`390×844` + `1440×900`, 81/81 tests PASS).

## Tâches en Pause (Reprise Rapide après Pivot)
- **Explorer v2** (en pause volontaire) : 6 onglets + Studio Analyse Avancée 6 volets + Handoff universel livrés & vérifiés. Améliorations naturelles futures : ouvrir `*FormV2` / `PostSharePanel` **en drawer sur place** depuis `ExplorerSummarySheet`, et mapper `'rando'` sans `variantId` dans `resolveActivityProfile`.
- **Supabase revue ultérieure** : 5 tables sans appelant `src/` contenant des données (`activity_catalog_metrics`, `user_documents`, `user_addresses`, `segment_condition_buckets`, `club_reports`) + optimisation Draco/WebP des 6 GLB lourds dans `bag-models` (208 Mo).

## Slots Multi-Agents Actifs (`~/LKDV/worktrees/`)
- _(Aucun slot parallèle ouvert — utiliser `~/LKDV/scripts/spawn-agent-slot.sh <nom>` pour en créer un.)_
