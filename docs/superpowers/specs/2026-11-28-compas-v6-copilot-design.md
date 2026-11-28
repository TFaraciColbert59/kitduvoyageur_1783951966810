# Compas V6 — Copilote de Voyage Fusionnel & Dossier Vivant

> **Date** : 2026-11-28
> **Statut** : Validé par le fondateur
> **Route** : `/compas` (remplace Compas V5 & Legacy V4, purge anti-dette incluse)

---

## 1. Intention & Pourquoi

`/compas` doit devenir le **préparateur de voyage ultime de LKDV** : on dit naturellement ce qu'on veut dans une invite façon ChatGPT, et dès le premier message **tout se crée automatiquement sans rien oublier**, en fusionnant silencieusement **toutes les données disponibles sur l'utilisateur** (profil, localisation, historique sportif & carnets, clubs, inventaire matériel + usure/entretien/péremption, matériel à prêter/louer/vendre de ses abonnés et clubs, boutique, météo, formalités, transports, hébergements, budget, sécurité).

Il s'adresse **autant au grand public** (week-end détente, city-trip, road-trip famille) **qu'aux aventuriers engagés** (trek itinérant, bivouac haute montagne, alpinisme, cyclotourisme), en adaptant automatiquement le ton, le rythme, les étapes et la liste matériel au profil réel de l'utilisateur.

---

## 2. Objectifs, Non-Objectifs & Anti-Objectifs

### Objectifs (Must-Have)
1. **Accueil Copilote façon ChatGPT** :
   - Au-dessus de l'invite : **3 à 4 recommandations personnalisées** (cartes visuelles Liquid Glass) générées à partir des données réelles de l'utilisateur (saison, localisation, activités préférées, sorties/carnets passés, clubs, matériel possédé). Cliquer sur une carte pré-remplit ou lance directement la préparation.
   - Au centre/bas : **invite de message naturelle** ("Dis-moi où tu veux partir, combien de temps, avec qui, ou juste ton envie du moment…") + **bouton Réglages (`SlidersHorizontal`)** ouvrant un **drawer de réglages en dur** (dates, lieu de départ, destination, durée, nombre de personnes, activité, rythme, type de nuits, budget max, niveau, sans voiture, envies/à éviter).
2. **Génération automatique dès le 1er message, ZÉRO blocage** :
   - Même si la phrase est vague (*"3 jours au soleil pas trop loin"*, *"bivouac dans les Pyrénées"*), le système **ne refuse jamais de démarrer**.
   - Tout paramètre manquant est **déduit intelligemment** à partir du profil utilisateur (ville de départ, prochaine fenêtre météo/week-end, durée par défaut selon distance, rythme selon profil sportif/touriste, budget calibré sur le coût réel du pays).
   - Chaque déduction est **affichée explicitement** dans un bandeau/carte *"Déduit pour toi"* (modifiable en 1 tap ou via le drawer Réglages / un message suivant).
