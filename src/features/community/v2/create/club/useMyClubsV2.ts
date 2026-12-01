'use client';

import { useCallback, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { fetchUserClubMemberships } from '@/lib/supabase/clubMembersCache';

export interface MyClubV2 {
  id: string;
  name: string;
  slug: string;
  avatarUrl?: string | null;
  activity?: string | null;
}

/**
 * Clubs dont l'utilisateur est membre actif — sert à l'audience « Un club »
 * d'une publication et au rattachement d'une sortie, sans saisir d'identifiant.
 * Chargement paresseux, une seule requête.
 */
export function useMyClubsV2(userId: string | null | undefined) {
  const [clubs, setClubs] = useState<MyClubV2[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  const load = useCallback(async () => {
    if (!userId || requested.current) return;
    requested.current = true;
    setLoading(true);
    setError(null);
    try {
      const supabase = createClient();
      const rows = await fetchUserClubMemberships(supabase, userId);
      setClubs(
        rows
          .filter((row) => row.status === 'active')
          .slice(0, 20)
          .map((row) => {
            const club = row.club;
            if (!club?.id) return null;
            return {
              id: club.id,
              name: String(club.name ?? 'Club'),
              slug: String(club.slug ?? ''),
              avatarUrl: typeof club.avatar_url === 'string' ? club.avatar_url : null,
              activity: typeof club.activity === 'string' ? club.activity : null,
            };
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null),
      );
    } catch {
      setClubs([]);
      setError('Liste des clubs indisponible.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  return { clubs, loading, error, load };
}
