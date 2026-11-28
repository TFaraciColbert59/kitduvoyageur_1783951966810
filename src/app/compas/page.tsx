import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import AppShell from '@/components/shell/AppShell';
import { createClient } from '@/lib/supabase/server';
import { CompasV6Root } from '@/features/compas/v6/CompasV6Root';
import { loadUserFusionContext } from '@/features/compas/v6/server/loadUserFusionContext';
import { buildPersonalizedRecommendations } from '@/features/compas/v6/engine/recommendationsEngine';
import { listCompasTrips } from '@/features/compas/server/myTrips';
import type { CompasV6Plan } from '@/features/compas/v6/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Compas — Copilote de Voyage LKDV',
  description:
    'Dis simplement ce que tu veux : Compas fusionne ton profil, ton matériel et ton réseau pour préparer ton voyage complet sans rien oublier.',
};

const NEW_FLOW_VALUES = new Set(['1', 'oui', 'true', 'aventure']);

export default async function CompasPage({
  searchParams,
}: {
  searchParams: Promise<{ nouvelle?: string }>;
}) {
  const { nouvelle } = await searchParams;
  const forceWelcome = NEW_FLOW_VALUES.has(nouvelle ?? '');
  const todayIso = new Date().toISOString().slice(0, 10);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect('/connexion?next=/compas');
  }

  const [fusion, initialTrips] = await Promise.all([
    loadUserFusionContext(supabase, user.id),
    listCompasTrips().catch(() => []),
  ]);
  const recommendations = buildPersonalizedRecommendations(fusion, todayIso);

  // Charge le dernier plan V6 sauvegardé de l'utilisateur s'il existe
  let initialPlan: CompasV6Plan | null = null;
  if (user && !forceWelcome) {
    const { data: latestTrip } = await supabase
      .from('trips')
      .select('id, slug, metadata')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const meta = (latestTrip?.metadata ?? null) as Record<string, unknown> | null;
    const compas = (meta?.compas ?? null) as Record<string, unknown> | null;
    const savedV6 = compas?.v6 as CompasV6Plan | undefined;
    if (savedV6 && Array.isArray(savedV6.days) && Array.isArray(savedV6.kit)) {
      initialPlan = {
        ...savedV6,
        tripId: String(latestTrip?.id ?? savedV6.tripId ?? ''),
        tripSlug: String(latestTrip?.slug ?? savedV6.tripSlug ?? ''),
        persisted: true,
      };
    }
  }

  const profileLabel = [
    fusion.inferredProfile === 'aventurier'
      ? 'Profil Aventurier'
      : fusion.inferredProfile === 'polyvalent'
        ? 'Profil Polyvalent'
        : 'Profil Découverte',
    fusion.homeCity,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <AppShell hasBottomNav videoBackground={false}>
      <CompasV6Root
        displayName={fusion.displayName}
        profileLabel={profileLabel}
        recommendations={recommendations}
        initialPlan={initialPlan}
        initialTrips={initialTrips}
        forceWelcome={forceWelcome}
      />
    </AppShell>
  );
}
