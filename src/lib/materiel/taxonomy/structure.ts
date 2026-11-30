import type {
  GearCategory,
  GearSubSubcategory,
  GearSubcategory,
  ShopCategoryLabel,
} from './types';

export const SHOP_CATEGORIES: readonly ShopCategoryLabel[] = [
  'Sacs à dos',
  'Tentes & Bivouac',
  'Couchage',
  'Vêtements techniques',
  'Chaussures',
  'Cuisine & Hydratation',
  'Électronique & Orientation',
  'Sécurité & Pharmacie',
  'Équipement du sac',
] as const;

/**
 * 20 Catégories Maîtres couvrant 100 % des vêtements, équipements, outils,
 * sports spécialisés et nécessités physiques du voyage et de l'outdoor.
 */
export const GEAR_CATEGORIES: readonly GearCategory[] = [
  {
    id: 'vetements',
    label: 'Vêtements & Système Multicouches',
    shortLabel: 'Vêtements',
    description: 'Sous-vêtements, couches 1/2/3/expédition, bas, extrémités, aquatique et tenue urbaine/voyage.',
    icon: 'Shirt',
    defaultShopCategory: 'Vêtements techniques',
    order: 1,
  },
  {
    id: 'chaussures_pieds',
    label: 'Chaussures, Chaussettes & Pieds',
    shortLabel: 'Chaussures',
    description: 'Chaussures de rando, trail, alpinisme, vélo, nautique, bivouac, ville, chaussettes, guêtres et semelles.',
    icon: 'Footprints',
    defaultShopCategory: 'Chaussures',
    order: 2,
  },
  {
    id: 'portage_bagagerie',
    label: 'Portage, Sacs & Bagagerie',
    shortLabel: 'Portage',
    description: 'Sacs à dos techniques, gilets trail, sacs étanches, bagages voyage, cubes d’organisation et compression.',
    icon: 'Backpack',
    defaultShopCategory: 'Sacs à dos',
    order: 3,
  },
  {
    id: 'abri_bivouac',
    label: 'Abris, Tentes & Bivouac',
    shortLabel: 'Abri',
    description: 'Tentes 3/4 saisons et ultralight, tarps, hamacs, sursacs bivy, tentes de toit et accessoires de montage.',
    icon: 'Tent',
    defaultShopCategory: 'Tentes & Bivouac',
    order: 4,
  },
  {
    id: 'couchage_repos',
    label: 'Couchage & Récupération',
    shortLabel: 'Couchage',
    description: 'Sacs de couchage, quilts, draps, matelas isolants (R-value), oreillers et confort du sommeil.',
    icon: 'BedDouble',
    defaultShopCategory: 'Couchage',
    order: 5,
  },
  {
    id: 'cuisine_feu',
    label: 'Cuisine, Réchauds & Feu',
    shortLabel: 'Cuisine',
    description: 'Réchauds gaz/alcool/bois/multicombustible, combustibles, popotes, couverts, café et allumage.',
    icon: 'Flame',
    defaultShopCategory: 'Cuisine & Hydratation',
    order: 6,
  },
  {
    id: 'hydratation_eau',
    label: 'Hydratation & Traitement de l’Eau',
    shortLabel: 'Hydratation',
    description: 'Gourdes, flasques, poches à eau, filtres mécaniques, purificateurs UV et traitement chimique.',
    icon: 'Droplets',
    defaultShopCategory: 'Cuisine & Hydratation',
    order: 7,
  },
  {
    id: 'nutrition_vivres',
    label: 'Nutrition, Vivres & Conservation',
    shortLabel: 'Nutrition',
    description: 'Repas lyophilisés, rations d’effort, électrolytes, stockage alimentaire et protection faune/ours.',
    icon: 'Utensils',
    defaultShopCategory: 'Cuisine & Hydratation',
    order: 8,
  },
  {
    id: 'sante_premiers_secours',
    label: 'Santé, Pharmacie & Premiers Secours',
    shortLabel: 'Santé',
    description: 'Traumatologie, soin des plaies et ampoules, médicaments OTC/ordonnance, allergies et altitude.',
    icon: 'HeartPulse',
    defaultShopCategory: 'Sécurité & Pharmacie',
    order: 9,
  },
  {
    id: 'hygiene_necessites_physiques',
    label: 'Hygiène, Soins Corporels & Nécessités Physiques',
    shortLabel: 'Hygiène & Corps',
    description: 'Toilette biodégradable, sanitaire LNT, soins menstruels/intimes, protection solaire/insectes, vision et audition.',
    icon: 'Sparkles',
    defaultShopCategory: 'Sécurité & Pharmacie',
    order: 10,
  },
  {
    id: 'securite_survie',
    label: 'Sécurité, Survie & Signalisation',
    shortLabel: 'Sécurité',
    description: 'Survie thermique, balises satellite/PLB, signalisation sonore/visuelle, protection faune et défense terrain.',
    icon: 'ShieldAlert',
    defaultShopCategory: 'Sécurité & Pharmacie',
    order: 11,
  },
  {
    id: 'outils_reparation',
    label: 'Outils, Coutellerie & Réparation Terrain',
    shortLabel: 'Outils',
    description: 'Couteaux, pinces multifonctions, bâtons de marche, rubans adhésifs techniques, couture, colles et pièces.',
    icon: 'Wrench',
    defaultShopCategory: 'Équipement du sac',
    order: 12,
  },
  {
    id: 'electronique_energie',
    label: 'Électronique, Éclairage & Énergie',
    shortLabel: 'Énergie',
    description: 'Lampes frontales/lanternes, batteries externes, panneaux solaires, chargeurs, adaptateurs et câbles.',
    icon: 'BatteryCharging',
    defaultShopCategory: 'Électronique & Orientation',
    order: 13,
  },
  {
    id: 'navigation_optique_photo',
    label: 'Navigation, Optique & Photo / Vidéo',
    shortLabel: 'Nav & Photo',
    description: 'Cartes papier, boussoles, GPS/montres, jumelles/longues-vues, boîtiers photo, action-cams et drones.',
    icon: 'Compass',
    defaultShopCategory: 'Électronique & Orientation',
    order: 14,
  },
  {
    id: 'montagne_vertical_neige',
    label: 'Montagne, Alpinisme, Escalade & Neige',
    shortLabel: 'Alpi & Neige',
    description: 'Glacier, crampons, piolets, escalade, via ferrata, ski de rando, sécurité avalanche (DVA/pelle/sonde) et raquettes.',
    icon: 'Mountain',
    defaultShopCategory: 'Équipement du sac',
    order: 15,
  },
  {
    id: 'velo_bikepacking',
    label: 'Vélo, Gravel & Bikepacking',
    shortLabel: 'Vélo',
    description: 'Sacoches bikepacking/cyclotourisme, sécurité cycliste, outillage mécanique, crevaison et pièces de rechange.',
    icon: 'Bike',
    defaultShopCategory: 'Équipement du sac',
    order: 16,
  },
  {
    id: 'nautique_aquatique',
    label: 'Nautisme, Pagaie, Plongée & Surf',
    shortLabel: 'Nautique',
    description: 'Kayak, packraft, SUP, sécurité flottaison, plongée/snorkeling, surf et bagagerie 100 % submersible.',
    icon: 'Waves',
    defaultShopCategory: 'Équipement du sac',
    order: 17,
  },
  {
    id: 'vanlife_roadtrip',
    label: 'Vanlife, Roadtrip & Overland',
    shortLabel: 'Vanlife',
    description: 'Désensablage/dépannage véhicule, électricité autonome 12V/220V, eau/glacière et aménagement camp véhicule.',
    icon: 'Car',
    defaultShopCategory: 'Équipement du sac',
    order: 18,
  },
  {
    id: 'voyage_documents_nomade',
    label: 'Voyage International, Documents & Nomade Digital',
    shortLabel: 'Voyage & Docs',
    description: 'Identité, visas, assurances, argent/cartes, sécurité antivol, confort transport et bureautique nomade.',
    icon: 'FileCheck',
    defaultShopCategory: 'Équipement du sac',
    order: 19,
  },
  {
    id: 'famille_animaux_accessibilite',
    label: 'Famille, Bébé, Chien d’Aventure & Accessibilité',
    shortLabel: 'Famille & Chien',
    description: 'Porte-bébé rando, équipement enfant, harnais/bât/soins chien d’aventure, pêche/bushcraft et aides mobilité.',
    icon: 'Users',
    defaultShopCategory: 'Équipement du sac',
    order: 20,
  },
] as const;

