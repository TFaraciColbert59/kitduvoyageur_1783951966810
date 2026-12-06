/** Personnes de démo (fictives). Aucune donnée réelle. */
export const PEOPLE: Record<string, { nameFr: string; handle: string; bioFr: string; level: 'débutant' | 'confirmé' | 'expert'; activities: string[] }> = {
  'u-tony': { nameFr: 'Tony Martin', handle: '@tony', bioFr: 'Randonnée, trail et nuits en refuge.', level: 'confirmé', activities: ['hiking', 'trail_running'] },
  'u-claire': { nameFr: 'Claire Dubois', handle: '@claire.d', bioFr: 'Bivouacs et lacs d’altitude.', level: 'expert', activities: ['trekking_bivouac', 'hiking'] },
  'u-lea': { nameFr: 'Léa Bernard', handle: '@lea_rando', bioFr: 'Organisatrice du club Vanoise Ensemble.', level: 'expert', activities: ['hiking', 'snowshoeing'] },
  'u-hugo': { nameFr: 'Hugo Petit', handle: '@hugo', bioFr: 'Vélo de route le week-end.', level: 'confirmé', activities: ['road_cycling'] },
  'u-mathieu': { nameFr: 'Mathieu Leroy', handle: '@mathieu.l', bioFr: 'Accompagnateur en montagne (démo).', level: 'expert', activities: ['mountaineering', 'hiking'] },
  'u-elise': { nameFr: 'Élise Garnier', handle: '@elise', bioFr: 'Kayak de mer dans le Golfe.', level: 'confirmé', activities: ['kayak_sea_lake'] },
  'u-anais': { nameFr: 'Anaïs Fontaine-Delacroix de Saint-Exupéry', handle: '@anais.fontaine.delacroix', bioFr: 'Nom très long pour tester les débordements de texte dans toutes les pastilles et listes.', level: 'débutant', activities: ['walking'] },
  'u-marc': { nameFr: 'Marc Roux', handle: '@marc', bioFr: 'Débute en trail.', level: 'débutant', activities: ['trail_running'] },
};
