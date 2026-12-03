'use client';

import React, { useEffect, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { createClient } from '@/lib/supabase/client';
import { LoadingState } from '@/components/ui';
import RouteErrorView from '@/components/shell/RouteErrorView';
import SheetChunkFallback from '@/components/shell/SheetChunkFallback';
import type { ReportTarget, SafetyAction } from '@/components/ui/ReportBlockModal';
import { Profile6040Shell, Profile6040Shell as PublicProfileV2 } from '@/components/profile/Profile6040Shell';
import { PUBLIC_PROFILES_VIEW } from '@/lib/queries/publicProfilesCore';
import {
  fetchFullProfile,
  fetchUserCarnets,
  fetchUserClubs,
  fetchUserBadges,
  fetchUserActivities,
  type CompteUserProfile,
  type CompteCarnet,
  type CompteClubItem,
  type CompteBadgeItem,
  type CompteActiviteItem,
} from '@/lib/supabase/queries-compte';
import {
  getPreloadedPublicProfile,
  setPreloadedPublicProfile,
} from '@/features/community/reels/reelsPreloadService';

const ReportBlockModal = dynamic(() => import('@/components/ui/ReportBlockModal'), {
  ssr: false,
  loading: () => <SheetChunkFallback label="Chargement du signalement…" />,
});

interface ResolvedProfilePayload {
  targetId: string;
  profile: CompteUserProfile;
  carnets: CompteCarnet[];
  clubs: CompteClubItem[];
  badges: CompteBadgeItem[];
  activite: CompteActiviteItem[];
}

const PROFILE_LOAD_DEDUPE_MS = 2500;
const inFlightProfileLoads = new Map<
  string,
  { ts: number; promise: Promise<ResolvedProfilePayload | null> }
>();

/**
 * Profil public voyageur.
 *
 * Résout automatiquement par UUID ou par handle (@pseudo).
 * En cas de profil introuvable ou inexistant, aucune page morte 404 :
 * redirection automatique vers /communaute avec notification toast en haut.
 */
export default function PublicProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { user: currentUser, loading: authLoading } = useAuth();

  const rawParam = typeof params?.id === 'string' ? decodeURIComponent(params.id).trim() : '';
  const cleanParam = rawParam.replace(/^@/, '');
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanParam);
  const isDirectSelfProfile = Boolean(currentUser?.id && isUUID && cleanParam === currentUser.id);

  const initialBundle = cleanParam ? getPreloadedPublicProfile(cleanParam) : null;

  const [resolvedUserId, setResolvedUserId] = useState<string | null>(
    () => initialBundle?.targetId || null,
  );
  const [profile, setProfile] = useState<CompteUserProfile | null>(
    () => initialBundle?.profile || null,
  );
  const [carnets, setCarnets] = useState<CompteCarnet[]>(() => initialBundle?.carnets || []);
  const [clubs, setClubs] = useState<CompteClubItem[]>(() => initialBundle?.clubs || []);
  const [badges, setBadges] = useState<CompteBadgeItem[]>(() => initialBundle?.badges || []);
  const [activite, setActivite] = useState<CompteActiviteItem[]>(() => initialBundle?.activite || []);
  const [loading, setLoading] = useState<boolean>(() => !initialBundle && !isDirectSelfProfile);
  const [loadError, setLoadError] = useState<boolean>(false);
  const [retryKey, setRetryKey] = useState<number>(0);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const hasRedirectedRef = useRef(false);

  const triggerNotFoundRedirect = () => {
    if (hasRedirectedRef.current) return;
    hasRedirectedRef.current = true;
    toast('Ce profil voyageur est introuvable ou privé. Retour au flux communauté.', 'info');
    router.replace('/communaute');
  };

  useEffect(() => {
    if (!cleanParam) {
      triggerNotFoundRedirect();
      return;
    }
    if (authLoading || isDirectSelfProfile) {
      return;
    }

    let cancelled = false;
    const isTest = process.env.NODE_ENV === 'test';
    const dedupeKey = `${cleanParam}:${currentUser?.id || 'anon'}`;

    async function loadProfileOnce(): Promise<ResolvedProfilePayload | null> {
      const supabase = createClient();
      let targetId: string | null = null;

      if (isUUID) {
        targetId = cleanParam;
      } else {
        // 1. Recherche par handle exact
        let { data: byHandle } = await supabase
          .from(PUBLIC_PROFILES_VIEW)
          .select('id, handle')
          .ilike('handle', cleanParam)
          .maybeSingle();

        // 2. Recherche avec conversion '_' <-> '.'
        if (!byHandle) {
          const dotted = cleanParam.replace(/_/g, '.');
          const { data: byDotted } = await supabase
            .from(PUBLIC_PROFILES_VIEW)
            .select('id, handle')
            .ilike('handle', dotted)
            .maybeSingle();
          if (byDotted) byHandle = byDotted;
        }

        // 3. Aliases créateurs Freedom
        if (!byHandle && cleanParam === 'thomas_mountains') {
          const { data: byThomas } = await supabase
            .from(PUBLIC_PROFILES_VIEW)
            .select('id, handle')
            .ilike('handle', 'thomas.mercier')
            .maybeSingle();
          if (byThomas) byHandle = byThomas;
        }

        if (byHandle?.id) {
          targetId = byHandle.id;
        }
      }

      if (!targetId) {
        return null;
      }

      // Vérification de visibilité dans public_profiles
      let effectiveViewerId = currentUser?.id;
      if (!effectiveViewerId) {
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        effectiveViewerId = authUser?.id;
      }

      if (effectiveViewerId !== targetId) {
        const { data: visible, error } = await supabase
          .from(PUBLIC_PROFILES_VIEW)
          .select('id')
          .eq('id', targetId)
          .maybeSingle();

        if (error || !visible) {
          return null;
        }
      }

      // Chargement des données réelles du profil
      const [profileData, carnetsData, clubsData, badgesData, activiteData] =
        await Promise.all([
          fetchFullProfile(targetId),
          fetchUserCarnets(targetId),
          fetchUserClubs(targetId),
          fetchUserBadges(targetId),
          fetchUserActivities(targetId),
        ]);

      if (!profileData) {
        return null;
      }

      return {
        targetId,
        profile: profileData,
        carnets: carnetsData,
        clubs: clubsData,
        badges: badgesData,
        activite: activiteData,
      };
    }

    async function resolveAndLoad() {
      // Si nous n'avions pas de bundle préchargé, afficher l'état de chargement
      if (!initialBundle) {
        setLoading(true);
      }
      setLoadError(false);
      try {
        const now = Date.now();
        let entry = !isTest ? inFlightProfileLoads.get(dedupeKey) : undefined;
        if (!entry || now - entry.ts >= PROFILE_LOAD_DEDUPE_MS) {
          entry = { ts: now, promise: loadProfileOnce() };
          if (!isTest) {
            inFlightProfileLoads.set(dedupeKey, entry);
          }
        }

        const resolved = await entry.promise;

        if (cancelled) return;
        if (!resolved) {
          triggerNotFoundRedirect();
          return;
        }

        setResolvedUserId(resolved.targetId);
        setProfile(resolved.profile);
        setCarnets(resolved.carnets);
        setClubs(resolved.clubs);
        setBadges(resolved.badges);
        setActivite(resolved.activite);

        // Met à jour le cache de préchargement
        setPreloadedPublicProfile(cleanParam, {
          targetId: resolved.targetId,
          cleanKey: cleanParam,
          profile: resolved.profile,
          carnets: resolved.carnets,
          clubs: resolved.clubs,
          badges: resolved.badges,
          activite: resolved.activite,
          timestamp: Date.now(),
        });
      } catch (err) {
        console.warn('[PublicProfilePage] Error loading profile:', err);
        inFlightProfileLoads.delete(dedupeKey);
        // Si nous avons déjà les données préchargées affichées, ne pas expulser l'utilisateur
        if (!initialBundle && !cancelled) {
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void resolveAndLoad();
    return () => {
      cancelled = true;
    };
  }, [cleanParam, isUUID, currentUser?.id, authLoading, isDirectSelfProfile, retryKey]);

  if (isDirectSelfProfile) {
    return <Profile6040Shell mode="owner" />;
  }

  if (loadError && !profile) {
    return (
      <RouteErrorView
        title="Impossible de charger ce profil."
        description="Une erreur réseau a interrompu la lecture du profil voyageur. Réessayez dans un instant."
        reset={() => {
          setLoadError(false);
          setLoading(true);
          setRetryKey((k) => k + 1);
        }}
        backHref="/communaute"
        backLabel="Retour à la communauté"
      />
    );
  }

  if (loading || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[color:var(--sand-100)]">
        <h1 className="sr-only">Profil voyageur</h1>
        <LoadingState label="Chargement du profil voyageur…" />
      </div>
    );
  }

  return (
    <>
      <Profile6040Shell
        mode="visitor"
        profile={profile}
        carnets={carnets}
        clubs={clubs}
        badges={badges}
        activite={activite}
        onShare={() => {
          if (typeof window === 'undefined') return;
          const share = { title: profile.first_name || 'Profil voyageur', url: window.location.href };
          if (navigator.share) {
            void navigator.share(share).catch(() => undefined);
          } else {
            void navigator.clipboard?.writeText(window.location.href);
            toast('Lien du profil copié', 'success');
          }
        }}
        onReport={
          currentUser?.id && currentUser.id !== resolvedUserId
            ? () =>
                setReportTarget({
                  userId: resolvedUserId || '',
                  userName:
                    `${profile.first_name || ''} ${profile.last_name || ''}`.trim() ||
                    'Voyageur',
                })
            : undefined
        }
      />

      {reportTarget ? (
        <ReportBlockModal
          target={reportTarget}
          onClose={() => setReportTarget(null)}
          onSuccess={(action: SafetyAction) => {
            setReportTarget(null);
            const messages: Record<SafetyAction, string> = {
              report: 'Merci, ton signalement a été transmis.',
              block: 'Ce profil est bloqué. Il n’apparaît plus dans ton réseau.',
              unblock: 'Ce profil est débloqué.',
              mute_content:
                'Ses publications et ses stories sont masquées. Le suivi est conservé.',
              unmute_content: 'Ses publications et ses stories sont de nouveau visibles.',
              mute_conversation:
                'Notifications de la conversation directe coupées.',
              unmute_conversation:
                'Notifications de la conversation directe rétablies.',
              mute: 'Sourdine activée : notifications de la conversation directe coupées.',
              unmute: 'Sourdine de conversation levée.',
            };
            toast(messages[action], 'success');
          }}
        />
      ) : null}
    </>
  );
}
