'use client';

import {
  DEFAULT_DISMISS_THRESHOLD_PX,
  DEFAULT_DOUBLE_TAP_WINDOW_MS,
  DEFAULT_SWIPE_THRESHOLD_PX,
  isMoveBeyondTolerance,
} from '@/hooks/gestures';
import { SHEET_EXIT_MS } from '@/design/motion';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import '@/styles/community-feed.css';
import '@/styles/community-post-polish.css';
import '@/styles/account-glass.css';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { CloudSun, Compass, Link2, MapPin, Mountain } from 'lucide-react';
import Icon from '@/components/ui/AppIcon';
import { PostReplyComposer } from '@/features/posts/ui/PostReplyComposer';
import { buildCompasInspirationUrl } from '@/features/compas/v6/engine/compasInspirationBridge';

export type StoryOverlay =
  | {
      type: 'text';
      text: string;
      x?: number;
      y?: number;
      scale?: number;
      rotation?: number;
      style?: 'clair' | 'encre' | 'sauge';
    }
  | {
      type: 'sticker';
      kind: 'lieu' | 'altitude' | 'meteo' | 'distance';
      label?: string;
      value?: number;
    }
  | {
      type: 'link';
      url: string;
      label?: string;
    };

export interface StorySlide {
  image: string;
  caption?: string;
  storyId?: string;
  /** Stories V2 : type de média (défaut image). */
  mediaType?: 'image' | 'video';
  /** Durée annoncée (vidéo) — la progression réelle utilise le média. */
  durationMs?: number;
  /** Stories V2 (phase 07) : overlays publiés (composition jsonb v1). */
  overlays?: StoryOverlay[];
  /** Stories V2 (phase 04) : politique de réponse (`everyone` par défaut). */
  replyPolicy?: 'everyone' | 'followers' | 'off';
  /** Stories V2 : portion vidéo conservée (ms), lue à la lecture. */
  trimStartMs?: number | null;
  trimEndMs?: number | null;
  /** Stories V2 : carnet lié (lien affiché aux lecteurs autorisés). */
  linkedCarnetId?: string | null;
}

/**
 * Mode composition de l'éditeur de story (Création V2).
 *
 * Le même composant rend le cadre 9:16 sans gestes de lecture : l'éditeur
 * pose ses calques (textes, stickers, cadrage) **au-dessus** du média, avec le
 * dock d'outils à la place du dock de réponse. Aucun second visualiseur.
 */
export interface StoryComposeConfig {
  media: { url: string; mediaType: 'image' | 'video'; durationMs?: number } | null;
  /** Rognage vidéo en millisecondes (aperçu de l'extrait). */
  trimStartMs?: number | null;
  trimEndMs?: number | null;
  /** Calques interactifs posés sur le média (textes, stickers). */
  layers?: React.ReactNode;
  /** Dock d'outils (bas du cadre), même grammaire que le dock de lecture. */
  dock?: React.ReactNode;
  /** Lecture de l'aperçu vidéo (bouton de l'éditeur). */
  playing?: boolean;
  /** Cadrage du média (pincement/glisser) : échelle et translations en px. */
  mediaTransform?: { scale: number; x: number; y: number };
}

export interface StoryUser {
  id: string;
  name: string;
  avatarUrl?: string;
  time?: string;
  slides: StorySlide[];
}

const STORY_DURATION_MS = 5000;
// Seuils de gestes partagés avec les posts et les feuilles (hooks/gestures) : un seul réglage.
const SWIPE_CLOSE_PX = DEFAULT_DISMISS_THRESHOLD_PX;
const SWIPE_NAV_PX = DEFAULT_SWIPE_THRESHOLD_PX;
const TAP_MS = 350;
const VIEW_RECORD_MS = 1000;
const DOUBLE_TAP_MS = DEFAULT_DOUBLE_TAP_WINDOW_MS;
const DOUBLE_TAP_PX = DEFAULT_SWIPE_THRESHOLD_PX;

