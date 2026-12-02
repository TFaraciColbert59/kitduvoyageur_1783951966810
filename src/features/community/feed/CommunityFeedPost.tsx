'use client';

import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { PostAuthorPill, PostContextPill } from './PostAuthorPill';
import { lkvConfirm } from '@/components/ui/dialogs';
import { authorName, firstMedia, isVideoMedia } from './feed-utils';
import { deletePost } from '@/features/community/posts/mutations';
import { Bookmark, Compass, Flag, Link2, MoreHorizontal, Repeat2, Trash2 } from 'lucide-react';
import { buildCompasInspirationUrl } from '@/features/compas/v6/engine/compasInspirationBridge';
import { useToast } from '@/contexts/ToastContext';
import { EngagementBar } from '@/components/social-kit';
import { isHorizontalSwipe, isVerticalDismiss, useTouchSwipe } from '@/hooks/gestures';
import { PostGlassPanel } from '@/features/posts/ui/PostGlassPanel';
import { CommunityPostMedia } from './CommunityPostMedia';
import {
  FeedCarnetPostCard,
  FeedClubPostCard,
  FeedKitPostCard,
  FeedSortiePostCard,
  isCarnetPost,
  isClubPost,
  isKitPost,
  isSortiePost,
} from './FeedCreationCards';
import { PostAttachments } from './PostAttachments';
import { usePostInteractions, type CommunityAuthReason } from './usePostInteractions';
import type { FeedPost } from './useCommunityFeed';
import type { PostSource } from './postSource';
import { SportActivityCard } from '@/components/communaute/g01/SportActivityCard';
import { CarnetCommentsPane } from '@/components/carnet/profile/panes/CarnetCommentsPane';
import { useCarnetComments } from '@/features/carnet/detail/useCarnetComments';

function FeedCarnetCommentsPanel({
  carnetId,
  user,
  onRequireAuth,
  onCommentsCountChange,
}: {
  carnetId: string;
  user: any;
  onRequireAuth: () => void;
  onCommentsCountChange: (count: number) => void;
}) {
  const { comments, loading, send, remove } = useCarnetComments({ carnetId, user });
  const canWrite = Boolean(user);
  useEffect(() => {
    if (!loading) onCommentsCountChange(comments.length);
  }, [comments.length, loading, onCommentsCountChange]);
  return (
    <div className="lkdv-post-panel" role="dialog" aria-modal="true" aria-label="Commentaires du carnet">
      <div className="lkdv-panel-grab" aria-hidden="true"><span /></div>
      <CarnetCommentsPane
        comments={comments}
        loading={loading}
        canWrite={canWrite}
        currentUserId={user?.id ?? null}
        onSend={send}
        onRemove={remove}
        onRequireAuth={onRequireAuth}
      />
    </div>
  );
}
import type { VideoPreferences } from '@/features/community/g01/videoPlayback';

// Perf : commentaires, partage et signalement ne servent qu'à l'ouverture.
// Hors du JS initial du fil, préchargés au repos (voir `prefetchPostPanels`).
const loadComments = () =>
  import('@/features/community/reels/FreedomCommentsDrawer').then((m) => ({ default: m.FreedomCommentsDrawer }));
const loadShare = () => import('./PostSharePanel').then((m) => ({ default: m.PostSharePanel }));
const loadReport = () => import('@/components/social/ReportSheet');
const FreedomCommentsDrawer = dynamic(loadComments, { ssr: false });
const PostSharePanel = dynamic(loadShare, { ssr: false });
const ReportSheet = dynamic(loadReport, { ssr: false });

let panelsPrefetched = false;
/** Précharge les panneaux au repos : la première ouverture reste instantanée. */
export function prefetchPostPanels() {
  if (panelsPrefetched || typeof window === 'undefined') return;
  panelsPrefetched = true;
  const run = () => {
    void loadComments().catch(() => {});
    void loadShare().catch(() => {});
    void loadReport().catch(() => {});
  };
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 4000 });
  else window.setTimeout(run, 2500);
}

