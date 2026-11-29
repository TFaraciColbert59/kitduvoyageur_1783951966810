# Compas Ultimate DNA & Multi-Scale Engine — Design Spec

> **Date** : 2026-11-29 · **Auteur** : BillyBoy · **Statut** : Approuvé en session `/grill-me`
> **Références domaine** : `GLOSSARY.md`, `docs/adr/0001-compas-hybrid-dna-chapters-engine.md`, `docs/06-design-system/DESIGN_SYSTEM.md`

## 1. Objectif Produit

Transformer le moteur Compas fusionné dans Explorer (`/explorer`) en préparateur d'aventure hyper-personnalisé, exhaustif et multi-échelles (`1` à `365` jours, du week-end local au **Tour du monde**), de sorte que :
1. **Deux membres demandant le même voyage reçoivent deux aventures radicalement différentes**, façonnées par leur **ADN Voyageur** complet (publications et commentaires communauté, envies exprimées comme *« voir des aurores boréales »*, observations Pokédex, télémétrie GPS / profil Kalman, sports pratiqués, carnets, clubs, personnalité et inventaire matériel).
2. **Le tracé sur la carte 3D vit avec tout l'écosystème LKDV** : **Pépites de Corridor** posées directement sur la trace (Stories, Posts, découvertes Pokédex d'amis/abonnés/clubs en priorité puis pépites publiques, sorties de club, activités multiples par étape, spots de bivouac/refuges/hôtels, ravitaillements, belvédères et Plans B) qui s'ouvrent **sur place** (`StoriesViewer` plein écran pour les Stories ; fiche riche dans le drawer Compas du bas avec `IdentityPill` et `FreedomCommentsDrawer` pour les autres — zéro tooltip flottant sur la carte).
3. **Zéro plafond caché dans `Résas` et `Budget`** : suppression du filtre restrictif `selectEssentialBookings` ; chaque nuitée affiche un ticket couvrant l'étape avec **3 alternatives basculables en 1 tap** (*Spot Bivouac / Cabane 0 €* · *Hôtel / Refuge calibré budget* · *Pépite confort*), chaque transport (vol, train, ferry, voiture + essence & péages réels) et chaque activité ou **Attention de Parcours** (« petits plaisirs » lors des longues attentes ou après le froid : sauna, salon/café escale, spécialité locale) est budgété et éditable.
4. **Échelle 1 → 365 jours + Prolongation automatique** : au-delà de `14` jours (ou dès `>= 2` pays/régions), structuration automatique en **Chapitres de Voyage** filtrables depuis les sous-volets icônes/filtres en bas à droite de `SlotShell`, routage hybride (réseau terrestre intra-chapitre + arcs géodésiques grand-cercle intercontinentaux), et carte **Prolongation d'Aventure** pré-calculée au terme du parcours.

---

## 2. Causes Racines Corrigées