3. **Pipeline de Données Fusionnel ("même l'invisible")** :
   - **Inventaire & Usure** : scan de `product_ownership` (`condition`, `maintenance_due_at`, `expiry_date`, `is_lent`, `status`) pour détecter ce que l'utilisateur a déjà, ce qui est **usé / à entretenir / périmé / déjà prêté**.
   - **Maillage Social Matériel** : scan du cercle social (`user_follows` abonnés/abonnements + `club_members` des clubs de l'utilisateur) dans `product_ownership` (`listing_mode IN ('pret', 'location', 'vente')`, disponible). Si un objet manque OU est usé/périmé, le générateur le signale **explicitement** (ex. *"Tes bâtons de marche sont marqués usés — Lucas (abonné) en prête une paire / en loue à 8 €/j"*), avec action directe (contacter via Messagerie ou choisir alternative boutique `shop_products`).
   - **Profil Sportif & Touriste** : lecture du niveau, activités favorites, dernières sorties/carnets (`carnets`, `trips`), contraintes (sans voiture, poids max sac, enfants/groupe) pour calibrer distances quotidiennes, dénivelé, acclimatation altitude (> 2 500 m) et style d'hébergement.
   - **Logistique 360° & Réservation/Paiement Intégrés** : itinéraire jour par jour géocodé, carte 3D interactive, hébergements suggérés/notés par nuit, transport d'approche depuis le départ réel, **recherche d'offres live + réservation et paiement intégrés sur place** (vols, voitures, hébergements, activités via `src/features/booking/server/checkoutService.ts` + `/api/booking/*` + `/api/trips/[tripId]/bookings`, et achat/location matériel via le panier/checkout Stripe LKDV `/api/checkout` ou location/prêt/achat entre abonnés), budget détaillé (devises, repas, nuits, transport, péages/vignettes, assurance), météo / normales climatiques, formalités/papiers/prises électriques/vaccins, alertes officielles & sécurité.
4. **Architecture Streaming Temps Réel (compatible Cloudflare Workers `vinext`)** :
   - Remplacement total de `after()` + polling 5 min par une route **SSE Streaming** (`POST /api/compas/generate`) qui pousse en direct les 5 phases de construction (~3–10 s) et persiste en base Supabase.
   - **IA résiliente à 0 €** : chaîne `NVIDIA NIM` → relais `OpenRouter (:free)` → repli déterministe complet (taux de succès = 100 %).
5. **Design 100 % Bible Design LKDV (`Carnets` / `Clubs` / `Hub 2100`)** :
   - 100 % Mode Clair Liquid Glass (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`, verres `g1`/`g2`/`g3`/`gc` via `src/design/bank.ts` et tokens CSS `--lkv-*`).
   - Zéro noir pur, zéro croix `×` redondante dans les drawers, icônes Lucide uniquement, `SlotShell` + `CapsuleTabs 56px` en haut + sous-volets icônes bas-droite.
   - Mobile-first `390×844` + responsive desktop `1440×900`.

### Non-Objectifs
- Pas de refonte des autres pages (`/hub`, `/kit-studio`, `/explorer`) : on s'y connecte proprement.
- Pas d'envoi de données santé sensibles (Art. 9 RGPD) à un LLM tiers sans opt-in explicite : le calcul de calibrage effort reste côté serveur/local, seuls des niveaux abstraits (`debut | regulier | aguerri`) partent vers l'IA.

### Anti-Objectifs (ce qui ferait échouer la refonte)
- Un écran bloqué qui répond *"Je n'ai pas compris"* ou *"Indique une durée"* au lieu de déduire et générer.
- Une attente opaque de 60+ secondes sans feedback vivant.
- Des tiroirs mélangés V5/Legacy ou des styles `v5.css` hors Bible Design.
- Du code mort V4/V5 laissé « au cas où ».

---

## 3. Contraintes Techniques

- **Stack** : Next.js 15.5 App Router, React 19, TypeScript, **Cloudflare Workers (`vinext`)**, Supabase Postgres 17 + PostGIS, MapLibre GL.
- **Budget strict** : **0 €** (NVIDIA NIM + OpenRouter `:free`, Open-Meteo / MET Norway, Nominatim / Geoapify existant, Overpass / Waymarked Trails).
- **Confidentialité** : jamais de nationalité/résidence/position GPS exacte envoyée à un LLM tiers (arrondi `0.01°` déjà existant, papiers/prises/devises calculés localement par les moteurs déterministes `papers.ts`, `formalities.ts`, `plugs.ts`).
- **Mémoire Mac 8 Go** : un seul build à la fois, tests Vitest ciblés pendant le dev.

---

## 4. Approches Étudiées & Choix Retenu

| Approche | Principe | Compromis | Décision |
| :--- | :--- | :--- | :---: |
| **A. Copilote + Dossier Vivant** | Accueil façon ChatGPT (recommandations personnalisées + invite centrale + bouton Réglages en dur) → bascule vers le Cockpit Spatial LKDV (Carte 3D + Drawer `SlotShell` 6 volets + barre Copilote flottante en bas pour affiner en langage naturel). | Le fil de chat ne prend pas tout l'écran après génération ; les réponses/explications vivent dans le dossier + historique repliable. | **Retenue** |
| **B. Chat-first pur** | Fil de conversation continu façon ChatGPT avec cartes intégrées dans les bulles. | Moins ergonomique sur mobile `390×844` pour manipuler la carte 3D, cocher le sac ou comparer les nuits ; casse l'ADN `SlotShell` de LKDV. | Écartée |

---

## 5. Architecture & Flux Utilisateur

### 5.1 Les 3 États de `/compas`

1. **État 1 — Accueil Copilote** (nouveau voyage, `?nouvelle=1`, ou aucun voyage actif) :
   - **Header léger** : pilule de changement de voyage si l'utilisateur a déjà des voyages + accès rapide Mes voyages.
   - **Rail / Grille de Recommandations Personnalisées** (3–4 cartes Liquid Glass avec badge de raison personnalisée, ex. *"Idéal avec ton bivouac 3 saisons · 2h de Lyon"* ou *"Parfait pour ton profil découverte · soleil garanti"*).
   - **Zone Invite Copilote** (carte verre `g3` centrée, prête à écrire) :
     - Champ multi-lignes auto-expand + bouton Envoyer (`ArrowUp`).
     - **Bouton Réglages (`SlidersHorizontal`)** avec pastille indiquant le nombre de réglages fixés en dur → ouvre le **Drawer Réglages En Dur**.
     - Chips rapides facultatives si réglages déjà posés (dates, départ, groupe).

2. **État 2 — Génération Live (Streaming SSE)** :
   - Dès l'envoi du message, une vue de progression fluide en Liquid Glass affiche les 5 étapes en direct avec ce que le moteur découvre en temps réel :
     1. *Compréhension & déductions* (affiche les hypothèses prises : dates, départ, durée, profil).
     2. *Fusion profil, inventaire & réseau* (affiche ex. *"12 objets trouvés dans ton sac · 1 alerte usure · 2 offres de tes abonnés"*).
     3. *Construction itinéraire & carte* (étapes jour par jour géocodées).
     4. *Sac intelligent & solutions* (inventaire + prêts/locations abonnés + boutique).
     5. *Budget, météo, formalités & sécurité* (chiffrage complet + vérifications).
   - Temps cible : **3 à 10 s** (et bascule immédiate sur l'État 3 dès complétion).

3. **État 3 — Dossier Vivant (Cockpit Spatial LKDV)** :
   - **Fond : Carte 3D interactive (`LiveMap`)** couvrant le haut/fond, avec étapes numérotées, tracé, hébergements et toggle plein écran.
   - **Drawer Principal (`SlotShell` Bible Design)** — encoche grabber centrée (zéro `×`), `CapsuleTabs 56px` en haut sur **6 volets** :
     1. **`Synthèse`** (`Compass`) : carte résumé (titre, dates, durée, km, budget/pers, statut prêt/alertes), **carte "Déduit pour toi"** (hypothèses modifiables en 1 tap), **alertes fusionnelles clés** (ex. matériel usé + offre d'abonné, météo, formalités) et conseils experts.
     2. **`Jours`** (`CalendarDays`) : timeline jour par jour (distance, D+, transport, lieu de nuit, options d'hébergement alternatives, notes) + lentilles bas-droite (`Timeline` / `Hébergements` / `Transports`).
     3. **`Sac`** (`Backpack`) : liste matériel complète générée selon activité + météo + altitude + nuits, avec **statut fusionnel explicite** par objet :
        - `En stock` (vert) — déjà dans ton inventaire
        - `Attention usure / entretien / périmé` (ambre/rouge) — **avec proposition explicite** : offre d'un abonné / membre de club (`Prêt`, `Location €/j`, `Vente €`, avatar + nom + bouton Contacter) ou produit boutique LKDV (`ProductGlassCard`).
        - `À trouver / Emprunter / Louer / Acheter` — idem, priorisant le réseau d'abonnés/clubs puis la boutique.
        - Lentilles bas-droite (`Tout` / `Alertes & Réseau` / `À préparer`) + filtre.
     4. **`Budget`** (`Wallet`) : budget total & par personne, ventilation (transports, nuits, repas, matériel, péages/vignettes, assurance), devises & taux de change, dépenses engagées.
     5. **`Logistique`** (`Ticket`) : transport d'approche (train/voiture/vol depuis ton départ), réservations à faire / confirmées, liens utiles, cordée/participants & invitations.
     6. **`Sécurité`** (`ShieldCheck`) : météo détaillée / normales climatiques, alertes officielles, formalités/papiers/prises électriques/vaccins, acclimatation altitude, contacts d'urgence.
   - **Barre Copilote flottante en bas** (verre `gc`) :
     - Input rapide *"Ajuste ton voyage… (ex. on part à 4, ajoute 1 jour repos)"* → relance une mise à jour incrémentale en streaming.
     - Bouton **`SlidersHorizontal`** → rouvre le **Drawer Réglages En Dur** (synchronisé avec le voyage).
     - Bouton **`Plus`** (nouveau voyage / changer de voyage).

### 5.2 Pipeline Serveur Fusionnel (`src/features/compas/v6/`)

```text
POST /api/compas/generate (SSE ReadableStream)
  │
  ├─ Stage 1: parseAndDeduceIntent(message, hardSettings, userFusionProfile)
  │    • Appelle IA (NVIDIA → OpenRouter :free) + règles déterministes (engine/intent.ts)
  │    • Fusionne avec hardSettings (qui ont toujours priorité absolue)
  │    • Déduit intelligemment tout champ manquant (dates, durée, départ, activité, rythme, nuits)
  │    • Produit `deductions[]` explicites (clé, valeur, raison lisible)
  │
  ├─ Stage 2: buildUserFusionContext(supabase, userId)
  │    • Profil (`public_profiles`, `traveller`, ville/résidence)
  │    • Historique (`trips`, `carnets`, `club_members`) → calibre touriste vs aventurier
  │    • Inventaire perso (`product_ownership` : condition, maintenance_due_at, expiry_date, is_lent, status)
  │    • Réseau matériel social (`user_follows` + `club_members` → `product_ownership` en prêt/location/vente)
  │
  ├─ Stage 3: generateItineraryAndMap(intent, fusionCtx)
  │    • Itinéraire jour par jour (IA + géocodage réel + garde-fous engine/itinerary.ts & places.ts)
  │    • Hébergements par nuit + tracé GeoJSON + élévation
  │
  ├─ Stage 4: buildFusionKit(intent, itinerary, fusionCtx, shopProducts)
  │    • Besoins matériel (engine/autofill.ts + engine/kitRules.ts + contextualKitEngine.ts)
  │    • Matching inventaire perso + détection usure / entretien / péremption / déjà prêté
  │    • Matching réseau abonnés & clubs (prêt / location / vente) → explication explicite + ownerId/name/price
  │    • Fallback boutique (`shop_products`)
  │
  └─ Stage 5: buildLogisticsBudgetSafety(intent, itinerary, kit, fusionCtx)
       • Transport d'approche (`engine/travel.ts`), péages (`engine/tolls.ts`)
       • Budget détaillé (`engine/costs.ts`, `engine/budgetFx.ts`)
       • Météo / normales (`server/weather.ts`), alertes (`server/officialAlerts.ts`),
         formalités/papiers/prises (`engine/papers.ts`, `engine/formalities.ts`, `engine/plugs.ts`)
       • Persistance atomique dans `trips`, `trip_steps`, `trip_items`, `trip_expenses` + metadata `compas.v6`
```

### 5.3 Recommandations Personnalisées (`GET /api/compas/recommendations` & SSR)
- Calcule en < 150 ms côté serveur **4 idées de voyages/sorties sur-mesure** à partir de :
  - Saison actuelle + localisation/pays utilisateur
  - Activités récentes (`trips`, `carnets`) et clubs rejoints (`club_members`)
  - Matériel déjà prêt dans `product_ownership` (ex. tente/duvet → propose un bivouac ; vélo → cyclotourisme ; rien de technique → city-trip / rando douce découverte)
- Pour un utilisateur anonyme ou nouveau sans historique : 4 idées grand public + aventure équilibrées (ex. week-end nature, road-trip, city-trip, trek accessible).

### 5.4 Fiabilisation IA (`src/lib/ai/providers/index.ts`)
- Réactiver `openrouterProvider` comme relais immédiat derrière `nvidiaProvider` dans `providerChain` lorsque `OPENROUTER_API_KEY` est configurée (avec modèles `:free`, budget `0 €`), suivi de `noopProvider`.

---

## 6. Purge Anti-Dette (Même Branche)

Suppression propre des anciens écrans et styles obsolètes une fois Compas V6 câblé :
- `src/features/compas/v5/` (tous les composants V5 + `v5.css` 2 584 lignes)
- `src/features/compas/components/CompasScreen.tsx`, `CompasStart.tsx`, `LegacyCompasClient.tsx`, `CompasSheets.tsx`, `CompasSheet.tsx`, `CompasPrep.tsx`, `CompasCards.tsx`, `CompasDisLe.tsx`, `CompasDecision.tsx`, `CompasOuFlows.tsx`, `CompasRuler.tsx`, `CompasPassage.tsx`, `CompasAccessory.tsx`, `CompasLightTheme.tsx`, `compas.css`
- **Conservés et réutilisés** : les moteurs purs dans `src/features/compas/engine/*`, les utilitaires serveur dans `src/features/compas/server/*` (météo, géocodage, élévation, alertes, taux, actions CRUD), `LiveMap` (réintégré proprement sous `src/features/compas/v6/map/`), et les tests moteur existants.

---

## 7. Vérification & Porte Qualité

- **Tests unitaires Vitest** :
  - `fusionProfile.test.ts` (détection usure/péremption + matching abonnés/clubs prêt/location/vente + calibration touriste vs aventurier)
  - `deductionEngine.test.ts` (déductions complètes sans blocage même sur prompt vague + priorité des réglages en dur)
  - `recommendations.test.ts` (personnalisation selon profil, saison, inventaire, anonyme)
  - Conservation et passage des tests moteur existants (`compasModel.test.ts`, `compasWeather.test.ts`).
- **Design & Lint** : `npm run design:check && npm run design:audit` + `npm run lint` sur les fichiers modifiés.
- **Preuve visuelle live** : vérification navigateur sur `http://localhost:3001/compas` en mobile `390×844` et desktop `1440×900` (Accueil Copilote, Drawer Réglages, Streaming SSE, Dossier Vivant 6 volets, zéro erreur console).
