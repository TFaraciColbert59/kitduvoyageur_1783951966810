'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import '@/styles/account-glass.css';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { CommunityStoriesBar } from '@/components/communaute/CommunityStoriesBar';
import { CommunityFeedShell } from '@/features/community/feed/CommunityFeedShell';
import { CommunityFeedTopBar } from '@/features/community/feed/CommunityFeedTopBar';
import { CommunityFeed } from '@/features/community/feed/CommunityFeed';
import SheetChunkFallback from '@/components/shell/SheetChunkFallback';
import type { CreateKind } from '@/features/community/create/CreateDrawer';
import type { CreateKindV2 } from '@/features/community/v2/create/engine/createSchemasV2';
import type { SectionTabId } from '@/features/community/sections/CommunityTabSelector';
import {
  buildAllFormPrefillsFromOuting,
  readExplorerOutingHandoff,
} from '@/features/explorer-v2/outingHandoff';
// Feuilles du chantier Communauté (fil + social + v2) : chargées uniquement sur les
// surfaces qui rendent le fil communautaire, sorties du layout racine (-170 Ko CSS global).
import '@/styles/community-feed.css';
import '@/styles/community-social.css';
import '@/styles/community-post-polish.css';
import '@/styles/communaute-v2.css';
import '@/styles/communaute-v2-shell.css';

// Les deux tiroirs (formulaires de création + sections) ne s'affichent qu'à l'ouverture :
// ils sont hors du JS initial de la page, montés à la première ouverture et préchargés au repos.
// Fermés, ils ne rendaient déjà rien (`open` faux -> `null`) : aucun changement visuel.
// Chantier Communauté v2 : les deux tiroirs refondus (Explorer + Création) sont
// montés à la place des tiroirs v1 quand le drapeau est actif. À `false`, les
// tiroirs actuels reviennent sans redéploiement de code (06-DEPLOIEMENT § 4).
const COMMUNITY_V2_ENABLED = process.env.NEXT_PUBLIC_COMMUNAUTE_V2 === 'true';

const loadCreateDrawer = () =>
  import('@/features/community/create/CreateDrawer').then((m) => ({ default: m.CreateDrawer }));
const loadSectionsDrawer = () =>
  import('@/features/community/sections/CommunitySectionsDrawer').then((m) => ({
    default: m.CommunitySectionsDrawer,
  }));
const loadCreateSheetV2 = () =>
  import('@/features/community/v2/create/CreateSheetV2Live').then((m) => ({
    default: m.CreateSheetV2,
  }));
const loadExploreSheetV2 = () =>
  import('@/features/community/v2/explore/CommunityExploreSheetV2').then((m) => ({
    default: m.CommunityExploreSheetV2,
  }));
const CreateDrawer = dynamic(loadCreateDrawer, {
  ssr: false,
  loading: () => <SheetChunkFallback label="Chargement du tiroir de création…" />,
});
const CommunitySectionsDrawer = dynamic(loadSectionsDrawer, {
  ssr: false,
  loading: () => <SheetChunkFallback label="Chargement des sections…" />,
});
const CreateSheetV2 = dynamic(loadCreateSheetV2, {
  ssr: false,
  loading: () => <SheetChunkFallback label="Chargement du tiroir de création…" />,
});
const CommunityExploreSheetV2 = dynamic(loadExploreSheetV2, {
  ssr: false,
  loading: () => <SheetChunkFallback label="Chargement de l’exploration…" />,
});
const CommunityNotificationsDrawer = dynamic(
  () =>
    import('@/features/community/notifications/CommunityNotificationsDrawer').then((m) => ({
      default: m.CommunityNotificationsDrawer,
    })),
  {
    ssr: false,
    loading: () => <SheetChunkFallback label="Chargement des notifications…" />,
  },
);

function CommunauteFeedContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [createOpen, setCreateOpen] = useState(false);
  const [createKind, setCreateKind] = useState<CreateKind>('post');
  const [feedRefreshKey, setFeedRefreshKey] = useState(0);
  const [storiesRefreshKey, setStoriesRefreshKey] = useState(0);
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const [sectionsTab, setSectionsTab] = useState<SectionTabId>('carnets');
  const [sectionsSearch, setSectionsSearch] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  // Un tiroir est monté dès sa première ouverture, puis reste monté (fermeture animée, état conservé).
  const [createMounted, setCreateMounted] = useState(false);
  const [sectionsMounted, setSectionsMounted] = useState(false);
  // Passerelle V2 entre les deux tiroirs : un état vide d'Explorer (« Créer mon
  // premier carnet », « Organiser une sortie », « Créer un club ») ouvre Création
  // sur le bon type, avec un préremplissage éventuel (club, kit, lieu).
  const [createPrefill, setCreatePrefill] = useState<Record<string, unknown> | null>(null);
  const [createPrefillsByKind, setCreatePrefillsByKind] = useState<
    Partial<Record<CreateKindV2, Record<string, unknown>>> | null
  >(null);

  useEffect(() => {
    if (createOpen) setCreateMounted(true);
  }, [createOpen]);
  useEffect(() => {
    if (sectionsOpen) setSectionsMounted(true);
  }, [sectionsOpen]);

  // Sauvegarde/restauration sessionStorage de scrollY sur /communaute + retour haut sur re-tap onglet.
  useEffect(() => {
    const SCROLL_KEY = 'lkdv:scroll:/communaute';
    try {
      const saved = sessionStorage.getItem(SCROLL_KEY);
      if (saved) {
        const y = Number(saved);
        if (Number.isFinite(y) && y > 0) {
          requestAnimationFrame(() => window.scrollTo(0, y));
        }
      }
    } catch {}

    let rafId: number | null = null;
    const onScroll = () => {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        try {
          sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)));
        } catch {}
      });
    };

    const onTabReselect = (event: Event) => {
      const detail = (event as CustomEvent<{ id?: string; href?: string }>).detail;
      if (!detail || detail.id === 'community' || detail.href === '/communaute') {
        try {
          sessionStorage.setItem(SCROLL_KEY, '0');
        } catch {}
        const reduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('lkdv:tab-reselect', onTabReselect);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('lkdv:tab-reselect', onTabReselect);
      if (rafId !== null) cancelAnimationFrame(rafId);
      try {
        sessionStorage.setItem(SCROLL_KEY, String(Math.round(window.scrollY)));
      } catch {}
    };
  }, []);

  // Préchargement au repos : la première ouverture n'attend pas le réseau.
  useEffect(() => {
    const prefetch = () => {
      if (COMMUNITY_V2_ENABLED) {
        void loadCreateSheetV2().catch(() => {});
        void loadExploreSheetV2().catch(() => {});
      } else {
        void loadCreateDrawer().catch(() => {});
        void loadSectionsDrawer().catch(() => {});
      }
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(prefetch, 3000);
    return () => window.clearTimeout(id);
  }, []);

  const initialPostId = searchParams?.get('post') ?? null;
  const initialCommentId = searchParams?.get('comment') ?? null;

  // Deep-link support from Explorer post-activity summary (?create=carnet|post|story|sortie|kit|club&fromOuting=1, ?tab=clubs|carnets|sorties)
  const deepLinkHandledRef = React.useRef(false);
  useEffect(() => {
    if (deepLinkHandledRef.current || !searchParams) return;
    const createParam = searchParams.get('create')?.trim().toLowerCase() ?? null;
    const shareSession = searchParams.get('shareSession')?.trim() ?? null;
    const attachSessionId = searchParams.get('attachSessionId')?.trim() ?? null;
    const fromOuting = searchParams.get('fromOuting') === '1';
    const titleParam = searchParams.get('title')?.trim() ?? null;
    const tabParam = searchParams.get('tab')?.trim().toLowerCase() ?? null;

    if (
      createParam === '1' ||
      createParam === 'carnet' ||
      createParam === 'post' ||
      createParam === 'story' ||
      createParam === 'club' ||
      createParam === 'sortie' ||
      createParam === 'kit' ||
      shareSession ||
      fromOuting
    ) {
      deepLinkHandledRef.current = true;
      const targetKind: CreateKind =
        createParam === 'carnet' ||
        createParam === 'post' ||
        createParam === 'story' ||
        createParam === 'club' ||
        createParam === 'sortie' ||
        createParam === 'kit'
          ? createParam
          : 'post';
      setCreateKind(targetKind);

      // Hydrate ALL 6 forms from the full harvested Explorer outing telemetry
      const handoff = readExplorerOutingHandoff();
      if (handoff) {
        setCreatePrefillsByKind(buildAllFormPrefillsFromOuting(handoff));
      } else if (titleParam || attachSessionId || shareSession) {
        setCreatePrefill({
          ...(titleParam ? { title: titleParam } : {}),
          ...(attachSessionId ? { sessionId: attachSessionId } : {}),
          ...(shareSession ? { sessionId: shareSession } : {}),
        });
      }
      setCreateOpen(true);
      return;
    }

    if (tabParam === 'carnets' || tabParam === 'clubs' || tabParam === 'sorties') {
      deepLinkHandledRef.current = true;
      setSectionsTab(tabParam as SectionTabId);
      setSectionsSearch(false);
      setSectionsOpen(true);
    }
  }, [searchParams]);

  const requireAuth = useCallback(() => {
    const anonymous = Boolean(user?.id && user.is_anonymous);
    toast(
      anonymous
        ? 'Créez un compte pour enregistrer, commenter ou publier.'
        : 'Connectez-vous pour continuer.',
      'info',
    );
    router.push(anonymous ? '/inscription?next=/communaute' : '/connexion?next=/communaute');
  }, [router, toast, user?.id, user?.is_anonymous]);

  const handleCreated = useCallback((kind: CreateKind) => {
    setCreateOpen(false);
    if (kind === 'story') setStoriesRefreshKey((key) => key + 1);
    else setFeedRefreshKey((key) => key + 1);
    toast('Création publiée.', 'success');
  }, [toast]);

  // La V2 affiche sa propre île de confirmation (« … publié(e) » + Voir/Partager)
  // puis ferme le tiroir : la page ne fait que rafraîchir le fil ou les stories.
  const handleCreatedV2 = useCallback((kind: CreateKind) => {
    setCreateOpen(false);
    setCreatePrefill(null);
    if (kind === 'story') setStoriesRefreshKey((key) => key + 1);
    else setFeedRefreshKey((key) => key + 1);
  }, []);

  const handleCreateRequestedV2 = useCallback(
    (kind: CreateKind, prefill?: Record<string, unknown>) => {
      setCreateKind(kind);
      setCreatePrefill(prefill ?? null);
      setSectionsOpen(false);
      setSectionsSearch(false);
      setCreateOpen(true);
    },
    [],
  );

  return (
    <>
      <h1 className="sr-only">Communauté — Le Kit du Voyageur</h1>

      <CommunityFeedShell
        topBar={
          <CommunityFeedTopBar
            user={user}
            onCreate={() => {
              if (!user?.id || user.is_anonymous) {
                requireAuth();
                return;
              }
              setCreateKind('post');
              setCreateOpen(true);
            }}
            onOpenSection={(id) => {
              setSectionsTab(id);
              setSectionsSearch(false);
              setSectionsOpen(true);
            }}
            onSearch={() => {
              setSectionsSearch(true);
              setSectionsOpen(true);
            }}
            onNotifications={() => {
              setNotificationsOpen(true);
            }}
          />
        }
        stories={
          <CommunityStoriesBar
            key={storiesRefreshKey}
            currentUser={user}
            showHeading={false}
            onCreateStory={() => {
              if (!user?.id || user.is_anonymous) {
                requireAuth();
                return;
              }
              setCreateKind('story');
              setCreateOpen(true);
            }}
          />
        }
      >
        <CommunityFeed
          user={user}
          userId={user?.id}
          initialPostId={initialPostId}
          initialCommentId={initialCommentId}
          onRequireAuth={requireAuth}
          refreshKey={feedRefreshKey}
        />
      </CommunityFeedShell>

      {(createOpen || createMounted) &&
        (COMMUNITY_V2_ENABLED ? (
          <CreateSheetV2
            open={createOpen}
            initialKind={createKind}
            onClose={() => setCreateOpen(false)}
            user={user}
            onCreated={handleCreatedV2}
            onRequireAuth={requireAuth}
            initialPrefill={createPrefill}
            initialPrefillsByKind={createPrefillsByKind}
            onCreateRequested={handleCreateRequestedV2}
          />
        ) : (
          <CreateDrawer
            open={createOpen}
            initialKind={createKind}
            onClose={() => setCreateOpen(false)}
            user={user}
            onCreated={handleCreated}
          />
        ))}

      {(sectionsOpen || sectionsMounted) &&
        (COMMUNITY_V2_ENABLED ? (
          <CommunityExploreSheetV2
            open={sectionsOpen}
            initialTab={sectionsTab}
            initialSearch={sectionsSearch}
            user={user}
            onClose={() => {
              setSectionsOpen(false);
              setSectionsSearch(false);
            }}
            onRequireAuth={requireAuth}
            onCreateRequested={handleCreateRequestedV2}
          />
        ) : (
          <CommunitySectionsDrawer
            open={sectionsOpen}
            initialTab={sectionsTab}
            initialSearch={sectionsSearch}
            user={user}
            onClose={() => {
              setSectionsOpen(false);
              setSectionsSearch(false);
            }}
            onRequireAuth={requireAuth}
          />
        ))}

      {notificationsOpen ? (
        <CommunityNotificationsDrawer
          open={notificationsOpen}
          onClose={() => setNotificationsOpen(false)}
          user={user}
        />
      ) : null}
    </>
  );
}

export default function CommunautePage() {
  return (
    <Suspense
      fallback={
        <div className="lkdv-feed-shell lkdv-account-glass">
          <div className="lkdv-feed-column">
            <div className="lkdv-feed-header" />
            <div className="lkdv-feed-skeleton" aria-hidden="true" />
          </div>
        </div>
      }
    >
      <CommunauteFeedContent />
    </Suspense>
  );
}