| Problème observé | Cause racine exacte dans le code | Correction architecturale |
|---|---|---|
| L'IA ne dispatche rien / gabarits figés | `NVIDIA_API_KEY` & `OPENROUTER_API_KEY` en `HTTP 401` ; `opencodeGo.ts` sans `x-opencode-session` (`HTTP 400 MissingSessionID`), plafond `900` tokens et `OPENCODE_GO_API_KEY` non reliée au store local dev | Réparation d'`opencodeGo.ts` (`x-opencode-session`, `x-opencode-request`, `max_tokens` jusqu'à `4096`, pont dev sécurisé vers le credential OpenCode local sans jamais exposer le secret) + feature `compas-strategic-dispatcher` |
| `"4 jours en Laponie"` écrasé en `"Suède"` générique | `deductionEngine.ts:143` mappe `laponie -> Suède` et `route.ts` génère `"Destination — Secteur 2"` hors circuits figés | Reconnaissance dédiée des régions polaires/mondiales (`Laponie`, `Tour du monde`, archipels, massifs) + graphe mondial paramétrique de repli piloté par l'ADN Voyageur (zéro `"Secteur N"`) |
| 2 utilisateurs reçoivent le même voyage | `loadUserFusionContext.ts` ignore `community_posts`, `post_comments`, `post_saves`, `pokedex_observations`, `places`, `carnets` détaillés et `user_performance_profiles` | Nouveau `travelerDnaEngine.ts` + enrichissement parallèle de `loadUserFusionContext.ts` extrayant souhaits implicites, affinités faune/flore, rythme Kalman et archétype voyageur |
| Peu de réservations & 0 activité dans `Résas` | `CompasLivingWorkspace.tsx:620` filtre `plan.bookings` via `selectEssentialBookings` (1 vol + 1 hôtel + 1 voiture, 0 activité) et `offers/route.ts` écrase toute la verticale avec `.slice(0, 3)` | Affichage 100 % non plafonné de `plan.bookings`, génération d'un ticket par nuit/trajet/activité avec `alternatives[]` à 3 niveaux, et fusion d'offres par étape/date sans écrasement |
| Aucune Story / Post / Pokédex sur le tracé | `corridorEnrichmentEngine.ts` ne lit que `club_events` + 1 activité générique ; `route.ts` coupe `days.slice(0, 6)` et `mapPois < 32` | Nouveau `corridorSocialPokedexLoader.ts` requêtant `community_posts`, `post_stories`, `pokedex_observations` et `places` le long du corridor (cercle proche d'abord, public en complément) + ouverture sur place |
| Longs voyages / Tour du monde bloqués | `requestSchema` bloque `durationDays` à `max(21)` et `routeAttempt` coupe à `16` points | Plafond porté à `365` jours, moteur `chapterEngine.ts` (`chapters[]` dès `> 14j` ou multi-pays), arcs géodésiques intercontinentaux et `prolongationProposal` en fin de parcours |

---

## 3. Contrats de Données Clés (`src/features/compas/v6/types.ts` & `brain/types.ts`)

1. **`TravelerDnaProfile`** (attaché à `UserFusionContext.dna`) :
   - `archetype`: `'explorateur_sauvage' | 'esthete_contemplatif' | 'sportif_engage' | 'epicurien_culturel' | 'polyvalent'`
   - `implicitWishes`: `Array<{ keyword: string; label: string; source: 'community_post' | 'comment' | 'saved_post' | 'carnet' | 'pokedex'; excerpt: string }>`
   - `practicedSports`: `CompasActivity[]`
   - `pokedexAffinities`: `{ kingdoms: string[]; recentSpecies: string[]; friendHotspotsCount: number }`
   - `kalmanPace`: `{ flatKmh: number; climbMPerHour: number; enduranceIndex: number } | null`
   - `dnaSignatureHash`: `string`
2. **`CompasTripChapter`** (attaché à `CompasV6Plan.chapters`) :
   - `{ id: string; index: number; title: string; subtitle: string; countryCode: string | null; startDay: number; endDay: number; centerLat: number; centerLon: number }`
3. **`CompasProlongationProposal`** (attaché à `CompasV6Plan.prolongation`) :
   - `{ title: string; nextDestination: string; suggestedDays: number; startFromPlace: string; startLat: number; startLon: number; nextStartDate: string; estimatedBudgetEur: number; reason: string; prompt: string }`
4. **`CompasBookingAlternative`** (attaché à `CompasV6BookingOffer.alternatives` + `selectedAlternativeId`, et extension de `vertical` avec `'bivouac'`) :
   - `{ id: string; tier: 'eco_bivouac' | 'calibrated' | 'comfort_gem'; label: string; title: string; subtitle: string; amountEur: number; stayKind?: 'bivouac' | 'refuge' | 'hebergement'; lat?: number; lon?: number }`
   - `dayNumber?: number | null`, `chapterId?: string | null`, `provenanceBadge?: string | null`.
5. **Extension de `RouteDecisionNode`** :
   - Nouveaux `kind`: `'social_post' | 'social_story' | 'pokedex_spotted' | 'bivouac_spot' | 'petit_plaisir'` (en plus de `'scenic_detour' | 'grocery_resupply' | 'club_outing' | 'activity_gem' | 'water_point' | 'plan_b'`).
   - Champs optionnels riches : `provenanceBadge?: string | null`, `author?: { id: string; name: string; avatarUrl: string | null; relation: 'ami' | 'club' | 'communaute' }`, `mediaUrl?: string | null`, `postId?: string | null`, `storyUser?: { id: string; name: string; avatarUrl?: string; slides: Array<{ image: string; caption?: string; storyId?: string; mediaType?: 'image' | 'video' }> } | null`, `pokedex?: { taxonId: number; commonName: string; scientificName: string; kingdom: string; photoUrl: string | null } | null`, `costDeltaEur?: number`.

---

## 4. Loi d'Arbitrage & Garde-Fous

1. **Hiérarchie de décision** :
   - **Niveau 1 (Veto dur inviolable)** : sécurité météo/terrain, acclimatation UIAA, marge avant la nuit, capacité physique du maillon le plus lent (`coupledFatigue` + Kalman).
   - **Niveau 2 (Réalisation des rêves de l'ADN Voyageur sous contrainte budget)** : une envie explicite ou implicite (ex. post communauté *« je rêverais de voir des aurores boréales »* ou espèce Pokédex) oriente le choix des étapes et des créneaux horaires ; si le budget est serré, le moteur substitue une tactique terrain à `0 €` / bas coût (belvédère hors pollution lumineuse + cabane libre / bivouac légal, prêt matériel abonné) au lieu de supprimer l'expérience.
   - **Niveau 3 (Attentions de Parcours & Micro-logistique)** : dès qu'un transit dépasse `3h`, qu'une escale dépasse `90 min` ou que la température descend sous `0 °C`, le moteur planifie une **Attention de Parcours** adaptée au budget et détaille carburant + péages sur tout segment routier.
2. **Confidentialité & Sécurité** :
   - Zéro clé API ou jeton commité ou loggé ; arrondi GPS `0.01°` et suppression de PII vers OpenCode Go ; modèle ZDR (`glm-5.3-flash`) obligatoire dès que des signaux personnels/physiologiques sont transmis.
   - Respect strict de la Bible Design LKDV (100 % Mode Clair Liquid Glass `#FBFAF6` / `#17402C`, zéro noir pur, zéro `.xp20-root` portaled, bottom bar masquée dans Compas).
