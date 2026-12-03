/** One likely next route is enough for background prefetch at idle. */
const LIKELY_NEXT_ROUTE: Record<string, string> = {
  '/': '/explorer',
  '/connexion': '/hub',
  '/explorer': '/hub',
  '/hub': '/hub/itineraire',
  '/communaute': '/explorer',
  '/messagerie': '/communaute',
  '/compte': '/profil',
};

export function getLikelyPrefetchRoute(pathname: string | null): string | null {
  if (!pathname) return null;
  const nextRoute = LIKELY_NEXT_ROUTE[pathname];
  return nextRoute && nextRoute !== pathname ? nextRoute : null;
}
