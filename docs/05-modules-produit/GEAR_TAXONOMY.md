# Référentiel Universel Canonique — Vêtements, Équipements, Outils & Nécessités Physiques LKDV

> **Source de vérité unique (Code)** : [`src/lib/materiel/taxonomy/index.ts`](../../src/lib/materiel/taxonomy/index.ts) (`LKDV_GEAR_TAXONOMY`, v1.1.0)  
> **Règle absolue** : Tous les moteurs IA (Compas V6, générateurs de kits, copilotes), la Boutique, l'Admin Produits, le Kit Studio, le suivi d'usure et les checklists **DOIVENT piocher en priorité dans ce référentiel canonique** avant toute création libre.

---

## 1. Pourquoi cette taxonomie existe

Avant cette unification, plusieurs listes parallèles coexistaient (`PRODUCT_CATEGORIES` dans Admin, `BLUEPRINTS` dans `adventure-prep`, mots-clés libres dans `fusionGearEngine` / `PreparationEngine`), générant des doublons, des trous sur les nécessités physiques (soins menstruels, vision, irrigation plaie, règles cabine avion) et des approximations de poids.

La variable globale **`LKDV_GEAR_TAXONOMY`** apporte :
- **Une limite et une précision strictes** : **20 catégories maîtres**, **64 sous-catégories**, **39 sous-sous-catégories**, **228 types d'objets canoniques** (incluant `items/specialist88Activities.ts` pour les 88 activités).
- **Priorité IA zéro hallucination** : `buildAiTaxonomyPromptCompact(filter)` injecte les IDs canoniques exacts avec leur poids typique (`veste_hardshell_3_couches(420g)`) directement dans les prompts système.
- **Unification Boutique ↔ Kits ↔ Inventaire** : chaque objet porte son `shopCategory` rétrocompatible Supabase (`SHOP_CATEGORIES`), ses `aliases` FR/EN/terrain pour le matching flou (`resolveCanonicalGearItem`), sa fourchette de poids `[min, typique, max]` en grammes et ses règles bagage avion (`cabinAllowed`).
- **Couverture totale des nécessités physiques** (`physicalNeed`) : hydratation, nutrition, thermorégulation, protection éléments, sommeil/récupération, hygiène/sanitaire LNT, soins médicaux, soins menstruels & intimes, vision/audition, mobilité pieds, sécurité/survie, orientation/communication, identité/légal.

---

## 2. Architecture à 4 niveaux

```text
Niveau 1 — GearCategory (20 Catégories Maîtres)
  └── Niveau 2 — GearSubcategory (64 Sous-catégories)
        └── Niveau 3 — GearSubSubcategory (39 Sous-sous-catégories de précision)
              └── Niveau 4 — GearItemType (200 Types d'objets canoniques typés)
```

### Structure des fichiers (`src/lib/materiel/taxonomy/`)

| Fichier | Rôle |
| :--- | :--- |
| `types.ts` | Types stricts (`GearCategoryId`, `GearItemType`, `PhysicalNeedTag`, `GearClimateTag`, `GearActivityTag`, `CabinRule`, `ShopCategoryLabel`) |
| `structure.ts` | `SHOP_CATEGORIES`, `GEAR_CATEGORIES` (20), `GEAR_SUBCATEGORIES` (64), `GEAR_SUB_SUBCATEGORIES` (39) |
| `items/apparel.ts` | Vêtements multicouches 1/2/3/expédition, extrémités, aquatique, urbain (47) + Chaussures/chaussettes/guêtres (17) |
| `items/carryShelterSleep.ts` | Portage & bagagerie (14) + Abris/tentes/tarps/hamacs (10) + Couchage & R-value (11) |
| `items/kitchenHydrationNutrition.ts` | Cuisine/réchauds/feu (11) + Hydratation & filtration/purification (8) + Nutrition & conservation (5) |
| `items/healthHygieneToolsSafety.ts` | Santé & premiers secours (11) + Hygiène & nécessités physiques (13) + Sécurité/survie (5) + Outils & réparation (5) |
| `items/techTravelSpecialties.ts` | Électronique/énergie (8) + Navigation/optique/photo (5) + Montagne/neige/avalanche (12) + Vélo (3) + Nautique/plongée/surf (4) + Vanlife (2) + Voyage/docs/nomade (5) + Famille/chien/accessibilité (4) |
| `helpers.ts` | Index O(1), `resolveCanonicalGearItem`, `queryGearItems`, `getGearTree`, `buildAiTaxonomyPromptCompact`, `getTaxonomyStats` |
| `index.ts` | Barrel unique exportant `LKDV_GEAR_TAXONOMY` + tous les helpers |
| `__tests__/taxonomy.test.ts` | Tests Vitest d'intégrité référentielle 100 % (zéro orphelin, zéro doublon, bornes de poids, matching & filtres) |

