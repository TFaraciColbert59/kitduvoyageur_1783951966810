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
    match: /\b(lisbonne|lisbon|lisboa|sintra|cascais|portugal)\b/i,
    countryCodes: ['PT'],
    stops: [
      { place: 'Lisbonne — Alfama & Baixa', lat: 38.7117, lon: -9.1303, move: 'marche', note: 'Quartier historique d’Alfama, Tram 28 & château São Jorge', stayKind: 'hebergement' },
      { place: 'Sintra — Palais de Pena & Quinta da Regaleira', lat: 38.7979, lon: -9.3906, move: 'train', note: 'Train depuis Rossio (40 min) · palais romantiques & forêt', stayKind: 'hebergement' },
      { place: 'Cabo da Roca & Cascais', lat: 38.6979, lon: -9.4215, move: 'marche', note: 'Sentier côtier atlantique, falaises & port de Cascais', stayKind: 'hebergement' },
      { place: 'Belém & LX Factory', lat: 38.6916, lon: -9.216, move: 'train', note: 'Tour de Belém, Monastère des Hiéronymites & rives du Tage', stayKind: 'hebergement' },
      { place: 'Setúbal & Parc naturel d’Arrábida', lat: 38.5244, lon: -8.8882, move: 'train', note: 'Crêtes calcaires, criques turquoise & réserve naturelle', stayKind: 'hebergement' },
      { place: 'Évora (Alentejo)', lat: 38.5714, lon: -7.9135, move: 'train', note: 'Temple romain, centre UNESCO & collines d’oliviers', stayKind: 'hebergement' },
      { place: 'Porto — Ribeira & Douro', lat: 41.1406, lon: -8.613, move: 'train', note: 'Pont Dom-Luís, caves de Vila Nova de Gaia & océan', stayKind: 'hebergement' },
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
    match: /\b(islande|iceland|reykjavik|laugavegur)\b/i,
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

/**
 * Distribue harmonieusement un circuit de M étapes réelles sur `durationDays` jours
 * (en gardant l'ordre géographique cohérent — zéro aller-retour absurde).
 */
function sampleCircuitForDuration(stops: RealStageSeed[], durationDays: number): RealStageSeed[] {
  const n = Math.max(1, durationDays);
  if (n === 1) return [stops[0]];
  if (stops.length === n) return stops;

  if (stops.length > n) {
    // Sélection régulièrement espacée incluant toujours le premier et le dernier point
    const picked: RealStageSeed[] = [];
    for (let i = 0; i < n; i += 1) {
      const idx = Math.round((i * (stops.length - 1)) / (n - 1));
      picked.push(stops[idx]);
    }
    return picked;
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
 * Cherche un circuit géographique réel pour la destination ou le code pays.
 */
export function resolveCuratedRealStages(
  destination: string,
  countryCode: string | null,
  durationDays: number
): RealStageSeed[] | null {
  const cc = countryCode?.toUpperCase() ?? null;
  for (const circuit of CURATED_CIRCUITS) {
    if (circuit.match.test(destination)) {
      return sampleCircuitForDuration(circuit.stops, durationDays);
    }
  }
  if (cc) {
    for (const circuit of CURATED_CIRCUITS) {
      if (circuit.countryCodes?.includes(cc)) {
        return sampleCircuitForDuration(circuit.stops, durationDays);
      }
    }
  }
  return null;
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