export interface CommunityFeedPostProps {
  post: FeedPost;
  user: any;
  onOpenComments?: (post: FeedPost) => void;
  onRequireAuth?: (reason: CommunityAuthReason) => void;
  initialPanel?: 'comments' | 'share' | null;
  initialCommentId?: string | null;
  /** Les deux premières cartes chargent leur image sans attendre le scroll. */
  mediaPriority?: boolean;
  /** Rendu dans un message : le panneau ne verrouille pas la page et ne la
   *  rescrolle pas (le fil de discussion gère son propre défilement). */
  embedded?: boolean;
  /** Appelé après suppression réussie du post (ferme le tiroir hôte). */
  onDeleted?: () => void;
  /** Autre origine de données (carnet, club…) : même bloc, autres données. */
  source?: PostSource;
  /** Glissement vers le bas sur la carte (post porté par une feuille) : ferme la feuille hôte. */
  onDismissGesture?: () => void;
  /** Préférences de lecture vidéo G01 (S6.28). */
  videoPreferences?: VideoPreferences | unknown;
}

/**
 * Post du fil : carte 406×541, image plein cadre, pastille auteur, `···` 44 et
 * capsule d’actions 44. Panneaux commentaires/partage plein cadre, Échap,
 * focus rendu au déclencheur, composer au-dessus du clavier.
 */