/**
 * Visionneur de stories plein écran, gestes façon Instagram :
 * - tape à gauche/droite = story précédente/suivante
 * - double tape au centre = j'aime (avec cœur) · tape = navigation
 * - swipe horizontal = navigation ; swipe vers le bas = fermeture
 * - maintien = pause ; Espace = pause/lecture ; Échap = fermer
 * - champ de réponse : saisie privée à l'auteur, saisie = pause
 *
 * Fiabilité (Stories V2) : arbitre unique d'avancement, progression
 * requestAnimationFrame/timeupdate pausable au point exact, pause onglet
 * masqué/buffering/erreur/saisie, média cassé → Ignorer, vidéo muette + son.
 * Clavier ignoré quand un champ de saisie est actif (sinon Espace/flèches
 * entreraient en conflit avec la frappe).
 */
export default function StoriesViewer({
  users,
  startUser,
  onClose,
  onView,
  onReply,
  onToggleLike,
  onShowViews,
  onDelete,
  onReport,
  onBlock,
  onAuthor,
  likedStoryIds,
  followedAuthorIds,
  myUserId,
  compose,
}: {
  users: StoryUser[];
  startUser: number;
  onClose: () => void;
  onReport?: (user: StoryUser, slide: StorySlide) => void;
  onBlock?: (user: StoryUser) => void;
  /**
   * Contexte où le profil public n'est pas la bonne destination (fiche carnet :
   * la pilule ouvre la fiche du voyageur dans le carnet). Absent : lien `/profil/<id>`.
   */
  onAuthor?: (user: StoryUser) => void;
  onDelete?: (slide: StorySlide) => void;
  onView?: (slide: StorySlide) => void;
  onToggleLike?: (slide: StorySlide, liked: boolean) => void;
  onShowViews?: (slide: StorySlide) => void;
  onReply?: (slide: StorySlide, user: StoryUser, text: string) => Promise<boolean>;
  likedStoryIds?: ReadonlySet<string>;
  followedAuthorIds?: ReadonlySet<string>;
  myUserId?: string;
  /**
   * Mode composition de l'éditeur de story : rend le cadre 9:16 dans le flux
   * (aucun portail, aucune gestuelle de lecture), avec les calques de l'éditeur.
   */
  compose?: StoryComposeConfig;
}) {
  const [userIndex, setUserIndex] = useState(startUser);
  const [slideIndex, setSlideIndex] = useState(0);
  const [holding, setHolding] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [hiddenTab, setHiddenTab] = useState(false);
  const [progress, setProgress] = useState(0);
  const [buffering, setBuffering] = useState(false);
  const [mediaError, setMediaError] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replySending, setReplySending] = useState(false);
  const [replyFocused, setReplyFocused] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [likePulse, setLikePulse] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [dragOpacity, setDragOpacity] = useState(1);
  const [gesture, setGesture] = useState(false);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, startT: 0 });
  const viewerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef(0);
  const advancingRef = useRef(false);
  const composeVideoRef = useRef<HTMLVideoElement | null>(null);
  const composeRef = useRef(compose);
  composeRef.current = compose;

  useEffect(() => {
    if (composeRef.current) return;
    document.body.dataset.storyOpen = 'true';
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(
      '.tb, nav[aria-label="Navigation principale"], .account-bottom-bar, [data-account-bottom-bar]'
    ));
    const previous = nodes.map((node) => node.style.display);
    nodes.forEach((node) => {
      node.style.display = 'none';
      node.setAttribute('aria-hidden', 'true');
    });
    return () => {
      delete document.body.dataset.storyOpen;
      nodes.forEach((node, index) => {
        node.style.display = previous[index] ?? '';
        node.removeAttribute('aria-hidden');
      });
    };
  }, []);

  useEffect(() => {
    if (users.length === 0) return;
    const clamped = Math.max(0, Math.min(startUser, users.length - 1));
    setUserIndex(clamped);
    setSlideIndex(0);
  }, [startUser, users.length]);

  const user = users[userIndex];
  const slide = user?.slides?.[slideIndex];
  const isVideo = slide?.mediaType === 'video';
  const liked = Boolean(slide?.storyId && likedStoryIds?.has(slide.storyId));
  const paused = holding || pinned || hiddenTab || mediaError || needsTap || replyFocused;
  const canReply = Boolean(onReply && user && user.id !== myUserId);

  const next = useCallback(() => {
    if (!users.length || !user || advancingRef.current) return;
    advancingRef.current = true;
    if (slideIndex < (user.slides?.length ?? 0) - 1) {
      setSlideIndex((i) => i + 1);
    } else if (userIndex < users.length - 1) {
      setUserIndex((u) => u + 1);
      setSlideIndex(0);
    } else {
      onClose();
    }
  }, [slideIndex, userIndex, user, users, onClose]);

  const prev = useCallback(() => {
    if (!users.length) return;
    if (slideIndex > 0) {
      setSlideIndex((i) => i - 1);
    } else if (userIndex > 0) {
      setUserIndex((u) => u - 1);
      const prevLen = users[userIndex - 1]?.slides?.length ?? 1;
      setSlideIndex(Math.max(0, prevLen - 1));
    }
  }, [slideIndex, userIndex, users]);

  /* Clavier + onglet masqué + verrou du scroll du fond — jamais quand on écrit. */
  useEffect(() => {
    const isTyping = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      return !!target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');
    };
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e)) return;
      if (e.key === 'Escape') {
        if (optionsOpen) setOptionsOpen(false);
        else onClose();
      } else if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') {
        e.preventDefault();
        setPinned((p) => !p);
      }
    };
    const onVis = () => setHiddenTab(document.hidden);
    if (compose) return;
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVis);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVis);
      document.body.style.overflow = prevOverflow;
    };
  }, [compose, next, prev, onClose, optionsOpen]);

  /* Focus : entrée dans le dialogue, restitution au déclencheur */
  useEffect(() => {
    if (compose) return;
    const previous = document.activeElement as HTMLElement | null;
    viewerRef.current?.focus();
    return () => previous?.focus?.();
  }, [compose]);

  /* Réinitialisation progression + verrou + saisie à chaque slide */
  useEffect(() => {
    advancingRef.current = false;
    progressRef.current = 0;
    setProgress(0);
    setMediaError(false);
    setBuffering(false);
    setNeedsTap(false);
    setReplyText('');
    setOptionsOpen(false);
  }, [userIndex, slideIndex]);

  /* Photo : progression requestAnimationFrame (pausable au point exact) */
  useEffect(() => {
    if (!slide || isVideo || paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      const value = Math.min(1, progressRef.current + dt / STORY_DURATION_MS);
      progressRef.current = value;
      setProgress(value);
      if (value >= 1) {
        next();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [slide, isVideo, paused, next, userIndex, slideIndex]);

  /* Vidéo : lecture/pause selon l'état (autoplay refusé → bouton de reprise) */
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;
    if (paused) {
      video.pause();
    } else {
      video.play().catch(() => setNeedsTap(true));
    }
  }, [paused, isVideo, userIndex, slideIndex]);

  /* Vidéo : bornes de rognage (`trim_start_ms`/`trim_end_ms`) lues à la lecture */
  const trimStartMs = slide?.trimStartMs ?? 0;
  const trimEndMs = slide?.trimEndMs ?? null;
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !isVideo) return;
    const start = Math.max(0, trimStartMs) / 1000;
    const seekToStart = () => {
      if (Number.isFinite(video.duration) && start > 0 && start < video.duration) {
        video.currentTime = start;
      }
    };
    seekToStart();
    video.addEventListener('loadedmetadata', seekToStart);
    return () => video.removeEventListener('loadedmetadata', seekToStart);
  }, [isVideo, trimStartMs, userIndex, slideIndex]);

  /* Vue enregistrée après 1 s d'affichage réel (jamais ma propre story). */
  useEffect(() => {
    if (!onView || !slide?.storyId) return;
    if (myUserId && user?.id === myUserId) return;
    const timer = window.setTimeout(() => onView(slide), VIEW_RECORD_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- volontairement par slide
  }, [onView, slide?.storyId, user?.id, myUserId, userIndex, slideIndex]);

  /* Préchargement de la prochaine image (jamais les vidéos) */
  useEffect(() => {
    if (!user) return;
    const nextSlide =
      slideIndex < user.slides.length - 1
        ? user.slides[slideIndex + 1]
        : users[userIndex + 1]?.slides[0];
    if (nextSlide && nextSlide.mediaType !== 'video') {
      const img = new Image();
      img.src = nextSlide.image;
    }
  }, [user, slideIndex, userIndex, users]);

  const sendReply = async () => {
    if (!onReply || !slide?.storyId || replySending) return;
    const text = replyText.trim();
    if (!text) return;
    setReplySending(true);
    try {
      const ok = await onReply(slide, user, text);
      if (ok) {
        setReplyText('');
      }
    } finally {
      setReplySending(false);
    }
  };

  const handleTabTrap = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') return;
    const focusables = viewerRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], [tabindex]:not([tabindex="-1"])'
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  /* Composition : lecture contrôlée de l'extrait (aucun geste de lecture). */
  const composePlaying = Boolean(compose?.playing);
  useEffect(() => {
    const video = composeVideoRef.current;
    if (!compose || !video) return;
    if (composePlaying) {
      void video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [compose, composePlaying]);

  const composeTrimStart = Math.max(0, compose?.trimStartMs ?? 0) / 1000;
  const composeTrimEnd =
    compose?.trimEndMs != null && compose.trimEndMs > 0 ? compose.trimEndMs / 1000 : null;
  const composeTransform = compose?.mediaTransform;

  if (compose) {
    return (
      <div
        className="lkdv-story-viewer lkdv-story-compose-frame"
        role="group"
        aria-label="Aperçu de la story en composition"
        data-compose="true"
      >
        <div className="lkdv-story-compose-media" style={composeTransform ? { transform: `translate(${composeTransform.x}px, ${composeTransform.y}px) scale(${composeTransform.scale})` } : undefined}>
          {compose.media ? (
            compose.media.mediaType === 'video' ? (
              <video
                ref={composeVideoRef}
                src={compose.media.url}
                playsInline
                muted
                loop
                preload="metadata"
                className="lkdv-story-compose-img"
                onLoadedMetadata={(event) => {
                  const video = event.currentTarget;
                  if (Number.isFinite(video.duration) && composeTrimStart > 0 && composeTrimStart < video.duration) {
                    video.currentTime = composeTrimStart;
                  }
                }}
                onTimeUpdate={(event) => {
                  const video = event.currentTarget;
                  if (composeTrimEnd !== null && video.currentTime >= composeTrimEnd) {
                    video.currentTime = composeTrimStart;
                  }
                }}
              />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- aperçu local ou URL signée
              <img src={compose.media.url} alt="" draggable={false} className="lkdv-story-compose-img" />
            )
          ) : (
            <div className="lkdv-story-compose-empty">
              <p>Choisis une photo ou une vidéo</p>
              <p>Format vertical 9:16 · cadrage à l’étape suivante</p>
            </div>
          )}
        </div>
        <div className="lkdv-story-compose-scrim lkdv-story-compose-scrim--top" aria-hidden="true" />
        <div className="lkdv-story-compose-scrim lkdv-story-compose-scrim--bottom" aria-hidden="true" />
        {compose.layers}
        {compose.dock ? <div className="lkdv-cv2c-story-dock">{compose.dock}</div> : null}
      </div>
    );
  }

  if (!user || !slide) return null;

  /* ---------- Gestes pointeur ---------- */
  const onPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { active: true, startX: e.clientX, startY: e.clientY, startT: Date.now() };
    setHolding(true);
    setGesture(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dy = e.clientY - dragRef.current.startY;
    if (dy > 0) {
      setDragY(dy);
      setDragOpacity(Math.max(0.25, 1 - dy / 420));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const { startX, startY, startT } = dragRef.current;
    dragRef.current.active = false;
    setHolding(false);
    setGesture(false);

    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const dt = Date.now() - startT;

    if (Math.abs(dy) > SWIPE_CLOSE_PX) {
      setDragY(dy > 0 ? 900 : 0);
      setDragOpacity(0);
      window.setTimeout(onClose, SHEET_EXIT_MS);
      return;
    }
    setDragY(0);
    setDragOpacity(1);

    if (Math.abs(dx) > SWIPE_NAV_PX) {
      if (dx < 0) next();
      else prev();
      return;
    }
    if (dt < TAP_MS && !isMoveBeyondTolerance(dx, dy)) {
      const w = window.innerWidth;
      if (needsTap) {
        setNeedsTap(false);
        void videoRef.current?.play().catch(() => {});
        return;
      }
      if (e.clientX < w * 0.3) prev();
      else if (e.clientX > w * 0.7) next();
    }
  };

  const shareStory = async () => {
    const url = slide.storyId
      ? `${window.location.origin}/communaute?story=${slide.storyId}`
      : window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `Story de ${user.name}`, url });
      } else {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      /* partage annulé */
    }
  };

  const copyStory = async () => {
    const url = slide.storyId
      ? `${window.location.origin}/communaute?story=${slide.storyId}`
      : window.location.href;
    try { await navigator.clipboard.writeText(url); } catch { /* copie refusée */ }
  };

  const viewer = (
    <div
      ref={viewerRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Story de ${user.name}`}
      tabIndex={-1}
      onKeyDown={handleTabTrap}
      data-gesture={gesture ? 'true' : undefined}
      className="lkdv-story-viewer fixed inset-0 z-[var(--z-modal)] touch-none select-none bg-black"
      style={{ opacity: dragOpacity }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        dragRef.current.active = false;
        setHolding(false);
        setDragY(0);
        setDragOpacity(1);
        setGesture(false);
      }}
    >
      <div className="absolute inset-0" style={{ transform: `translateY(${dragY}px)` }}>
        {isVideo ? (
          <video
            key={`${userIndex}-${slideIndex}`}
            ref={videoRef}
            src={slide.image}
            playsInline
            muted
            autoPlay
            preload="auto"
            className="h-full w-full object-cover"
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (trimEndMs !== null && v.currentTime * 1000 >= trimEndMs) {
                v.pause();
                next();
                return;
              }
              if (v.duration > 0) {
                const value = Math.min(1, v.currentTime / v.duration);
                progressRef.current = value;
                setProgress(value);
              }
            }}
            onWaiting={() => setBuffering(true)}
            onPlaying={() => {
              setBuffering(false);
              setNeedsTap(false);
            }}
            onEnded={next}
            onError={() => setMediaError(true)}
          />
        ) : (
          <img
            key={`${userIndex}-${slideIndex}`}
            src={slide.image}
            alt={`Story de ${user.name}`}
            draggable={false}
            className="h-full w-full object-cover"
            onError={() => setMediaError(true)}
          />
        )}

        {/* Voiles de lisibilité */}
        <div
          className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/70 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/70 to-transparent"
          aria-hidden="true"
        />

        {/* Overlays texte positionnés (Création V2) */}
        {slide.overlays
          ?.filter(
            (o): o is Extract<StoryOverlay, { type: 'text' }> =>
              o.type === 'text' && Boolean(o.text) && typeof o.x === 'number' && typeof o.y === 'number',
          )
          .map((overlay, i) => {
            const toneClass =
              overlay.style === 'encre'
                ? 'bg-[#172B24]/88 text-white'
                : overlay.style === 'sauge'
                  ? 'bg-[#3D7A52]/88 text-white'
                  : 'bg-white/90 text-[#172B24]';
            return (
              <span
                key={`pos-overlay-${userIndex}-${slideIndex}-${i}`}
                className={`pointer-events-none absolute z-[var(--z-sticky)] max-w-[78%] rounded-[var(--lkv-radius-sm)] px-3.5 py-1.5 text-center text-[15px] font-bold leading-snug shadow-lg backdrop-blur-md ${toneClass}`}
                style={{
                  left: `${Math.round((overlay.x ?? 0.5) * 100)}%`,
                  top: `${Math.round((overlay.y ?? 0.5) * 100)}%`,
                  transform: `translate(-50%, -50%) scale(${overlay.scale ?? 1}) rotate(${overlay.rotation ?? 0}deg)`,
                }}
              >
                {overlay.text}
              </span>
            );
          })}

        {/* Overlays texte legacy (v1) + stickers & liens (Création V2) */}
        {slide.overlays && slide.overlays.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[max(var(--space-12),calc(var(--safe-bottom)+var(--space-12)))] z-[var(--z-sticky)] flex flex-col items-center gap-[var(--space-2)] px-[var(--space-4)]">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {slide.overlays.map((overlay, i) => {
                if (overlay.type === 'sticker') {
                  if (overlay.kind === 'lieu' && overlay.label) {
                    const compasHref = buildCompasInspirationUrl({
                      source: 'story',
                      location: overlay.label,
                      title: slide.caption ?? null,
                      authorName: user.name,
                    });
                    return (
                      <React.Fragment key={`st-lieu-${userIndex}-${slideIndex}-${i}`}>
                        <span className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                          <MapPin size={11} aria-hidden="true" />
                          {overlay.label}
                        </span>
                        <Link
                          href={compasHref}
                          onClick={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-semibold text-[#17402C] shadow-sm backdrop-blur-md"
                          aria-label={`Je veux vivre ça à ${overlay.label} dans Compas`}
                        >
                          <Compass size={11} aria-hidden="true" />
                          Je veux vivre ça
                        </Link>
                      </React.Fragment>
                    );
                  }
                  if (overlay.kind === 'meteo' && overlay.label) {
                    return (
                      <span
                        key={`st-meteo-${userIndex}-${slideIndex}-${i}`}
                        className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                      >
                        <CloudSun size={11} aria-hidden="true" />
                        {overlay.label}
                      </span>
                    );
                  }
                  if (overlay.kind === 'altitude' && overlay.value != null) {
                    return (
                      <span
                        key={`st-alt-${userIndex}-${slideIndex}-${i}`}
                        className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                      >
                        <Mountain size={11} aria-hidden="true" />
                        {overlay.value} m
                      </span>
                    );
                  }
                  if (overlay.kind === 'distance' && overlay.value != null) {
                    return (
                      <span
                        key={`st-dist-${userIndex}-${slideIndex}-${i}`}
                        className="inline-flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md"
                      >
                        <Compass size={11} aria-hidden="true" />
                        {overlay.value} km
                      </span>
                    );
                  }
                  return null;
                }
                if (overlay.type === 'link' && overlay.url) {
                  return (
                    <a
                      key={`st-link-${userIndex}-${slideIndex}-${i}`}
                      href={overlay.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#172B24] shadow-sm backdrop-blur-md"
                    >
                      <Link2 size={11} aria-hidden="true" />
                      {overlay.label || 'Lien'}
                    </a>
                  );
                }
                return null;
              })}
            </div>
            {slide.overlays.map((overlay, i) =>
              overlay.type === 'text' && overlay.text && (typeof overlay.x !== 'number' || typeof overlay.y !== 'number') ? (
                <span
                  key={`overlay-${userIndex}-${slideIndex}-${i}`}
                  className="max-w-full rounded-[var(--lkv-radius-md)] bg-black/45 px-[var(--space-3)] py-[var(--space-1)] text-center text-[length:var(--lkv-text-body-sm)] font-semibold text-white backdrop-blur-sm"
                >
                  {overlay.text}
                </span>
              ) : null
            )}
          </div>
        )}

        {/* Progression */}
        <div
          className="lkdv-story-progress absolute inset-x-0 top-0 z-[var(--z-sticky)] flex gap-1 px-[var(--space-3)] pt-[max(var(--space-3),var(--safe-top))]"
          aria-hidden="true"
        >
          {user.slides.map((_, i) => (
            <span
              key={`${userIndex}-${i}`}
              className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-white/30"
            >
              {i < slideIndex && <span className="absolute inset-y-0 left-0 w-full bg-white" />}
              {i === slideIndex && (
                <span
                  className="absolute inset-y-0 left-0 bg-white"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              )}
            </span>
          ))}
        </div>

        {/* Pillule auteur — copie de la pillule d'un post. Aucun bouton. */}
        <div className="absolute left-[var(--space-4)] top-[max(var(--space-8),calc(var(--safe-top)+var(--space-6)))] z-[var(--z-sticky)] max-w-[calc(100%-var(--space-8))]">
          {onAuthor ? (
            <button
              type="button"
              className="lkdv-post-author lkdv-account-glass"
              aria-label={`Fiche de ${user.name}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                onAuthor(user);
              }}
            >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar distant
              <img className="lkdv-post-author-av" src={user.avatarUrl} alt="" />
            ) : (
              <span className="lkdv-post-author-av flex items-center justify-center bg-[rgba(23,64,44,.12)] text-[13px] font-bold text-[#17402C]">
                {user.name.charAt(0)}
              </span>
            )}
            <span className="lkdv-post-author-txt">
              <span className="lkdv-post-author-line">
                <b>{user.name}</b>
              </span>
              {user.time ? <span className="lkdv-post-author-meta">{user.time}</span> : null}
            </span>
            </button>
          ) : (
            <Link
              href={`/profil/${user.id}`}
              className="lkdv-post-author lkdv-account-glass"
              aria-label={`Profil de ${user.name}`}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => event.stopPropagation()}
            >
            {user.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- avatar distant
              <img className="lkdv-post-author-av" src={user.avatarUrl} alt="" />
            ) : (
              <span className="lkdv-post-author-av flex items-center justify-center bg-[rgba(23,64,44,.12)] text-[13px] font-bold text-[#17402C]">
                {user.name.charAt(0)}
              </span>
            )}
            <span className="lkdv-post-author-txt">
              <span className="lkdv-post-author-line">
                <b>{user.name}</b>
              </span>
              {user.time ? <span className="lkdv-post-author-meta">{user.time}</span> : null}
            </span>
            </Link>
          )}
        </div>

        <div className="lkdv-story-options lkdv-account-glass">
          <button
            type="button"
            className="pmi-more-pill"
            aria-label="Options de la story"
            aria-expanded={optionsOpen}
            aria-controls={`story-options-${slide.storyId ?? `${userIndex}-${slideIndex}`}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              event.stopPropagation();
              setOptionsOpen((open) => !open);
            }}
          >
            {optionsOpen ? <Icon name="x" size={18} aria-hidden="true" /> : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.9" />
                <circle cx="12" cy="12" r="1.9" />
                <circle cx="19" cy="12" r="1.9" />
              </svg>
            )}
          </button>
          <div
            id={`story-options-${slide.storyId ?? `${userIndex}-${slideIndex}`}`}
            className="lkdv-story-options-rail"
            role="menu"
            aria-label="Options de la story"
            hidden={!optionsOpen}
          >
            {user.id === myUserId && slide.storyId && onShowViews ? (
              <button type="button" role="menuitem" aria-label="Voir les vues" title="Voir les vues" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onShowViews(slide); setOptionsOpen(false); }}>
                <Icon name="bookmark" size={18} aria-hidden="true" />
              </button>
            ) : null}
            <button type="button" role="menuitem" aria-label="Copier le lien" title="Copier le lien" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void copyStory(); setOptionsOpen(false); }}>
              <Icon name="link" size={18} aria-hidden="true" />
            </button>
            <button type="button" role="menuitem" aria-label="Partager" title="Partager" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); void shareStory(); setOptionsOpen(false); }}>
              <Icon name="share2" size={18} aria-hidden="true" />
            </button>
            {user.id !== myUserId && onReport ? (
              <button type="button" role="menuitem" aria-label="Signaler" title="Signaler" className="is-danger" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onReport(user, slide); setOptionsOpen(false); }}>
                <Icon name="flag" size={18} aria-hidden="true" />
              </button>
            ) : null}
            {user.id === myUserId && slide.storyId && onDelete ? (
              <button type="button" role="menuitem" aria-label="Retirer ma story" title="Retirer ma story" className="is-danger" onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); onDelete(slide); setOptionsOpen(false); }}>
                <Icon name="trash2" size={18} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Buffering vidéo : pastille discrète, la progression est gelée par
            l'absence de timeupdate. */}
        {isVideo && buffering && !mediaError && (
          <span
            className="absolute left-1/2 top-1/2 z-[var(--z-sticky)] flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 animate-pulse items-center justify-center rounded-full bg-black/50 text-[length:var(--lkv-text-caption-2)] text-white backdrop-blur-md"
            aria-live="polite"
          >
            …
          </span>
        )}

        {/* Média cassé : jamais d'écran blanc */}
        {mediaError && (
          <div className="lkdv-story-media-error pointer-events-none absolute inset-0 z-[var(--z-sticky)] flex flex-col items-center justify-center gap-[var(--space-3)] bg-black/75 p-[var(--space-6)] text-center">
            <Icon name="image-off" size={28} color="var(--lkv-text-inverted)" />
            <p className="text-[length:var(--lkv-text-body-sm)] text-white">Média indisponible</p>
            <p className="text-[length:var(--lkv-text-caption-2)] text-white/70">Swipe pour continuer</p>
          </div>
        )}

        {/* Dock d'actions en bas de la story — réponse + like/partage pour les
            stories d'autrui, vues/partage/supprimer pour sa propre story. */}
        <div className="lkdv-story-dock">
          {canReply ? (
            <div className="lkdv-story-composer-wrap">
              <PostReplyComposer
                value={replyText}
                onChange={setReplyText}
                onSend={() => void sendReply()}
                placeholder="Envoyer un message…"
                inputLabel={`Répondre à ${user.name}`}
                ariaLabel="Envoyer la réponse"
                sendIcon="send"
                busy={replySending}
                maxLength={500}
                onFocus={() => setReplyFocused(true)}
                onBlur={() => setReplyFocused(false)}
              />
            </div>
          ) : null}

          <div
            className="lkdv-story-actions"
            role="group"
            aria-label="Actions de la story"
            style={!canReply ? { marginLeft: 'auto' } : undefined}
          >
            {user.id !== myUserId ? (
              <button
                type="button"
                className={liked ? 'on' : ''}
                aria-label={liked ? "Retirer mon j'aime" : 'Aimer cette story'}
                aria-pressed={liked}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  if (!liked) setLikePulse((value) => value + 1);
                  if (slide.storyId) onToggleLike?.(slide, liked);
                }}
              >
                <Icon key={likePulse} className={likePulse > 0 ? 'is-pop' : ''} name="heart" size={16} color={liked ? '#E0245E' : '#17402C'} />
              </button>
            ) : null}
            {user.id === myUserId && slide.storyId && onShowViews ? (
              <button
                type="button"
                aria-label="Voir les vues"
                title="Voir les vues"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onShowViews(slide);
                }}
              >
                <Icon name="eye" size={16} color="#17402C" />
              </button>
            ) : null}
            <button
              type="button"
              aria-label="Partager la story"
              title="Partager"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                void shareStory();
              }}
            >
              <Icon name="share2" size={16} color="#17402C" />
            </button>
            {user.id === myUserId && slide.storyId && onDelete ? (
              <button
                type="button"
                aria-label="Retirer ma story"
                title="Retirer ma story"
                onPointerDown={(event) => event.stopPropagation()}
                onClick={(event) => {
                  event.stopPropagation();
                  onDelete(slide);
                }}
              >
                <Icon name="trash2" size={16} color="#B42318" />
              </button>
            ) : null}
          </div>
        </div>


      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(viewer, document.body);
}
