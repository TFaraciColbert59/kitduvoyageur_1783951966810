import type { BrainTrigger, CortexSurface } from './types';

export const FIELD_REFERENCE_TOPICS = ['rail_access', 'trail_detour', 'sea_kayak', 'gear_compatibility'] as const;
type FieldReferenceTopic = (typeof FIELD_REFERENCE_TOPICS)[number];

const references = {
  rail_access: {
    publisher: 'Défenseur des droits',
    url: 'https://www.defenseurdesdroits.fr/handicape-il-sest-vu-refuser-lacces-au-train-246',
    publishedOn: '2021-11-21',
    check: 'Vérifier séparément la gare, le train exact et le service d’assistance pour chaque trajet, y compris le retour.',
  },
  trail_detour: {
    publisher: 'Department of Conservation (Nouvelle-Zélande)',
    url: 'https://www.doc.govt.nz/news/media-releases/2026-media-releases/tracks-reopen-as-pirongia-storm-damage-clean-up-continues/',
    publishedOn: '2026-03-10',
    check: 'Vérifier chaque tronçon auprès du gestionnaire : une réouverture partielle ne valide ni la continuité de la trace ni l’accès à une étape obligatoire.',
  },
  sea_kayak: {
    publisher: 'RNLI',
    url: 'https://rnli.org/news-and-media/2025/july/27/north-berwick-rnli-rescue-capsized-kayaker',
    publishedOn: '2025-07-27',
    check: 'Distinguer la position et l’heure du dernier signalement de toute estimation. Examiner les conditions du retour indépendamment de celles du départ.',
  },
  gear_compatibility: {
    publisher: 'FFME',
    url: 'https://www.ffme.fr/ffme/securite/retours-dexperience/',
    eventOn: '2025-05-08',
    check: 'Si le parcours change, refaire le contrôle de compatibilité du matériel. Ne pas reconduire la validation de la première option.',
  },
} as const satisfies Record<FieldReferenceTopic, {
  publisher: string;
  url: `https://${string}`;
  publishedOn?: string;
  eventOn?: string;
  check: string;
}>;

// Historical, link-only references. Never an input to arbitration, routing, a model,
// or a current-conditions feed. Return only explicitly requested, relevant references.
export function getFieldReferences(
  trigger: BrainTrigger,
  surface: CortexSurface,
  topics: readonly FieldReferenceTopic[],
) {
  const planning = (trigger === 'trip_plan' || trigger === 'trip_check')
    && (surface === 'compas' || surface === 'explorer');
  const equipment = trigger === 'gear_check' && surface === 'kit_studio';
  return FIELD_REFERENCE_TOPICS.filter((topic) =>
    topics.includes(topic) && (topic === 'gear_compatibility' ? equipment : planning),
  ).map((topic) => ({
    topic,
    status: 'historical_reference' as const,
    currentConditionsVerified: false as const,
    ...references[topic],
  }));
}