---

## 3. Cartographie complète des 20 Catégories Maîtres

| # | `categoryId` | Libellé | Sous-catégories (L2) | Objets (L4) | Vitrine Boutique par défaut |
| :-: | :--- | :--- | :-: | :-: | :--- |
| 1 | `vetements` | Vêtements & Système Multicouches | 9 | 47 | Vêtements techniques |
| 2 | `chaussures_pieds` | Chaussures, Chaussettes & Pieds | 5 | 17 | Chaussures |
| 3 | `portage_bagagerie` | Portage, Sacs & Bagagerie | 3 | 14 | Sacs à dos |
| 4 | `abri_bivouac` | Abris, Tentes & Bivouac | 3 | 10 | Tentes & Bivouac |
| 5 | `couchage_repos` | Couchage & Récupération | 3 | 11 | Couchage |
| 6 | `cuisine_feu` | Cuisine, Réchauds & Feu | 3 | 11 | Cuisine & Hydratation |
| 7 | `hydratation_eau` | Hydratation & Traitement de l’Eau | 2 | 8 | Cuisine & Hydratation |
| 8 | `nutrition_vivres` | Nutrition, Vivres & Conservation | 2 | 5 | Cuisine & Hydratation |
| 9 | `sante_premiers_secours` | Santé, Pharmacie & Premiers Secours | 3 | 11 | Sécurité & Pharmacie |
| 10 | `hygiene_necessites_physiques` | Hygiène, Soins Corporels & Nécessités Physiques | 5 | 13 | Sécurité & Pharmacie |
| 11 | `securite_survie` | Sécurité, Survie & Signalisation | 3 | 5 | Sécurité & Pharmacie |
| 12 | `outils_reparation` | Outils, Coutellerie & Réparation Terrain | 2 | 5 | Équipement du sac |
| 13 | `electronique_energie` | Électronique, Éclairage & Énergie | 3 | 8 | Électronique & Orientation |
| 14 | `navigation_optique_photo` | Navigation, Optique & Photo / Vidéo | 3 | 5 | Électronique & Orientation |
| 15 | `montagne_vertical_neige` | Montagne, Alpinisme, Escalade & Neige | 3 | 12 | Équipement du sac |
| 16 | `velo_bikepacking` | Vélo, Gravel & Bikepacking | 2 | 3 | Équipement du sac |
| 17 | `nautique_aquatique` | Nautisme, Pagaie, Plongée & Surf | 2 | 4 | Équipement du sac |
| 18 | `vanlife_roadtrip` | Vanlife, Roadtrip & Overland | 2 | 2 | Équipement du sac |
| 19 | `voyage_documents_nomade` | Voyage International, Documents & Nomade Digital | 3 | 5 | Équipement du sac |
| 20 | `famille_animaux_accessibilite` | Famille, Bébé, Chien d’Aventure & Accessibilité | 3 | 4 | Équipement du sac |

---

## 4. Détail des axes clés (Multicouches, Nécessités Physiques & Règles Avion)

### 4.1 Système Multicouches Vêtements (`vetements`)
- **Sous-vêtements (`vet_sous_vetements`)** : mérinos, synthétique séchage rapide, brassière sport.
- **Couche 1 — Base (`vet_couche_1_base`)** : mérinos 150–260 g/m², synthétique respirant, débardeur trail, haut à capuche anti-UV UPF 50+, collant thermique, maillot cycliste.
- **Couche 2 — Isolation (`vet_couche_2_isolation`)** : polaire Grid-Fleece, polaire épaisse, isolation active respirante (Polartec Alpha / PrimaLoft Active), doudoune/gilet duvet 700–850+ cuin, doudoune synthétique climat humide, parka grand froid/relais.
- **Couche 3 — Protection (`vet_couche_3_protection`)** : hardshell 3 couches >= 20 000 mm, pluie ultralight 2,5 L, softshell, coupe-vent < 120 g, poncho, surpantalon imperméable, jupe de pluie.
- **Bas, Extrémités & Spéciaux** : pantalons trek/modulables/alpins, shorts, cuissards peau de chamois, casquettes/chapeaux UV/bonnets/Buff/cagoules, système 3 couches mains (sous-gants → softshell → imperméables → moufles), gants vélo/via ferrata, néoprène/lycra, tenue urbaine & sommeil.

