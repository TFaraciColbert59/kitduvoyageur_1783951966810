import { buildRequirementsForTrip } from './fusionGearEngine';
import type { CompasV6Plan, FusionKitItem } from '../types';
import type { PlannerGroupMember } from '@/features/explorer-v2/redesign/planner/PlannerGroupTab';
import type { KitEntry, KitProductView } from '@/components/compte/drawer/cards/KitCard';
import { resolveGearProductImage } from '@/lib/materiel/gearProductImage';

export interface MemberGeneratedKit {
  memberId: string;
  memberName: string;
  isOwner: boolean;
  color: string;
  avatarUrl?: string | null;
  items: FusionKitItem[];
  sharedCount: number;
  totalWeightG: number;
  kitEntry: KitEntry;
}

const COLLECTIVE_PATTERNS: ReadonlyArray<RegExp> = [
  /tente|bivouac|tarp|abri/i,
  /r[eé]chaud|popote|gaz|cuisine/i,
  /secours|pharmacie|couverture de survie/i,
  /filtre|purificateur/i,
  /corde|baudrier|pelle|sonde/i,
];

function isCollectiveGear(itemName: string, category: string): boolean {
  const hay = `${itemName} ${category}`;
  return COLLECTIVE_PATTERNS.some((re) => re.test(hay));
}

function buildAutoItemsForTrip(
  plan: CompasV6Plan,
  seedPrefix: string,
  ownerIndex: number,
  totalParticipants: number,
): FusionKitItem[] {
  const reqs = buildRequirementsForTrip({
    activity: plan.activity,
    nights: plan.nights,
    durationDays: Math.max(1, plan.durationDays),
    profile: {
      experienceLevel:
        plan.pace === 'soutenu' ? 'aguerri' : plan.pace === 'tranquille' ? 'debut' : 'regulier',
      preferredPace: plan.pace,
      climatePreference: 'tempere',
    },
  });

  let collectiveCursor = 0;
  const items: FusionKitItem[] = [];

  for (let i = 0; i < reqs.length; i++) {
    const req = reqs[i];
    const collective = isCollectiveGear(req.name, req.category);

    // Distribute collective equipment across group members so nobody carries duplicate tents/stoves
    if (collective && totalParticipants > 1) {
      const assignedMemberIdx = collectiveCursor % totalParticipants;
      collectiveCursor += 1;
      if (assignedMemberIdx !== ownerIndex) {
        continue;
      }
    }

    items.push({
      id: `${seedPrefix}-kit-${i}-${req.id}`,
      name: req.name,
      category: req.category,
      priority: req.priority,
      weightG: req.weightG,
      status: ownerIndex === 0 ? 'owned_ok' : 'missing',
      alertMessage: null,
      ownedItem: null,
      socialOffers: [],
      shopOffer: null,
      explicitRecommendation:
        collective && totalParticipants > 1
          ? `Matériel collectif partagé pour ${totalParticipants} voyageurs (${plan.title}).`
          : `${req.reason} · Auto-généré pour ${plan.title}.`,
      packed: false,
    });
  }

  return items;
}

export function fusionItemsToKitEntry(
  plan: CompasV6Plan,
  items: FusionKitItem[],
  kitName: string,
  coverImage: string,
  idSuffix: string,
): KitEntry {
  const products: KitProductView[] = items.map((item) => {
    const condLabel =
      item.status === 'owned_ok'
        ? 'En stock'
        : item.status === 'owned_worn'
          ? 'Usé'
          : item.status === 'owned_expired'
            ? 'Périmé'
            : item.status === 'owned_maintenance'
              ? 'Entretien'
              : item.status === 'owned_lent_out'
                ? 'Prêté'
                : 'À prévoir';
    const priceEur = item.shopOffer?.priceEur ?? item.socialOffers[0]?.priceEur ?? null;
    return {
      id: item.id,
      name: item.name,
      category: item.category ?? 'Équipement',
      weightG: item.weightG ?? null,
      quantity: 1,
      condition: condLabel,
      priority: item.priority,
      vital: item.priority === 'essentiel',
      brand: item.ownedItem?.brand ?? null,
      description:
        item.explicitRecommendation ?? `${condLabel} · ${item.category} pour ${plan.title}.`,
      image: resolveGearProductImage(
        item.name,
        item.category ?? '',
        item.shopOffer?.image ?? undefined,
      ),
      priceCents: priceEur != null ? Math.round(priceEur * 100) : null,
      isLent: item.status === 'owned_lent_out',
      status: item.status,
    };
  });

  const totalWeightG = products.reduce((sum, p) => sum + (p.weightG ?? 0), 0);
  return {
    id: `compas-kit-${plan.tripId ?? plan.destination}-${idSuffix}`,
    name: kitName,
    description: `Sac auto-généré (${plan.activity} · ${plan.durationDays}j) · ${products.length} pièces`,
    coverImage,
    total_weight_g: totalWeightG,
    items: products.length,
    products,
  };
}

