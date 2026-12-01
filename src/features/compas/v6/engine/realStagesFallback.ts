/**
 * Moteur de circuits géographiques réels pour Compas V6.
 *
 * Garantit qu'aucune destination au monde (pays entier comme le Chili, le Japon ou l'Islande,
 * ou massif local) ne retombe jamais sur un motif géométrique artificiel (« zigzag en V »).
 *
 * 1. Circuits réels multi-régions (villes, parcs nationaux, refuges et coordonnées WGS84 exactes)
 *    adaptés dynamiquement à la durée demandée (`durationDays`, de 1 à 21 jours).
 * 2. Fallback universel sur les vrais lieux/POIs autour de la destination, ordonnés en boucle
 *    angulaire fluide (jamais d'aller-retour en dents de scie).
 */

import type { CompasV6BookingOffer, CompasV6Day, CompasV6Plan } from '../types';

export interface RealStageSeed {
  place: string;
  lat: number;
  lon: number;
  move: string;
  note: string;
  stayKind?: 'bivouac' | 'refuge' | 'hebergement';
}

interface CuratedCircuit {
  match: RegExp;
  countryCodes?: string[];
  stops: RealStageSeed[];
}

const CURATED_CIRCUITS: CuratedCircuit[] = [
  {
    match: /\b(lisbonne|lisbon|lisboa|sintra|cascais)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Lisbonne — Alfama & Baixa', lat: 38.7117, lon: -9.1303, move: 'marche', note: 'Quartier historique d’Alfama, Tram 28 & château São Jorge', stayKind: 'hebergement' },
      { place: 'Belém & LX Factory', lat: 38.6916, lon: -9.216, move: 'train', note: 'Tour de Belém, Monastère des Hiéronymites & rives du Tage', stayKind: 'hebergement' },
      { place: 'Sintra — Palais de Pena & Quinta da Regaleira', lat: 38.7979, lon: -9.3906, move: 'train', note: 'Train depuis Rossio (40 min) · palais romantiques & forêt', stayKind: 'hebergement' },
      { place: 'Cabo da Roca & Cascais', lat: 38.6979, lon: -9.4215, move: 'marche', note: 'Sentier côtier atlantique, falaises & port de Cascais', stayKind: 'hebergement' },
      { place: 'Setúbal & Parc naturel d’Arrábida', lat: 38.5244, lon: -8.8882, move: 'train', note: 'Crêtes calcaires, criques turquoise & réserve naturelle', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(portugal|porto|algarve|alentejo)\b/i,
    countryCodes: ['PT'],
    stops: [
      { place: 'Lisbonne — Alfama & Baixa', lat: 38.7117, lon: -9.1303, move: 'marche', note: 'Quartier historique d’Alfama, Tram 28 & château São Jorge', stayKind: 'hebergement' },
      { place: 'Sintra & Cabo da Roca', lat: 38.7979, lon: -9.3906, move: 'train', note: 'Palais de Pena & falaises atlantiques', stayKind: 'hebergement' },
      { place: 'Évora (Alentejo)', lat: 38.5714, lon: -7.9135, move: 'train', note: 'Temple romain, centre UNESCO & collines d’oliviers', stayKind: 'hebergement' },
      { place: 'Lagos & Falaises de l’Algarve', lat: 37.1028, lon: -8.673, move: 'voiture', note: 'Ponta da Piedade, criques & sentier des Sept Vallées', stayKind: 'hebergement' },
      { place: 'Coimbra', lat: 40.2033, lon: -8.4103, move: 'train', note: 'Université historique & rives du Mondego', stayKind: 'hebergement' },
      { place: 'Porto — Ribeira & Douro', lat: 41.1406, lon: -8.613, move: 'train', note: 'Pont Dom-Luís, caves de Vila Nova de Gaia & océan', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(andalousie|andalusia|s[ée]ville|grenade|malaga|ronda|cordoue)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Málaga — Alcazaba & Côte', lat: 36.7213, lon: -4.4214, move: 'train', note: 'Centre historique, musée Picasso & front de mer', stayKind: 'hebergement' },
      { place: 'Grenade & Alhambra', lat: 37.1773, lon: -3.5986, move: 'train', note: 'Palais nasrides, Albaicín & belvédère San Nicolás', stayKind: 'hebergement' },
      { place: 'Ronda & Villages Blancs', lat: 36.7462, lon: -5.1612, move: 'voiture', note: 'Puente Nuevo, gorges du Tajo & Serranía de Ronda', stayKind: 'hebergement' },
      { place: 'Séville — Alcázar & Santa Cruz', lat: 37.3891, lon: -5.9845, move: 'train', note: 'Cathédrale, Plaza de España & tapas à Triana', stayKind: 'hebergement' },
      { place: 'Cordoue — Mezquita', lat: 37.8882, lon: -4.7794, move: 'train', note: 'Grande Mosquée-Cathédrale, patios & quartier juif', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(bretagne|brittany|finist[èe]re|morbihan|saint[- ]?malo|crozon)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Saint-Malo & Dinard', lat: 48.6493, lon: -2.0257, move: 'train', note: 'Remparts intra-muros, grandes marées & côte d’Émeraude', stayKind: 'hebergement' },
      { place: 'Cap Fréhel & Fort La Latte', lat: 48.6836, lon: -2.3193, move: 'marche', note: 'GR34 sur les falaises de grès rose & landes maritimes', stayKind: 'hebergement' },
      { place: 'Côte de Granit Rose (Ploumanac’h)', lat: 48.8355, lon: -3.4856, move: 'marche', note: 'Sentier des Douaniers & chaos granitiques', stayKind: 'hebergement' },
      { place: 'Presqu’île de Crozon (Cap de la Chèvre)', lat: 48.1683, lon: -4.5546, move: 'marche', note: 'Anse de l’Île Vierge & falaises atlantiques', stayKind: 'hebergement' },
      { place: 'Quimper & Pointe du Raz', lat: 48.0394, lon: -4.741, move: 'marche', note: 'Grand Site de France & centre historique breton', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(alsace|strasbourg|colmar|riquewihr|vosges)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Strasbourg — Petite France', lat: 48.5839, lon: 7.7455, move: 'train', note: 'Cathédrale gothique, canaux & winstubs traditionnelles', stayKind: 'hebergement' },
      { place: 'Obernai & Mont Sainte-Odile', lat: 48.4622, lon: 7.4822, move: 'train', note: 'Remparts médiévaux & panorama sur la plaine d’Alsace', stayKind: 'hebergement' },
      { place: 'Riquewihr & Kaysersberg', lat: 48.1665, lon: 7.2974, move: 'bus', note: 'Route des Vins, maisons à colombages & vignobles grands crus', stayKind: 'hebergement' },
      { place: 'Colmar & Eguisheim', lat: 48.0794, lon: 7.3585, move: 'train', note: 'Petite Venise, musée Unterlinden & village médiéval', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(slov[ée]nie|slovenia|bled|bohinj|triglav|ljubljana|so[čc]a)\b/i,
    countryCodes: ['SI'],
    stops: [
      { place: 'Lac de Bled & Château', lat: 46.3636, lon: 14.0938, move: 'train', note: 'Îlot du lac, belvédère d’Ojstrica & gorges de Vintgar', stayKind: 'hebergement' },
      { place: 'Lac de Bohinj (Parc du Triglav)', lat: 46.2839, lon: 13.8608, move: 'bus', note: 'Cascade Savica, eaux turquoise & sentiers des Alpes juliennes', stayKind: 'hebergement' },
      { place: 'Col de Vršič & Vallée de la Soča', lat: 46.4336, lon: 13.7436, move: 'voiture', note: 'Rivière émeraude, ponts suspendus & Bovec', stayKind: 'hebergement' },
      { place: 'Grottes de Škocjan (UNESCO)', lat: 45.6634, lon: 13.9895, move: 'voiture', note: 'Canyon souterrain monumental du Karst slovène', stayKind: 'hebergement' },
      { place: 'Ljubljana', lat: 46.0569, lon: 14.5058, move: 'train', note: 'Vieille ville piétonne, Triple Pont & château', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(amsterdam|pays[- ]?bas|hollande|netherlands)\b/i,
    countryCodes: ['NL'],
    stops: [
      { place: 'Amsterdam — Jordaan & Canaux', lat: 52.3752, lon: 4.884, move: 'marche', note: 'Anneau des canaux UNESCO, maison d’Anne Frank & Nine Streets', stayKind: 'hebergement' },
      { place: 'Quartier des Musées (Rijksmuseum & Van Gogh)', lat: 52.3584, lon: 4.8811, move: 'marche', note: 'Museumplein, Vondelpark & quartier De Pijp', stayKind: 'hebergement' },
      { place: 'Zaanse Schans & Edam', lat: 52.4731, lon: 4.8165, move: 'train', note: 'Moulins historiques, maisons en bois & polders à vélo', stayKind: 'hebergement' },
      { place: 'Haarlem & Dunes de Zandvoort', lat: 52.3874, lon: 4.6462, move: 'train', note: 'Grote Markt, musées & côte de la mer du Nord', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(prague|praha|tch[èe]quie|czech)\b/i,
    countryCodes: ['CZ'],
    stops: [
      { place: 'Prague — Vieille Ville & Pont Charles', lat: 50.0875, lon: 14.4213, move: 'marche', note: 'Horloge astronomique, Josefov & rives de la Vltava', stayKind: 'hebergement' },
      { place: 'Château de Prague & Malá Strana', lat: 50.0909, lon: 14.4005, move: 'marche', note: 'Cathédrale Saint-Guy, Ruelle d’Or & colline Petřín', stayKind: 'hebergement' },
      { place: 'Vyšehrad & Parc de Letná', lat: 50.0644, lon: 14.4179, move: 'marche', note: 'Forteresse panoramique, brasseries & belvédères sur les ponts', stayKind: 'hebergement' },
      { place: 'Kutná Hora ou Český Krumlov', lat: 49.9484, lon: 15.2682, move: 'train', note: 'Joyau médiéval UNESCO à 1h de train de Prague', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(croatie|croatia|zagreb|plitvice|split|dubrovnik|dalmatie)\b/i,
    countryCodes: ['HR'],
    stops: [
      { place: 'Zagreb', lat: 45.815, lon: 15.9819, move: 'train', note: 'Ville haute médiévale, marché Dolac & cafés', stayKind: 'hebergement' },
      { place: 'Lacs de Plitvice (UNESCO)', lat: 44.8654, lon: 15.582, move: 'voiture', note: '16 lacs turquoise reliés par des cascades & passerelles bois', stayKind: 'hebergement' },
      { place: 'Zadar & Archipel des Kornati', lat: 44.1194, lon: 15.2314, move: 'voiture', note: 'Orgue marin, vieille ville romaine & îles dalmates', stayKind: 'hebergement' },
      { place: 'Parc national de Krka & Šibenik', lat: 43.8022, lon: 15.9636, move: 'voiture', note: 'Cascades Skradinski Buk & cathédrale Saint-Jacques', stayKind: 'hebergement' },
      { place: 'Split — Palais de Dioclétien', lat: 43.5081, lon: 16.4402, move: 'voiture', note: 'Cœur antique romain, Riva & colline Marjan', stayKind: 'hebergement' },
      { place: 'Île de Hvar', lat: 43.1729, lon: 16.4411, move: 'bateau', note: 'Forteresse espagnole, criques & îles Pakleni', stayKind: 'hebergement' },
      { place: 'Korčula', lat: 42.9603, lon: 17.1353, move: 'bateau', note: 'Cité fortifiée vénitienne & vignobles côtiers', stayKind: 'hebergement' },
      { place: 'Dubrovnik', lat: 42.6507, lon: 18.0944, move: 'voiture', note: 'Tour des remparts, Stradun & île de Lokrum', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(jordanie|jordan|petra|p[ée]tra|wadi rum|amman)\b/i,
    countryCodes: ['JO'],
    stops: [
      { place: 'Amman & Jerash', lat: 31.9539, lon: 35.9106, move: 'voiture', note: 'Citadelle d’Amman & cité romaine antique de Jerash', stayKind: 'hebergement' },
      { place: 'Madaba & Mer Morte', lat: 31.559, lon: 35.4732, move: 'voiture', note: 'Mont Nébo & baignade flottante à -430 m', stayKind: 'hebergement' },
      { place: 'Pétra — Le Siq & Le Trésor', lat: 30.3285, lon: 35.4444, move: 'marche', note: 'Cité nabatéenne sculptée dans le grès rose & Monastère', stayKind: 'hebergement' },
      { place: 'Désert du Wadi Rum', lat: 29.5765, lon: 35.4194, move: 'voiture', note: 'Canyons rouges, arches naturelles & nuit en camp bédouin', stayKind: 'bivouac' },
      { place: 'Aqaba (Mer Rouge)', lat: 29.5321, lon: 35.0063, move: 'voiture', note: 'Récifs coralliens & snorkeling en mer Rouge', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(r[ée]union|mafate|cilaos|salazie|piton de la fournaise)\b/i,
    countryCodes: ['RE'],
    stops: [
      { place: 'Saint-Denis & Cirque de Salazie', lat: -21.0281, lon: 55.5392, move: 'voiture', note: 'Voile de la Mariée & village créole d’Hell-Bourg', stayKind: 'hebergement' },
      { place: 'Cirque de Mafate (La Nouvelle)', lat: -21.0558, lon: 55.4419, move: 'marche', note: 'Îlets inaccessibles en voiture au cœur du parc national', stayKind: 'refuge' },
      { place: 'Cirque de Cilaos', lat: -21.1333, lon: 55.4714, move: 'marche', note: 'Route aux 400 virages, canyoning & Piton des Neiges', stayKind: 'hebergement' },
      { place: 'Plaine des Sables & Piton de la Fournaise', lat: -21.2442, lon: 55.7089, move: 'marche', note: 'Cratère Dolomieu & paysages lunaires volcaniques', stayKind: 'refuge' },
      { place: 'Saint-Gilles & Lagon de l’Ermitage', lat: -21.0575, lon: 55.2244, move: 'voiture', note: 'Récif corallien, snorkeling & marchés tropicaux', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(gr[èe]ce|greece|cyclades|ath[èe]nes|santorin|naxos|cr[èe]te)\b/i,
    countryCodes: ['GR'],
    stops: [
      { place: 'Athènes — Acropole & Plaka', lat: 37.9715, lon: 23.7257, move: 'marche', note: 'Parthénon, musée de l’Acropole & quartier Anafiotika', stayKind: 'hebergement' },
      { place: 'Paros (Naoussa & Lefkes)', lat: 37.0853, lon: 25.1489, move: 'bateau', note: 'Port cycladique, sentier byzantin & criques cristallines', stayKind: 'hebergement' },
      { place: 'Naxos — Mont Zas & Villages', lat: 37.1036, lon: 25.376, move: 'bateau', note: 'Portara, villages de marbre & plus haut sommet des Cyclades', stayKind: 'hebergement' },
      { place: 'Amorgos — Monastère de Chozoviotissa', lat: 36.8319, lon: 25.8994, move: 'bateau', note: 'Falaises du Grand Bleu & sentiers muletiers panoramiques', stayKind: 'hebergement' },
      { place: 'Santorin — Caldeira Fira à Oia', lat: 36.4167, lon: 25.4324, move: 'bateau', note: 'Sentier de crête volcanique & coucher de soleil sur la mer Égée', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(lofoten|norv[èe]ge|norway|troms[øo]|bergen|oslo)\b/i,
    countryCodes: ['NO'],
    stops: [
      { place: 'Bodø & Traversée Vestfjord', lat: 67.2804, lon: 14.4049, move: 'bateau', note: 'Porte des îles Lofoten & courant Saltstraumen', stayKind: 'hebergement' },
      { place: 'Reine & Reinebringen', lat: 67.9325, lon: 13.0886, move: 'voiture', note: 'Village de pêcheurs rorbuer & belvédère sur les fjords', stayKind: 'hebergement' },
      { place: 'Nusfjord & Plage de Kvalvika', lat: 68.0342, lon: 13.3474, move: 'marche', note: 'Baie sauvage arctique & crête de Ryten', stayKind: 'hebergement' },
      { place: 'Henningsvær', lat: 68.1536, lon: 14.2019, move: 'voiture', note: 'Venise des Lofoten, galeries photo & pics granitiques', stayKind: 'hebergement' },
      { place: 'Svolvær & Trollfjord', lat: 68.2342, lon: 14.5683, move: 'bateau', note: 'Croisière fjord, aigles de mer & lumières arctiques', stayKind: 'hebergement' },
      { place: 'Tromsø — Capitale Arctique', lat: 69.6492, lon: 18.9553, move: 'voiture', note: 'Fjords du nord, téléphérique Fjellheisen & aurores boréales', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(chamonix|mont[- ]?blanc|argenti[èe]re)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Chamonix — Brévent & Flégère', lat: 45.9324, lon: 6.8371, move: 'marche', note: 'Domaine panoramique face au massif du Mont-Blanc', stayKind: 'hebergement' },
      { place: 'Argentière — Grands Montets', lat: 45.9817, lon: 6.9278, move: 'train', note: 'Glacier d’Argentière, haute montagne & hors-piste/rando', stayKind: 'hebergement' },
      { place: 'Aiguille du Midi & Mer de Glace', lat: 45.8788, lon: 6.8875, move: 'train', note: 'Panorama 3 842 m, train du Montenvers & glacier', stayKind: 'hebergement' },
      { place: 'Domaine de Balme — Le Tour / Vallorcine', lat: 46.0029, lon: 6.9478, move: 'train', note: 'Alpages frontaliers Suisse & descentes panoramiques', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(mercantour|vall[ée]e des merveilles|saint[- ]?martin[- ]?v[ée]subie)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Saint-Martin-Vésubie', lat: 44.0694, lon: 7.2564, move: 'bus', note: 'Suisse niçoise & porte du Parc national du Mercantour', stayKind: 'hebergement' },
      { place: 'Le Boréon & Lac de Trécolpas', lat: 44.1136, lon: 7.2856, move: 'marche', note: 'Forêt de mélèzes, chamois & refuge de la Cougourde', stayKind: 'refuge' },
      { place: 'Refuge des Merveilles', lat: 44.0764, lon: 7.4567, move: 'marche', note: 'Gravures rupestres préhistoriques & lacs glaciaires', stayKind: 'refuge' },
      { place: 'Castérino — Vallée de la Roya', lat: 44.0981, lon: 7.5089, move: 'marche', note: 'Alpages lumineux & retour vallée', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(sardaigne|sardinia|cagliari|olbia|orosei)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Olbia & Archipel de La Maddalena', lat: 41.2144, lon: 9.4067, move: 'bateau', note: 'Criques granitiques & eaux émeraude du nord sarde', stayKind: 'hebergement' },
      { place: 'Golfe d’Orosei (Cala Goloritzé)', lat: 40.1086, lon: 9.6897, move: 'marche', note: 'Gorges de Gorropu & criques calcaires accessibles à pied', stayKind: 'hebergement' },
      { place: 'Alghero & Capo Caccia', lat: 40.558, lon: 8.3193, move: 'voiture', note: 'Vieille ville catalane & grotte de Neptune', stayKind: 'hebergement' },
      { place: 'Cagliari & Côte Sud', lat: 39.2238, lon: 9.1217, move: 'voiture', note: 'Quartier Castello, flamants roses & plages de Chia', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(mad[èe]re|madeira|funchal)\b/i,
    countryCodes: [],
    stops: [
      { place: 'Funchal & Monte', lat: 32.6669, lon: -16.9241, move: 'marche', note: 'Marché dos Lavradores, jardins tropicaux & océan', stayKind: 'hebergement' },
      { place: 'Pico do Arieiro — Pico Ruivo', lat: 32.7589, lon: -16.9422, move: 'marche', note: 'Crête volcanique mythique au-dessus des nuages (1 862 m)', stayKind: 'refuge' },
      { place: 'Levada das 25 Fontes (Rabaçal)', lat: 32.7611, lon: -17.1342, move: 'marche', note: 'Forêt primaire Laurissilva UNESCO & cascades', stayKind: 'hebergement' },
      { place: 'Ponta de São Lourenço', lat: 32.7433, lon: -16.7008, move: 'marche', note: 'Presqu’île volcanique aride & falaises atlantiques', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b([ée]gypte|egypt|caire|louxor|assouan)\b/i,
    countryCodes: ['EG'],
    stops: [
      { place: 'Le Caire & Pyramides de Gizeh', lat: 29.9792, lon: 31.1342, move: 'vol', note: 'Plateau de Gizeh, Grand Musée Égyptien & souk Khan el-Khalili', stayKind: 'hebergement' },
      { place: 'Louxor — Vallée des Rois & Karnak', lat: 25.6872, lon: 32.6396, move: 'train', note: 'Temples monumentaux & survol en montgolfière sur le Nil', stayKind: 'hebergement' },
      { place: 'Edfou & Kom Ombo (Croisière Nil)', lat: 24.4525, lon: 32.9282, move: 'bateau', note: 'Navigation en felouque & temples riverains', stayKind: 'hebergement' },
      { place: 'Assouan & Philae', lat: 24.0889, lon: 32.8998, move: 'bateau', note: 'Île Éléphantine, villages nubiens & Abou Simbel', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(vercors|hauts plateaux|glandasse|villard[- ]?de[- ]?lans)\b/i,
    stops: [
      { place: 'Villard-de-Lans', lat: 45.0706, lon: 5.5508, move: 'bus', note: 'Porte nord du Vercors & montée vers les crêtes', stayKind: 'hebergement' },
      { place: 'Corrençon-en-Vercors (Haut-Plateau)', lat: 45.0319, lon: 5.5269, move: 'marche', note: 'Entrée de la Réserve naturelle des Hauts Plateaux', stayKind: 'refuge' },
      { place: 'Cabane de Carette / Tiolache', lat: 44.9712, lon: 5.5194, move: 'marche', note: 'Traversée des alpages sous la Grande Moucherolle', stayKind: 'bivouac' },
      { place: 'Refuge de la Jasse du Play', lat: 44.9186, lon: 5.5021, move: 'marche', note: 'Au pied du Grand Veymont (2 341 m) & bouquetins', stayKind: 'refuge' },
      { place: 'Cabane de Pré Peyret', lat: 44.8442, lon: 5.4792, move: 'marche', note: 'Plateau sauvage face au Mont Aiguille', stayKind: 'bivouac' },
      { place: 'Chichilianne (Mont Aiguille)', lat: 44.8114, lon: 5.5728, move: 'marche', note: 'Descente vers le Trièves au pied du Mont Aiguille', stayKind: 'hebergement' },
      { place: 'Gresse-en-Vercors', lat: 44.9019, lon: 5.5669, move: 'marche', note: 'Balcon est du Vercors & retour vallée', stayKind: 'hebergement' },
    ],
  },
  {
    match: /(?:^|[\s,'’-])([ée]crins|oisans|b[ée]rarde|ailefroide|glacier blanc)/i,
    stops: [
      { place: 'La Grave — Villar-d’Arène', lat: 45.0462, lon: 6.3065, move: 'bus', note: 'Face nord de la Meije & sentier des crevasses', stayKind: 'hebergement' },
      { place: 'Refuge de l’Alpe de Villar-d’Arène', lat: 44.9964, lon: 6.3422, move: 'marche', note: 'Sources de la Romanche & plateau d’Emparis', stayKind: 'refuge' },
      { place: 'Col d’Arsine & Le Casset', lat: 44.9936, lon: 6.4894, move: 'marche', note: 'Lac glaciaire d’Arsine & vallée de la Guisane', stayKind: 'refuge' },
      { place: 'Vallouise — Pelvoux', lat: 44.8453, lon: 6.4867, move: 'marche', note: 'Village alpin & accès au vallon d’Ailefroide', stayKind: 'hebergement' },
      { place: 'Ailefroide & Refuge du Glacier Blanc', lat: 44.9286, lon: 6.3958, move: 'marche', note: 'Belvédère glaciaire à 2 542 m face à la Barre des Écrins', stayKind: 'refuge' },
      { place: 'La Bérarde — Vénéon', lat: 44.9333, lon: 6.2908, move: 'marche', note: 'Cœur sauvage de l’Oisans & torrents glaciaires', stayKind: 'refuge' },
    ],
  },
  {
    match: /(?:^|[\s,'’-])(italie|italy|toscane|sicile|dolomites|rome|venise|florence)/i,
    countryCodes: ['IT'],
    stops: [
      { place: 'Florence (Toscane)', lat: 43.7696, lon: 11.2558, move: 'train', note: 'Duomo, Oltrarno & Ponte Vecchio', stayKind: 'hebergement' },
      { place: 'Sienne & Val d’Orcia', lat: 43.3188, lon: 11.3308, move: 'train', note: 'Piazza del Campo & collines de cyprès UNESCO', stayKind: 'hebergement' },
      { place: 'Cinque Terre (Monterosso — Vernazza)', lat: 44.1469, lon: 9.6542, move: 'marche', note: 'Sentier côtier panoramique entre villages colorés', stayKind: 'hebergement' },
      { place: 'Cortina d’Ampezzo (Dolomites)', lat: 46.5405, lon: 12.1357, move: 'marche', note: 'Tre Cime di Lavaredo & Lago di Sorapis', stayKind: 'refuge' },
      { place: 'Venise', lat: 45.4408, lon: 12.3155, move: 'train', note: 'Lagune, Dorsoduro & îles de Murano/Burano', stayKind: 'hebergement' },
      { place: 'Palerme & Taormine (Sicile)', lat: 37.8516, lon: 15.2853, move: 'train', note: 'Théâtre antique, Etna & côte ionienne', stayKind: 'hebergement' },
    ],
  },
  {
    match: /(?:^|[\s,'’-])(espagne|spain|andalousie|barcelone|barcelona|madrid|picos de europa|grenade|s[ée]ville)/i,
    countryCodes: ['ES'],
    stops: [
      { place: 'Barcelone', lat: 41.3874, lon: 2.1686, move: 'train', note: 'Quartier Gothique, Sagrada Família & Montjuïc', stayKind: 'hebergement' },
      { place: 'Tarragone & Delta de l’Èbre', lat: 41.1189, lon: 1.2445, move: 'train', note: 'Amphithéâtre romain face à la mer & lagunes du delta', stayKind: 'hebergement' },
      { place: 'Valence', lat: 39.4699, lon: -0.3763, move: 'train', note: 'Jardins du Turia, vieille ville & Méditerranée', stayKind: 'hebergement' },
      { place: 'Alicante & Sierra de Aitana', lat: 38.3452, lon: -0.481, move: 'voiture', note: 'Château Santa Bárbara, criques & crêtes calcaires', stayKind: 'hebergement' },
      { place: 'Cabo de Gata — Almería', lat: 36.7644, lon: -2.1047, move: 'voiture', note: 'Parc naturel volcanique, falaises & plages sauvages', stayKind: 'hebergement' },
      { place: 'Grenade & Sierra Nevada', lat: 37.1773, lon: -3.5986, move: 'voiture', note: 'Alhambra, Albaicín & belvédères de la Sierra', stayKind: 'hebergement' },
      { place: 'Ronda & Villages Blancs', lat: 36.7462, lon: -5.1612, move: 'voiture', note: 'Gorges du Tajo & sentiers de la Serranía', stayKind: 'hebergement' },
      { place: 'Séville', lat: 37.3891, lon: -5.9845, move: 'train', note: 'Alcázar, Santa Cruz & Plaza de España', stayKind: 'hebergement' },
      { place: 'Cordoue', lat: 37.8882, lon: -4.7794, move: 'train', note: 'Mezquita-Catedral, patios fleuris & pont romain', stayKind: 'hebergement' },
      { place: 'Tolède', lat: 39.8628, lon: -4.0273, move: 'train', note: 'Cité médiévale perchée sur le Tage', stayKind: 'hebergement' },
      { place: 'Madrid', lat: 40.4168, lon: -3.7038, move: 'train', note: 'Musée du Prado, parc du Retiro & quartier La Latina', stayKind: 'hebergement' },
      { place: 'Ségovie & Sierra de Guadarrama', lat: 40.9429, lon: -4.1088, move: 'train', note: 'Aqueduc romain, Alcázar & crêtes granitiques', stayKind: 'hebergement' },
      { place: 'Burgos & Ribera del Duero', lat: 42.3439, lon: -3.6969, move: 'voiture', note: 'Cathédrale gothique UNESCO & étape vers le nord', stayKind: 'hebergement' },
      { place: 'Picos de Europa (Poncebos — Ruta del Cares)', lat: 43.2591, lon: -4.832, move: 'marche', note: 'Gorge spectaculaire du Cares & sommets calcaires', stayKind: 'refuge' },
    ],
  },
  {
    match: /(?:^|[\s,'’-])(suisse|switzerland|zermatt|valais|grisons|oberland|interlaken)/i,
    countryCodes: ['CH'],
    stops: [
      { place: 'Lucerne & Lac des Quatre-Cantons', lat: 47.0502, lon: 8.3093, move: 'train', note: 'Pont de la Chapelle & bateau vers le Rigi', stayKind: 'hebergement' },
      { place: 'Grindelwald — Lauterbrunnen (Oberland)', lat: 46.6242, lon: 8.0414, move: 'marche', note: 'Vallée des 72 cascades & face nord de l’Eiger', stayKind: 'hebergement' },
      { place: 'Zermatt — Cervin (Valais)', lat: 46.0207, lon: 7.7491, move: 'marche', note: 'Sentier des 5 lacs face au Cervin, station sans voiture', stayKind: 'hebergement' },
      { place: 'Glacier Express vers Saint-Moritz (Grisons)', lat: 46.4908, lon: 9.8355, move: 'train', note: 'Train panoramique alpin & lacs d’Engadine', stayKind: 'hebergement' },
      { place: 'Parc national suisse (Zernez)', lat: 46.6997, lon: 10.0956, move: 'marche', note: 'Réserve alpine intacte, chamois & mélèzes', stayKind: 'refuge' },
    ],
  },
  {
    match: /(?:^|[\s,'’-])(gr[èe]ce|greece|cyclades|cr[èe]te|ath[èe]nes|athens|santorin)/i,
    countryCodes: ['GR'],
    stops: [
      { place: 'Athènes', lat: 37.9838, lon: 23.7275, move: 'vol', note: 'Acropole, Plaka & colline de Philopappos', stayKind: 'hebergement' },
      { place: 'Météores (Kalambaka)', lat: 39.7217, lon: 21.6306, move: 'train', note: 'Monastères perchés sur pitons rocheux & sentiers', stayKind: 'hebergement' },
      { place: 'Naxos (Cyclades)', lat: 37.1036, lon: 25.3777, move: 'bateau', note: 'Villages de montagne, mont Zas & plages', stayKind: 'hebergement' },
      { place: 'Amorgos — Sentier des Monastères', lat: 36.8333, lon: 25.9, move: 'marche', note: 'Chozoviotissa & crêtes sur la mer Égée', stayKind: 'hebergement' },
      { place: 'Crète — Gorges de Samaria (La Canée)', lat: 35.3081, lon: 23.9614, move: 'marche', note: 'Descente des gorges jusqu’à la mer de Libye', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(pyr[ée]n[ée]es|gr10|gavarnie|cauterets|n[ée]ouvielle)\b/i,
    stops: [
      { place: 'Cauterets & Pont d’Espagne', lat: 42.8511, lon: -0.1394, move: 'bus', note: 'Cascades du Lutour & lac de Gaube', stayKind: 'hebergement' },
      { place: 'Refuge Wallon — Marcadau', lat: 42.8211, lon: -0.1942, move: 'marche', note: 'Vallée du Marcadau & lacs d’altitude', stayKind: 'refuge' },
      { place: 'Refuge des Oulettes de Gaube', lat: 42.7939, lon: -0.1419, move: 'marche', note: 'Face nord monumentale du Vignemale', stayKind: 'refuge' },
      { place: 'Gavarnie — Cirque UNESCO', lat: 42.7322, lon: -0.0106, move: 'marche', note: 'Grande Cascade & sentier vers la Brèche de Roland', stayKind: 'hebergement' },
      { place: 'Barèges & Réserve du Néouvielle', lat: 42.8975, lon: 0.0653, move: 'marche', note: 'Pins à crochets, lac d’Orédon & lacs d’Aumar', stayKind: 'refuge' },
      { place: 'Saint-Lary-Soulan', lat: 42.8164, lon: 0.3231, move: 'marche', note: 'Vallée d’Aure & thermalisme de récupération', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b([ée]cosse|scotland|highlands|skye|[ée]dimbourg|edinburgh)\b/i,
    countryCodes: ['GB'],
    stops: [
      { place: 'Édimbourg', lat: 55.9533, lon: -3.1883, move: 'train', note: 'Old Town, Arthur’s Seat & Royal Mile', stayKind: 'hebergement' },
      { place: 'Glencoe', lat: 56.6826, lon: -5.1023, move: 'train', note: 'Vallée mythique des Highlands & Three Sisters', stayKind: 'hebergement' },
      { place: 'Fort William & Ben Nevis', lat: 56.8198, lon: -5.1052, move: 'marche', note: 'Glen Nevis & viaduc de Glenfinnan', stayKind: 'hebergement' },
      { place: 'Île de Skye — Portree & Old Man of Storr', lat: 57.4125, lon: -6.196, move: 'marche', note: 'Crêtes volcaniques du Quiraing & falaises', stayKind: 'hebergement' },
      { place: 'Torridon & Ullapool', lat: 57.5476, lon: -5.5094, move: 'voiture', note: 'North Coast 500 sauvage & lochs maritimes', stayKind: 'hebergement' },
      { place: 'Parc national des Cairngorms (Aviemore)', lat: 57.1912, lon: -3.8291, move: 'marche', note: 'Forêts calédoniennes & loch Morlich', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(costa rica|arenal|monteverde|corcovado|san jos[ée])\b/i,
    countryCodes: ['CR'],
    stops: [
      { place: 'San José', lat: 9.9281, lon: -84.0907, move: 'vol', note: 'Arrivée & vallée centrale', stayKind: 'hebergement' },
      { place: 'Parc national de Tortuguero', lat: 10.5435, lon: -83.5023, move: 'bateau', note: 'Canaux tropicaux, tortues & jungle caraïbe', stayKind: 'hebergement' },
      { place: 'Volcan Arenal (La Fortuna)', lat: 10.4626, lon: -84.7032, move: 'bus', note: 'Ponts suspendus, coulées de lave & sources chaudes', stayKind: 'hebergement' },
      { place: 'Forêt de nuages de Monteverde', lat: 10.301, lon: -84.8255, move: 'bus', note: 'Réserve biologique & observation du quetzal', stayKind: 'hebergement' },
      { place: 'Parc national Manuel Antonio', lat: 9.3923, lon: -84.1369, move: 'bus', note: 'Plages sauvages, paresseux & singes capucins', stayKind: 'hebergement' },
      { place: 'Péninsule d’Osa (Corcovado)', lat: 8.5378, lon: -83.5754, move: 'marche', note: 'Biodiversité primaire sur la côte Pacifique', stayKind: 'refuge' },
    ],
  },
  {
    match: /\b(vietnam|hano[ïi]|halong|hoi an|saigon|h[ôo] chi minh)\b/i,
    countryCodes: ['VN'],
    stops: [
      { place: 'Hanoï', lat: 21.0285, lon: 105.8542, move: 'vol', note: 'Vieux quartier des 36 rues & lac Hoan Kiem', stayKind: 'hebergement' },
      { place: 'Baie d’Halong & Lan Ha', lat: 20.9101, lon: 107.1839, move: 'bateau', note: 'Pains de sucre karstiques & kayak en baie', stayKind: 'hebergement' },
      { place: 'Ninh Binh (Tam Coc)', lat: 20.2506, lon: 105.9745, move: 'train', note: 'Rizières inondées & grottes calcaires', stayKind: 'hebergement' },
      { place: 'Hué', lat: 16.4637, lon: 107.5909, move: 'train', note: 'Cité impériale & rivière des Parfums', stayKind: 'hebergement' },
      { place: 'Hoi An', lat: 15.8801, lon: 108.338, move: 'bus', note: 'Vieille ville aux lanternes & plages d’An Bang', stayKind: 'hebergement' },
      { place: 'Hô Chi Minh-Ville & Delta du Mékong', lat: 10.8231, lon: 106.6297, move: 'train', note: 'Marchés flottants, canaux & vie nocturne', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(bali|indon[ée]sie|indonesia|ubud|uluwatu|nusa penida)\b/i,
    countryCodes: ['ID'],
    stops: [
      { place: 'Ubud', lat: -8.5069, lon: 115.2625, move: 'vol', note: 'Rizières de Tegallalang, temples & artisanat', stayKind: 'hebergement' },
      { place: 'Munduk & lacs du Nord', lat: -8.2683, lon: 115.0794, move: 'marche', note: 'Cascades tropicales & plantations de café', stayKind: 'hebergement' },
      { place: 'Mont Batur (Kintamani)', lat: -8.2421, lon: 115.3753, move: 'marche', note: 'Ascension au lever du soleil sur la caldeira', stayKind: 'hebergement' },
      { place: 'Amed (Côte Est)', lat: -8.3347, lon: 115.6458, move: 'voiture', note: 'Snorkeling sur récifs coralliens & face au Mont Agung', stayKind: 'hebergement' },
      { place: 'Nusa Penida', lat: -8.7278, lon: 115.5444, move: 'bateau', note: 'Falaises de Kelingking & criques turquoise', stayKind: 'hebergement' },
      { place: 'Uluwatu (Péninsule de Bukit)', lat: -8.8291, lon: 115.0849, move: 'voiture', note: 'Temple sur falaise, surf & coucher de soleil', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(tha[ïi]lande|thailand|bangkok|chiang mai|krabi|phuket)\b/i,
    countryCodes: ['TH'],
    stops: [
      { place: 'Bangkok', lat: 13.7563, lon: 100.5018, move: 'vol', note: 'Wat Arun, Chinatown & canaux de Thonburi', stayKind: 'hebergement' },
      { place: 'Ayutthaya', lat: 14.3532, lon: 100.5689, move: 'train', note: 'Temples historiques UNESCO à vélo', stayKind: 'hebergement' },
      { place: 'Chiang Mai', lat: 18.7883, lon: 98.9853, move: 'train', note: 'Doi Suthep, marchés de nuit & montagnes du Nord', stayKind: 'hebergement' },
      { place: 'Pai', lat: 19.3582, lon: 98.4405, move: 'bus', note: 'Canyon, rizières & sources chaudes', stayKind: 'hebergement' },
      { place: 'Krabi — Railay', lat: 8.0119, lon: 98.8395, move: 'vol', note: 'Falaises calcaires, lagons & escalade', stayKind: 'hebergement' },
      { place: 'Koh Lanta', lat: 7.6248, lon: 99.0422, move: 'bateau', note: 'Plages calmes & parc national marin', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(new york|nyc|manhattan|brooklyn)\b/i,
    countryCodes: ['US'],
    stops: [
      { place: 'Manhattan — Midtown & High Line', lat: 40.748, lon: -74.0048, move: 'marche', note: 'Hudson Yards, Chelsea Market & observatoires', stayKind: 'hebergement' },
      { place: 'Central Park & Upper East/West', lat: 40.7829, lon: -73.9654, move: 'marche', note: 'Traversée du parc, MET & musées', stayKind: 'hebergement' },
      { place: 'Brooklyn — DUMBO & Williamsburg', lat: 40.7033, lon: -73.9881, move: 'marche', note: 'Pont de Brooklyn à pied & vue skyline', stayKind: 'hebergement' },
      { place: 'Lower Manhattan, SoHo & Greenwich Village', lat: 40.7233, lon: -74.003, move: 'marche', note: 'Architecture fonte, ferry Staten Island & jazz', stayKind: 'hebergement' },
      { place: 'Hudson Valley (Beacon / Cold Spring)', lat: 41.5048, lon: -73.9696, move: 'train', note: 'Échappée nature en train Metro-North & randonnée', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(canada|qu[ée]bec|montr[ée]al|banff|rocheuses|gasp[ée]sie)\b/i,
    countryCodes: ['CA'],
    stops: [
      { place: 'Montréal', lat: 45.5017, lon: -73.5673, move: 'vol', note: 'Mont-Royal, Plateau & Vieux-Port', stayKind: 'hebergement' },
      { place: 'Québec', lat: 46.8139, lon: -71.208, move: 'train', note: 'Vieux-Québec fortifié & chutes Montmorency', stayKind: 'hebergement' },
      { place: 'Charlevoix & Baie-Saint-Paul', lat: 47.4414, lon: -70.4986, move: 'voiture', note: 'Parc des Grands-Jardins & fleuve Saint-Laurent', stayKind: 'hebergement' },
      { place: 'Tadoussac & Fjord du Saguenay', lat: 48.1444, lon: -69.7186, move: 'marche', note: 'Observation des baleines & sentier du Fjord', stayKind: 'hebergement' },
      { place: 'Banff (Rocheuses canadiennes)', lat: 51.1784, lon: -115.5708, move: 'vol', note: 'Lac Louise, lac Moraine & sommets alpins', stayKind: 'hebergement' },
      { place: 'Jasper (Promenade des Glaciers)', lat: 52.8737, lon: -118.0814, move: 'voiture', note: 'Glacier Athabasca, canyons & faune sauvage', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(mexique|mexico|oaxaca|yucatan|tulum|m[ée]rida)\b/i,
    countryCodes: ['MX'],
    stops: [
      { place: 'Mexico City (Roma & Coyoacán)', lat: 19.4326, lon: -99.1332, move: 'vol', note: 'Musée d’Anthropologie, Chapultepec & Teotihuacán', stayKind: 'hebergement' },
      { place: 'Oaxaca', lat: 17.0732, lon: -96.7266, move: 'bus', note: 'Monte Albán, Hierve el Agua & gastronomie', stayKind: 'hebergement' },
      { place: 'San Cristóbal de las Casas', lat: 16.737, lon: -92.6376, move: 'bus', note: 'Canyon du Sumidero & villages du Chiapas', stayKind: 'hebergement' },
      { place: 'Palenque', lat: 17.4848, lon: -92.0462, move: 'bus', note: 'Cité maya enfouie dans la jungle & cascades', stayKind: 'hebergement' },
      { place: 'Mérida (Yucatán)', lat: 20.9674, lon: -89.5926, move: 'train', note: 'Cénotes cristallins, Uxmal & haciendas', stayKind: 'hebergement' },
      { place: 'Tulum & Réserve de Sian Ka’an', lat: 20.2114, lon: -87.4654, move: 'train', note: 'Ruines côtières & biosphère caraïbe', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(s[ée]n[ée]gal|dakar|saint[- ]?louis|casamance|saloum)\b/i,
    countryCodes: ['SN'],
    stops: [
      { place: 'Dakar & Île de Gorée', lat: 14.667, lon: -17.3983, move: 'vol', note: 'Île UNESCO, Corniche & marchés colorés', stayKind: 'hebergement' },
      { place: 'Lac Rose & Désert de Lompoul', lat: 15.4667, lon: -16.6833, move: 'voiture', note: 'Dunes ocre & nuit sous les étoiles', stayKind: 'bivouac' },
      { place: 'Saint-Louis & Parc du Djoudj', lat: 16.0179, lon: -16.4896, move: 'voiture', note: 'Pont Faidherbe & réserve ornithologique UNESCO', stayKind: 'hebergement' },
      { place: 'Delta du Sine Saloum', lat: 13.8333, lon: -16.5, move: 'bateau', note: 'Bolongs, mangroves & îles coquillières en pirogue', stayKind: 'hebergement' },
      { place: 'Casamance (Cap Skirring & Oussouye)', lat: 12.3931, lon: -16.7436, move: 'marche', note: 'Forêts de fromagers, rizières & plages sauvages', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(allemagne|germany|deutschland|for[êe]t[- ]?noire|bavi[èe]re|berlin|munich)\b/i,
    countryCodes: ['DE'],
    stops: [
      { place: 'Fribourg-en-Brisgau (Forêt-Noire)', lat: 47.999, lon: 7.8421, move: 'train', note: 'Porte sud de la Forêt-Noire & vieille ville', stayKind: 'hebergement' },
      { place: 'Triberg & crêtes de Forêt-Noire', lat: 48.1304, lon: 8.2314, move: 'marche', note: 'Cascades, forêts profondes & sentier Westweg', stayKind: 'hebergement' },
      { place: 'Heidelberg', lat: 49.3988, lon: 8.6724, move: 'train', note: 'Château romantique, Neckar & chemin des Philosophes', stayKind: 'hebergement' },
      { place: 'Francfort-sur-le-Main', lat: 50.1109, lon: 8.6821, move: 'train', note: 'Römerberg, rives du Main & musées', stayKind: 'hebergement' },
      { place: 'Wurtzbourg (Route Romantique)', lat: 49.7913, lon: 9.9534, move: 'train', note: 'Résidence UNESCO & vignobles de Franconie', stayKind: 'hebergement' },
      { place: 'Rothenburg ob der Tauber', lat: 49.3768, lon: 10.179, move: 'train', note: 'Cité médiévale fortifiée sur la Tauber', stayKind: 'hebergement' },
      { place: 'Nuremberg', lat: 49.4521, lon: 11.0767, move: 'train', note: 'Château impérial & remparts historiques', stayKind: 'hebergement' },
      { place: 'Munich', lat: 48.1351, lon: 11.582, move: 'train', note: 'Marienplatz, Englischer Garten & brasseries', stayKind: 'hebergement' },
      { place: 'Garmisch-Partenkirchen (Alpes bavaroises)', lat: 47.4917, lon: 11.0955, move: 'marche', note: 'Gorges de Partnach & panorama Zugspitze', stayKind: 'refuge' },
      { place: 'Ratisbonne (Regensburg)', lat: 49.0134, lon: 12.1016, move: 'train', note: 'Pont de pierre médiéval sur le Danube', stayKind: 'hebergement' },
      { place: 'Dresde & Suisse saxonne', lat: 51.0504, lon: 13.7373, move: 'train', note: 'Elbe, Frauenkirche & rochers du Bastei', stayKind: 'hebergement' },
      { place: 'Leipzig', lat: 51.3397, lon: 12.3731, move: 'train', note: 'Quartiers créatifs, canaux & histoire musicale', stayKind: 'hebergement' },
      { place: 'Berlin', lat: 52.52, lon: 13.405, move: 'train', note: 'Porte de Brandebourg, Kreuzberg & Île aux Musées', stayKind: 'hebergement' },
      { place: 'Hambourg', lat: 53.5511, lon: 9.9937, move: 'train', note: 'Speicherstadt, Elbphilharmonie & port sur l’Elbe', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(chili|chile|atacama|patagonie chilienne|torres del paine)\b/i,
    countryCodes: ['CL'],
    stops: [
      { place: 'Santiago', lat: -33.4489, lon: -70.6693, move: 'vol', note: 'Arrivée & quartiers Bellavista / Lastarria', stayKind: 'hebergement' },
      { place: 'Valparaíso', lat: -33.0472, lon: -71.6127, move: 'bus', note: 'Collines colorées, funiculaires & Pacifique', stayKind: 'hebergement' },
      { place: 'San Pedro de Atacama', lat: -22.9087, lon: -68.1997, move: 'vol', note: 'Vol vers Calama · oasis du désert d’Atacama', stayKind: 'hebergement' },
      { place: 'Vallée de la Lune', lat: -22.9225, lon: -68.2942, move: 'voiture', note: 'Dunes, canyons de sel & coucher de soleil', stayKind: 'hebergement' },
      { place: 'Lagunas Altiplánicas (Miscanti)', lat: -23.7294, lon: -67.775, move: 'voiture', note: 'Acclimatation 4 100 m & Salar d’Atacama', stayKind: 'hebergement' },
      { place: 'Geysers del Tatio', lat: -22.3314, lon: -68.0103, move: 'voiture', note: 'Champ géothermique à l’aube (4 320 m)', stayKind: 'hebergement' },
      { place: 'Puerto Varas', lat: -41.3195, lon: -72.9854, move: 'vol', note: 'Région des Lacs & volcan Osorno', stayKind: 'hebergement' },
      { place: 'Castro (Île de Chiloé)', lat: -42.4824, lon: -73.7643, move: 'bateau', note: 'Palafitos, églises en bois & côte sauvage', stayKind: 'hebergement' },
      { place: 'Pucón & Volcan Villarrica', lat: -39.2822, lon: -71.9543, move: 'voiture', note: 'Sources chaudes & parc Huerquehue', stayKind: 'hebergement' },
      { place: 'Puerto Natales', lat: -51.7299, lon: -72.5063, move: 'vol', note: 'Porte de la Patagonie & fjord Última Esperanza', stayKind: 'hebergement' },
      { place: 'Torres del Paine — Base Las Torres', lat: -50.9423, lon: -72.9658, move: 'marche', note: 'Randonnée mythique au pied des tours de granit', stayKind: 'refuge' },
      { place: 'Torres del Paine — Vallée Francés', lat: -50.9995, lon: -73.0631, move: 'marche', note: 'Belvédère Britannique & glaciers suspendus', stayKind: 'refuge' },
      { place: 'Glacier Grey', lat: -51.0008, lon: -73.1753, move: 'marche', note: 'Ponts suspendus & icebergs du lac Grey', stayKind: 'refuge' },
      { place: 'Punta Arenas', lat: -53.1638, lon: -70.9171, move: 'bus', note: 'Détroit de Magellan & vol retour', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(perou|pérou|peru|machu picchu|cusco|cuzco)\b/i,
    countryCodes: ['PE'],
    stops: [
      { place: 'Lima', lat: -12.0464, lon: -77.0428, move: 'vol', note: 'Barranco, Miraflores & gastronomie', stayKind: 'hebergement' },
      { place: 'Paracas & Huacachina', lat: -13.8355, lon: -76.2508, move: 'bus', note: 'Îles Ballestas & dunes côtières', stayKind: 'hebergement' },
      { place: 'Arequipa', lat: -16.409, lon: -71.5375, move: 'vol', note: 'Ville blanche & acclimatation 2 335 m', stayKind: 'hebergement' },
      { place: 'Canyon de Colca (Chivay)', lat: -15.6383, lon: -71.6011, move: 'bus', note: 'Vol des condors & terrasses andines', stayKind: 'hebergement' },
      { place: 'Lac Titicaca (Puno)', lat: -15.8402, lon: -70.0219, move: 'bus', note: 'Îles Taquile & Amantaní (3 812 m)', stayKind: 'hebergement' },
      { place: 'Cusco', lat: -13.5319, lon: -71.9675, move: 'bus', note: 'Capitale inca & quartier San Blas', stayKind: 'hebergement' },
      { place: 'Vallée Sacrée (Ollantaytambo)', lat: -13.2584, lon: -72.2633, move: 'voiture', note: 'Maras, Moray & forteresse inca', stayKind: 'hebergement' },
      { place: 'Aguas Calientes — Machu Picchu', lat: -13.1631, lon: -72.545, move: 'train', note: 'Citadelle inca à l’aube', stayKind: 'hebergement' },
      { place: 'Vinicunca (Montagne Arc-en-Ciel)', lat: -13.8694, lon: -71.3031, move: 'marche', note: 'Trek haute altitude 5 020 m', stayKind: 'refuge' },
      { place: 'Huaraz (Cordillère Blanche)', lat: -9.5261, lon: -77.5288, move: 'vol', note: 'Laguna 69 & sommets glaciaires', stayKind: 'refuge' },
    ],
  },
  {
    match: /\b(argentine|argentina|patagonie|el chalten|ushuaia|fitz roy)\b/i,
    countryCodes: ['AR'],
    stops: [
      { place: 'Buenos Aires', lat: -34.6037, lon: -58.3816, move: 'vol', note: 'San Telmo, Palermo & Recoleta', stayKind: 'hebergement' },
      { place: 'El Calafate', lat: -50.3379, lon: -72.2648, move: 'vol', note: 'Glacier Perito Moreno', stayKind: 'hebergement' },
      { place: 'El Chaltén', lat: -49.3315, lon: -72.8863, move: 'bus', note: 'Capitale argentine du trekking', stayKind: 'hebergement' },
      { place: 'Laguna de los Tres (Fitz Roy)', lat: -49.2797, lon: -72.9904, move: 'marche', note: 'Belvédère mythique face au Fitz Roy', stayKind: 'bivouac' },
      { place: 'Laguna Torre', lat: -49.3277, lon: -73.0114, move: 'marche', note: 'Glacier Grande & Cerro Torre', stayKind: 'refuge' },
      { place: 'San Carlos de Bariloche', lat: -41.1335, lon: -71.3103, move: 'vol', note: 'Route des Sept Lacs & Cerro Campanario', stayKind: 'hebergement' },
      { place: 'Ushuaia', lat: -54.8019, lon: -68.303, move: 'vol', note: 'Parc Terre de Feu & canal Beagle', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(japon|japan|tokyo|kyoto|kumano)\b/i,
    countryCodes: ['JP'],
    stops: [
      { place: 'Tokyo', lat: 35.6762, lon: 139.6503, move: 'vol', note: 'Shibuya, Asakusa & Meiji-jingu', stayKind: 'hebergement' },
      { place: 'Kamakura', lat: 35.3192, lon: 139.5467, move: 'train', note: 'Grand Bouddha & sentiers côtiers', stayKind: 'hebergement' },
      { place: 'Hakone (Mont Fuji)', lat: 35.2324, lon: 139.1069, move: 'train', note: 'Lac Ashi, onsen & vue Fuji', stayKind: 'hebergement' },
      { place: 'Takayama', lat: 36.1461, lon: 137.2522, move: 'train', note: 'Alpes japonaises & vieille ville', stayKind: 'hebergement' },
      { place: 'Shirakawa-go', lat: 36.2578, lon: 136.9062, move: 'bus', note: 'Maisons gassho-zukuri UNESCO', stayKind: 'hebergement' },
      { place: 'Kanazawa', lat: 36.5613, lon: 136.6562, move: 'bus', note: 'Jardin Kenroku-en & quartier geisha', stayKind: 'hebergement' },
      { place: 'Kyoto', lat: 35.0116, lon: 135.7681, move: 'train', note: 'Fushimi Inari, Arashiyama & Gion', stayKind: 'hebergement' },
      { place: 'Nara', lat: 34.6851, lon: 135.8048, move: 'train', note: 'Parc aux daims & Todai-ji', stayKind: 'hebergement' },
      { place: 'Kumano Kodo (Tanabe)', lat: 33.7294, lon: 135.3775, move: 'marche', note: 'Chemin de pèlerinage en forêt sacrée', stayKind: 'refuge' },
      { place: 'Osaka', lat: 34.6937, lon: 135.5023, move: 'train', note: 'Dotonbori, château & street-food', stayKind: 'hebergement' },
      { place: 'Hiroshima & Miyajima', lat: 34.2959, lon: 132.3198, move: 'train', note: 'Torii flottant & mont Misen', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(islande|iceland|reykjavik|laugavegur)\b|(?:^|[\s,'’-])l['’]islande?\b|\btour\s+d[eu']\s*l['’]?islande?\b/i,
    countryCodes: ['IS'],
    stops: [
      { place: 'Reykjavik', lat: 64.1466, lon: -21.9426, move: 'vol', note: 'Arrivée & prise en main', stayKind: 'hebergement' },
      { place: 'Cercle d’Or (Þingvellir & Geysir)', lat: 64.3104, lon: -20.3024, move: 'voiture', note: 'Faille tectonique & cascade Gullfoss', stayKind: 'hebergement' },
      { place: 'Landmannalaugar', lat: 63.9908, lon: -19.0612, move: 'marche', note: 'Montagnes de rhyolite & sources chaudes', stayKind: 'refuge' },
      { place: 'Vík í Mýrdal', lat: 63.4186, lon: -19.006, move: 'voiture', note: 'Plage noire Reynisfjara & falaises', stayKind: 'hebergement' },
      { place: 'Skaftafell (Vatnajökull)', lat: 64.0169, lon: -16.9665, move: 'marche', note: 'Randonnée glacier & Svartifoss', stayKind: 'bivouac' },
      { place: 'Jökulsárlón', lat: 64.0784, lon: -16.2306, move: 'voiture', note: 'Lagune glaciaire & Diamond Beach', stayKind: 'hebergement' },
      { place: 'Egilsstaðir (Fjords de l’Est)', lat: 65.2669, lon: -14.3948, move: 'voiture', note: 'Fjords sauvages & Hengifoss', stayKind: 'hebergement' },
      { place: 'Lac Mývatn', lat: 65.6039, lon: -16.9961, move: 'voiture', note: 'Zones géothermiques & Dettifoss', stayKind: 'hebergement' },
      { place: 'Akureyri', lat: 65.6885, lon: -18.1262, move: 'voiture', note: 'Capitale du Nord & observation baleines', stayKind: 'hebergement' },
      { place: 'Péninsule de Snæfellsnes', lat: 64.892, lon: -23.709, move: 'voiture', note: 'Kirkjufell & falaises d’Arnarstapi', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(norvege|norvège|norway|lofoten|tromso|bergen)\b/i,
    countryCodes: ['NO'],
    stops: [
      { place: 'Oslo', lat: 59.9139, lon: 10.7522, move: 'vol', note: 'Fjord d’Oslo & opéra', stayKind: 'hebergement' },
      { place: 'Flåm & Aurlandsfjord', lat: 60.8608, lon: 7.1118, move: 'train', note: 'Train panoramique Flåmsbana', stayKind: 'hebergement' },
      { place: 'Bergen', lat: 60.3913, lon: 5.3221, move: 'bateau', note: 'Bryggen & mont Fløyen', stayKind: 'hebergement' },
      { place: 'Odda (Trolltunga)', lat: 60.0691, lon: 6.5457, move: 'marche', note: 'Randonnée mythique vers Trolltunga', stayKind: 'refuge' },
      { place: 'Stavanger (Preikestolen)', lat: 58.97, lon: 5.7331, move: 'marche', note: 'Falaise du Lysefjord', stayKind: 'hebergement' },
      { place: 'Geirangerfjord', lat: 62.1008, lon: 7.2059, move: 'voiture', note: 'Route des Aigles & cascades', stayKind: 'hebergement' },
      { place: 'Svolvær (Îles Lofoten)', lat: 68.2342, lon: 14.5683, move: 'vol', note: 'Archipel arctique & crêtes granitiques', stayKind: 'hebergement' },
      { place: 'Reine (Lofoten)', lat: 67.9325, lon: 13.0886, move: 'marche', note: 'Ascension Reinebringen', stayKind: 'hebergement' },
      { place: 'Tromsø', lat: 69.6492, lon: 18.9553, move: 'vol', note: 'Fjords arctiques & aurores boréales', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(maroc|morocco|atlas|toubkal|marrakech)\b/i,
    countryCodes: ['MA'],
    stops: [
      { place: 'Marrakech', lat: 31.6295, lon: -7.9811, move: 'vol', note: 'Médina & derniers achats', stayKind: 'hebergement' },
      { place: 'Imlil (Haut Atlas)', lat: 31.1356, lon: -7.9194, move: 'voiture', note: 'Vallée berbère & mise en jambe (1 740 m)', stayKind: 'refuge' },
      { place: 'Refuge du Toubkal', lat: 31.0636, lon: -7.9378, move: 'marche', note: 'Montée à 3 207 m & ascension du sommet', stayKind: 'refuge' },
      { place: 'Aït Benhaddou & Ouarzazate', lat: 31.047, lon: -7.1319, move: 'voiture', note: 'Col du Tichka & ksar UNESCO', stayKind: 'hebergement' },
      { place: 'Gorges du Dadès & Todgha', lat: 31.5881, lon: -5.5955, move: 'voiture', note: 'Canyons ocres & palmeraies', stayKind: 'hebergement' },
      { place: 'Merzouga (Erg Chebbi)', lat: 31.0802, lon: -4.0134, move: 'voiture', note: 'Bivouac sous les étoiles dans les dunes', stayKind: 'bivouac' },
      { place: 'Fès', lat: 34.0181, lon: -5.0078, move: 'voiture', note: 'Médina millénaire & Moyen Atlas', stayKind: 'hebergement' },
      { place: 'Essaouira', lat: 31.5085, lon: -9.7595, move: 'voiture', note: 'Remparts atlantiques & détente', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(nepal|népal|everest|annapurna|himalaya)\b/i,
    countryCodes: ['NP'],
    stops: [
      { place: 'Katmandou', lat: 27.7172, lon: 85.324, move: 'vol', note: 'Permis TIMS, Thamel & préparatifs', stayKind: 'hebergement' },
      { place: 'Lukla → Phakding', lat: 27.7405, lon: 86.7124, move: 'marche', note: 'Vol montagne & vallée de la Dudh Koshi', stayKind: 'refuge' },
      { place: 'Namche Bazaar', lat: 27.8069, lon: 86.714, move: 'marche', note: 'Capitale Sherpa (3 440 m) & acclimatation', stayKind: 'refuge' },
      { place: 'Tengboche', lat: 27.8364, lon: 86.7639, move: 'marche', note: 'Monastère face à l’Ama Dablam (3 867 m)', stayKind: 'refuge' },
      { place: 'Dingboche', lat: 27.8926, lon: 86.8315, move: 'marche', note: 'Palier d’acclimatation 4 410 m', stayKind: 'refuge' },
      { place: 'Lobuche', lat: 27.9483, lon: 86.8103, move: 'marche', note: 'Moraine du glacier du Khumbu (4 940 m)', stayKind: 'refuge' },
      { place: 'Gorak Shep & Base Camp Everest', lat: 27.9806, lon: 86.8289, move: 'marche', note: 'Kala Patthar (5 545 m) & camp de base', stayKind: 'refuge' },
      { place: 'Pokhara', lat: 28.2096, lon: 83.9856, move: 'vol', note: 'Lac Phewa & récupération face aux Annapurnas', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(nouvelle[- ]zelande|nouvelle[- ]zélande|new zealand)\b/i,
    countryCodes: ['NZ'],
    stops: [
      { place: 'Auckland', lat: -36.8485, lon: 174.7633, move: 'vol', note: 'Arrivée & île Waiheke', stayKind: 'hebergement' },
      { place: 'Rotorua', lat: -38.1368, lon: 176.2497, move: 'voiture', note: 'Géothermie & culture maorie', stayKind: 'hebergement' },
      { place: 'Tongariro National Park', lat: -39.2908, lon: 175.5621, move: 'marche', note: 'Tongariro Alpine Crossing', stayKind: 'refuge' },
      { place: 'Parc Abel Tasman', lat: -40.9006, lon: 173.0332, move: 'marche', note: 'Sentier côtier & kayak de mer', stayKind: 'bivouac' },
      { place: 'Franz Josef Glacier', lat: -43.3894, lon: 170.1819, move: 'voiture', note: 'Forêt pluviale & glacier alpin', stayKind: 'hebergement' },
      { place: 'Wanaka', lat: -44.7, lon: 169.1321, move: 'marche', note: 'Ascension Roy’s Peak', stayKind: 'hebergement' },
      { place: 'Queenstown', lat: -45.0312, lon: 168.6626, move: 'voiture', note: 'Lac Wakatipu & Routeburn Track', stayKind: 'hebergement' },
      { place: 'Milford Sound (Fiordland)', lat: -44.6716, lon: 167.9256, move: 'bateau', note: 'Fjord mythique & cascades', stayKind: 'hebergement' },
      { place: 'Aoraki / Mount Cook', lat: -43.7346, lon: 170.0961, move: 'marche', note: 'Hooker Valley Track', stayKind: 'refuge' },
    ],
  },
  {
    match: /\b(ecosse|écosse|scotland|highlands|skye)\b/i,
    stops: [
      { place: 'Édimbourg', lat: 55.9533, lon: -3.1883, move: 'train', note: 'Old Town & Arthur’s Seat', stayKind: 'hebergement' },
      { place: 'Glencoe', lat: 56.6826, lon: -5.1023, move: 'voiture', note: 'Vallée mythique & Lost Valley', stayKind: 'hebergement' },
      { place: 'Fort William (Ben Nevis)', lat: 56.8198, lon: -5.1052, move: 'marche', note: 'Toit du Royaume-Uni (1 345 m)', stayKind: 'refuge' },
      { place: 'Île de Skye — Portree', lat: 57.4125, lon: -6.196, move: 'voiture', note: 'Old Man of Storr & Quiraing', stayKind: 'hebergement' },
      { place: 'Torridon & Loch Maree', lat: 57.5476, lon: -5.5128, move: 'marche', note: 'Highlands sauvages', stayKind: 'bivouac' },
      { place: 'Cairngorms (Aviemore)', lat: 57.1912, lon: -3.829, move: 'marche', note: 'Forêts calédoniennes & lochs', stayKind: 'refuge' },
    ],
  },
  {
    match: /\b(corse|corsica|gr20)\b/i,
    stops: [
      { place: 'Calenzana', lat: 42.5082, lon: 8.855, move: 'marche', note: 'Départ nord du GR20', stayKind: 'refuge' },
      { place: 'Refuge d’Ortu di u Piobbu', lat: 42.4631, lon: 8.9114, move: 'marche', note: 'Première étape alpine (+1 350 m)', stayKind: 'refuge' },
      { place: 'Haut-Asco', lat: 42.4048, lon: 8.9228, move: 'marche', note: 'Cirque granitique & Monte Cinto', stayKind: 'refuge' },
      { place: 'Refuge de Ciottulu di i Mori', lat: 42.3335, lon: 8.8671, move: 'marche', note: 'Plus haut refuge de Corse (1 991 m)', stayKind: 'refuge' },
      { place: 'Lac de Nino & Manganu', lat: 42.2564, lon: 8.9383, move: 'marche', note: 'Pozzines & chevaux sauvages', stayKind: 'refuge' },
      { place: 'Vizzavona', lat: 42.1292, lon: 9.1333, move: 'marche', note: 'Cœur de la Corse & cascades des Anglais', stayKind: 'refuge' },
      { place: 'Aiguilles de Bavella', lat: 41.7959, lon: 9.2244, move: 'marche', note: 'Variante alpine des aiguilles', stayKind: 'refuge' },
      { place: 'Conca', lat: 41.7351, lon: 9.3336, move: 'marche', note: 'Arrivée sud & baignade', stayKind: 'hebergement' },
    ],
  },
  {
    match: /\b(dolomites|dolomiti)\b/i,
    stops: [
      { place: 'Lago di Braies', lat: 46.6943, lon: 12.0854, move: 'marche', note: 'Départ Alta Via 1', stayKind: 'refuge' },
      { place: 'Tre Cime di Lavaredo', lat: 46.6187, lon: 12.3028, move: 'marche', note: 'Tour des trois cimes & Rifugio Locatelli', stayKind: 'refuge' },
      { place: 'Cortina d’Ampezzo', lat: 46.5405, lon: 12.1357, move: 'marche', note: 'Lago di Sorapis & Cinque Torri', stayKind: 'hebergement' },
      { place: 'Passo Giau & Rifugio Lagazuoi', lat: 46.4827, lon: 12.0539, move: 'marche', note: 'Panorama 360° à 2 752 m', stayKind: 'refuge' },
      { place: 'Seceda & Ortisei', lat: 46.5975, lon: 11.7244, move: 'marche', note: 'Crêtes emblématiques du Val Gardena', stayKind: 'hebergement' },
      { place: 'Alpe di Siusi', lat: 46.5422, lon: 11.6177, move: 'marche', note: 'Plus grand alpage d’Europe', stayKind: 'refuge' },
    ],
  },
];

function legHaversineKm(a: RealStageSeed, b: RealStageSeed): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

function maxLegKm(list: RealStageSeed[]): number {
  let max = 0;
  for (let i = 1; i < list.length; i += 1) {
    const km = legHaversineKm(list[i - 1], list[i]);
    if (km > max) max = km;
  }
  return max;
}

/**
 * Distribue harmonieusement un circuit de M étapes réelles sur `durationDays` jours
 * (en gardant l'ordre géographique cohérent — zéro aller-retour absurde ni saut > 220 km sur un court séjour).
 */
function sampleCircuitForDuration(stops: RealStageSeed[], durationDays: number): RealStageSeed[] {
  const n = Math.max(1, durationDays);
  if (n === 1) return [stops[0]];
  if (stops.length === n) return stops;

  if (stops.length > n) {
    // Sélection régulièrement espacée incluant toujours le premier et le dernier point
    const spaced: RealStageSeed[] = [];
    for (let i = 0; i < n; i += 1) {
      const idx = Math.round((i * (stops.length - 1)) / (n - 1));
      spaced.push(stops[idx]);
    }
    const contiguous = stops.slice(0, n);
    // Sur un séjour court (<= 4j) si l'échantillon espacé impose des sauts > 150 km/jour
    // (ex: Islande 3j : Reykjavik -> Jökulsárlón -> Snæfellsnes = 450 km d'un coup),
    // on privilégie une boucle régionale contiguë réaliste. Pour >= 5j, on conserve l'arc complet.
    const spacedMax = maxLegKm(spaced);
    const contiguousMax = maxLegKm(contiguous);
    if (n <= 4 && spacedMax > 150 && contiguousMax < spacedMax) {
      return contiguous;
    }
    return spaced;
  }

  // Si durationDays > stops.length : on ajoute des jours « sur place / exploration » sur les bases clés
  // sans jamais dupliquer en zigzag (le point reste cohérent géographiquement).
  const extraDays = n - stops.length;
  const out: RealStageSeed[] = [];
  for (let i = 0; i < stops.length; i += 1) {
    out.push(stops[i]);
    const shouldAddStayDay =
      extraDays > 0 &&
      out.length + (stops.length - 1 - i) < n &&
      i > 0 &&
      i < stops.length - 1;
    if (shouldAddStayDay) {
      out.push({
        ...stops[i],
        place: `${stops[i].place} (exploration)`,
        move: 'aucun',
        note: `Journée complète autour de ${stops[i].place}`,
      });
    }
  }
  while (out.length < n) {
    const last = stops[stops.length - 1];
    out.push({ ...last, move: 'aucun', note: 'Journée libre & retour' });
  }
  return out.slice(0, n);
}

/**
 * Cherche un circuit géographique réel + métadonnées pays/coordonnées (évite tout faux repli Grenoble/FR).
 */
export function resolveCuratedCircuitMeta(
  destination: string,
  countryCode: string | null,
  durationDays: number
): { stops: RealStageSeed[]; countryCode: string | null; centerLat: number; centerLon: number } | null {
  const cc = countryCode?.toUpperCase() ?? null;
  let matched: CuratedCircuit | null = null;
  for (const circuit of CURATED_CIRCUITS) {
    if (circuit.match.test(destination)) {
      matched = circuit;
      break;
    }
  }
  if (!matched && cc) {
    for (const circuit of CURATED_CIRCUITS) {
      if (circuit.countryCodes?.includes(cc)) {
        matched = circuit;
        break;
      }
    }
  }
  if (!matched) return null;
  const stops = sampleCircuitForDuration(matched.stops, durationDays);
  const inferredCc = matched.countryCodes?.[0] ?? inferCountryFromMatch(destination) ?? cc;
  return {
    stops,
    countryCode: inferredCc,
    centerLat: stops[0].lat,
    centerLon: stops[0].lon,
  };
}

function inferCountryFromMatch(destination: string): string | null {
  const d = destination.toLowerCase();
  if (/(bretagne|alsace|chamonix|vercors|ecrins|écrins|mercantour|corse|pyr[ée]n[ée]es|c[ée]vennes|jura|vosges|pays basque)/.test(d)) return 'FR';
  if (/(andalousie|espagne|barcelone|madrid|s[ée]ville|grenade|tenerife)/.test(d)) return 'ES';
  if (/(lisbonne|portugal|mad[èe]re|a[çc]ores|porto)/.test(d)) return 'PT';
  if (/(sardaigne|dolomites|italie|toscane|sicile|rome|venise)/.test(d)) return 'IT';
  if (/(r[ée]union)/.test(d)) return 'RE';
  return null;
}

export function resolveCuratedRealStages(
  destination: string,
  countryCode: string | null,
  durationDays: number
): RealStageSeed[] | null {
  return resolveCuratedCircuitMeta(destination, countryCode, durationDays)?.stops ?? null;
}

/**
 * Génère un parcours circulaire/progressif lisse autour d'un point d'ancrage (jamais de zigzag en V)
 * lorsque aucun lieu nommé n'a pu être géocodé.
 */
export function buildSmoothLoopPoint(
  anchorLat: number,
  anchorLon: number,
  idx: number,
  totalDays: number
): { lat: number; lon: number } {
  if (totalDays <= 1 || idx === 0) return { lat: anchorLat, lon: anchorLon };
  // Boucle elliptique douce (~6–10 km de rayon), sans jamais croiser le tracé
  const angle = (idx / Math.max(2, totalDays)) * Math.PI * 2 - Math.PI / 2;
  const radiusLat = 0.045;
  const radiusLon = 0.055 / Math.max(0.35, Math.cos((anchorLat * Math.PI) / 180));
  return {
    lat: Number((anchorLat + Math.sin(angle) * radiusLat).toFixed(5)),
    lon: Number((anchorLon + Math.cos(angle) * radiusLon).toFixed(5)),
  };
}

/**
 * Construit un tracé fluide (arc géodésique lissé) entre étapes éloignées (vols / longs transferts).
 */
export function buildSmoothTransferPolyline(
  points: Array<[number, number]>
): Array<[number, number]> {
  if (points.length < 2) return points;
  const out: Array<[number, number]> = [points[0]];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [lon1, lat1] = points[i];
    const [lon2, lat2] = points[i + 1];
    const dLon = lon2 - lon1;
    const dLat = lat2 - lat1;
    const degDist = Math.hypot(dLon, dLat);
    if (degDist < 0.8) {
      out.push([lon2, lat2]);
      continue;
    }
    // Courbe douce de Bézier quadratique pour rendre les sauts inter-régionaux lisibles
    const steps = 14;
    const midLon = (lon1 + lon2) / 2 - dLat * 0.08;
    const midLat = (lat1 + lat2) / 2 + dLon * 0.08;
    for (let s = 1; s <= steps; s += 1) {
      const t = s / steps;
      const omt = 1 - t;
      const lon = omt * omt * lon1 + 2 * omt * t * midLon + t * t * lon2;
      const lat = omt * omt * lat1 + 2 * omt * t * midLat + t * t * lat2;
      out.push([Number(lon.toFixed(5)), Number(lat.toFixed(5))]);
    }
  }
  return out;
}

const CHARTREUSE_GRENOBLE_TEXT_RE =
  /\b(chartreuse|sappey|grenoble|chamechaude|saint-pierre-de-chartreuse|is[èe]re)\b/i;

function isAlpineFranceIntent(text: string): boolean {
  return /\b(chartreuse|vercors|grenoble|is[èe]re|chamonix|belledonne|bauges|alpes|france)\b/i.test(
    text
  );
}

function isNearChartreuseFallback(lat: number | null | undefined, lon: number | null | undefined): boolean {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  return lat >= 44.8 && lat <= 45.65 && lon >= 5.4 && lon <= 6.2;
}

function addDaysIsoSafe(startIso: string, delta: number): string {
  const parsed = Date.parse(`${startIso}T12:00:00Z`);
  if (!Number.isFinite(parsed)) return startIso;
  const d = new Date(parsed);
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export interface TripDestinationContext {
  title?: string | null;
  destinationName?: string | null;
  countryCode?: string | null;
}

/**
 * Détecte toute incohérence de destination entre les métadonnées d'un voyage
 * (`title`, `destination_name`, `countryCode`) et les étapes/réservations du plan
 * (ex: un voyage « tour de l'island » / Islande qui aurait hérité d'un repli Chartreuse 45.25, 5.85).
 * Ré-ancre immédiatement le plan sur les vraies étapes géographiques de la destination.
 */
export function reconcilePlanDestination(
  plan: CompasV6Plan,
  tripMeta?: TripDestinationContext | null
): CompasV6Plan {
  const metaDest = tripMeta?.destinationName?.trim() || '';
  const metaTitle = tripMeta?.title?.trim() || '';
  const planTitle = plan.title?.trim() || '';
  const planDest = plan.destination?.trim() || '';

  const combinedMeta = `${metaDest} ${metaTitle}`.trim();
  const isMetaChartreuse = isAlpineFranceIntent(combinedMeta);

  // Déterminer la vraie destination attendue (priorité : destination_name > titre du voyage > titre du plan > destination du plan)
  const candidates = [metaDest, metaTitle, planTitle, planDest].filter(Boolean);
  let resolvedMeta: ReturnType<typeof resolveCuratedCircuitMeta> = null;
  let authoritativeLabel = metaDest || planDest || metaTitle || planTitle;

  const durationDays = Math.max(1, plan.durationDays || plan.days.length || 3);

  for (const candidate of candidates) {
    if (!isMetaChartreuse && CHARTREUSE_GRENOBLE_TEXT_RE.test(candidate)) {
      continue;
    }
    const found = resolveCuratedCircuitMeta(
      candidate,
      tripMeta?.countryCode ?? plan.countryCode ?? null,
      durationDays
    );
    if (found) {
      resolvedMeta = found;
      if (/\b(islande|iceland|reykjavik|laugavegur)\b|(?:^|[\s,'’-])l['’]islande?\b|\btour\s+d[eu']\s*l['’]?islande?\b/i.test(candidate)) {
        authoritativeLabel = 'Islande';
      } else if (metaDest && !CHARTREUSE_GRENOBLE_TEXT_RE.test(metaDest)) {
        authoritativeLabel = metaDest;
      } else {
        authoritativeLabel = candidate;
      }
      break;
    }
  }

  if (!resolvedMeta) {
    return plan;
  }

  const firstDay = plan.days[0];
  const hasChartreuseLeak =
    !isMetaChartreuse &&
    (CHARTREUSE_GRENOBLE_TEXT_RE.test(planDest) ||
      plan.days.some(
        (d) =>
          isNearChartreuseFallback(d.lat, d.lon) ||
          CHARTREUSE_GRENOBLE_TEXT_RE.test(`${d.title} ${d.to} ${d.stayName ?? ''}`)
      ) ||
      plan.bookings.some((b) => CHARTREUSE_GRENOBLE_TEXT_RE.test(`${b.title} ${b.subtitle ?? ''}`)));

  const distFromExpectedKm =
    firstDay && typeof firstDay.lat === 'number' && typeof firstDay.lon === 'number'
      ? legHaversineKm(
          { place: '', lat: firstDay.lat, lon: firstDay.lon, move: '', note: '' },
          { place: '', lat: resolvedMeta.centerLat, lon: resolvedMeta.centerLon, move: '', note: '' }
        )
      : Infinity;

  const destContradicts =
    plan.days.length === 0 ||
    hasChartreuseLeak ||
    distFromExpectedKm > 450 ||
    (resolvedMeta.countryCode &&
      plan.countryCode &&
      resolvedMeta.countryCode.toUpperCase() !== plan.countryCode.toUpperCase());

  if (!destContradicts) {
    return plan;
  }

  const stops = resolvedMeta.stops;
  const startIso = plan.startDate || new Date().toISOString().slice(0, 10);
  const nextDays: CompasV6Day[] = stops.map((stop, idx) => {
    const prev = idx > 0 ? stops[idx - 1] : null;
    const date = plan.days[idx]?.date ?? addDaysIsoSafe(startIso, idx);
    const stayKind = stop.stayKind ?? (plan.nights === 'bivouac' ? 'bivouac' : plan.nights === 'refuge' ? 'refuge' : 'hebergement');
    const stayName =
      stayKind === 'bivouac'
        ? `Bivouac autorisé · ${stop.place}`
        : stayKind === 'refuge'
          ? `Refuge d’étape · ${stop.place}`
          : `Hébergement · ${stop.place}`;
    return {
      day: idx + 1,
      date,
      title: prev ? `${prev.place} → ${stop.place}` : stop.place,
      from: prev ? prev.place : plan.origin || null,
      to: stop.place,
      lat: stop.lat,
      lon: stop.lon,
      distanceKm: prev ? Math.max(8, Math.round(legHaversineKm(prev, stop))) : 12,
      elevationGainM: stop.move === 'marche' ? 450 : 120,
      move: stop.move,
      stayName,
      stayKind,
      stayPriceEur: stayKind === 'bivouac' ? 0 : stayKind === 'refuge' ? 45 : 115,
      notes: stop.note,
      countryCode: resolvedMeta.countryCode ?? plan.countryCode,
    };
  });

  const nonMismatchedBookings = plan.bookings.filter(
    (b) =>
      b.vertical !== 'hotel' &&
      b.vertical !== 'bivouac' &&
      !CHARTREUSE_GRENOBLE_TEXT_RE.test(`${b.title} ${b.subtitle ?? ''}`)
  );

  const rebuiltStayBookings: CompasV6BookingOffer[] = nextDays.map((d, idx) => ({
    id: `offer-stay-reconciled-${d.day}`,
    vertical: d.stayKind === 'bivouac' ? 'bivouac' : 'hotel',
    provider: d.stayKind === 'bivouac' ? 'lkdv' : 'nuitee',
    title: d.stayName ?? `Hébergement · ${d.to}`,
    subtitle: `${authoritativeLabel} · Jour ${d.day}`,
    amountEur: d.stayPriceEur ?? 110,
    currency: 'EUR',
    date: d.date,
    bookableInApp: d.stayKind !== 'bivouac',
    checkoutChannel: d.stayKind === 'bivouac' ? 'in_app_sheet' : 'nuitee_sdk',
    morLabel: d.stayKind === 'bivouac' ? 'LKDV Terrain' : 'Nuitée Connect',
    dayNumber: d.day,
    chapterId: idx === 0 ? null : undefined,
  }));

  const polyline = buildSmoothTransferPolyline(
    nextDays
      .filter((d): d is CompasV6Day & { lat: number; lon: number } =>
        typeof d.lat === 'number' && typeof d.lon === 'number'
      )
      .map((d) => [d.lon, d.lat])
  );

  return {
    ...plan,
    destination: authoritativeLabel,
    countryCode: resolvedMeta.countryCode ?? plan.countryCode,
    durationDays: nextDays.length,
    days: nextDays,
    bookings: [...rebuiltStayBookings, ...nonMismatchedBookings],
    routeGeojson:
      polyline.length >= 2
        ? { type: 'LineString', coordinates: polyline }
        : plan.routeGeojson,
  };
}
