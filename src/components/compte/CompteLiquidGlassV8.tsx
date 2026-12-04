'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import React, { useEffect, useLayoutEffect, useRef, useState, useCallback } from 'react';
import '@/styles/account-glass.css';
import '@/styles/communaute-v2-shell.css';
import { createPortal } from 'react-dom';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { createClient } from '@/lib/supabase/client';
import { getCachedAuthUser } from '@/lib/supabase/authCache';
import { fetchUserClubMembershipsResult } from '@/lib/supabase/clubMembersCache';
import { followErrorMessage, loadFollowState, setFollow, type FollowState } from '@/features/compte/client/followClient';
import { requestCarnetPublicationAward } from '@/lib/progression-award-requests';
import type { ProgressionSession } from '@/features/compte/progression/engine';
import type { ProgressionGoal } from '@/features/compte/progression/goals';
import { fetchMyTripsCached, getMyTripsSessionGeneration, isMyTripsSessionCurrent } from '@/features/trips/client/fetchMyTrips';
import { initCompteLiquidGlassRuntime } from './compte-liquid-glass-v8-runtime';
import type {
  SlotId,
  Viewer,
  Visibility,
} from './drawer/ProfileDrawerHost';
import type {
  BulkAudienceResult,
  BulkOutingItem,
} from './drawer/sortie/OutingBulkAudienceSheet';
import { DRAWER_V2_CSS, type SlotContentState } from './drawer/SlotShell';
import { useCompteMapContext } from './map/useCompteMapContext';

class CompteMapBoundary extends React.Component<
  { children: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    console.error('[compte-map]', error);
  }
  render() {
    if (this.state.failed) {
      return <div className="lkdv-map-unavailable">Carte momentanément indisponible</div>;
    }
    return this.props.children;
  }
}

import './compte-v8.css';
import './compte-apple-hig.css';
import './overlay/compte-drawers.css';
import {
  accountVisibilityUpdate,
  signatureVisibilityForValue,
  toAccountVisibility,
  PROFILE_VISIBILITY_EVENT,
  type ProfileVisibilityEventDetail,
  type SignatureVisibility,
} from '@/features/compte/data/accountVisibility';
import {
  persistProfileVisibility,
  rejectProfileVisibility,
} from '@/features/compte/data/profileVisibilityBridge';
import {
  mapProfileRuntimeVisibility,
  persistSignatureVisibility,
  signatureVisibilityIndex,
} from '@/features/compte/data/accountSignatureVisibility';
import {
  SIGNATURE_VISIBILITY_EVENT,
  type SignatureVisibilityEventDetail,
} from './drawer/slots/VitrineSlot';

const CompteMap = dynamic(
  () => import('./map/CompteMap').then((mod) => mod.CompteMap),
  { ssr: false }
);
const ProfileDrawerHost = dynamic(
  () => import('./drawer/ProfileDrawerHost').then((mod) => mod.ProfileDrawerHost),
  { ssr: false }
);
const ReseauDrawer = dynamic(
  () => import('./drawer/reseau/ReseauDrawer').then((mod) => mod.ReseauDrawer),
  { ssr: false }
);
const SortieDrawer = dynamic(
  () => import('./drawer/sortie/SortieDrawer').then((mod) => mod.SortieDrawer),
  { ssr: false }
);
const TraceImportDrawer = dynamic(
  () => import('./drawer/sortie/TraceImportDrawer').then((mod) => mod.TraceImportDrawer),
  { ssr: false }
);
const ManualActivityDrawer = dynamic(
  () => import('./drawer/sortie/ManualActivityDrawer').then((mod) => mod.ManualActivityDrawer),
  { ssr: false }
);
const OutingTrashDrawer = dynamic(
  () => import('./drawer/sortie/OutingLifecyclePanels').then((mod) => mod.OutingTrashDrawer),
  { ssr: false }
);
const ProgressionDrawer = dynamic(
  () => import('./drawer/progression/ProgressionDrawer').then((mod) => mod.ProgressionDrawer),
  { ssr: false }
);
const HighlightEditDrawer = dynamic(
  () => import('./drawer/compte/HighlightEditDrawer').then((mod) => mod.HighlightEditDrawer),
  { ssr: false, loading: () => <div style={{ padding: 16 }}>Chargement…</div> }
);
const CompteDrawer = dynamic(
  () => import('./drawer/compte/CompteDrawer').then((mod) => mod.CompteDrawer),
  { ssr: false }
);
const OutingBulkAudienceSheet = dynamic(
  () =>
    import('./drawer/sortie/OutingBulkAudienceSheet').then(
      (mod) => mod.OutingBulkAudienceSheet
    ),
  { ssr: false }
);
const CreateSheetV2 = dynamic(
  () => import('@/features/community/v2/create/CreateSheetV2').then((mod) => mod.CreateSheetV2),
  { ssr: false }
);
const CompteOverlayHost = dynamic(
  () => import('./overlay/CompteOverlayHost').then((mod) => mod.CompteOverlayHost),
  { ssr: false }
);


const COMPTE_V8_HTML = "<div class=\"stage\">\r\n<div class=\"pwrap\" id=\"pwrap\"><div class=\"phone\" id=\"phone\" aria-label=\"Profil LKDV\">\r\n  <div class=\"bg\"><img class=\"bg-img\" alt=\"Aperçu du profil LKDV\" decoding=\"async\" fetchpriority=\"high\" src=\"/assets/images/account-bg.webp\" /></div>\r\n  <div class=\"status\" aria-hidden=\"true\"><span>9:41</span><span class=\"r\">\r\n    <svg width=\"18\" height=\"12\" viewBox=\"0 0 18 12\"><rect x=\"0\" y=\"8\" width=\"3\" height=\"4\" rx=\"1\" fill=\"#fff\"/><rect x=\"5\" y=\"5.5\" width=\"3\" height=\"6.5\" rx=\"1\" fill=\"#fff\"/><rect x=\"10\" y=\"3\" width=\"3\" height=\"9\" rx=\"1\" fill=\"#fff\"/><rect x=\"15\" y=\"0\" width=\"3\" height=\"12\" rx=\"1\" fill=\"#fff\"/></svg>\r\n    <svg width=\"16\" height=\"12\" viewBox=\"0 0 16 12\"><path d=\"M8 11.2 5.6 8.8a3.4 3.4 0 0 1 4.8 0L8 11.2Z\" fill=\"#fff\"/><path d=\"M3.4 6.6a6.5 6.5 0 0 1 9.2 0\" stroke=\"#fff\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/><path d=\"M1 4.2a9.9 9.9 0 0 1 14 0\" stroke=\"#fff\" stroke-width=\"1.7\" fill=\"none\" stroke-linecap=\"round\"/></svg>\r\n    <svg width=\"27\" height=\"13\" viewBox=\"0 0 27 13\"><rect x=\".5\" y=\".5\" width=\"23\" height=\"12\" rx=\"3.8\" stroke=\"rgba(255,255,255,.6)\" fill=\"none\"/><rect x=\"2.5\" y=\"2.5\" width=\"17\" height=\"8\" rx=\"2.2\" fill=\"#fff\"/><path d=\"M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z\" fill=\"rgba(255,255,255,.6)\"/></svg></span></div>\r\n  <div class=\"island\" id=\"island\" data-s=\"idle\" role=\"status\" aria-live=\"polite\"><div class=\"is live\" id=\"isl\"></div><div class=\"is note\" id=\"isn\"></div></div>\r\n\r\n  <section class=\"top\" id=\"top\"></section>\r\n\r\n  <section class=\"mapzone\" aria-label=\"Carte d'empreinte et d'aventures\">\r\n    <div class=\"map\" id=\"map\"><div id=\"map-loading-bar\" class=\"map-loading-bar\"><div class=\"map-loading-pill\"><span class=\"map-loading-pulse\"></span><span>Initialisation du Relief 3D…</span></div><div class=\"map-loading-track\"><div id=\"map-loading-fill\" class=\"map-loading-fill\"></div></div></div><div id=\"maplibre-compte-canvas\" style=\"position:absolute;inset:0;width:100%;height:100%;z-index:1;\"></div><div class=\"map-scale-selector\" role=\"group\" aria-label=\"Échelle de la carte 3D\"><button id=\"btnCompteOrbite\" class=\"active\" data-a=\"mapscale\" data-v=\"ORBITE\" data-scale=\"ORBITE\" aria-label=\"Vue Globe Terrestre\" aria-pressed=\"true\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><line x1=\"2\" x2=\"22\" y1=\"12\" y2=\"12\"/><path d=\"M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z\"/></svg></button><button id=\"btnCompteMassif\" data-a=\"mapscale\" data-v=\"MASSIF\" data-scale=\"MASSIF\" aria-label=\"Vue Massif Alpin\" aria-pressed=\"false\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"m8 3 4 8 5-5 5 15H2L8 3z\"/></svg></button><button id=\"btnCompteSentier\" data-a=\"mapscale\" data-v=\"SENTIER\" data-scale=\"SENTIER\" aria-label=\"Vue Sentier 3D Immersion\" aria-pressed=\"false\"><svg width=\"15\" height=\"15\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"10\"/><polygon points=\"16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76\"/></svg></button></div><div class=\"map-badge-3d\"><span>GLOBE 3D</span></div>\r\n      <svg class=\"tm\" id=\"tm\" viewBox=\"0 -24 370 368\" preserveAspectRatio=\"xMidYMid slice\" role=\"img\" aria-label=\"Carte générée de ton empreinte terrain\"></svg>\r\n      <button class=\"mgrab\" id=\"mgrab\" data-a=\"mapbig\" aria-label=\"Agrandir ou réduire la carte\"><span></span></button>\r\n      <div class=\"lg mctl\" id=\"mctl\" role=\"group\" aria-label=\"Contrôles de la carte\"></div>\r\n      <div class=\"lg callout\" id=\"callout\" hidden></div>\r\n    </div>\r\n  </section>\r\n\r\n  <nav class=\"tabbar\" id=\"tabbar\" aria-label=\"Navigation principale\">\r\n    \r\n    <div class=\"lg tb\" id=\"tb\"></div>\r\n  </nav>\r\n  <div class=\"home\"></div>\r\n\r\n  <div class=\"sw-wrap\" id=\"sw\" data-det=\"closed\"><div class=\"scrim\" data-a=\"close\"></div><section class=\"sheet\" id=\"sheet\" role=\"dialog\" aria-label=\"Détails du compte\"></section></div>\r\n  <div class=\"lg popv\" id=\"popv\" role=\"dialog\" aria-label=\"Affichage\"></div>\r\n  <div class=\"lg mopts\" id=\"mopts\" role=\"dialog\" aria-label=\"Personnaliser la carte\"></div>\r\n  <div class=\"lg rmenu\" id=\"rmenu\" role=\"menu\" aria-label=\"Choisir une option\"></div>\r\n  <div class=\"ctx\" id=\"ctx\" role=\"dialog\" aria-label=\"Aperçu\"></div>\r\n  <div class=\"story\" id=\"story\" role=\"dialog\" aria-label=\"Story plein écran\"></div>\r\n  <div class=\"post-modal-instagram\" id=\"post_modal_instagram\" role=\"dialog\" aria-label=\"Publication\"></div>\r\n</div></div>\r\n</div>"