export function CommunityFeedPost({
  post,
  user,
  onRequireAuth,
  initialPanel = null,
  initialCommentId = null,
  mediaPriority = false,
  embedded = false,
  onDeleted,
  source,
  onDismissGesture,
  videoPreferences,
}: CommunityFeedPostProps) {
  const { toast } = useToast();
  const community = usePostInteractions(post, user, onRequireAuth);
  const { share, report } = community;
  const liked = source ? source.liked : community.liked;
  const saved = source ? source.saved : community.saved;
  const toggleLike = async () => {
    if (source) {
      await source.onToggleLike();
      return 'ok' as const;
    }
    return community.toggleLike();
  };
  const toggleSave = async () => {
    if (source) {
      await source.onToggleSave?.();
      return;
    }
    await community.toggleSave();
  };
  const copyLink = async () => (source ? (source.onCopyLink ? await source.onCopyLink() : false) : community.copyLink());
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [menuClosing, setMenuClosing] = useState(false);
  // Proportions de la photo : la carte épouse sa hauteur, plafonnée à la
  // hauteur actuelle (406 × 541) et jamais plus basse qu'un carré parfait.
  const [mediaRatio, setMediaRatio] = useState<number | null>(null);
  const headerPost = {
    ...post,
    title: null,
    author: post.author ? { ...post.author, location: null, trust_score: null } : post.author,
  };
  const [localCounts, setCounts] = useState({
    likes: post.likes_count ?? 0,
    comments: post.comments_count ?? 0,
    shares: post.shares_count ?? 0,
  });
  const counts = source
    ? { likes: source.likes, comments: source.comments, shares: source.shares ?? 0 }
    : localCounts;
  const [reportOpen, setReportOpen] = useState(false);
  // Monté à la première ouverture puis conservé (animation de fermeture intacte).
  const [reportMounted, setReportMounted] = useState(false);
  useEffect(() => {
    if (reportOpen) setReportMounted(true);
  }, [reportOpen]);
  const [panel, setPanel] = useState<'comments' | 'share' | null>(initialPanel);
  const panelScrollRef = useRef(0);
  const panelTriggerRef = useRef<HTMLElement | null>(null);
  const articleRef = useRef<HTMLElement | null>(null);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const textBodyRef = useRef<HTMLParagraphElement | null>(null);
  const [textExpanded, setTextExpanded] = useState(false);
  const [textClamped, setTextClamped] = useState(false);
  const [lockedPanelHeight, setLockedPanelHeight] = useState<number | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const sourceMedia = source?.media ?? null;
  const media = sourceMedia
    ? (sourceMedia.urls[Math.max(0, Math.min(sourceMedia.index, sourceMedia.urls.length - 1))] ?? null)
    : firstMedia(post);
  const video = isVideoMedia(media);
  const hasMedia = Boolean(media);
  const isSortie = !hasMedia && !post.sportCard && isSortiePost(post);
  const isKit = !hasMedia && !post.sportCard && !isSortie && isKitPost(post);
  const isCarnet = !post.sportCard && !isSortie && !isKit && isCarnetPost(post);
  const isClub = !post.sportCard && !isSortie && !isKit && !isCarnet && isClubPost(post);
  const isPlainTextPost = !hasMedia && !post.sportCard && !isSortie && !isKit && !isCarnet && !isClub;

  useEffect(() => {
    if (!isPlainTextPost || textExpanded) return;
    const el = textBodyRef.current;
    if (!el) return;
    const check = () => setTextClamped(el.scrollHeight > el.clientHeight + 2);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [isPlainTextPost, post.content, textExpanded]);
  const optionsId = `feed-options-${post.id}`;

  /** Appui sur une action du menu : le bouton « pop », le menu se replie, puis l'action part. */
  const tapItem = (event: React.MouseEvent<HTMLButtonElement>, action: () => void) => {
    event.stopPropagation();
    if (menuClosing) return;
    event.currentTarget.classList.add('is-tapped');
    setMenuClosing(true);
    window.setTimeout(() => {
      setMenuOpen(false);
      setMenuClosing(false);
      action();
    }, 300);
  };

  const handleLike = () => {
    if (source) {
      void source.onToggleLike();
      return;
    }
    setCounts((value) => ({ ...value, likes: Math.max(0, value.likes + (liked ? -1 : 1)) }));
    void toggleLike().then((result) => {
      if (result === 'error') {
        setCounts((value) => ({ ...value, likes: Math.max(0, value.likes + (liked ? 1 : -1)) }));
      }
    });
  };

  const centerPost = useCallback(() => {
    if (embedded) return;
    const article = articleRef.current;
    if (!article) return;
    article.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'nearest',
    });
  }, [embedded]);

  const openPanel = (next: 'comments' | 'share') => {
    const rectHeight = articleRef.current?.getBoundingClientRect().height ?? 0;
    if (rectHeight > 0) setLockedPanelHeight(Math.round(rectHeight));
    panelScrollRef.current = window.scrollY;
    panelTriggerRef.current = document.activeElement as HTMLElement | null;
    setMenuOpen(false);
    setPanel(next);
    centerPost();
  };

  useEffect(() => {
    if (!panel) setLockedPanelHeight(null);
  }, [panel]);

  /* Recentrer le post dans la vue à l'ouverture des commentaires ou du partage */
  useEffect(() => {
    if (!panel || embedded) return;
    const timer = window.setTimeout(() => {
      articleRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [panel, embedded]);

  const closePanel = useCallback(() => {
    setPanel(null);
    window.requestAnimationFrame(() => {
      panelTriggerRef.current?.focus?.({ preventScroll: true });
      panelTriggerRef.current = null;
    });
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: PointerEvent) => {
      if (articleRef.current && !articleRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [menuOpen]);

  /* Les « ··· » prennent exactement la hauteur de la pastille auteur, mesurée
     (elle varie avec la police et la taille d'écran de l'appareil). */
  useEffect(() => {
    const article = articleRef.current;
    const pill = headerRef.current?.querySelector<HTMLElement>('.lkdv-post-author');
    if (!article || !pill) return;
    const sync = () => {
      const rect = pill.getBoundingClientRect();
      const box = article.getBoundingClientRect();
      if (rect.height > 0) {
        article.style.setProperty('--post-pill-h', `${Math.round(rect.height)}px`);
        article.style.setProperty('--post-pill-top', `${Math.round(rect.top - box.top)}px`);
      }
    };
    sync();
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(pill);
    return () => observer?.disconnect();
  }, []);

  /* Échap : ferme d’abord le menu, puis le panneau. */
  useEffect(() => {
    if (!menuOpen && !panel) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      closePanel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [closePanel, menuOpen, panel]);

  /* Suivi du clavier virtuel / visual viewport pour remonter les champs
     au-dessus du clavier sans bloquer l'interface ni figer le défilement. */
  useEffect(() => {
    if (!panel || embedded) return;
    const article = articleRef.current;
    const viewport = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!viewport || !article) return;

    const updateKeyboard = () => {
      const inset = Math.max(0, window.innerHeight - (viewport.height + viewport.offsetTop));
      article.style.setProperty('--kb-inset', `${inset}px`);
      if (inset > 20) {
        article.dataset.keyboard = 'true';
      } else {
        delete article.dataset.keyboard;
      }
    };

    updateKeyboard();
    viewport.addEventListener('resize', updateKeyboard);
    viewport.addEventListener('scroll', updateKeyboard);
    return () => {
      viewport.removeEventListener('resize', updateKeyboard);
      viewport.removeEventListener('scroll', updateKeyboard);
      if (article) {
        article.style.removeProperty('--kb-inset');
        delete article.dataset.keyboard;
      }
    };
  }, [panel, embedded]);

  /* Si le panneau initial vient d’un lien profond, poser le focus dedans. */
  useEffect(() => {
    if (!panel) return;
    const timer = window.setTimeout(() => {
      articleRef.current
        ?.querySelector<HTMLElement>(
          '.lkdv-post-panel input, .lkdv-post-panel button',
        )
        ?.focus({ preventScroll: true });
    }, 30);
    return () => window.clearTimeout(timer);
  }, [panel]);

  /* Dans un message, le panneau ne doit jamais déplacer le fil : on épingle la
     position du conteneur défilant pendant toute la durée d'ouverture (le
     navigateur la déplace sinon pour amener le focus du panneau à l'écran). */
  useEffect(() => {
    if (!panel || !embedded) return;
    const scroller = articleRef.current?.closest('.mthread') as HTMLElement | null;
    if (!scroller) return;
    const pinned = scroller.scrollTop;
    const pin = () => {
      if (Math.abs(scroller.scrollTop - pinned) > 1) scroller.scrollTop = pinned;
    };
    const interval = window.setInterval(pin, 16);
    const stop = window.setTimeout(() => window.clearInterval(interval), 700);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(stop);
      pin();
    };
  }, [panel, embedded]);

  /* Tactile : balayages gauche/droite (commentaires, partage) et vers le bas (fermer la feuille).
     Événements touch natifs : sur iPhone, pointer* est annulé dès que le navigateur défile. */
  useTouchSwipe(articleRef, {
    enabled: !panel,
    ignore: (target) => Boolean((target as HTMLElement | null)?.closest?.('input,textarea,select,.lkdv-post-panel-slot')),
    onSwipeLeft: () => {
      swiped.current = true;
      setMenuOpen(false);
      openPanel('comments');
    },
    onSwipeRight: () => {
      swiped.current = true;
      setMenuOpen(false);
      openPanel('share');
    },
    onSwipeDown: onDismissGesture
      ? () => {
          swiped.current = true;
          setMenuOpen(false);
          onDismissGesture();
        }
      : undefined,
  });

  if (deleted) return null;


  const articleEl = (
    <article
      ref={articleRef}
      id={`feed-post-${post.id}`}
      className={`${hasMedia && !isCarnet && !isClub ? 'lkdv-feed-post' : 'lkdv-feed-post lkdv-feed-post--text'}${isSortie ? ' lkdv-feed-post--sortie' : ''}${isKit ? ' lkdv-feed-post--kit' : ''}${isCarnet ? ' lkdv-feed-post--carnet' : ''}${isClub ? ' lkdv-feed-post--club' : ''}${post.sportCard ? ' lkdv-feed-post--sport' : ''}${panel ? ' has-panel' : ''}`}
      aria-label={`Publication de ${authorName(post)}`}
      data-keyboard="false"
      style={{
        // Dans une feuille, la carte ne défile pas : le glissement vers le bas lui appartient.
        touchAction: onDismissGesture && !panel ? 'none' : 'pan-y',
        ...(mediaRatio
          ? { aspectRatio: String(Math.min(1, Math.max(406 / 541, mediaRatio))) }
          : null),
        ...(panel && lockedPanelHeight
          ? { height: `${lockedPanelHeight}px`, minHeight: `${lockedPanelHeight}px` }
          : null),
      }}
      /* Trois volets côte à côte : partage ← photo → messages. Depuis la photo,
         glisser vers la gauche ouvre les messages, vers la droite le partage ;
         le panneau se referme par le geste inverse (géré par PostGlassPanel).
         Un seul geste = une seule bascule : le doigt est oublié dès qu'elle a lieu. */
      onPointerDown={(event) => {
        // Le tactile est géré par useTouchSwipe (événements touch, fiables sur iPhone) ; ici la souris.
        if (event.pointerType === 'touch') return;
        const target = event.target as HTMLElement;
        if (panel || target.closest('input,textarea,select,.lkdv-post-panel-slot')) {
          swipeStart.current = null;
          return;
        }
        swipeStart.current = { x: event.clientX, y: event.clientY };
        swiped.current = false;
      }}
      onPointerMove={(event) => {
        if (event.pointerType === 'touch') return;
        const start = swipeStart.current;
        if (!start || panel) return;
        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (onDismissGesture && isVerticalDismiss(dx, dy)) {
          swipeStart.current = null;
          swiped.current = true;
          setMenuOpen(false);
          onDismissGesture();
          return;
        }
        if (!isHorizontalSwipe(dx, dy)) return;
        swipeStart.current = null;
        swiped.current = true;
        setMenuOpen(false);
        openPanel(dx > 0 ? 'share' : 'comments');
      }}
      onClickCapture={(event) => {
        // Un balayage qui démarre sur la capsule ou la pastille ne doit pas déclencher leur action.
        if (swiped.current && (event.target as HTMLElement).closest('button,a')) {
          swiped.current = false;
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onPointerUp={() => {
        swipeStart.current = null;
      }}
      onPointerCancel={() => {
        swipeStart.current = null;
      }}
    >
      {isCarnet ? (
        <FeedCarnetPostCard
          post={post}
          userId={user?.id}
          likesCount={counts.likes}
          commentsCount={counts.comments}
          sharesCount={counts.shares}
          liked={liked}
          showEngagement={!panel}
          onLike={
            (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
              ? undefined
              : handleLike
          }
          onComment={
            (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
              ? undefined
              : () => openPanel('comments')
          }
          onShare={() => openPanel('share')}
        />
      ) : isClub ? (
        <FeedClubPostCard
          post={post}
          likesCount={counts.likes}
          commentsCount={counts.comments}
          sharesCount={counts.shares}
          liked={liked}
          showEngagement={!panel}
          onLike={
            (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
              ? undefined
              : handleLike
          }
          onComment={
            (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
              ? undefined
              : () => openPanel('comments')
          }
          onShare={() => openPanel('share')}
        />
      ) : hasMedia && media ? (
        <CommunityPostMedia
          media={media}
          isVideo={video}
          interactiveVideo={Boolean(sourceMedia?.interactive)}
          poster={post.media_urls?.find((url) => !isVideoMedia(url)) ?? undefined}
          alt={post.image_alt ?? null}
          onRatio={setMediaRatio}
          nav={sourceMedia && sourceMedia.urls.length > 1 ? { count: sourceMedia.urls.length, index: sourceMedia.index, onChange: sourceMedia.onIndexChange } : undefined}
          priority={mediaPriority}
          likesCount={counts.likes}
          commentsCount={counts.comments}
          sharesCount={counts.shares}
          liked={liked}
          inert={Boolean(panel)}
          shouldIgnoreClick={() => {
            if (!swiped.current) return false;
            swiped.current = false;
            return true;
          }}
          onLike={
            (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
              ? undefined
              : handleLike
          }
          onComment={
            (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
              ? undefined
              : () => openPanel('comments')
          }
          onShare={() => openPanel('share')}
          videoPreferences={videoPreferences}
        />
      ) : post.sportCard ? (
        <div className="p-2">
          <SportActivityCard
            item={{
              ...post.sportCard,
              likesCount: counts.likes,
              commentsCount: counts.comments,
              likedByMe: liked,
            }}
            onLike={post.sportCard.canLike ? handleLike : undefined}
            onComment={post.sportCard.canComment ? () => openPanel('comments') : undefined}
            onShare={post.sportCard.canShare ? () => openPanel('share') : undefined}
            onReport={user?.id === post.author_id ? undefined : () => setReportOpen(true)}
          />
        </div>
      ) : isSortie ? (
        <FeedSortiePostCard
          post={post}
          likesCount={counts.likes}
          commentsCount={counts.comments}
          sharesCount={counts.shares}
          liked={liked}
          showEngagement={!panel}
          onLike={
            (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
              ? undefined
              : handleLike
          }
          onComment={
            (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
              ? undefined
              : () => openPanel('comments')
          }
          onShare={() => openPanel('share')}
        />
      ) : isKit ? (
        <FeedKitPostCard
          post={post}
          userId={user?.id}
          likesCount={counts.likes}
          commentsCount={counts.comments}
          sharesCount={counts.shares}
          liked={liked}
          showEngagement={!panel}
          onLike={
            (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
              ? undefined
              : handleLike
          }
          onComment={
            (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
              ? undefined
              : () => openPanel('comments')
          }
          onShare={() => openPanel('share')}
        />
      ) : (
        <>
          <div className="lkdv-feed-text-wrap">
            <p
              ref={textBodyRef}
              className={`lkdv-feed-post-text${textExpanded ? ' is-expanded' : ' is-clamped'}`}
            >
              {post.content || 'Publication'}
            </p>
            {!panel && (textClamped || textExpanded) ? (
              <button
                type="button"
                className="lkdv-feed-text-more"
                onClick={(event) => {
                  event.stopPropagation();
                  setTextExpanded((v) => !v);
                }}
              >
                {textExpanded ? 'afficher moins' : 'afficher plus…'}
              </button>
            ) : null}
          </div>
          {panel ? null : (
            <EngagementBar
              tone="ink"
              likesCount={counts.likes}
              commentsCount={counts.comments}
              sharesCount={counts.shares}
              liked={liked}
              onLike={
                (post as { creation_meta?: { allow_likes?: boolean } }).creation_meta?.allow_likes === false
                  ? undefined
                  : handleLike
              }
              onComment={
                (post as { creation_meta?: { allow_comments?: boolean } }).creation_meta?.allow_comments === false
                  ? undefined
                  : () => openPanel('comments')
              }
              onShare={() => openPanel('share')}
            />
          )}
        </>
      )}

      {panel ? null : source?.overlay}

      <div
        ref={headerRef}
        className="lkdv-feed-post-top"
        inert={Boolean(panel)}
        aria-hidden={panel ? true : undefined}
      >
        <PostAuthorPill
          post={headerPost}
          onClick={source?.author?.onClick}
          meta={source?.author?.meta}
          badge={source?.author?.badge}
        />
      </div>

      {/* Pilule de redirection (carnet / club / contexte) : toujours en bas à gauche en Apple Liquid Glass */}
      {panel ? null : (
        <PostContextPill
          post={headerPost}
          contextAction={source?.author?.contextAction}
        />
      )}

      {/* Seul contrôle posé sur la carte : les trois points, en haut à droite
          (photo, vidéo ou texte). Aucune croix — un panneau
          se referme par le geste inverse ou Échap. */}
      {panel ? null : (
        <button
          type="button"
          className="pmi-more-pill lkdv-feed-post-options"
          aria-label="Options de la publication"
          aria-expanded={menuOpen}
          aria-controls={optionsId}
          onClick={(event) => {
            event.stopPropagation();
            setMenuOpen((open) => !open);
          }}
        >
          <MoreHorizontal size={26} strokeWidth={2.4} aria-hidden="true" />
        </button>
      )}

      {menuOpen ? (
        <div id={optionsId} className={`lkdv-feed-options-rail${menuClosing ? ' is-closing' : ''}`} role="menu" aria-label="Options de la publication">
          {!source || source.onToggleSave ? <button
            type="button"
            role="menuitem"
            style={{ '--i': 0 } as React.CSSProperties}
            aria-label={saved ? 'Retirer des enregistrements' : 'Enregistrer'}
            onClick={(event) => tapItem(event, () => void toggleSave())}
          >
            <Bookmark size={19} fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
          </button> : null}
          {!source || source.onCopyLink ? <button
            type="button"
            role="menuitem"
            style={{ '--i': 1 } as React.CSSProperties}
            aria-label="Copier le lien"
            onClick={(event) =>
              tapItem(event, () => {
                void copyLink().then((ok) =>
                  toast(
                    ok ? 'Lien copié.' : 'Copie impossible.',
                    ok ? 'success' : 'error',
                  ),
                );
              })
            }
          >
            <Link2 size={19} aria-hidden="true" />
          </button> : null}
          {!source || source.onRepost ? <button
            type="button"
            role="menuitem"
            style={{ '--i': 2 } as React.CSSProperties}
            aria-label="Republier"
            onClick={(event) => tapItem(event, () => void (source ? source.onRepost?.() : share()))}
          >
            <Repeat2 size={19} aria-hidden="true" />
          </button> : null}
          <button
            type="button"
            role="menuitem"
            style={{ '--i': 3 } as React.CSSProperties}
            aria-label="Je veux vivre ça dans Compas"
            title="Je veux vivre ça (Compas)"
            onClick={(event) =>
              tapItem(event, () => {
                const href = buildCompasInspirationUrl({
                  source: 'post',
                  location: post.location ?? null,
                  title: post.title ?? post.content ?? null,
                  authorName: post.author?.full_name ?? null,
                });
                window.location.assign(href);
              })
            }
          >
            <Compass size={19} aria-hidden="true" />
          </button>
          {!source || source.onReport ? <button
            type="button"
            role="menuitem"
            style={{ '--i': 3 } as React.CSSProperties}
            aria-label="Signaler"
            onClick={(event) => tapItem(event, () => (source ? source.onReport?.() : setReportOpen(true)))}
          >
            <Flag size={19} aria-hidden="true" />
          </button> : null}
          {source?.menuExtras?.map((extra, i) => (
            <button
              key={extra.id}
              type="button"
              role="menuitem"
              style={{ '--i': 4 + i } as React.CSSProperties}
              aria-label={extra.label}
              onClick={(event) => tapItem(event, extra.onSelect)}
            >
              {extra.icon}
            </button>
          ))}
          {!source && user?.id === post.author_id ? (
            <button
              type="button"
              role="menuitem"
            style={{ '--i': 4 } as React.CSSProperties}
              aria-label="Supprimer"
              className="is-danger"
              onClick={(event) =>
                tapItem(event, () => {
                  // U-D63 : plus de window.confirm — dialogue canonique LKDV.
                  void lkvConfirm({
                    title: 'Supprimer la publication',
                    message: 'Supprimer cette publication ?',
                    confirmLabel: 'Supprimer',
                    variant: 'destructive',
                  }).then((confirmed) => {
                    if (!confirmed) return;
                    void deletePost(post.id).then(
                      () => {
                        setDeleted(true);
                        onDeleted?.();
                        toast('Publication supprimée.', 'success');
                      },
                      () => toast('La suppression a échoué.', 'error'),
                    );
                  });
                })
              }
            >
              <Trash2 size={19} aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {reportOpen || reportMounted ? <ReportSheet
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        contentId={post.id}
        contentType="post"
        onSubmitReport={async (reason, details) => {
          const result = await report(reason, details);
          if (result === 'ok') {
            setReportOpen(false);
            toast('Signalement envoyé. Merci.', 'success');
          } else if (result === 'error') {
            toast('Le signalement n’a pas pu être envoyé.', 'error');
          }
        }}
      /> : null}

      {panel === 'comments' ? (
        <PostGlassPanel side="comments" headerRef={headerRef} onClose={closePanel} onSwitch={setPanel}>
          <div className="lkdv-feed-panel-surface">
            {source ? (
              <div className="lkdv-post-panel" role="dialog" aria-modal="true" aria-label="Commentaires">
                <div className="lkdv-panel-grab" aria-hidden="true"><span /></div>
                {source.renderComments({ onClose: closePanel })}
              </div>
            ) : isCarnet && typeof (post.creation_meta as { carnet_id?: unknown })?.carnet_id === 'string' ? (
              <FeedCarnetCommentsPanel
                carnetId={(post.creation_meta as { carnet_id: string }).carnet_id}
                user={user}
                onRequireAuth={() => onRequireAuth?.('comment')}
                onCommentsCountChange={(count) => setCounts((value) => ({ ...value, comments: count }))}
              />
            ) : (
<div className="lkdv-post-panel lkdv-post-panel--freedom">
              <FreedomCommentsDrawer
                variant="panel"
                isOpen
                reelId={`post-${post.id}`}
                currentUser={user}
                focusCommentId={initialCommentId}
                onClose={closePanel}
                onRequireAuth={onRequireAuth ? () => onRequireAuth('comment') : undefined}
                onCommentsCountChange={(count) => setCounts((value) => ({ ...value, comments: count }))}
              />
            </div>
            )}
          </div>
        </PostGlassPanel>
      ) : null}
      {panel === 'share' ? (
        <PostGlassPanel side="share" headerRef={headerRef} onClose={closePanel} onSwitch={setPanel}>
          <div className="lkdv-feed-panel-surface">
            {source && !source.useCommunityShare ? (
              <div className="lkdv-post-panel" role="dialog" aria-modal="true" aria-label="Partager">
                <div className="lkdv-panel-grab" aria-hidden="true"><span /></div>
                <div className="lkdv-post-panel-body">{source.renderShare({ onClose: closePanel })}</div>
              </div>
            ) : (
              <PostSharePanel
                post={post}
                user={user}
                onClose={closePanel}
                onRequireAuth={onRequireAuth}
                permalinkOverride={source?.shareUrl}
              />
            )}
          </div>
        </PostGlassPanel>
      ) : null}

      {user?.id ? null : (
        <Link href="/connexion" className="sr-only">
          Se connecter pour interagir
        </Link>
      )}
    </article>
  );

  const hasAttachments = !source && !isKit && (Boolean(post.linked_kit_id) || Boolean(post.snapshot_payload));
  return source?.footer || hasAttachments ? (
    <div className="lkdv-feed-post-stack">
      {articleEl}
      {source?.footer ? <div className="lkdv-feed-post-footer">{source.footer}</div> : null}
      {hasAttachments ? <PostAttachments post={post} userId={user?.id} /> : null}
    </div>
  ) : (
    articleEl
  );
}

/** Mémoïsé : l'ajout d'une page au fil ne re-rend plus les cartes déjà affichées. */
export const MemoCommunityFeedPost = memo(CommunityFeedPost);

export default CommunityFeedPost;
