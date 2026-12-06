# Notes catalogue activités LKDV (HEAD 6ccf88a)

- Source de vérité : registre `registryBySlug` de `src/features/explorer-v2/specs/resolveActivityProfile.ts` (liste via `listActivityProfiles()` :76), alimenté par V1/V2/V3/V4_ACTIVITY_PROFILES (13+29+7+39 = 88). Id = `identity.slugId`.
- Schéma Zod : `src/features/explorer-v2/specs/activityProfileSpec.schema.ts:69` (88/88 valides, vérifié par exécution tsx).
- 88 ids uniques, 0 doublon, identiques aux 88 slugs de `docs/05-modules-produit/activities/activity-intelligence.schema.json` (squads). `backyard_ultra` : docs seulement (01-running-trail.md:263), pas dans le code, hors des 88.
- 12 familles code : running_trail 7, hiking_trekking 8, cycling_mobility 10, alpinism_vertical 8, snow_winter 8, swimming_aquatic 8, nautical_wind_glide 15, overland_vanlife_equestrian 5, nature_science_photo 7, indoor_strength_cardio 5, rehab_wellness 5, multisport_transverse 2.
- Les 12 escouades docs ont un autre découpage (8,8,10,7,13,8,8,4,5,7,5,5).
- Champs cadran/calculateur/slots/POI/checklist = calculés (polymorphicSlots.ts:354), valeurs d'exemple générées avec env fictif (12 °C, vent 18 km/h...). Les valeurs dépendent de l'env : seuls les clés/ids/labels sont stables.
- Données complètes par activité dans activities.json (champ `fields`). Fichier brut intermédiaire : raw.json / acts.json (même dossier).
- Tests : voir activities.json `tests` ; lot10_11_v2_v3_mcp.test.tsx échoue (import RehabArt9ConsentModal manquant).