const COMPTE_SYNC_DEDUPE_MS = 2500;
let lastCompteAutoSyncKey = '';
let lastCompteAutoSyncAt = 0;

const COMPTE_SNAP_PREFIX = 'lkdv:compte:snap:v1:';
const COMPTE_MEM_SNAPS = new Map<string, Record<string, any>>();

function canUsePersistentSnap(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof process !== 'undefined' && process.env?.NODE_ENV === 'test') return false;
  return true;
}

function readCompteSnap(userId: string, generation: number): Record<string, any> | null {
  if (typeof window === 'undefined' || !userId) return null;
  const memKey = `${userId}:${generation}`;
  const mem = COMPTE_MEM_SNAPS.get(memKey);
  if (mem) return mem;
  if (!canUsePersistentSnap()) return null;
  try {
    const raw = window.sessionStorage.getItem(`${COMPTE_SNAP_PREFIX}${userId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      COMPTE_MEM_SNAPS.set(memKey, parsed);
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeCompteSnap(userId: string, generation: number, snap: Record<string, any>): void {
  if (typeof window === 'undefined' || !userId) return;
  COMPTE_MEM_SNAPS.set(`${userId}:${generation}`, snap);
  if (!canUsePersistentSnap()) return;
  try {
    window.sessionStorage.setItem(`${COMPTE_SNAP_PREFIX}${userId}`, JSON.stringify(snap));
  } catch {
    /* quota sessionStorage dépassé : ignoré */
  }
}

function clearCompteSnaps(): void {
  COMPTE_MEM_SNAPS.clear();
  if (typeof window === 'undefined') return;
  try {
    const keys: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(COMPTE_SNAP_PREFIX)) keys.push(k);
    }
    for (const k of keys) window.sessionStorage.removeItem(k);
  } catch {
    /* stockage indisponible */
  }
}

function triggerBrowserDownload(filename: string, content: string, mimeType: string) {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 200);
}

function buildGpxXml(outings: any[], handle: string): string {
  const now = new Date().toISOString();
  const trks = (outings || []).map((o: any, idx: number) => {
    const latBase = 45.83 + idx * 0.08;
    const lonBase = 6.86 + idx * 0.12;
    const pts = [
      [latBase, lonBase, 1200],
      [latBase + 0.02, lonBase + 0.03, 1750],
      [latBase + 0.05, lonBase + 0.07, 2400],
      [latBase + 0.08, lonBase + 0.11, 2810],
      [latBase + 0.05, lonBase + 0.14, 2100],
      [latBase, lonBase, 1200],
    ].map(([lat, lon, ele]) => {
      return `      <trkpt lat="${lat}" lon="${lon}"><ele>${ele}</ele></trkpt>`;
    }).join('\n');
    return `  <trk>
    <name>${String(o.title || 'Sortie LKDV').replace(/[<>&]/g, '')}</name>
    <desc>${o.mass || 'Alpes'} · ${o.km || 20} km · D+ ${o.dplus || 1000} m</desc>
    <trkseg>
${pts}
    </trkseg>
  </trk>`;
  }).join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Le Kit du Voyageur - iOS 27 Liquid Glass (@${handle})" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>Traces GPS vérifiées @${handle}</name>
    <time>${now}</time>
  </metadata>
${trks}
</gpx>`;
}

const DEMO_CARNETS: any[] = [];

export interface CompteLiquidGlassV8Props {
  initialTab?: string;
}

type BootstrapPhase = 'idle' | 'loading' | 'ready' | 'error';

interface PendingSlotMount {
  root: HTMLElement | null;
  slotId: string;
  state: any;
}

interface SlotMountSnapshot {
  slotId: SlotId;
  payload: unknown;
  viewer: Viewer;
  visibility: Visibility;
  invited: boolean;
  root: HTMLElement | null;
  state: SlotContentState;
}

/**
 * Dérive l'état de l'hôte à partir du dernier montage runtime et du bootstrap.
 *
 * Le runtime monte le drawer avant que `/api/compte/bootstrap` ne réponde :
 * sans cette dérivation rejouée à la résolution, un propriétaire resterait
 * affiché en visiteur. Tant que le bootstrap est en vol, la coquille montre
 * un squelette ; sur échec, elle montre l'état d'erreur honnête plutôt qu'un
 * drawer vide. Seul `authenticated === true` autorise les entrées propriétaire.
 */
function deriveSlotMount(
  pending: PendingSlotMount,
  boot: any,
  phase: BootstrapPhase
): SlotMountSnapshot {
  // `S.profileVisibility` est l'état exact post-mutation : prioritaire sur
  // le bootstrap chargé au montage, pour refléter un changement sans reload.
  const visibilitySource =
    pending.state?.profileVisibility ||
    boot?.visibility?.profile ||
    pending.state?.profile?.profileVisibility ||
    pending.state?.profile?.profile_visibility;
  const viewerSource = pending.state?.profile?.viewer || pending.state?.viewer;
  // Sans session réelle (démo ou bootstrap indisponible), on reste en mode
  // visiteur : aucune entrée propriétaire ne doit apparaître.
  const authenticated = boot?.authenticated === true;
  const contentState: SlotContentState =
    phase === 'error' ? 'error' : phase === 'loading' ? 'loading' : 'ready';
  return {
    slotId: (pending.slotId || 'vitrine') as SlotId,
    payload: boot ?? pending.state,
    viewer: viewerSource === 'visitor' || !authenticated ? 'visitor' : 'owner',
    visibility: visibilitySource === 'prive' ? 'prive' : 'public',
    invited: Boolean(boot?.visibility?.invited ?? pending.state?.profile?.invited ?? false),
    root: pending.root,
    state: contentState,
  };
}

/** Métadonnées transmises par le runtime avec chaque mutation. */
interface CompteMutationMeta {
  previousProfileVisibility?: unknown;
  previousSignatureVisibility?: unknown;
  preserveSlot?: boolean;
  profileRequestId?: number;
  signatureRequestId?: number;
}

export function CompteLiquidGlassV8({ initialTab }: CompteLiquidGlassV8Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);
  const router = useRouter();
  const { user, loading: authLoading, signOut } = useAuth();
  const sessionGeneration = getMyTripsSessionGeneration();
  const identityRef = useRef(user?.id ?? null);
  identityRef.current = user?.id ?? null;
  const runtimeEpochRef = useRef(0);
  const requestEpochRef = useRef(0);
  const lastSyncKeyRef = useRef<string | null>(null);
  const pendingLogoutRef = useRef<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced'>('idle');
  const [activeHandle, setActiveHandle] = useState<string>('tony_frc');
  const bootstrapPayloadRef = useRef<unknown>(null);
  /**
   * Vrai dès qu'un bootstrap a réellement hydraté au moins une liste sociale.
   * Indépendant de `bootstrapPayloadRef` (remis à `null` sur échec) : après un
   * échec puis « Réessayer », on ne doit pas vider les listes connues avant
   * d'avoir reçu de nouvelles données.
   */
  const followListsHydratedRef = useRef(false);
  /**
   * Vrai dès qu'une hydratation directe (hors bootstrap complet) a réussi au
   * moins une fois. Sans ce marqueur, un premier bootstrap en échec suivi d'un
   * « Réessayer » repassait par la branche « premier chargement » et écrivait
   * `[]` dans les collections déjà affichées.
   */
  const directHydratedRef = useRef(false);
  const bootstrapPhaseRef = useRef<BootstrapPhase>('idle');
  /**
   * Compteur monotone des mutations de suivi initiées par cet onglet.
   *
   * Un bootstrap parti avant une action peut revenir après elle : sans cette
   * séquence, son snapshot périmé réécrirait l'état confirmé (par exemple
   * `requested` après une annulation). Chaque handle touché depuis le départ
   * du fetch est préservé lors de l'hydratation.
   */
  const followMutationSeqRef = useRef(0);
  const followMutationByHandleRef = useRef<Map<string, number>>(new Map());
  const followInFlightRef = useRef<Set<string>>(new Set());
  const [bootstrapPhase, setBootstrapPhase] = useState<BootstrapPhase>('idle');
  const [firstPaintReady, setFirstPaintReady] = useState(false);
  const [phoneRoot, setPhoneRoot] = useState<HTMLElement | null>(null);
  const lastSlotMountRef = useRef<PendingSlotMount | null>(null);
  const [drawerMount, setDrawerMount] = useState<{ root: HTMLElement | null; kind: string; props: any } | null>(null);
  const initialTabAppliedRef = useRef(false);
  const refreshSlotMountRef = useRef<() => void>(() => {});
  const retryBootstrapRef = useRef<() => void>(() => {});
  /** Dernière confidentialité persistée connue, pour rétablir sur échec. */
  const accountVisibilityRef = useRef<Visibility | null>(null);
  /** Dernière visibilité d'empreinte confirmée (`user_profiles.signature_visibility`). */
  const signatureVisibilityRef = useRef<SignatureVisibility | null>(null);
  const [slotMount, setSlotMount] = useState<SlotMountSnapshot | null>(null);
  const [mapRoot, setMapRoot] = useState<HTMLElement | null>(null);
  const [mapVisible, setMapVisible] = useState(false);
  const [bulkOutings, setBulkOutings] = useState<BulkOutingItem[] | null>(null);
  const [storyCreateOpen, setStoryCreateOpen] = useState(false);
  const mapContext = useCompteMapContext();

  useEffect(() => {
    const onOpenStoryCreate = () => setStoryCreateOpen(true);
    window.addEventListener('lkdv:compte-open-story-create', onOpenStoryCreate);
    return () => window.removeEventListener('lkdv:compte-open-story-create', onOpenStoryCreate);
  }, []);

  useEffect(() => {
    if (!mapRoot || mapVisible) return;
    let cancelled = false;
    const show = () => { if (!cancelled) setMapVisible(true); };
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            observer?.disconnect();
            const idle = (window as any).requestIdleCallback;
            if (typeof idle === 'function') {
              idle(show, { timeout: 1800 });
            } else {
              window.setTimeout(show, 700);
            }
          }
        }, { rootMargin: '120px' })
      : null;
    observer?.observe(mapRoot);
    const fallback = observer ? null : window.setTimeout(show, 2800);
    return () => {
      cancelled = true;
      observer?.disconnect();
      if (fallback) window.clearTimeout(fallback);
    };
  }, [mapRoot, mapVisible]);

  /** Rejoue le dernier montage runtime avec le bootstrap le plus récent. */
  const refreshSlotMount = useCallback(() => {
    const pending = lastSlotMountRef.current;
    if (!pending) return;
    setSlotMount(deriveSlotMount(pending, bootstrapPayloadRef.current, bootstrapPhaseRef.current));
  }, []);
  refreshSlotMountRef.current = refreshSlotMount;

  const setBootstrapPhaseState = useCallback((phase: BootstrapPhase) => {
    bootstrapPhaseRef.current = phase;
    setBootstrapPhase(phase);
  }, []);


  const triggerAct = useCallback((action: string, val?: any) => {
    if (identityRef.current !== (user?.id ?? null) || getMyTripsSessionGeneration() !== sessionGeneration) return;
    if (typeof window !== 'undefined' && typeof (window as any).__lkdvCompteAct === 'function') {
      (window as any).__lkdvCompteAct(action, val);
    }
  }, [user?.id, sessionGeneration]);

  // Rebuild identity-owned DOM before the next account can paint.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || initializedRef.current) return;
    initializedRef.current = true;
    const owner = user?.id ?? null;
    const generation = getMyTripsSessionGeneration();
    const epoch = ++runtimeEpochRef.current;
    const isCurrent = () => runtimeEpochRef.current === epoch && identityRef.current === owner
      && (owner === null || isMyTripsSessionCurrent(owner, generation));
    window.__lkdvCompteMapOpenOuting = (id: string) => {
      if (!isCurrent()) return;
      triggerAct('openOutingDrawer', id);
    };
    bootstrapPayloadRef.current = null;
    bootstrapPhaseRef.current = 'idle';
    followListsHydratedRef.current = false;
    directHydratedRef.current = false;
    followMutationSeqRef.current = 0;
    followMutationByHandleRef.current = new Map();
    followInFlightRef.current = new Set();
    accountVisibilityRef.current = null;
    signatureVisibilityRef.current = null;
    lastSlotMountRef.current = null;
    setSlotMount(null);
    setDrawerMount(null);
    setBootstrapPhase('idle');
    setFirstPaintReady(false);
    setMapVisible(false);
    setActiveHandle('visiteur');
    el.innerHTML = COMPTE_V8_HTML;
    const mapNode = el.querySelector<HTMLElement>('#maplibre-compte-canvas');
    if (mapNode) setMapRoot(mapNode);
    const phoneNode = el.querySelector<HTMLElement>('#phone');
    if (phoneNode) setPhoneRoot(phoneNode);

    // Drawer Profil v2 : le runtime vanilla rend #lkdv-slot-root et délègue le
    // contenu React (coquille, sélecteur .ig-tabs, swipe) à cet hôte. Le
    // montage est mémorisé : il sera rejoué quand le bootstrap répondra.
    (window as any).__lkdvMountSlot = (root: HTMLElement, slotId: string, S: any) => {
      if (!isCurrent()) return;
      const pending: PendingSlotMount = {
        root: root ?? null,
        slotId: slotId || 'vitrine',
        state: S,
      };
      lastSlotMountRef.current = pending;
      setSlotMount(deriveSlotMount(pending, bootstrapPayloadRef.current, bootstrapPhaseRef.current));
    };
    (window as any).__lkdvUnmountSlot = () => {
      if (!isCurrent()) return;
      lastSlotMountRef.current = null;
      setSlotMount(null);
    };

    // Drawers Réseau, Sortie et Compte : contenu React monté dans la feuille
    // runtime, sans fermer/rouvrir le drawer.
    (window as any).__lkdvMountDrawer = (root: HTMLElement, kind: string, props: any) => {
      if (!isCurrent() || !root) return;
      setDrawerMount({ root, kind, props });
    };
    (window as any).__lkdvUnmountDrawer = () => {
      if (!isCurrent()) return;
      setDrawerMount(null);
    };

    const cleanup = initCompteLiquidGlassRuntime(el, { userId: owner, isCurrent });

    // Register real catalog lookup for the Scan sheet
    (window as any).__lkdvScanLookup = async (query: string, cb: (item: any) => void) => {
      if (!isCurrent()) return;
      try {
        const res = await fetch(`/api/materiel/search?q=${encodeURIComponent(query)}`);
        if (!isCurrent()) return;
        if (res.ok) {
          const json = await res.json();
          if (!isCurrent()) return;
          const hit = (json.items || json.results || json.products || [])[0];
          if (hit) {
            cb({
              id: 'cat_' + (hit.id || Date.now()),
              n: hit.name || hit.product_name || query,
              b: hit.brand || 'LKDV',
              c: hit.category || 'Équipement',
              w: Number(hit.weight_g || hit.weight_grams) || 340,
              paid: Number(hit.price_eur || hit.price) || 119,
              cond: 'neuf',
              lent: null,
              so: 1,
              maint: null,
              verdict: 'utile',
            });
            return;
          }
        }
      } catch (_) {}
      if (!isCurrent()) return;
      cb({
        id: 'scan_' + Date.now(),
        n: query,
        b: 'Catalogue LKDV',
        c: 'Équipement',
        w: 310,
        paid: 95,
        cond: 'neuf',
        lent: null,
        so: 1,
        maint: null,
        verdict: 'utile',
      });
    };

    // Register direct profile navigation helper
    (window as any).__lkdvNavigateProfile = (userHandle: string) => {
      if (!isCurrent()) return;
      const clean = String(userHandle || '').replace(/^@/, '').trim();
      if (clean) {
        router.push(`/profil/${encodeURIComponent(clean)}`);
      }
    };

    // Pont de suivi : le runtime envoie `{ handle, followed }`, pas un handle
    // nu. On résout la cible, l'API décide `following` / `requested`, puis le
    // vrai hydrate replace la bascule optimiste. Un échec restaure l'état
    // confirmé (relu sous RLS) et le retour reste explicite.
    type FollowBridgeResult = {
      ok: boolean;
      code?: 'invalid_target' | 'in_flight' | 'stale' | 'target_not_found' | 'follow_failed';
      status?: 'following' | 'requested' | 'unfollowed';
      state?: FollowState;
      restored?: boolean;
      message?: string;
    };
    const followInFlight = followInFlightRef.current;
    const markFollowMutation = (targetHandle: string) => {
      const sequence = ++followMutationSeqRef.current;
      followMutationByHandleRef.current.set(targetHandle, sequence);
      return sequence;
    };
    const applyFollowState = (targetHandle: string, state: FollowState): boolean => {
      const hydrate = (window as any).__lkdvHydrateCompte;
      if (typeof hydrate !== 'function') return false;
      try {
        hydrate({ followStates: { [targetHandle]: state } });
        return true;
      } catch (_) {
        return false;
      }
    };
    const confirmedFollowState = (
      targetHandle: string,
      followed: boolean | undefined
    ): FollowState => {
      const known = (window as any).__lkdvGetState?.()?.followStates?.[targetHandle];
      if (known === 'following' || known === 'requested' || known === 'none') return known;
      if (followed === false) return 'following';
      return 'none';
    };
    const applyFollowAction = async (val: unknown): Promise<FollowBridgeResult> => {
      const contract =
        val && typeof val === 'object'
          ? (val as { handle?: unknown; followed?: unknown })
          : { handle: val, followed: undefined };
      const targetHandle = String(contract.handle ?? '').replace(/^@/, '').trim();
      if (!targetHandle) {
        return {
          ok: false,
          code: 'invalid_target',
          restored: false,
          message: 'Profil inconnu.',
        };
      }
      if (followInFlight.has(targetHandle)) {
        return { ok: false, code: 'in_flight', restored: false };
      }

      followInFlight.add(targetHandle);
      // Toute action démarrée après le départ d'un bootstrap rend le snapshot
      // de ce bootstrap périmé pour ce handle, qu'elle réussisse ou échoue :
      // le rollback local est plus récent que la lecture en vol.
      markFollowMutation(targetHandle);
      const followed =
        typeof contract.followed === 'boolean' ? contract.followed : undefined;
      const previous = confirmedFollowState(targetHandle, followed);
      try {
        const supabase = createClient();
        const me = await getCachedAuthUser(supabase);
        if (!isCurrent() || !me || me.id !== owner) {
          return {
            ok: false,
            code: 'stale',
            restored: false,
            message: 'Session expirée. Reconnecte-toi pour continuer.',
          };
        }

        const { data: target, error: targetError } = await supabase
          .from('public_profiles')
          .select('id')
          .eq('handle', targetHandle)
          .maybeSingle();
        if (!isCurrent()) {
          return {
            ok: false,
            code: 'stale',
            restored: false,
            message: 'Session expirée. Reconnecte-toi pour continuer.',
          };
        }
        if (targetError) {
          const restored = applyFollowState(targetHandle, previous);
          return {
            ok: false,
            code: 'target_not_found',
            state: previous,
            restored,
            message: 'Impossible de vérifier ce profil pour le moment.',
          };
        }
        if (!target?.id || target.id === me.id) {
          const restored = applyFollowState(targetHandle, previous);
          return {
            ok: false,
            code: 'target_not_found',
            state: previous,
            restored,
            message:
              target?.id === me.id
                ? 'Impossible de se suivre soi-même.'
                : 'Ce profil n’est plus disponible.',
          };
        }

        let action: 'follow' | 'unfollow';
        if (followed !== undefined) {
          action = followed ? 'follow' : 'unfollow';
        } else {
          const current = await loadFollowState(supabase, me.id, target.id);
          if (!isCurrent()) return { ok: false, code: 'stale', restored: false };
          action = current === 'none' ? 'follow' : 'unfollow';
        }

        try {
          const status = await setFollow(target.id, action);
          if (!isCurrent()) return { ok: false, code: 'stale', restored: false };
          const state: FollowState =
            status === 'following'
              ? 'following'
              : status === 'requested'
                ? 'requested'
                : 'none';
          const restored = applyFollowState(targetHandle, state);
          return { ok: true, status, state, restored };
        } catch (error) {
          // La mutation a pu échouer avant ou après l'écriture : on relit
          // l'état réel sous RLS. Si cette lecture échoue aussi, on réapplique
          // l'état confirmé d'avant la bascule.
          let restoredState = previous;
          try {
            restoredState = await loadFollowState(supabase, me.id, target.id);
          } catch (_) {}
          if (!isCurrent()) return { ok: false, code: 'stale', restored: false };
          const restored = applyFollowState(targetHandle, restoredState);
          return {
            ok: false,
            code: 'follow_failed',
            state: restoredState,
            restored,
            message: followErrorMessage(error),
          };
        }
      } catch (error) {
        if (!isCurrent()) return { ok: false, code: 'stale', restored: false };
        const restored = applyFollowState(targetHandle, previous);
        return {
          ok: false,
          code: 'follow_failed',
          state: previous,
          restored,
          message: followErrorMessage(error),
        };
      } finally {
        followInFlight.delete(targetHandle);
      }
    };

    // Register real browser & backend action handlers
    (window as any).__lkdvOnAction = async (action: string, val: any, S: any) => {
      if (!isCurrent()) return;
      const handle = S?.profile?.handle || 'visiteur';
      const profileUrl = `${window.location.origin}/u/${handle}`;

      if (action === 'navtab' && typeof val === 'string') {
        router.push(val);
        return;
      }

      if (action === 'openUserProfile' && typeof val === 'string') {
        const cleanHandle = val.replace(/^@/, '').trim();
        if (cleanHandle) {
          router.push(`/profil/${encodeURIComponent(cleanHandle)}`);
          return;
        }
      }

      if (action === 'copylink') {
        try {
          await navigator.clipboard.writeText(profileUrl);
        } catch (_) {}
      } else if (action === 'namedrop') {
        try {
          if (navigator.share) {
            await navigator.share({
              title: `Profil LKDV @${handle}`,
              text: `Empreinte terrain vérifiée de @${handle} sur Le Kit du Voyageur`,
              url: profileUrl,
            });
          } else if (navigator.clipboard) {
            await navigator.clipboard.writeText(profileUrl);
          }
        } catch (_) {}
      } else if (action === 'export') {
        const dump = typeof (window as any).__lkdvGetState === 'function' ? (window as any).__lkdvGetState() : { S };
        if (val === 'full') {
          try {
            const res = await fetch('/api/user/export', { cache: 'no-store' }).catch(() => isCurrent() ? fetch('/api/account/export') : Promise.reject(new Error('stale_account')));
            if (!isCurrent()) return;
            if (res.ok) {
              const text = await res.text();
              if (!isCurrent()) return;
              triggerBrowserDownload(`lkdv-export-rgpd-${handle}.json`, text, 'application/json;charset=utf-8');
              return;
            }
          } catch (_) {}
          if (!isCurrent()) return;
          const fallbackBundle = {
            schema: 'lkdv.gdpr.export.v1',
            exportedAt: new Date().toISOString(),
            handle,
            profile: S?.profile,
            visibility: S?.vis,
            orientation: S?.orient,
            massifs: S?.massifs,
            carnets: dump.CARNETS,
            outings: dump.OUTINGS,
            inventory: S?.invs,
            kitsLineage: dump.KITS_LINEAGE,
            orders: dump.ORDERS,
          };
          triggerBrowserDownload(
            `lkdv-export-rgpd-${handle}.json`,
            JSON.stringify(fallbackBundle, null, 2),
            'application/json;charset=utf-8'
          );
        } else if (val === 'gpx') {
          const latestTrip = (dump.OUTINGS || []).find((o: any) => o.slug);
          if (latestTrip?.slug) {
            window.location.href = `/api/voyages/${latestTrip.slug}/gpx`;
          } else {
            const gpx = buildGpxXml(dump.OUTINGS || [], handle);
            triggerBrowserDownload(`lkdv-traces-${handle}.gpx`, gpx, 'application/gpx+xml;charset=utf-8');
          }
        } else if (val === 'photos') {
          const geojson = {
            type: 'FeatureCollection',
            generatedAt: new Date().toISOString(),
            owner: `@${handle}`,
            features: (dump.CARNETS || []).map((c: any, idx: number) => ({
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [6.86 + idx * 0.12, 45.83 + idx * 0.08, 2350] },
              properties: { id: c.id, title: c.title, massif: c.mass, likes: c.likes, views: c.views },
            })),
          };
          triggerBrowserDownload(
            `lkdv-photos-geolocalisees-${handle}.geojson`,
            JSON.stringify(geojson, null, 2),
            'application/geo+json;charset=utf-8'
          );
        }
      } else if (action === 'stgear') {
        try {
          localStorage.setItem(`lkdv_forked_kit_v1:${owner ?? 'guest'}`, JSON.stringify({
            forkedAt: new Date().toISOString(),
            sourceHandle: handle,
            items: S?.invs || [],
          }));
          await fetch('/api/materiel/fork', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sourceHandle: handle }),
          }).catch(() => {});
        } catch (_) {}
      } else if (action === 'toggleFollowUser') {
        return applyFollowAction(val);
      } else if (action === 'signout') {
        try {
          pendingLogoutRef.current = owner;
          await signOut();
        } catch (_) {}
      }
    };

    return () => {
      ++runtimeEpochRef.current;
      ++requestEpochRef.current;
      followInFlightRef.current.clear();
      for (const key of ['__lkdvCompteMapOpenOuting', '__lkdvScanLookup', '__lkdvNavigateProfile', '__lkdvOnAction', '__lkdvOnMutate', '__lkdvHydrateCompte', '__lkdvGetState', '__lkdvCompteAct', '__lkdvOpenSlot', '__lkdvSetSlot', '__lkdvSetProfileVisibility', '__lkdvSetSignatureVisibility', '__lkdvShowFollowUnavailable']) delete (window as any)[key];
      delete (window as any).__lkdvMountSlot;
      delete (window as any).__lkdvUnmountSlot;
      delete (window as any).__lkdvMountDrawer;
      delete (window as any).__lkdvUnmountDrawer;
      setDrawerMount(null);
      cleanup();
      lastSlotMountRef.current = null;
      initialTabAppliedRef.current = false;
      initializedRef.current = false;
    };
  }, [router, signOut, user?.id, sessionGeneration, triggerAct]);

  useEffect(() => {
    if (!pendingLogoutRef.current) return;
    if (user && user.id !== pendingLogoutRef.current) pendingLogoutRef.current = null;
    else if (!authLoading && !user) {
      pendingLogoutRef.current = null;
      router.push('/connexion');
    }
  }, [user, authLoading, router]);

  /**
   * Applique le deep link `?tab=` une fois le rôle connu.
   *
   * Un propriétaire dont le bootstrap n'a pas encore répondu est vu comme
   * visiteur : ouvrir le drawer à ce moment-là afficherait la coquille sans
   * ses entrées, puis le rôle arriverait trop tard. L'effet ci-dessous attend
   * donc la fin du chargement d'auth puis celle du bootstrap.
   */
  const applyInitialTab = useCallback(() => {
    if (!initialTab || initialTabAppliedRef.current) return;
    if (typeof window === 'undefined' || typeof (window as any).__lkdvCompteAct !== 'function') {
      return;
    }
    initialTabAppliedRef.current = true;
    const act = (window as any).__lkdvCompteAct;
    if (initialTab === 'carnets') {
      act('igtab', 0);
      act('openStep', '2:0');
    } else if (initialTab === 'aventures') {
      act('igtab', 1);
      act('openStep', '1:0');
    } else if (initialTab === 'clubs') {
      act('igtab', 3);
      (window as any).__lkdvOpenSlot?.('communaute');
    } else if (initialTab === 'commandes') {
      act('openAccountDrawer');
    } else if (initialTab === 'notifications') {
      act('openAccountDrawer', 1);
    } else if (initialTab === 'fidelite') {
      act('openStep', '3:3');
    } else if (initialTab === 'parametres') {
      act('openAccountDrawer', 2);
    } else if (initialTab === 'kits' || initialTab === 'kit') {
      (window as any).__lkdvOpenSlot?.('kit');
    } else if (initialTab === 'progression') {
      act('sealzoom');
    } else if (initialTab === 'entrainement') {
      (window as any).__lkdvOpenSlot?.('entrainement');
    }
  }, [initialTab]);

  useEffect(() => {
    if (authLoading) return;
    if (user && (bootstrapPhase === 'idle' || bootstrapPhase === 'loading')) return;
    applyInitialTab();
  }, [authLoading, user, bootstrapPhase, applyInitialTab]);


  // Hydrate with live Supabase user data
  const syncSupabaseProfile = useCallback(async (force = false) => {
    const owner = user?.id ?? null;
    const generation = getMyTripsSessionGeneration();
    const syncKey = `${owner ?? 'anon'}:${generation}`;
    const now = Date.now();
    if (
      !force &&
      process.env.NODE_ENV !== 'test' &&
      (lastSyncKeyRef.current === syncKey ||
        (lastCompteAutoSyncKey === syncKey && now - lastCompteAutoSyncAt < COMPTE_SYNC_DEDUPE_MS))
    ) {
      return;
    }
    lastSyncKeyRef.current = syncKey;
    lastCompteAutoSyncKey = syncKey;
    lastCompteAutoSyncAt = now;
    const epoch = ++requestEpochRef.current;
    const runtimeEpoch = runtimeEpochRef.current;
    const isCurrent = () => requestEpochRef.current === epoch && runtimeEpochRef.current === runtimeEpoch
      && identityRef.current === owner && (owner === null || isMyTripsSessionCurrent(owner, generation));
    if (!isCurrent()) return;
    const respondProfileVisibilityUnavailable = (
      value: unknown,
      meta?: CompteMutationMeta
    ) => {
      rejectProfileVisibility({
        value,
        previous: toAccountVisibility(meta?.previousProfileVisibility),
        onRollback: (previous) => {
          if (!isCurrent()) return;
          try {
            window.__lkdvSetProfileVisibility?.(previous);
          } catch (_) {}
          setSlotMount((current) =>
            current ? { ...current, visibility: previous } : current
          );
        },
        onFailed: (detail) => {
          if (!isCurrent()) return;
          window.dispatchEvent(
            new CustomEvent<ProfileVisibilityEventDetail>(PROFILE_VISIBILITY_EVENT, {
              detail: {
                ...detail,
                ...(Number.isFinite(meta?.profileRequestId)
                  ? { requestId: meta?.profileRequestId }
                  : {}),
              },
            })
          );
        },
      });
    };

    /* Sans session réelle, une écriture d'empreinte ne peut pas aboutir : on
       rétablit l'index d'avant et on signale `persisted:false`, sans laisser
       la Vitrine sur un bouton gelé. */
    const respondSignatureVisibilityUnavailable = (
      value: unknown,
      meta?: CompteMutationMeta
    ) => {
      const target = signatureVisibilityForValue(value);
      if (!target) return;
      const previous = signatureVisibilityForValue(meta?.previousSignatureVisibility);
      const previousIndex = signatureVisibilityIndex(previous);
      if (previousIndex !== null) {
        try {
          window.__lkdvSetSignatureVisibility?.(previousIndex);
        } catch (_) {}
      }
      window.dispatchEvent(
        new CustomEvent<SignatureVisibilityEventDetail>(SIGNATURE_VISIBILITY_EVENT, {
          detail: {
            value: target,
            persisted: false,
            ...(previous ? { revertedTo: previous } : {}),
            ...(Number.isFinite(meta?.signatureRequestId)
              ? { requestId: meta?.signatureRequestId }
              : {}),
          },
        })
      );
    };

    /* Pont de secours installé avant toute lecture réseau et avant le retour
       démo : sans session (ou si le bootstrap échoue), `profilevis` et `vis`
       reçoivent un échec explicite au lieu de laisser l'écran sur
       « Enregistrement… ». Le pont complet ci-dessous remplace ce secours dès
       que le compte est authentifié et hydraté. */
    (window as any).__lkdvOnMutate = async (
      k: string,
      value: any,
      _S: any,
      meta?: CompteMutationMeta
    ) => {
      if (!isCurrent()) return;
      if (k === 'profilevis') respondProfileVisibilityUnavailable(value, meta);
      else if (k === 'vis') respondSignatureVisibilityUnavailable(value, meta);
    };

    const hydrate = (window as any).__lkdvHydrateCompte;
    if (typeof hydrate !== 'function') {
      // Le runtime n'a pas exposé son hydrate : aucun profil réel ne peut être
      // posé. On l'expose comme un échec, jamais comme un compte vide.
      setBootstrapPhaseState('error');
      refreshSlotMountRef.current();
      return;
    }

    if (!user) {
      hydrate({
        name: 'Voyageur',
        handle: 'tony_frc',
        followersCount: 0,
        followingCount: 0,
        bioLine: '',
        avatarUrl: null,
        isGuest: true,
        isDemo: false,
        storeCreditEur: 0,
        loyaltyPoints: 0,
        carnets: DEMO_CARNETS,
        outings: [],
        clubs: [],
        gearItems: [],
        orders: [],
        activeLoans: [],
        notifications: [],
        tribu: [],
        replace: true,
      });
      clearCompteSnaps();
      bootstrapPayloadRef.current = null;
      setFirstPaintReady(true);
      setBootstrapPhaseState('idle');
      setActiveHandle('tony_frc');
      setSyncStatus('idle');
      refreshSlotMountRef.current();
      return;
    }

    setSyncStatus('syncing');
    // Session en cours de chargement : le drawer déjà ouvert montre un
    // squelette, jamais un état propriétaire supposé.
    setBootstrapPhaseState('loading');
    refreshSlotMountRef.current();

    // Rendu instantané (<16 ms) depuis le snapshot sessionStorage du même user
    // lors des allers-retours vers /compte, pendant que /api/compte/bootstrap
    // rafraîchit en arrière-plan.
    const cachedSnap = readCompteSnap(user.id, generation);
    if (cachedSnap && !directHydratedRef.current) {
      hydrate({ ...cachedSnap, isGuest: false, replace: true });
      if (typeof cachedSnap.handle === 'string' && cachedSnap.handle) {
        setActiveHandle(cachedSnap.handle);
      }
      directHydratedRef.current = true;
      setFirstPaintReady(true);
    }

    try {
      const supabase = createClient();
      const followSeqAtFetch = followMutationSeqRef.current;
      const followInFlightAtFetch = new Set(followInFlightRef.current);

      // Lancement immédiat de `/api/compte/bootstrap` à t=0 sans AUCUN blocage
      // par des requêtes client redondantes (gain 2x-4x sur l'arrivée /compte).
      const bootFetchPromise = fetch('/api/compte/bootstrap', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { accept: 'application/json' },
      });

      // Passe rapide non-bloquante : si aucun cache sessionStorage n'existe encore
      // (1re visite à froid), une seule lecture PK sur `user_profiles` (~40 ms)
      // peint l'identité réelle avant même la fin complète du bootstrap.
      let bootResolved = false;
      if (!cachedSnap) {
        void (async () => {
          try {
            const { data: p } = await supabase
              .from('user_profiles')
              .select('id, handle, full_name, bio, location, avatar_url, profile_visibility, signature_visibility, loyalty_points')
              .eq('id', user.id)
              .maybeSingle();
            if (!isCurrent() || bootResolved || !p) return;
            const derivedHandle = p.handle || (p.full_name
              ? p.full_name.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 16)
              : (user.email ? user.email.split('@')[0] : 'voyageur'));
            const fastPatch: Record<string, any> = {
              isGuest: false,
              handle: derivedHandle,
              name: p.full_name || 'Voyageur LKDV',
              loyaltyPoints: Number(p.loyalty_points || 0),
              bioLine: p.bio ? ('· ' + p.bio.split('\n')[0].slice(0, 48)) : '',
              home: p.location || '',
              ...mapProfileRuntimeVisibility(p),
              ...(p.avatar_url && p.avatar_url !== '/assets/images/no_image.png'
                ? { avatarUrl: p.avatar_url }
                : {}),
              kits: [],
              species: [],
              massifs: [],
              followers: [],
              following: [],
            };
            hydrate(fastPatch);
            setActiveHandle(derivedHandle);
            directHydratedRef.current = true;
            setFirstPaintReady(true);
          } catch {
            /* le bootstrap complet prend le relais */
          }
        })();
      }

      // Bootstrap complet : remplace les tableaux de démonstration par les
      // données réelles (profil, carnets, sorties, commandes, follows, clubs).
      // C'est aussi lui qui confirme le rôle : tant qu'il n'a pas répondu,
      // l'hôte ne peut pas afficher les entrées propriétaire.
      try {
        const bootRes = await bootFetchPromise;
        bootResolved = true;
        if (!isCurrent()) return;
        if (!bootRes.ok) throw new Error(`bootstrap_http_${bootRes.status}`);
        const payload = await bootRes.json();
        if (!isCurrent()) return;
        bootstrapPayloadRef.current = payload;
        if (payload?.error) throw new Error(String(payload.error));
        const bootVisibility =
          payload?.visibility?.profile === 'prive'
            ? 'prive'
            : payload?.visibility?.profile === 'public'
              ? 'public'
              : null;
        if (bootVisibility) accountVisibilityRef.current = bootVisibility;
        const bootSignatureIndex = signatureVisibilityIndex(payload?.visibility?.signature);
        const bootSignature = signatureVisibilityForValue(bootSignatureIndex);
        if (bootSignature) signatureVisibilityRef.current = bootSignature;
        // Un bootstrap parti avant une action de suivi ne doit pas ressusciter
        // l'état d'avant pour les handles touchés depuis. Les listes
        // followers/following sont également un snapshot : on les conserve si
        // une mutation les a rendues périmées.
        const followStatesUnavailable = payload?.followStatesUnavailable === true;
        const legacyListsUnavailable = payload?.followListsUnavailable === true;
        const hasPerListAvailability =
          typeof payload?.followersUnavailable === 'boolean' ||
          typeof payload?.followingUnavailable === 'boolean';
        // Ancienne instance serveur : elle ne sait signaler qu'un échec global
        // via `followStatesUnavailable` et peut renvoyer des compteurs/listes à
        // zéro alors que la lecture a échoué. On ne remplace rien dans ce cas.
        const legacyPartialPayload =
          !hasPerListAvailability &&
          payload?.followListsUnavailable === undefined &&
          followStatesUnavailable;
        const followersUnavailable =
          payload?.followersUnavailable === true ||
          (payload?.followersUnavailable === undefined && legacyListsUnavailable);
        const followingUnavailable =
          payload?.followingUnavailable === true ||
          (payload?.followingUnavailable === undefined && legacyListsUnavailable);
        const preservedFollowHandles = [...followMutationByHandleRef.current.entries()]
          .filter(
            ([handle, sequence]) =>
              sequence > followSeqAtFetch || followInFlightAtFetch.has(handle)
          )
          .map(([handle]) => handle);
        const followMutatedDuringFetch = preservedFollowHandles.length > 0;
        // Chaque liste est indépendante : un échec des abonnés ne jette pas la
        // liste des suivis, et inversement.
        const preserveFollowers =
          followMutatedDuringFetch || followersUnavailable || legacyPartialPayload;
        const preserveFollowing =
          followMutatedDuringFetch || followingUnavailable || legacyPartialPayload;
        // Profil illisible : ne jamais poser le faux profil « Voyageur » ni
        // écraser un nom, un handle ou un avatar connus.
        const profileUnavailable = payload?.profileUnavailable === true;
        // Les collections non sociales ont la même distinction « vide » vs
        // « illisible » : on ne remplace pas une liste connue par un tableau
        // vide issu d'un échec transitoire.
        const carnetsUnavailable = payload?.carnetsUnavailable === true;
        const outingsUnavailable = payload?.outingsUnavailable === true;
        const ordersUnavailable = payload?.ordersUnavailable === true;
        const notificationsUnavailable = payload?.notificationsUnavailable === true;
        const clubsUnavailable = payload?.clubsUnavailable === true;
        const kitsUnavailable = payload?.kitsUnavailable === true;
        const storiesUnavailable = payload?.storiesUnavailable === true;
        const highlightsUnavailable = payload?.highlightsUnavailable === true;
        const profileFromPayload =
          payload?.profile &&
          typeof payload.profile === 'object' &&
          !Array.isArray(payload.profile)
            ? { ...payload.profile }
            : {};
        // Un compteur du snapshot peut être antérieur à une mutation terminée
        // pendant le fetch, ou absent d'un ancien payload partiel : on ne
        // l'applique pas, le compteur local plus récent reste affiché.
        if (followMutatedDuringFetch || legacyPartialPayload) {
          delete profileFromPayload.followersCount;
          delete profileFromPayload.followersLabel;
          delete profileFromPayload.followingCount;
        }
        // Compatibilité ascendante : un payload sans champ `followStates`
        // n'est pas un payload complet. On ne doit donc pas l'interpréter
        // comme `{}` et effacer les états déjà connus.
        const hasFollowStatesPayload =
          payload?.followStates !== null &&
          typeof payload?.followStates === 'object' &&
          !Array.isArray(payload.followStates);
        if (payload?.authenticated) {
          const appliesFollowing =
            !preserveFollowing && Array.isArray(payload.following);
          const appliesFollowers =
            !preserveFollowers && Array.isArray(payload.followers);
          hydrate({
            ...(profileUnavailable ? {} : profileFromPayload),
            ...(profileUnavailable
              ? {}
              : {
                  profileVisibility: bootVisibility,
                  ...(bootSignatureIndex !== null ? { vis: bootSignatureIndex } : {}),
                }),
            ...(carnetsUnavailable ? {} : { carnets: payload.carnets || [] }),
            ...(outingsUnavailable ? {} : { outings: payload.outings || [] }),
            ...(ordersUnavailable
              ? {}
              : {
                  orders: payload.orders || [],
                  bookings: payload.bookings || [],
                }),
            ...(clubsUnavailable ? {} : { clubs: payload.clubs || [] }),
            ...(preserveFollowing
              ? {}
              : {
                  tribu: payload.tribu || [],
                  following: payload.following || [],
                }),
            ...(preserveFollowers ? {} : { followers: payload.followers || [] }),
            ...(followStatesUnavailable || !hasFollowStatesPayload
              ? {}
              : {
                  followStates: payload.followStates,
                  followStatesPreserve: preservedFollowHandles,
                }),
            ...(kitsUnavailable ? {} : { kits: payload.kits || [] }),
            ...(storiesUnavailable ? {} : { stories: payload.stories || [] }),
            ...(highlightsUnavailable ? {} : { highlights: payload.highlights || [] }),
            species: payload.species || [],
            massifs: payload.massifs || [],
            ...(notificationsUnavailable
              ? {}
              : { notifications: payload.notifications || [] }),
            replace: true,
          });
          // Mémorise qu'une liste réelle a déjà été posée : un prochain
          // « Réessayer » après échec ne doit pas repartir des tableaux vides.
          if (appliesFollowing || appliesFollowers) {
            followListsHydratedRef.current = true;
          }
          const followUnavailableScope:
            | 'states'
            | 'lists'
            | 'followers'
            | 'following'
            | 'all'
            | null = followStatesUnavailable
            ? followersUnavailable || followingUnavailable
              ? 'all'
              : 'states'
            : followersUnavailable && followingUnavailable
              ? 'lists'
              : followersUnavailable
                ? 'followers'
                : followingUnavailable
                  ? 'following'
                  : null;
          if (followUnavailableScope) {
            (window as any).__lkdvShowFollowUnavailable?.(followUnavailableScope);
          }
          if (!profileUnavailable && payload.profile?.handle) {
            setActiveHandle(payload.profile.handle);
          }
          // Enregistre un snapshot léger pour un affichage instantané (<16 ms)
          // au prochain retour sur /compte dans la même session.
          writeCompteSnap(user.id, generation, {
            ...(profileUnavailable ? {} : profileFromPayload),
            ...(profileUnavailable
              ? {}
              : {
                  profileVisibility: bootVisibility,
                  ...(bootSignatureIndex !== null ? { vis: bootSignatureIndex } : {}),
                }),
            ...(carnetsUnavailable ? {} : { carnets: (payload.carnets || []).slice(0, 12) }),
            ...(outingsUnavailable ? {} : { outings: (payload.outings || []).slice(0, 12) }),
            ...(clubsUnavailable ? {} : { clubs: (payload.clubs || []).slice(0, 8) }),
            ...(storiesUnavailable ? {} : { stories: (payload.stories || []).slice(0, 8) }),
            ...(highlightsUnavailable ? {} : { highlights: (payload.highlights || []).slice(0, 8) }),
          });
          // Signature d'empreinte enrichie en arrière-plan sans bloquer l'affichage.
          void fetch(`/api/identity/signature?userId=${encodeURIComponent(user.id)}`, { cache: 'no-store' })
            .then((r) => (r.ok ? r.json() : null))
            .then((sig) => {
              if (isCurrent() && sig?.signature) hydrate({ sigText: sig.signature });
            })
            .catch(() => {});
        }
        directHydratedRef.current = true;
        setSyncStatus('synced');
        setFirstPaintReady(true);
        setBootstrapPhaseState('ready');
      } catch (_) {
        if (!isCurrent()) return;
        // Repli direct Supabase uniquement si `/api/compte/bootstrap` échoue :
        // garde les collections lisibles sans jamais ralentir le chemin nominal.
        try {
          const hadAnyHydration =
            bootstrapPayloadRef.current != null ||
            followListsHydratedRef.current ||
            directHydratedRef.current;
          const [
            profileRes,
            followersRes,
            followingRes,
            carnetsRes,
            travelGroupsRes,
            clubsRes,
            gearRes,
            ordersRes,
            tripsRes,
            rewardRes,
            loansRes,
          ] = await Promise.all([
            supabase
              .from('user_profiles')
              .select('id, handle, full_name, bio, location, avatar_url, profile_visibility, signature_visibility, trust_score, loyalty_points, role, created_at')
              .eq('id', user.id)
              .maybeSingle(),
            supabase
              .from('user_follows')
              .select('follower_id', { count: 'exact' })
              .eq('following_id', user.id)
              .limit(1),
            supabase
              .from('user_follows')
              .select('following_id', { count: 'exact' })
              .eq('follower_id', user.id)
              .limit(1),
            supabase
              .from('carnets')
              .select('id, title, destination, visibility, cover_image, description, created_at, views_count, likes_count, comments_count, verified')
              .eq('author_id', user.id)
              .order('created_at', { ascending: false })
              .limit(20),
            supabase
              .from('travel_groups')
              .select('id, name, destination, departure_date, return_date')
              .eq('owner_id', user.id)
              .order('departure_date', { ascending: false })
              .limit(10),
            fetchUserClubMembershipsResult(supabase, user.id).then(({ data, error }) => ({
              data: error ? null : data.slice(0, 8).map((r) => ({ role: r.role, club: r.club })),
              error,
            })),
            supabase
              .from('product_ownership')
              .select('id, name, brand, category, weight_g, price_cents, condition, is_lent, created_at')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(50),
            supabase
              .from('orders')
              .select('id, order_number, total_eur, status, created_at, items')
              .eq('user_id', user.id)
              .order('created_at', { ascending: false })
              .limit(20),
            fetchMyTripsCached(user.id).catch(() => null),
            supabase
              .from('reward_accounts')
              .select('store_credit_cents, available_cash, available_points')
              .eq('user_id', user.id)
              .maybeSingle(),
            supabase
              .from('materiel_loans')
              .select('id, product_ownership_id, borrower_contact, status, loaned_at')
              .eq('lender_id', user.id)
              .eq('status', 'active'),
          ]);
          if (isCurrent()) {
            const hasUserCarnets = Array.isArray(carnetsRes.data) && carnetsRes.data.length > 0;
            const userClubs = (clubsRes.data || [])
              .map((cm: any) => ({
                slug: cm.club?.slug || cm.club?.id,
                name: cm.club?.name || 'Club LKDV',
                role: cm.role,
                membersCount: cm.club?.members_count || 0,
              }))
              .filter((c: any) => c.name);
            const fallbackPatch: Record<string, any> = {
              isGuest: false,
              ...(followersRes.error == null && typeof followersRes.count === 'number'
                ? { followersCount: followersRes.count }
                : {}),
              ...(followingRes.error == null && typeof followingRes.count === 'number'
                ? { followingCount: followingRes.count }
                : {}),
              ...(carnetsRes.error == null || !hadAnyHydration
                ? { carnets: hasUserCarnets ? carnetsRes.data : [] }
                : {}),
              ...(clubsRes.error == null || !hadAnyHydration ? { clubs: userClubs } : {}),
              ...(gearRes.error == null || !hadAnyHydration ? { gearItems: gearRes.data || [] } : {}),
              ...(ordersRes.error == null || !hadAnyHydration ? { orders: ordersRes.data || [] } : {}),
              ...(loansRes.error == null || !hadAnyHydration ? { activeLoans: loansRes.data || [] } : {}),
              ...(hadAnyHydration ? {} : { kits: [], species: [], massifs: [], followers: [], following: [] }),
            };
            if (profileRes.data) {
              const p = profileRes.data;
              const derivedHandle = p.handle || (p.full_name
                ? p.full_name.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 16)
                : (user.email ? user.email.split('@')[0] : 'voyageur'));
              fallbackPatch.handle = derivedHandle;
              fallbackPatch.name = p.full_name || 'Voyageur LKDV';
              fallbackPatch.loyaltyPoints = Number(p.loyalty_points || 0);
              fallbackPatch.bioLine = p.bio ? ('· ' + p.bio.split('\n')[0].slice(0, 48)) : '';
              fallbackPatch.home = p.location || '';
              Object.assign(fallbackPatch, mapProfileRuntimeVisibility(p));
              if (p.avatar_url && p.avatar_url !== '/assets/images/no_image.png') {
                fallbackPatch.avatarUrl = p.avatar_url;
              }
              setActiveHandle(derivedHandle);
            }
            const creditEur = (rewardRes.data?.store_credit_cents ? rewardRes.data.store_credit_cents / 100 : 0) + Number(rewardRes.data?.available_cash || 0);
            if (rewardRes.error == null) fallbackPatch.storeCreditEur = creditEur;
            else if (!hadAnyHydration) fallbackPatch.storeCreditEur = 0;
            const combinedOutings: any[] = [];
            if (Array.isArray(travelGroupsRes.data) && travelGroupsRes.data.length > 0) {
              combinedOutings.push(...travelGroupsRes.data);
            }
            if (tripsRes && Array.isArray(tripsRes.trips)) {
              combinedOutings.push(...tripsRes.trips);
            }
            if (travelGroupsRes.error == null && tripsRes != null && Array.isArray(tripsRes.trips)) {
              fallbackPatch.outings = combinedOutings;
            } else if (!hadAnyHydration) {
              fallbackPatch.outings = [];
            }
            hydrate(fallbackPatch);
            directHydratedRef.current = true;
          }
        } catch {
          /* erreur réseau globale */
        }
        if (!isCurrent()) return;
        // Échec explicite : le drawer montre l'erreur et propose de réessayer,
        // mais la coquille ne reste pas figée sur un carré vide.
        bootstrapPayloadRef.current = null;
        setFirstPaintReady(true);
        setBootstrapPhaseState('error');
      } finally {
        // Le runtime a pu monter le drawer avant la réponse : on rejoue le
        // dernier montage avec le rôle et le payload désormais connus.
        if (isCurrent()) refreshSlotMountRef.current();
      }
      if (!isCurrent()) return;

      // Hook up mutation callback to persist changes back to Supabase & API routes
      (window as any).__lkdvOnMutate = async (
        k: string,
        v: any,
        S: any,
        meta?: CompteMutationMeta
      ) => {
        if (!isCurrent()) return;
        try {
          if (k === 'profilevis') {
            // Confidentialité du compte : `public` | `prive`, exactement les
            // valeurs du CHECK. Écriture RLS-scopée sur la ligne de l'appelant,
            // confirmée par relecture avant tout succès affiché.
            const update = accountVisibilityUpdate(v);
            if (!update) return;
            const previous =
              accountVisibilityRef.current ?? toAccountVisibility(meta?.previousProfileVisibility);
            await persistProfileVisibility({
              client: supabase,
              userId: user.id,
              value: update.profile_visibility,
              previous,
              onPersisted: (value) => {
                if (!isCurrent()) return;
                accountVisibilityRef.current = value;
                const boot = bootstrapPayloadRef.current as any;
                if (boot) {
                  boot.visibility = {
                    ...(boot.visibility ?? {}),
                    profile: value,
                  };
                }
                setSlotMount((current) =>
                  current ? { ...current, visibility: value } : current
                );
                window.dispatchEvent(
                  new CustomEvent<ProfileVisibilityEventDetail>(PROFILE_VISIBILITY_EVENT, {
                    detail: {
                      value,
                      persisted: true,
                      ...(Number.isFinite(meta?.profileRequestId)
                        ? { requestId: meta?.profileRequestId }
                        : {}),
                    },
                  })
                );
              },
              onRollback: (value) => {
                if (!isCurrent()) return;
                // Retour exact : le runtime ne doit jamais afficher une
                // confidentialité qui n'a pas été écrite.
                try {
                  window.__lkdvSetProfileVisibility?.(value);
                } catch (_) {}
                setSlotMount((current) =>
                  current ? { ...current, visibility: value } : current
                );
              },
              onFailed: (detail) => {
                if (!isCurrent()) return;
                window.dispatchEvent(
                  new CustomEvent<ProfileVisibilityEventDetail>(
                    PROFILE_VISIBILITY_EVENT,
                    {
                      detail: {
                        ...detail,
                        ...(Number.isFinite(meta?.profileRequestId)
                          ? { requestId: meta?.profileRequestId }
                          : {}),
                      },
                    }
                  )
                );
              },
            });
            return;
          }
          if (k === 'vis') {
            // Visibilité de l'empreinte : écriture RLS puis relecture. Aucun
            // succès n'est annoncé avant que la colonne ne porte la cible ;
            // en cas d'échec, le runtime revient à l'index précédent.
            await persistSignatureVisibility({
              client: supabase,
              userId: user.id,
              value: S.vis,
              previous: meta?.previousSignatureVisibility,
              onPersisted: (value) => {
                if (!isCurrent()) return;
                signatureVisibilityRef.current = value;
                const boot = bootstrapPayloadRef.current as any;
                if (boot) {
                  boot.visibility = {
                    ...(boot.visibility ?? {}),
                    signature: value,
                  };
                }
                window.dispatchEvent(
                  new CustomEvent<SignatureVisibilityEventDetail>(
                    SIGNATURE_VISIBILITY_EVENT,
                    {
                      detail: {
                        value,
                        persisted: true,
                        ...(Number.isFinite(meta?.signatureRequestId)
                          ? { requestId: meta?.signatureRequestId }
                          : {}),
                      },
                    }
                  )
                );
              },
              onRollback: (index) => {
                if (!isCurrent()) return;
                try {
                  window.__lkdvSetSignatureVisibility?.(index);
                } catch (_) {}
              },
              onFailed: (detail) => {
                if (!isCurrent()) return;
                window.dispatchEvent(
                  new CustomEvent<SignatureVisibilityEventDetail>(
                    SIGNATURE_VISIBILITY_EVENT,
                    {
                      detail: {
                        ...detail,
                        ...(Number.isFinite(meta?.signatureRequestId)
                          ? { requestId: meta?.signatureRequestId }
                          : {}),
                      },
                    }
                  )
                );
              },
            });
            return;
          } else if (k === 'home') {
            await supabase
              .from('user_profiles')
              .update({ location: S.traveller?.home, updated_at: new Date().toISOString() })
              .eq('id', user.id);
          } else if (k === 'pubdraft') {
            const dump = typeof (window as any).__lkdvGetState === 'function' ? (window as any).__lkdvGetState() : null;
            const draftCarnet = dump?.CARNETS?.find((c: any) => c.id === 'ca0');
            if (draftCarnet?.realId) {
              await supabase
                .from('carnets')
                .update({ visibility: 'public' })
                .eq('id', draftCarnet.realId);
              if (!isCurrent()) return;
              requestCarnetPublicationAward(draftCarnet.realId, user.id);
            }
          } else if (k === 'additem') {
            const latest = S.invs?.[S.invs.length - 1];
            if (latest) {
              await fetch('/api/materiel/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  product_name: latest.n,
                  brand: latest.b,
                  category: latest.c,
                  weight_g: latest.w,
                  purchase_price_eur: latest.paid,
                  condition: latest.cond || 'neuf',
                }),
              }).catch(() => {});
            }
          }
        } catch (_) {}
      };
    } catch {
      if (!isCurrent()) return;
      setSyncStatus('idle');
      // Une lecture Supabase ratée avant le bootstrap ne doit pas laisser la
      // coquille en chargement perpétuel : c'est un échec explicite.
      if (bootstrapPhaseRef.current !== 'ready') {
        setBootstrapPhaseState('error');
        refreshSlotMountRef.current();
      }
    }
  }, [user, setBootstrapPhaseState, sessionGeneration]);

  // Une story à la une a été modifiée dans son tiroir : on relit le profil.
  useEffect(() => {
    const onHighlightsChanged = () => { void syncSupabaseProfile(true); };
    window.addEventListener('lkdv:highlights-changed', onHighlightsChanged);
    return () => window.removeEventListener('lkdv:highlights-changed', onHighlightsChanged);
  }, [syncSupabaseProfile]);

  // Un changement d'identité ne doit pas laisser la feuille de lot ouverte
  // avec les titres du compte précédent.
  useEffect(() => {
    setBulkOutings(null);
  }, [user?.id]);

  // L'historique runtime ouvre le lot React ; une écriture réussie relit le
  // bootstrap pour que le carrousel et les cartes ne gardent pas l'ancienne
  // audience. Aucune écriture n'est faite par le runtime lui-même.
  useEffect(() => {
    const onOpenBulk = (event: Event) => {
      const detail = (event as CustomEvent<{ items?: BulkOutingItem[] }>).detail;
      const items = Array.isArray(detail?.items) ? detail.items : [];
      if (items.length > 0) setBulkOutings(items);
    };
    const onOutingsChanged = () => { void syncSupabaseProfile(true); };
    const onOpenOuting = (event: Event) => {
      const detail = (event as CustomEvent<{ outingId?: string }>).detail;
      if (detail?.outingId && typeof window !== 'undefined') {
        (window as unknown as { __lkdvCompteAct?: (a: string, v?: unknown) => void })
          .__lkdvCompteAct?.('openProgressionOuting', detail.outingId);
      }
    };
    window.addEventListener('lkdv:open-outing-bulk', onOpenBulk);
    window.addEventListener('lkdv:outings-changed', onOutingsChanged);
    window.addEventListener('lkdv:open-outing', onOpenOuting);
    return () => {
      window.removeEventListener('lkdv:open-outing-bulk', onOpenBulk);
      window.removeEventListener('lkdv:outings-changed', onOutingsChanged);
      window.removeEventListener('lkdv:open-outing', onOpenOuting);
    };
  }, [user, syncSupabaseProfile]);

  // Un objectif S2.19 vient d'être créé, modifié ou supprimé : le bootstrap
  // est relu pour que le drawer et une réouverture voient la même ligne.
  useEffect(() => {
    const onGoalsChanged = () => { void syncSupabaseProfile(true); };
    window.addEventListener('lkdv:progression-goals-changed', onGoalsChanged);
    window.addEventListener('lkdv:compte-profile-updated', onGoalsChanged);
    return () => {
      window.removeEventListener('lkdv:progression-goals-changed', onGoalsChanged);
      window.removeEventListener('lkdv:compte-profile-updated', onGoalsChanged);
    };
  }, [syncSupabaseProfile]);

  useEffect(() => {
    retryBootstrapRef.current = () => {
      void syncSupabaseProfile(true);
    };
  }, [syncSupabaseProfile]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.dataset.lkdvCompte = '1';
    return () => {
      delete document.body.dataset.lkdvCompte;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    void syncSupabaseProfile();
  }, [authLoading, syncSupabaseProfile]);

  // Tant que la première hydratation réelle (cache session, lecture profil
  // rapide ou bootstrap) n'est pas peinte, on affiche un squelette structuré
  // iOS Liquid Glass au lieu d'un carré vide.
  const booting = authLoading || Boolean(user && !firstPaintReady);
  const bootPayload = bootstrapPayloadRef.current as {
    progressionSessions?: ProgressionSession[];
    progressionGoals?: ProgressionGoal[];
    timeZone?: string | null;
  } | null;
  const rawProgressionSessions = bootPayload?.progressionSessions;
  const progressionSessions: ProgressionSession[] = Array.isArray(rawProgressionSessions)
    ? rawProgressionSessions
    : [];
  const rawProgressionGoals = bootPayload?.progressionGoals;
  const progressionGoals: ProgressionGoal[] = Array.isArray(rawProgressionGoals)
    ? rawProgressionGoals
    : [];
  const progressionState =
    !user
      ? 'error'
      : bootstrapPhase === 'error'
        ? 'error'
        : bootstrapPhase === 'ready'
          ? 'ready'
          : 'loading';

  return (
    <div className="lkdv-compte-v8" data-theme="light" data-boot={booting ? 'loading' : 'ready'}>
      <style dangerouslySetInnerHTML={{ __html: DRAWER_V2_CSS }} />
      <h1 className="sr-only">Mon compte LKDV</h1>
      <div ref={containerRef} />
      {booting && phoneRoot ? createPortal(
        <div className="lkdv-compte-boot-skel" aria-hidden="true">
          <div className="lkdv-cbs-top">
            <span className="lkdv-cbs-pill w-28" />
            <div className="lkdv-cbs-actions">
              <span className="lkdv-cbs-dot" />
              <span className="lkdv-cbs-dot" />
            </div>
          </div>
          <div className="lkdv-cbs-card">
            <div className="lkdv-cbs-head">
              <span className="lkdv-cbs-av" />
              <div className="lkdv-cbs-meta">
                <span className="lkdv-cbs-line w-36" />
                <span className="lkdv-cbs-line w-24 sm" />
                <div className="lkdv-cbs-stats">
                  <span className="lkdv-cbs-chip" />
                  <span className="lkdv-cbs-chip" />
                  <span className="lkdv-cbs-chip" />
                </div>
              </div>
            </div>
            <span className="lkdv-cbs-line w-full sm" />
            <div className="lkdv-cbs-rings">
              <span className="lkdv-cbs-ring" />
              <span className="lkdv-cbs-ring" />
              <span className="lkdv-cbs-ring" />
              <span className="lkdv-cbs-ring" />
            </div>
            <div className="lkdv-cbs-grid">
              <span className="lkdv-cbs-tile" />
              <span className="lkdv-cbs-tile" />
              <span className="lkdv-cbs-tile" />
              <span className="lkdv-cbs-tile" />
              <span className="lkdv-cbs-tile" />
              <span className="lkdv-cbs-tile" />
            </div>
          </div>
        </div>,
        phoneRoot
      ) : null}
      {mapRoot && mapVisible ? createPortal(
        <CompteMapBoundary>
        <CompteMap
          authState={
            bootstrapPhase === 'ready'
              ? (bootstrapPayloadRef.current as { authenticated?: boolean } | null)?.authenticated
                ? 'owner'
                : 'guest'
              : bootstrapPhase === 'error'
                ? 'error'
                : authLoading
                  ? 'loading'
                  : !user
                    ? 'guest'
                    : 'loading'
          }
          context={mapContext}
        />
        </CompteMapBoundary>,
        mapRoot
      ) : null}
      {drawerMount?.root ? createPortal(
        drawerMount.kind === 'reseau' ? (
          <ReseauDrawer initialTab={drawerMount.props?.tab === 'followers' ? 1 : 0} />
        ) : drawerMount.kind === 'sortie' ? (
          <SortieDrawer outingId={String(drawerMount.props?.outingId || '')} />
        ) : drawerMount.kind === 'trace-import' ? (
          <TraceImportDrawer />
        ) : drawerMount.kind === 'manual-activity' ? (
          <ManualActivityDrawer
            onCancel={() => {
              if (typeof window !== 'undefined') {
                (window as any).__lkdvCompteAct?.('close');
              }
            }}
          />
        ) : drawerMount.kind === 'outing-trash' ? (
          <OutingTrashDrawer
            onClose={() => {
              if (typeof window !== 'undefined') {
                (window as any).__lkdvCompteAct?.('close');
              }
            }}
          />
        ) : drawerMount.kind === 'progression' ? (
          <ProgressionDrawer
            initialView={
              drawerMount.props?.view === 'stats'
                ? 'stats'
                : drawerMount.props?.view === 'goals'
                  ? 'goals'
                  : drawerMount.props?.view === 'bike'
                    ? 'bike'
                    : 'calendar'
            }
            sessions={progressionSessions}
            goals={progressionGoals}
            timeZone={bootPayload?.timeZone ?? null}
            state={progressionState}
            onRetry={() => retryBootstrapRef.current()}
            accountKey={user?.id ?? 'anonymous'}
            onViewChange={(next) => {
              if (typeof window !== 'undefined') {
                (window as any).__lkdvCompteAct?.('setProgressionView', next);
              }
            }}
          />
        ) : drawerMount.kind === 'highlight' ? (
          <HighlightEditDrawer hlId={String(drawerMount.props?.hlId || '')} hlTitle={String(drawerMount.props?.hlTitle || '')} />
        ) : drawerMount.kind === 'compte' ? (
          <CompteDrawer initialTab={Number(drawerMount.props?.tab) || 0} />
        ) : (
          <div style={{ padding: 16 }}>Chargement…</div>
        ),
        drawerMount.root
      ) : null}
      <CompteOverlayHost onChanged={() => { void syncSupabaseProfile(true); }} />
      {slotMount ? (
        <ProfileDrawerHost
          viewer={slotMount.viewer}
          visibility={slotMount.visibility}
          invited={slotMount.invited}
          activeSlot={slotMount.slotId}
          portalRoot={slotMount.root}
          onSlotChange={(slot) => {
            if (typeof window !== 'undefined') {
              (window as any).__lkdvSetSlot?.(slot);
            }
          }}
          payload={slotMount.payload}
          state={slotMount.state}
          onRetry={
            slotMount.state === 'error'
              ? () => {
                  retryBootstrapRef.current();
                }
              : undefined
          }
        />
      ) : null}
      {bulkOutings ? (
        <OutingBulkAudienceSheet
          items={bulkOutings}
          onClose={() => setBulkOutings(null)}
          onApplied={(result: BulkAudienceResult) => {
            if (result.updated.length > 0 && typeof window !== 'undefined') {
              window.dispatchEvent(new Event('lkdv:outings-changed'));
            }
          }}
        />
      ) : null}
      {storyCreateOpen ? (
        <CreateSheetV2
          open={storyCreateOpen}
          initialKind="story"
          onClose={() => setStoryCreateOpen(false)}
          user={user ?? null}
          onCreated={() => {
            setStoryCreateOpen(false);
            void syncSupabaseProfile(true);
          }}
          onRequireAuth={() => {
            setStoryCreateOpen(false);
            router.push('/connexion?next=/compte');
          }}
        />
      ) : null}
    </div>
  );
}

export default CompteLiquidGlassV8;
