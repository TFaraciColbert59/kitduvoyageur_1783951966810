# Compas V6 — Réservation Affiliée 100 % In-App (Approche A : Hybride MoR)

**Date :** 2026-11-28  
**Statut :** Approuvé par le fondateur (`go A`, clé API Nuitée Connect fournie ultérieurement)

## 1. Intention & Pourquoi
Permettre aux voyageurs sur `/compas` de réserver les différents éléments de leur voyage (vols, hébergements, location de voiture, activités, matériel) **sans quitter l'application LKDV du début à la fin**, tout en générant des **commissions d'affiliation / marges automatiques** à **0 € de coût fixe**, et **sans déclencher l'obligation d'immatriculation Atout France** (les partenaires restent *Merchant of Record* — MoR).

## 2. Objectifs, Hors-Périmètre & Anti-Objectifs
- **Objectifs :**
  - Corriger les 2 bugs existants dans Compas V6 (`/api/compas/offers` qui lisait `.candidates` au lieu de `.offers` et `/api/compas/checkout` qui court-circuitait `provider.checkoutUrl`).
  - Activer **immédiatement** les fournisseurs déjà configurés dans `.env.local` (**RouteStack** pour vols/voitures/hôtels + **Viator** pour activités) dans une **sheet checkout in-app Liquid Glass** sans quitter `/compas`.
  - Ajouter le connecteur **Nuitée Connect (ex-LiteAPI)** pour les hôtels avec **Payment SDK natif embarqué (`liteAPIPayment.js`)**, marge dynamique (`NUITEE_MARGIN_PCT`), et activation automatique dès qu'une clé `NUITEE_API_KEY` est ajoutée (fail-closed sans clé).
  - Garder le matériel boutique LKDV sur le checkout interne LKDV (`/checkout`).
- **Hors-périmètre v1 :** Migration SQL d'enum Supabase (on réutilise `provider: 'affiliate'` + `metadata.sub_provider = 'nuitee'`), intégration Musement/assurances/Awin (phase 2 dès comptes créés).
- **Anti-objectifs :**
  - Jamais encaisser un vol/hôtel tiers sur le Stripe propre de LKDV (risque Atout France).
  - Jamais persister `secretKey` / tokens sensibles dans `public.bookings.metadata`.
  - Jamais de croix `×` redondante ni de fond noir pur dans la sheet Liquid Glass.

## 3. Approches Étudiées
1. **Approche A (Retenue) — Hybride MoR In-App (Nuitée Connect + RouteStack + Viator)** : 0 € fixe, MoR porté par les partenaires, paiement natif dans le drawer dès que Nuitée est branché, et RouteStack + Viator actifs dès aujourd'hui dans une sheet in-app.
2. **Approche B — RouteStack + Viator seuls** : rapide mais dépendant d'un seul agrégateur transport/hôtel et sans formulaire de paiement natif ni marge hôtel dynamique.
3. **Approche C — WebViews d'affiliation classiques** : expérience fragmentée et cookies fragiles sur mobile.

## 4. Contraintes Techniques
- **Zéro migration BDD** : `bookings.provider` reste dans `['routestack', 'viator', 'affiliate']` et `bookings.checkout_mode` dans `['deeplink', 'acp']`.
- **Fail-closed strict** : si `NUITEE_API_KEY` est absente, le routeur bascule silencieusement sur `RouteStack` pour `hotel` sans erreur.
- **Bible Design LKDV** : 100 % Mode Clair Liquid Glass (`--cp6-g2`, `#FBFAF6`, `#17402C`, `#226148`), poignée centrale d'encoche, zéro `#000`.
- **Sécurité** : auth obligatoire (`supabase.auth.getUser()`), allowlist HTTPS stricte sur les URLs embarquées, nettoyage des métadonnées (`sanitizeBookingMetadata`).