/**
 * Génère et synchronise automatiquement le kit du porteur ET de chaque abonné invité
 * selon la destination, la durée, l'activité, le mode de nuitée et la taille du groupe.
 */
export function buildGroupParticipantKits(
  plan: CompasV6Plan,
  members: readonly PlannerGroupMember[],
  coverImage: string,
  sacLens: 'all' | 'alerts' | 'todo',
): MemberGeneratedKit[] {
  const totalParticipants = 1 + members.length;

  const ownerRawItems =
    plan.kit.length > 0
      ? plan.kit
      : buildAutoItemsForTrip(plan, 'owner', 0, totalParticipants);

  const filterForLens = (list: FusionKitItem[]) => {
    if (sacLens === 'alerts') return list.filter((k) => k.status !== 'owned_ok');
    if (sacLens === 'todo') return list.filter((k) => !k.packed);
    return list;
  };

  const ownerFiltered = filterForLens(ownerRawItems);
  const ownerEntry = fusionItemsToKitEntry(
    plan,
    ownerFiltered,
    `Mon kit · ${plan.title}`,
    coverImage,
    'owner',
  );

  const result: MemberGeneratedKit[] = [
    {
      memberId: 'owner',
      memberName: 'Moi',
      isOwner: true,
      color: '#17402C',
      items: ownerFiltered,
      sharedCount: ownerFiltered.filter((it) => isCollectiveGear(it.name, it.category)).length,
      totalWeightG: ownerEntry.total_weight_g ?? 0,
      kitEntry: ownerEntry,
    },
  ];

  members.forEach((member, idx) => {
    const rawMemberItems = buildAutoItemsForTrip(
      plan,
      `member-${member.id}`,
      idx + 1,
      totalParticipants,
    );
    const filtered = filterForLens(rawMemberItems);
    const entry = fusionItemsToKitEntry(
      plan,
      filtered,
      `Kit de ${member.name} · ${plan.title}`,
      coverImage,
      member.id,
    );
    result.push({
      memberId: member.id,
      memberName: member.name,
      isOwner: false,
      color: member.color,
      avatarUrl: member.avatarUrl,
      items: filtered,
      sharedCount: filtered.filter((it) => isCollectiveGear(it.name, it.category)).length,
      totalWeightG: entry.total_weight_g ?? 0,
      kitEntry: entry,
    });
  });

  return result;
}

export function regenerateOwnerKitForPlan(
  plan: CompasV6Plan,
  totalParticipants: number,
): FusionKitItem[] {
  const existingByName = new Map(
    plan.kit.map((it) => [it.name.trim().toLowerCase(), it]),
  );
  const fresh = buildAutoItemsForTrip(plan, 'auto', 0, Math.max(1, totalParticipants));
  return fresh.map((item) => {
    const prev = existingByName.get(item.name.trim().toLowerCase());
    if (!prev) return item;
    return {
      ...item,
      status: prev.status,
      ownedItem: prev.ownedItem,
      socialOffers: prev.socialOffers,
      shopOffer: prev.shopOffer,
      packed: prev.packed,
    };
  });
}
