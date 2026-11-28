import type { PersonalizedRecommendation, UserFusionContext } from '../types';

/**
 * Génère 4 recommandations personnalisées affichées au-dessus de l'invite de message.
 * S'adapte au profil réel (touriste, polyvalent, aventurier), à la saison,
 * à la ville de départ, à l'inventaire possédé et au réseau de l'utilisateur.
 */
export function buildPersonalizedRecommendations(
  fusion: UserFusionContext,
  todayIso: string
): PersonalizedRecommendation[] {
  const month = Number(todayIso.slice(5, 7));
  const winter = month === 11 || month === 12 || month <= 3;
  const originLabel = fusion.homeCity ? `depuis ${fusion.homeCity}` : 'facile d’accès';

  const hasBivouacGear = fusion.inventory.some((it) =>
    /(tente|duvet|bivouac|matelas)/i.test(`${it.name} ${it.category ?? ''}`)
  );
  const hasBikeGear = fusion.inventory.some((it) =>
    /(velo|vélo|casque|sacoche|bikepacking)/i.test(`${it.name} ${it.category ?? ''}`)
  );
  const hasSocialGear = fusion.socialListings.length > 0;

  const recs: PersonalizedRecommendation[] = [];

  // Carte 1 : Ultra-personnalisée matériel / profil
  if (hasBivouacGear && !winter) {
    recs.push({
      id: 'rec-bivouac-gear',
      title: 'Bivouac panoramique dans le Vercors',
      subtitle: '3 jours · Hauts Plateaux & nuits sous les étoiles',
      prompt: `3 jours de bivouac dans le Vercors ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, itinéraire sauvage et panoramique`.trim(),
      reasonTag: 'Ton kit bivouac est déjà prêt',
      activity: 'bivouac',
      durationDays: 3,
      estimatedBudgetEur: 140,
      tone: 'mountain',
    });
  } else if (winter && fusion.inferredProfile === 'aventurier') {
    recs.push({
      id: 'rec-winter-alpine',
      title: 'Raquettes & refuge dans les Écrins',
      subtitle: '3 jours · Vallées enneigées & nuit en refuge gardé',
      prompt: `3 jours raquettes et refuge dans les Écrins ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}`.trim(),
      reasonTag: 'Calibré sur ton profil aventurier',
      activity: 'ski',
      durationDays: 3,
      estimatedBudgetEur: 290,
      tone: 'mountain',
    });
  } else {
    recs.push({
      id: 'rec-sun-escape',
      title: winter ? 'Escapade soleil en Andalousie' : 'Week-end criques & sentiers en Corse',
      subtitle: winter ? '4 jours · Séville, villages blancs & douceur' : '4 jours · Mer turquoise & balades côtières',
      prompt: winter
        ? `4 jours au soleil en Andalousie ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, mix culture et balades douces`.trim()
        : `4 jours en Corse ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, plage, criques et petites randonnées`.trim(),
      reasonTag: winter ? 'Soleil garanti à cette saison' : `Idéal ${originLabel}`,
      activity: winter ? 'cultural' : 'beach',
      durationDays: 4,
      estimatedBudgetEur: 480,
      tone: 'coast',
    });
  }

  // Carte 2 : City-trip / grand public sans voiture
  recs.push({
    id: 'rec-city-train',
    title: 'City-trip lumineux à Lisbonne',
    subtitle: '3 jours · Quartiers historiques, belvédères & océan',
    prompt: `3 jours city-trip à Lisbonne sans voiture ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, rythme tranquille`.trim(),
    reasonTag: 'Grand public · Sans voiture',
    activity: 'citytrip',
    durationDays: 3,
    estimatedBudgetEur: 420,
    tone: 'city',
  });

  // Carte 3 : Vélo ou Rando douce selon inventaire / clubs
  if (hasBikeGear) {
    recs.push({
      id: 'rec-bike',
      title: 'La Loire à Vélo de château en village',
      subtitle: '3 jours · Pistes sécurisées & haltes gourmandes',
      prompt: `3 jours sur la Loire à Vélo ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, hébergements confort`.trim(),
      reasonTag: 'Adapté à ton équipement vélo',
      activity: 'cycling',
      durationDays: 3,
      estimatedBudgetEur: 260,
      tone: 'nature',
    });
  } else {
    recs.push({
      id: 'rec-nature-lake',
      title: 'Lac d’Annecy & balcons des Aravis',
      subtitle: '3 jours · Rando accessible, lac & bonne table',
      prompt: `3 jours autour d’Annecy ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, rando accessible et hébergement confort`.trim(),
      reasonTag: hasSocialGear ? 'Matériel dispo chez tes abonnés' : `Parfait ${originLabel}`,
      activity: 'hiking',
      durationDays: 3,
      estimatedBudgetEur: 310,
      tone: 'nature',
    });
  }

  // Carte 4 : Road-trip ou grand trek selon profil
  if (fusion.inferredProfile === 'aventurier') {
    recs.push({
      id: 'rec-trek-pyrenees',
      title: 'Traversée des lacs du Néouvielle',
      subtitle: '4 jours · Pyrénées, refuges & cols d’altitude',
      prompt: `4 jours de trek dans le Néouvielle dans les Pyrénées ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, nuits en refuge`.trim(),
      reasonTag: fusion.clubNames[0] ? `Inspiré de ${fusion.clubNames[0]}` : 'Itinérance montagne',
      activity: 'trekking',
      durationDays: 4,
      estimatedBudgetEur: 340,
      tone: 'mountain',
    });
  } else {
    recs.push({
      id: 'rec-roadtrip-bretagne',
      title: 'Road-trip Côte de Granit Rose',
      subtitle: '4 jours · Phares, sentier des douaniers & liberté',
      prompt: `4 jours en road-trip en Bretagne ${fusion.homeCity ? `depuis ${fusion.homeCity}` : ''}, bord de mer et hébergements sympas`.trim(),
      reasonTag: 'Liberté totale · Tout profil',
      activity: 'roadtrip',
      durationDays: 4,
      estimatedBudgetEur: 390,
      tone: 'coast',
    });
  }

  return recs.slice(0, 4);
}