### 4.2 Couverture exhaustive des Nécessités Physiques (`physicalNeed`)
Chaque besoin physiologique humain sur le terrain dispose de ses objets dédiés :
- `hydratation` : gourdes, thermos anti-gel, flasques, poches à eau, filtres fibres creuses, purificateurs viraux UV/Grayl, pastilles Micropur, électrolytes/SRO.
- `soins_medicaux` : trousse de secours, seringue d'irrigation, Steri-Strips, strapping, attelle SAM Splint/garrot CAT, antalgiques, kit digestif/antihistaminique, ordonnance personnelle (+ 3 j réserve), EpiPen/Diamox, tire-tique & ciseaux.
- `mobilite_pieds` : chaussures adaptées par terrain, chaussettes mérinos/liner/étanches, Compeed/Leukoplast/Moleskin, crème Nok anti-frottements, bâtons, orthèses.
- `hygiene_sanitaire` & `menstruel_intime` : brosse/dentifrice, savon biodégradable (> 60 m des cours d'eau), serviette microfibre, gel hydroalcoolique, pelle sanitaire LNT + sac pack-out, urinal féminin / Kula Cloth, kit soins menstruels (coupe/culotte/tampons/sacs opaques).
- `vision_audition` : lunettes de soleil Cat. 3 / Cat. 4 glacier, lunettes de vue de rechange / lentilles / solution, masque ski jour blanc, bouchons d'oreilles.
- `identite_legal` : passeport (> 6 mois), visas/ESTA, permis international, CEAM/assurance rapatriement-secours montagne, cartes bancaires séparées, espèces, pochette RFID.

### 4.3 Compatibilité bagage avion (`cabinAllowed`)
Chaque objet indique explicitement :
- `'oui'` : cabine ou soute.
- `'cabine_uniquement'` : batteries lithium / powerbanks `< 100 Wh`, frontales/DVA/balises lithium, médicaments sur ordonnance, documents, optique/photo, lunettes de vue.
- `'soute_uniquement'` : couteaux/multitools, bâtons de marche, sardines/arceaux de tente, crampons, piolets, pelles/sondes, outils vélo, skis, raquettes.
- `'reglemente'` : cartouches de gaz (interdites en avion → achat sur place), spray anti-ours (achat local), sac airbag avalanche (déclaration compagnie).

---

## 5. Recettes d'utilisation dans le code LKDV

```ts
import {
  LKDV_GEAR_TAXONOMY,
  SHOP_CATEGORIES,
  buildAiTaxonomyPromptCompact,
  getGearTree,
  queryGearItems,
  resolveCanonicalGearItem,
} from '@/lib/materiel/taxonomy';

// 1. Prompt système IA (Compas V6 / Kit Studio) : l'IA pioche EN PRIORITÉ les IDs exacts
const aiCatalog = buildAiTaxonomyPromptCompact({
  activities: ['rando_trek', 'bivouac_camping'],
  climates: ['froid', 'pluie_humide'],
});

// 2. Résolution floue d'un article saisi par l'utilisateur ou d'un produit Boutique
const canonical = resolveCanonicalGearItem('Veste Gore-Tex 3 couches');
// -> { id: 'veste_hardshell_3_couches', categoryId: 'vetements', weightGramsRange: [280, 420, 620], ... }

// 3. Filtre déterministe pour générer le kit parfait sans angle mort
const vitalColdItems = queryGearItems({
  activities: ['ski_rando_neige'],
  climates: ['neige_glace'],
  necessities: ['vital'],
});

// 4. Arbre hiérarchique complet pour les sélecteurs Boutique / Admin / Kit Studio
const tree = getGearTree();
```

---

## 6. Gouvernance & Évolution

1. **Ne jamais recréer une liste ad-hoc de catégories matériel/vêtements** dans un composant, un tiroir Admin ou un moteur IA : toujours importer depuis `@/lib/materiel/taxonomy`.
2. **Pour ajouter un nouveau type d'objet** : l'ajouter dans le fichier `items/*.ts` correspondant avec un `id` unique en `snake_case`, au moins 2 `aliases`, une fourchette de poids réaliste, `climates`, `activities`, `shopCategory` et `cabinAllowed`.
3. **Validation obligatoire** : exécuter `npx vitest run src/lib/materiel/taxonomy/__tests__/taxonomy.test.ts` après tout ajout (vérifie l'intégrité référentielle 100 % et les bornes de poids).