/** Sous-catégories canoniques (Niveau 2). */
export const GEAR_SUBCATEGORIES: readonly GearSubcategory[] = [
  // 1. Vêtements
  { id: 'vet_sous_vetements', categoryId: 'vetements', label: 'Sous-vêtements & Maintien', description: 'Slips, boxers, brassières sport, chaussettes techniques de maintien.', order: 1 },
  { id: 'vet_couche_1_base', categoryId: 'vetements', label: 'Couche 1 — Base & Thermorégulation', description: 'T-shirts techniques, mérinos, hauts et collants thermiques au contact de la peau.', order: 2 },
  { id: 'vet_couche_2_isolation', categoryId: 'vetements', label: 'Couche 2 — Isolation Active & Statique', description: 'Polaires, grid-fleece, isolants actifs synthétiques, doudounes duvet/synthétique et parkas expédition.', order: 3 },
  { id: 'vet_couche_3_protection', categoryId: 'vetements', label: 'Couche 3 — Protection Intempéries', description: 'Hardshells imper-respirantes, softshells, coupe-vent ultralégers, ponchos et surpantalons.', order: 4 },
  { id: 'vet_bas', categoryId: 'vetements', label: 'Bas — Pantalons, Shorts & Collants', description: 'Pantalons de trekking, modulables, shorts, cuissards, collants trail et salopettes alpines.', order: 5 },
  { id: 'vet_tete_cou', categoryId: 'vetements', label: 'Tête, Visage & Cou', description: 'Casquettes, chapeaux UV, bonnets, cagoules, tours de cou Buff et masques grand froid.', order: 6 },
  { id: 'vet_mains', categoryId: 'vetements', label: 'Mains — Système Gants & Moufles', description: 'Sous-gants, gants actifs, gants imperméables, moufles expédition, gants vélo/via ferrata.', order: 7 },
  { id: 'vet_aquatique_plage', categoryId: 'vetements', label: 'Vêtements Aquatiques & Néoprène', description: 'Maillots, lycras anti-UV, combinaisons néoprène/étanches et ponchos de change.', order: 8 },
  { id: 'vet_urbain_voyage', categoryId: 'vetements', label: 'Tenue Voyage, Ville & Sommeil', description: 'Chemises anti-UV/voyage, robes/tenues polyvalentes, pyjama thermique et tenue de rechange.', order: 9 },

  // 2. Chaussures & pieds
  { id: 'chau_rando_trek', categoryId: 'chaussures_pieds', label: 'Randonnée, Trek & Approche', description: 'Tiges basses, mid, hautes et chaussures d’approche rocheuse.', order: 1 },
  { id: 'chau_trail_course', categoryId: 'chaussures_pieds', label: 'Trail Running & Course', description: 'Chaussures de trail, crampons de course et chaussures route.', order: 2 },
  { id: 'chau_alpinisme_neige', categoryId: 'chaussures_pieds', label: 'Alpinisme, Glacier & Hiver', description: 'Chaussures cramponnables semi-rigides/rigides, doubles coques, après-ski et bottes polaires.', order: 3 },
  { id: 'chau_specialisees', categoryId: 'chaussures_pieds', label: 'Vélo, Escalade, Nautique & Camp', description: 'Chaussures vélo auto/plates, chaussons escalade, chaussons néoprène, sandales et chaussures bivouac/ville.', order: 4 },
  { id: 'chau_chaussettes_guetres', categoryId: 'chaussures_pieds', label: 'Chaussettes, Guêtres & Accessoires Pieds', description: 'Chaussettes mérinos/liner/ski/étanches, guêtres basses/hautes, semelles, lacets et chaufferettes.', order: 5 },

  // 3. Portage & bagagerie
  { id: 'port_sacs_dos', categoryId: 'portage_bagagerie', label: 'Sacs à Dos Techniques', description: 'Du gilet trail 5 L au sac d’expédition 90 L et sac airbag avalanche.', order: 1 },
  { id: 'port_voyage_bagages', categoryId: 'portage_bagagerie', label: 'Bagages de Voyage & Transport', description: 'Sacs duffel, valises cabine/soute, sacs banane/bandoulière et housses transport.', order: 2 },
  { id: 'port_organisation_etancheite', categoryId: 'portage_bagagerie', label: 'Organisation, Étanchéité & Compression', description: 'Sacs étanches (dry bags), cubes de rangement, sacs de compression, housses pluie et sangles.', order: 3 },

  // 4. Abri & bivouac
  { id: 'abri_tentes', categoryId: 'abri_bivouac', label: 'Tentes de Bivouac & Expédition', description: 'Tentes autoportantes, tunnels, ultralight sur bâtons, 4 saisons et familiales.', order: 1 },
  { id: 'abri_minimaliste_hamac', categoryId: 'abri_bivouac', label: 'Tarps, Hamacs & Sursacs Bivy', description: 'Tarps ultralégers, hamacs complets, moustiquaires et sursacs imper-respirants.', order: 2 },
  { id: 'abri_accessoires', categoryId: 'abri_bivouac', label: 'Accessoires d’Abri & Campement', description: 'Footprints, sardines neige/sable/titane, haubans réfléchissants, maillet et tapis de camp.', order: 3 },

  // 5. Couchage & repos
  { id: 'couch_sacs_quilts', categoryId: 'couchage_repos', label: 'Sacs de Couchage & Quilts', description: 'Duvet ou synthétique (été, 3 saisons, hiver, expédition), quilts ultralight et draps de sac.', order: 1 },
  { id: 'couch_matelas', categoryId: 'couchage_repos', label: 'Matelas & Isolation Sol (R-Value)', description: 'Matelas mousse alvéolée, autogonflants, gonflables isolés R>4 et sacs-pompes.', order: 2 },
  { id: 'couch_confort_sommeil', categoryId: 'couchage_repos', label: 'Confort Nocturne & Récupération', description: 'Oreillers gonflables, chaussons duvet de bivouac, masque de nuit, bouillotte et rouleau de récupération.', order: 3 },

  // 6. Cuisine & feu
  { id: 'cuis_rechauds', categoryId: 'cuisine_feu', label: 'Réchauds & Combustibles', description: 'Gaz à vis/système intégré, alcool, bois/titane, multicombustible, réchaud camp et pare-vent.', order: 1 },
  { id: 'cuis_vaisselle', categoryId: 'cuisine_feu', label: 'Popotes, Ustensiles & Café', description: 'Popotes titane/alu, poêles, bols, tasses isothermes, couverts, couteau cuisine et cafetière nomade.', order: 2 },
  { id: 'cuis_allumage_entretien', categoryId: 'cuisine_feu', label: 'Allumage & Vaisselle Terrain', description: 'Briquet tempête, firesteel, allumettes étanches, éponge, liquide biodégradable et torchon.', order: 3 },

  // 7. Hydratation & eau
  { id: 'hydr_contenants', categoryId: 'hydratation_eau', label: 'Gourdes, Flasques & Poches à Eau', description: 'Gourdes inox/Tritan/isothermes, soft flasks trail, poches hydratation et réservoirs souples de camp.', order: 1 },
  { id: 'hydr_traitement', categoryId: 'hydratation_eau', label: 'Filtration & Purification de l’Eau', description: 'Filtres fibres creuses, pompes céramiques, gravité, purificateurs UV et pastilles micropur.', order: 2 },

  // 8. Nutrition & vivres
  { id: 'nutr_repas_effort', categoryId: 'nutrition_vivres', label: 'Repas, Rations & Nutrition Sportive', description: 'Lyophilisés, déshydratés, barres/gels énergétiques, électrolytes et condiments de voyage.', order: 1 },
  { id: 'nutr_conservation', categoryId: 'nutrition_vivres', label: 'Stockage Alimentaire & Protection Faune', description: 'Boîtes hermétiques, sacs zip, sacs anti-odeurs, bidon anti-ours et corde de suspension.', order: 2 },

  // 9. Santé & premiers secours
  { id: 'sant_plaies_trauma', categoryId: 'sante_premiers_secours', label: 'Plaies, Traumatologie & Ampoules', description: 'Seringue irrigation, antiseptiques, compresses, Steri-Strips, pansements ampoules, attelle SAM et garrot.', order: 1 },
  { id: 'sant_medicaments', categoryId: 'sante_premiers_secours', label: 'Médicaments, Allergies & Altitude', description: 'Antalgiques, antihistaminiques, antidiarrhéiques, sels de réhydratation, ordonnances, EpiPen et mal des montagnes.', order: 2 },
  { id: 'sant_instruments_secours', categoryId: 'sante_premiers_secours', label: 'Instruments Médicaux & Protection Secouriste', description: 'Pince à tiques/échardes, ciseaux Jesco, gants nitrile, masque RCP, thermomètre et fiche médicale.', order: 3 },

  // 10. Hygiène & nécessités physiques
  { id: 'hyg_toilette_corps', categoryId: 'hygiene_necessites_physiques', label: 'Hygiène Corporelle & Bucco-Dentaire', description: 'Savon/shampoing solide biodégradable, brosse à dents, dentifrice, déodorant, serviette microfibre et gel hydroalcoolique.', order: 1 },
  { id: 'hyg_sanitaire_lnt', categoryId: 'hygiene_necessites_physiques', label: 'Sanitaire Terrain (Leave No Trace)', description: 'Pelle à excréments, papier biodégradable, sacs déchets étanches, lingettes, urinal féminin et douche solaire.', order: 2 },
  { id: 'hyg_menstruel_intime', categoryId: 'hygiene_necessites_physiques', label: 'Soins Menstruels, Intimes & Dermatologiques', description: 'Coupe menstruelle, culottes menstruelles, tampons/serviettes, sacs pack-out opaques, baume anti-frottements et crème pieds.', order: 3 },
  { id: 'hyg_solaire_insectes', categoryId: 'hygiene_necessites_physiques', label: 'Protection Solaire, Froid & Anti-Insectes', description: 'Crème solaire SPF50+ reef-safe, stick lèvres SPF, répulsif DEET/Icaridine, moustiquaire de tête et après-piqûres.', order: 4 },
  { id: 'hyg_vision_audition', categoryId: 'hygiene_necessites_physiques', label: 'Vision, Lunettes, Lentilles & Audition', description: 'Lunettes de vue de rechange, lentilles/solution, lunettes soleil Cat.3/Cat.4 glacier, bouchons d’oreilles et gouttes yeux.', order: 5 },

  // 11. Sécurité, survie & signalisation
  { id: 'secu_survie_thermique', categoryId: 'securite_survie', label: 'Survie Thermique & Abri d’Urgence', description: 'Couverture de survie, sac bivy d’urgence, abri collectif Bothy bag et chaufferettes chimiques.', order: 1 },
  { id: 'secu_signalisation_balises', categoryId: 'securite_survie', label: 'Signalisation & Balises de Détresse', description: 'Sifflet de détresse, miroir de signalisation, balise satellite bidirectionnelle (inReach), PLB, fusées et gilet haute visibilité.', order: 2 },
  { id: 'secu_faune_environnement', categoryId: 'securite_survie', label: 'Protection Faune & Risques Environnement', description: 'Spray anti-ours, clochette, lampe UV scorpions, masque poussière/cendres FFP2 et détecteur CO.', order: 3 },

  // 12. Outils & réparation
  { id: 'out_coutellerie_multitools', categoryId: 'outils_reparation', label: 'Couteaux, Multitools & Bâtons', description: 'Couteau pliant/suisse, pince multifonction, scie pliante, hachette bushcraft et bâtons de marche/trekking.', order: 1 },
  { id: 'out_reparation_terrain', categoryId: 'outils_reparation', label: 'Kit Réparation Textile, Matelas & Matériel', description: 'Tenacious Tape, duct tape, rustines matelas, kit couture + fil dentaire, colliers Rilsan, colle Seam Grip, manchon arceau et paracorde.', order: 2 },

  // 13. Électronique & énergie
  { id: 'elec_eclairage', categoryId: 'electronique_energie', label: 'Éclairage — Frontales & Lanternes', description: 'Lampe frontale rechargeable/piles, lampe torche tactique, lanterne de camp et balise lumineuse sac.', order: 1 },
  { id: 'elec_energie_recharge', categoryId: 'electronique_energie', label: 'Batteries, Solaire & Recharge', description: 'Batterie externe (powerbank), panneau solaire pliable, chargeur GaN multiports, adaptateur universel, câbles et piles lithium.', order: 2 },
  { id: 'elec_communication_audio', categoryId: 'electronique_energie', label: 'Téléphonie, Radio & Audio', description: 'Smartphone + coque étanche, talkie-walkie PMR/VHF, écouteurs antibruit et balise AirTag/traceur bagage.', order: 3 },

  // 14. Navigation, optique & photo
  { id: 'nav_orientation', categoryId: 'navigation_optique_photo', label: 'Orientation & Instrumentation', description: 'Carte topo papier + porte-carte étanche, boussole à plaquette/visée, GPS portable, montre GPS sport et altimètre.', order: 1 },
  { id: 'nav_optique_nature', categoryId: 'navigation_optique_photo', label: 'Optique d’Observation & Naturalisme', description: 'Jumelles compactes, monoculaire, longue-vue, loupe botanique et carnet de terrain imperméable.', order: 2 },
  { id: 'nav_photo_video', categoryId: 'navigation_optique_photo', label: 'Photo, Vidéo & Drone', description: 'Boîtier hybride/reflex, objectifs, action-cam, drone compact, trépied carbone, filtres CPL/ND, cartes SD, disque SSD et kit nettoyage.', order: 3 },

  // 15. Montagne, vertical & neige
  { id: 'mont_alpinisme_glacier', categoryId: 'montagne_vertical_neige', label: 'Alpinisme & Sécurité Glacier', description: 'Crampons acier/alu, piolet marche/technique, broches à glace, poulie/kit crevasse et corde dynamique/glacier.', order: 1 },
  { id: 'mont_escalade_via_ferrata', categoryId: 'montagne_vertical_neige', label: 'Escalade & Via Ferrata', description: 'Baudrier, casque UIAA, longe via ferrata absorbeur, dégaines, assureur, mousquetons à vis, magnésie et crash-pad.', order: 2 },
  { id: 'mont_ski_avalanche_raquettes', categoryId: 'montagne_vertical_neige', label: 'Ski de Rando, Avalanche & Raquettes', description: 'DVA 3 antennes, pelle métallique, sonde, skis/peaux/couteaux, masque ski, raquettes à neige et pulka.', order: 3 },

  // 16. Vélo & bikepacking
  { id: 'velo_bagagerie', categoryId: 'velo_bikepacking', label: 'Bagagerie Bikepacking & Cyclotourisme', description: 'Sacoche de selle, cadre, guidon, top-tube, sacoches porte-bagages imperméables et porte-bidons/fork cages.', order: 1 },
  { id: 'velo_mecanique_securite', categoryId: 'velo_bikepacking', label: 'Mécanique, Crevaison & Sécurité Vélo', description: 'Casque vélo, éclairages AV/AR, antivol U/pliable, pompe/CO2, démonte-pneus, chambres, mèches tubeless, dérive-chaîne, maillon rapide et lubrifiant.', order: 2 },

  // 17. Nautique & aquatique
  { id: 'naut_embarcation_pagaie', categoryId: 'nautique_aquatique', label: 'Embarcations, Pagaies & Sécurité Eau', description: 'Packraft/kayak/SUP, pagaie démontable, gilet d’aide à la flottabilité (PFD), corde de lancer, écope, leash et bidon étanche.', order: 1 },
  { id: 'naut_plongee_surf', categoryId: 'nautique_aquatique', label: 'Plongée, Snorkeling & Surf', description: 'Masque, tuba, palmes, ordinateur de plongée, parachute de palier (SMB), lampe étanche, planche surf/wax et sac filet.', order: 2 },

  // 18. Vanlife & roadtrip
  { id: 'van_depannage_overland', categoryId: 'vanlife_roadtrip', label: 'Dépannage, Sécurité Route & Overland', description: 'Plaques de désensablage, sangle cinétique, compresseur 12V, booster batterie, cric/roue secours, triangle/gilet, chaînes neige et jerrican.', order: 1 },
  { id: 'van_habitat_autonomie', categoryId: 'vanlife_roadtrip', label: 'Habitat Mobile, Énergie & Camp Véhicule', description: 'Station électrique portable (EcoFlow/Bluetti), glacière à compression 12V, occultants thermiques, auvent, chaises/table pliantes, cales de niveau et toilettes sèches.', order: 2 },

  // 19. Voyage international, documents & nomade digital
  { id: 'voy_documents_finances', categoryId: 'voyage_documents_nomade', label: 'Documents Officiels, Assurances & Finances', description: 'Passeport, CNI, visas/ESTA, permis international, carte vitale/CEAM, attestation assurance, carnet vaccins, cartes bancaires, espèces et pochette RFID.', order: 1 },
  { id: 'voy_securite_confort_transport', categoryId: 'voyage_documents_nomade', label: 'Sécurité Bagages & Confort Transport', description: 'Cadenas TSA, câble antivol, coussin nuque avion, bas de contention vol long-courrier, pèse-bagage et étiquettes bagage.', order: 2 },
  { id: 'voy_nomade_digital', categoryId: 'voyage_documents_nomade', label: 'Bureautique & Nomade Digital', description: 'Ordinateur portable + housse, support ergonomique, souris/clavier compact, routeur 4G/5G ou eSIM et hub USB-C.', order: 3 },

  // 20. Famille, animaux & accessibilité
  { id: 'fam_bebe_enfant', categoryId: 'famille_animaux_accessibilite', label: 'Bébé & Enfant en Aventure', description: 'Porte-bébé dorsal de randonnée, pare-soleil, sac de couchage enfant, couches/lingettes nomades et protection auditive enfant.', order: 1 },
  { id: 'fam_chien_aventure', categoryId: 'famille_animaux_accessibilite', label: 'Chien d’Aventure & Canirando', description: 'Harnais traction/bât, laisse amortisseur + ceinture canirando, gamelle pliable, bottines protection coussinets, baume et trousse secours canine.', order: 2 },
  { id: 'fam_peche_bushcraft_mobilite', categoryId: 'famille_animaux_accessibilite', label: 'Pêche Nomade, Bushcraft & Accessibilité', description: 'Canne tenkara/télescopique, boîte leurres, kit allume-feu naturel, orthèses/genouillères sport et aides mobilité terrain.', order: 3 },
] as const;

