# Spécification & Plan d'Implémentation — Chantier 2 : Moteurs Scientifiques `0 €` & Affichage Polymorphe des 88 Activités dans LKDV

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Connecter les 88 activités canoniques de l'`ACTIVITY_INTELLIGENCE_BIBLE` à travers tout LKDV (`Explorer`, `LKDV_GEAR_TAXONOMY`, `Compas`, `Hub`, `Cortex`) en injectant les données, formules `0 €` et alertes propres à chaque activité à l'intérieur des **mêmes blocs Liquid Glass canoniques** existants.

**Architecture:** Un moteur isomorphe pur TypeScript (`src/lib/activity-intelligence/`) calcule en `< 2 ms` (online via `/api/explorer/v2/activity-conditions` agrégeant Open-Meteo Forecast/Marine/Flood/Air/Soil + webcams OSM, ou 100 % offline par défaut déterministe) les équations métier (étoiles Surf MSW en `kJ` + Iribarren, néoprène/wax, taille d'aile Kite/Wing, seuils thermiques canins IFSS, séchage géologique grès/granit/calcaire, MOD/SAC plongée + No-Fly 24h, regel radiatif & Munter 3×3, règle NPF astro, choc thermohydrique champignons, mise à niveau 4 roues van) et expose les **7 slots polymorphes** rendus par un unique bloc Liquid Glass `ActivityPolymorphicBriefingCard` dans `ExplorerPreFlightSheet` et adaptés dans `ExplorerSummarySheet`, `Compas`, `Hub` et `Cortex`.

**Tech Stack:** Next.js `15.5.25` App Router, React `19.3.1`, TypeScript strict, Zod, Open-Meteo Free APIs (`0 €`), Lucide Icons, Pure Palette Verte Liquid Glass (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`), Vitest.

**Spec Reference:** `docs/05-modules-produit/ACTIVITY_INTELLIGENCE_BIBLE.md` & `docs/06-design-system/DESIGN_SYSTEM.md`

## Global Constraints

- **Zéro composant ou page redondants** : réutiliser les surfaces `ExplorerSportLaunchSheet`, `ExplorerPreFlightSheet`, `ExplorerSummarySheet`, `Compas` et `Hub` ; un seul bloc polymorphe `ActivityPolymorphicBriefingCard` adapte ses données aux 88 activités.
- **100 % Mode Clair Liquid Glass — Pure Palette Verte LKDV** (`#FBFAF6`, `#172B24`, `#17402C`, `#226148`, statuts `#3D6038` / `#8F671E` / `#85261E` / `#2C4C5E`). Zéro noir pur (`#000`, `#101010`, `#121815`), zéro `.xp20-root` portaled.
- **Rétrocompatibilité totale** : les 95 alias CSV historiques (`CANONICAL_95_ACTIVITY_IDS`) et les slugs `surf_bodyboard`, `kite_wind_wing`, `diving_freediving` continuent de se résoudre sans rupture.
- **Confidentialité native** : `foraging_mycology`, `angling_fishing`, `bike_commute`, `rehab_physio_mobility` et `rehab_physio_walk` imposent `defaultVisibility: 'private'` et `heatmapEligibleDefault: false` ; RGPD Art. 9 (`aiInsightAllowedDefault: false`) préservé sur la rééducation.
- **Mac 8 Go RAM** : un seul `next build` avec `FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072"`.

---

### Task 1: Enrichir `LKDV_GEAR_TAXONOMY` (`v1.1.0`) avec les 28 Équipements Spécialisés

- [ ] Étendre `src/lib/materiel/taxonomy/items/techTravelSpecialties.ts` (et `apparel.ts` / `carryShelterSleep.ts` si pertinent) avec les 28 types d'objets canoniques identifiés lors de l'infiltration (chaussures route carbone, pointes piste 6mm, chaussures CO picots, crédenciale pèlerin, bâtons marche nordique carbone, planche surf quiver, bodyboard PE/PP, foil complet mât+frontwing, aile kitesurf, wing gonflable, packraft TPU, combi natation eau libre, bouée eau libre sèche, crashpad bloc, longe via ferrata EN 958, poulie tandem acier, corde statique EN 1891, couteaux larges splitboard, pulka expédition, parachute secours vol libre, sac LiPo ignifuge, cales niveau van, plaques désensablage 4x4, bague chauffante astro, panier osier champignons, cordelette guidage DV, fauteuil tout-terrain / Joëlette, anneaux gym bois).
- [ ] Vérifier `npx vitest run src/lib/materiel/taxonomy/__tests__/taxonomy.test.ts`.

### Task 2: Étendre `ActivityProfileSpec` de 49 à 88 Profils Canoniques (12 Familles)

- [ ] Ajouter les 2 familles manquantes dans `SportFamilyId` (`overland_vanlife_equestrian`, `nature_science_photo`) dans `activityProfileSpec.types.ts`, `activityProfileSpec.schema.ts`, `v1Profiles.seed.ts` et `IosGlassControls.tsx` (12 familles propres alignées sur les 12 Escouades).
- [ ] Mettre à jour `v3Profiles.seed.ts` (`surf_shortboard_longboard` avec alias `surf_bodyboard`, `kitesurf` avec alias `kite_wind_wing`, `scuba_diving` avec alias `diving_freediving`) et créer `v4Profiles.seed.ts` enregistrant les **39 nouveaux profils spécialisés** (`total = 88` profils canoniques dans `listActivityProfiles()`, tous valides Zod).
- [ ] Mettre à jour `ExplorerSportLaunchSheet.tsx` (placeholder dynamique couvrant surf, grimpe, vanlife, astrophoto, champignons…) et les tests `activityProfileSpec.test.ts`, `lot10_11_v2_v3_mcp.test.tsx` et `activityIntelligenceBible.test.ts`.

### Task 3: Moteur Scientifique Pur TS (`src/lib/activity-intelligence/`) & Route API Open-Data `0 €`

- [ ] Créer `src/lib/activity-intelligence/formulas.ts` implémentant toutes les formules déterministes vérifiées (Surf `kJ` + étoiles pleines/grisées + Iribarren + néoprène/wax, Kite/Wing/Windsurf `m²`, Piste `400m` par couloir, IFSS thermique chien, séchage géologique rocher grès/granit/calcaire, Nitrox MOD + RMV + No-Fly 24h, Eau glacée 1min/°C + Afterdrop, Regel nocturne radiatif + Munter 3×3, Règle `NPF` astro, Choc thermohydrique champignons, Mise à niveau 4 roues van `pitch/roll → +cm`).
- [ ] Créer `src/lib/activity-intelligence/polymorphicSlots.ts` générant les **7 slots polymorphes**, l'archétype physique de capture (`LIVE_PHONE_HUD`, `POCKET_VOICE_LOCKSCREEN`, `WATCH_FIRST_NO_PHONE`, `STATIONARY_SPOT_LOGGER`, `UNDERGROUND_NO_GPS`, `ITINERANT_BASECAMP`) et les métriques interdites pour les **88 activités**.
- [ ] Créer `/api/explorer/v2/activity-conditions/route.ts` interrogeant sans clé Open-Meteo Forecast + Marine + Flood + Air Quality + Soil selon l'activité demandée (`Cache-Control: public, s-maxage=600, stale-while-revalidate=1800`) + webcams publiques OSM Overpass à proximité.
- [ ] Écrire et valider `src/lib/activity-intelligence/__tests__/activityIntelligenceEngine.test.ts`.

### Task 4: Unifier `Compas`, `Hub` & `LKDV Cortex` (Système 0) sur les 88 Activités

- [ ] Étendre `src/features/compas/engine/activityProfile.ts` pour couvrir les 88 activités (`dayKm`, mode de déplacement, nature de base, contraintes spéciales `noFlyHoursAfter`, `oversizeBaggageWarning`, `moonPhaseConstraint`, `amphibiousTrailRiver`).
- [ ] Étendre `src/features/hub/engine/activityTypes.ts` & `activityProfiles.ts` pour dériver des libellés et conseils métier adaptés aux familles nautiques, montagne, vélo, vanlife, nature et accessibilité.
- [ ] Exposer un évaluateur Système 0 déterministe `evaluateActivitySafetyVeto` branchable dans `src/brains/` (vetos critiques : grès mouillé, canicross `>=22°C`, kite offshore pur, via ferrata orage, plongée No-Fly `<24h`).

### Task 5: Intégration UI Liquid Glass dans `ExplorerPreFlightSheet` & `ExplorerSummarySheet`

- [ ] Créer `src/features/explorer-v2/redesign/preflight/ActivityPolymorphicBriefingCard.tsx` (100 % tokens verre `g2`/`gc` LKDV) affichant sur place : `SpotConditionBadge` (étoiles/score), `LiveEyePreview` (données live `0 €` + liens webcams publiques + **Niveau à bulle 4 roues** interactif en Vanlife + **Mode Rouge Scotopique** en Astrophoto), `GearOfTheDayPill` (`LKDV_GEAR_TAXONOMY`), `SafetyRedFlagBanner`, et `CommunitySpotPulse` (4 boutons de check-in terrain 1-tap).
- [ ] Adapter `ExplorerPreFlightSheet.tsx` aux archétypes `WATCH_FIRST_NO_PHONE` (message & CTA adaptés sans exiger le téléphone dans l'eau), `STATIONARY_SPOT_LOGGER` et `UNDERGROUND_NO_GPS` (veille d'alerte surface SSF sans blocage GPS).
- [ ] Adapter `ExplorerSummarySheet.tsx` pour masquer le `D+` sur les activités aquatiques/plates (`elevationGainAlgorithm === 'none'`) et afficher la synthèse métier propre à l'activité.

### Task 6: Audit Qualité Complet, Build 8 Go & Preuve Navigateur `390×844`

- [ ] Exécuter `npm run design:check && npm run design:audit`, Vitest sur toutes les suites touchées, et `npm run lint`.
- [ ] Compiler en prod (`FAST_BUILD=1 NODE_OPTIONS="--max-old-space-size=3072" npx next build && rm -rf .next/cache/webpack`), démarrer sur un port libre et vérifier en `390×844` via le subagent `browser` (`Model="flash"`).
- [ ] Mettre à jour `memory/STATE.md` et commiter proprement en Conventional Commits.
