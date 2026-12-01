import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

/**
 * Compas V6 est désormais fusionné nativement dans Explorer v2 (HUD dédié + génération cinématique live).
 * Cette route conserve une redirection transparente pour tous les liens historiques `/compas`.
 */
export default async function CompasRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{
    nouvelle?: string;
    tripId?: string;
    prompt?: string;
    etape?: string;
  }>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams({ compas: '1' });
  if (sp.nouvelle) qs.set('nouvelle', sp.nouvelle);
  if (sp.tripId) qs.set('tripId', sp.tripId);
  if (sp.prompt) qs.set('prompt', sp.prompt);
  if (sp.etape) qs.set('etape', sp.etape);
  redirect(`/explorer?${qs.toString()}`);
}