/** Sous-sous-catégories canoniques (Niveau 3 — précision fine pour IA, Boutique & Kit Studio). */
export const GEAR_SUB_SUBCATEGORIES: readonly GearSubSubcategory[] = [
  // Vêtements — Sous-vêtements
  { id: 'vet_sv_bas', categoryId: 'vetements', subcategoryId: 'vet_sous_vetements', label: 'Sous-vêtements bas', order: 1 },
  { id: 'vet_sv_maintien', categoryId: 'vetements', subcategoryId: 'vet_sous_vetements', label: 'Brassières & maintien', order: 2 },

  // Vêtements — Couche 1
  { id: 'vet_c1_merinos', categoryId: 'vetements', subcategoryId: 'vet_couche_1_base', label: 'Base laine mérinos', order: 1 },
  { id: 'vet_c1_synthetique', categoryId: 'vetements', subcategoryId: 'vet_couche_1_base', label: 'Base synthétique respirante', order: 2 },
  { id: 'vet_c1_anti_uv', categoryId: 'vetements', subcategoryId: 'vet_couche_1_base', label: 'Hauts anti-UV & désert/tropical', order: 3 },
  { id: 'vet_c1_collant_thermique', categoryId: 'vetements', subcategoryId: 'vet_couche_1_base', label: 'Collants & bas thermiques', order: 4 },

  // Vêtements — Couche 2
  { id: 'vet_c2_polaire', categoryId: 'vetements', subcategoryId: 'vet_couche_2_isolation', label: 'Polaires & Grid-Fleece', order: 1 },
  { id: 'vet_c2_active', categoryId: 'vetements', subcategoryId: 'vet_couche_2_isolation', label: 'Isolation active respirante (Alpha/PrimaLoft)', order: 2 },
  { id: 'vet_c2_doudoune_duvet', categoryId: 'vetements', subcategoryId: 'vet_couche_2_isolation', label: 'Doudounes & gilets duvet', order: 3 },
  { id: 'vet_c2_doudoune_synth', categoryId: 'vetements', subcategoryId: 'vet_couche_2_isolation', label: 'Doudounes synthétiques (humide)', order: 4 },
  { id: 'vet_c2_expedition', categoryId: 'vetements', subcategoryId: 'vet_couche_2_isolation', label: 'Parkas & combinaisons grand froid', order: 5 },

  // Vêtements — Couche 3
  { id: 'vet_c3_hardshell', categoryId: 'vetements', subcategoryId: 'vet_couche_3_protection', label: 'Vestes Hardshell imper-respirantes', order: 1 },
  { id: 'vet_c3_softshell', categoryId: 'vetements', subcategoryId: 'vet_couche_3_protection', label: 'Vestes Softshell respirantes', order: 2 },
  { id: 'vet_c3_coupe_vent', categoryId: 'vetements', subcategoryId: 'vet_couche_3_protection', label: 'Coupe-vent ultralégers & ponchos', order: 3 },
  { id: 'vet_c3_bas_pluie', categoryId: 'vetements', subcategoryId: 'vet_couche_3_protection', label: 'Surpantalons & jupes de pluie', order: 4 },

  // Vêtements — Bas
  { id: 'vet_bas_trek', categoryId: 'vetements', subcategoryId: 'vet_bas', label: 'Pantalons de randonnée & trekking', order: 1 },
  { id: 'vet_bas_shorts', categoryId: 'vetements', subcategoryId: 'vet_bas', label: 'Shorts & cuissards', order: 2 },
  { id: 'vet_bas_alpin_hiver', categoryId: 'vetements', subcategoryId: 'vet_bas', label: 'Pantalons alpins, ski & grand froid', order: 3 },

  // Vêtements — Tête & cou
  { id: 'vet_tc_soleil', categoryId: 'vetements', subcategoryId: 'vet_tete_cou', label: 'Protection soleil & UV', order: 1 },
  { id: 'vet_tc_froid', categoryId: 'vetements', subcategoryId: 'vet_tete_cou', label: 'Protection froid & vent', order: 2 },

  // Vêtements — Mains
  { id: 'vet_mains_froid', categoryId: 'vetements', subcategoryId: 'vet_mains', label: 'Système 3 couches froid (sous-gants → moufles)', order: 1 },
  { id: 'vet_mains_technique', categoryId: 'vetements', subcategoryId: 'vet_mains', label: 'Gants spécialisés (vélo, via ferrata, eau)', order: 2 },

  // Chaussures — Chaussettes & guêtres
  { id: 'chau_chaussettes', categoryId: 'chaussures_pieds', subcategoryId: 'chau_chaussettes_guetres', label: 'Chaussettes techniques', order: 1 },
  { id: 'chau_guetres_semelles', categoryId: 'chaussures_pieds', subcategoryId: 'chau_chaussettes_guetres', label: 'Guêtres, semelles & entretien', order: 2 },

  // Portage — Sacs à dos
  { id: 'port_sac_journee', categoryId: 'portage_bagagerie', subcategoryId: 'port_sacs_dos', label: 'Gilets trail & sacs journée (5–30 L)', order: 1 },
  { id: 'port_sac_trek', categoryId: 'portage_bagagerie', subcategoryId: 'port_sacs_dos', label: 'Sacs itinérance & trek (35–65 L)', order: 2 },
  { id: 'port_sac_expedition', categoryId: 'portage_bagagerie', subcategoryId: 'port_sacs_dos', label: 'Sacs expédition, alpi & airbag (30–90 L)', order: 3 },

  // Abri — Tentes
  { id: 'abri_tente_3s', categoryId: 'abri_bivouac', subcategoryId: 'abri_tentes', label: 'Tentes 3 saisons & ultralight', order: 1 },
  { id: 'abri_tente_4s', categoryId: 'abri_bivouac', subcategoryId: 'abri_tentes', label: 'Tentes 4 saisons & expédition', order: 2 },
  { id: 'abri_tente_camp', categoryId: 'abri_bivouac', subcategoryId: 'abri_tentes', label: 'Tentes camp, famille & toit véhicule', order: 3 },

  // Couchage — Sacs & quilts
  { id: 'couch_duvet', categoryId: 'couchage_repos', subcategoryId: 'couch_sacs_quilts', label: 'Sacs & quilts duvet', order: 1 },
  { id: 'couch_synthetique', categoryId: 'couchage_repos', subcategoryId: 'couch_sacs_quilts', label: 'Sacs synthétiques & draps de sac', order: 2 },

  // Santé — Plaies & trauma
  { id: 'sant_plaies', categoryId: 'sante_premiers_secours', subcategoryId: 'sant_plaies_trauma', label: 'Désinfection, fermeture & pansements', order: 1 },
  { id: 'sant_ampoules', categoryId: 'sante_premiers_secours', subcategoryId: 'sant_plaies_trauma', label: 'Prévention & soin des ampoules', order: 2 },
  { id: 'sant_ortho', categoryId: 'sante_premiers_secours', subcategoryId: 'sant_plaies_trauma', label: 'Immobilisation & traumatologie grave', order: 3 },

  // Santé — Médicaments
  { id: 'sant_med_otc', categoryId: 'sante_premiers_secours', subcategoryId: 'sant_medicaments', label: 'Médicaments usuels (OTC)', order: 1 },
  { id: 'sant_med_spec', categoryId: 'sante_premiers_secours', subcategoryId: 'sant_medicaments', label: 'Ordonnance, allergies graves & altitude', order: 2 },

  // Montagne — Ski & avalanche
  { id: 'mont_avalanche', categoryId: 'montagne_vertical_neige', subcategoryId: 'mont_ski_avalanche_raquettes', label: 'Trilogie sécurité avalanche', order: 1 },
  { id: 'mont_glisse_progression', categoryId: 'montagne_vertical_neige', subcategoryId: 'mont_ski_avalanche_raquettes', label: 'Ski de rando, splitboard & raquettes', order: 2 },
] as const;
