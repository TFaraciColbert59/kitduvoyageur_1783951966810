'use client';

/* eslint-disable @next/next/no-img-element -- vignettes produits locales /assets/images/*.jpg */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Map as MapLibreMap } from 'maplibre-gl';
const CompasBrainPanel = dynamic(
  () => import('./CompasBrainPanel').then((m) => m.CompasBrainPanel),
  { ssr: false },
);
import { mergeStageLiveOffers } from '../engine/realPlanAssembler';
import { buildHybridRouteGeometry } from '../engine/hybridRouteGeometry';
import {
  applyBookingAlternativeSelection,
  filterWorkspaceBookings,
} from '../engine/workspaceStateHelpers';
import type { StoryUser } from '@/components/communaute/StoriesViewer';
import { useAuth } from '@/contexts/AuthContext';

const DiscoveryActivityDrawer = dynamic(
  () =>
    import('@/features/discovery-activities/components/DiscoveryActivityDrawer').then(
      (m) => m.DiscoveryActivityDrawer
    ),
  { ssr: false }
);
const PostSheet = dynamic(
  () => import('@/components/compte/overlay/PostSheet').then((m) => m.PostSheet),
  { ssr: false },
);
import type { FeedPost } from '@/features/community/feed/useCommunityFeed';
import {
  KitCard,
  KIT_CARD_CSS,
  type KitEntry,
  type KitProductView,
} from '@/components/compte/drawer/cards/KitCard';
import type { PickerProduct } from '@/features/community/v2/create/kit/KitProductSheetV2';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  BedDouble,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudDrizzle,
  CloudRain,
  CloudSun,
  Compass,
  CreditCard,
  FileCheck,
  Flame,
  Home,
  ListChecks,
  Maximize2,
  MessageCircle,
  Mic,
  Minimize2,
  Minus,
  Mountain,
  Pencil,
  Plane,
  Plug,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tent,
  Ticket,
  Trash2,
  Users,
  Utensils,
  Wallet,
  WifiOff,
  Wind,
  X,
} from 'lucide-react';
import {
  CarnetHorizontalTimeline,
  type HorizontalTimelineDayGroup,
  type HorizontalTimelineEvent,
  type HorizontalTimelineKind,
} from '@/components/carnet/v2/CarnetHorizontalTimeline';
import { DRAWER_V2_CSS, SlotShell, type SlotLens } from '@/components/compte/drawer/SlotShell';
import { CapsuleTabs } from '@/components/ui/CapsuleTabs';
import { resolveGearProductImage } from '@/lib/materiel/gearProductImage';
import { WearBar } from '@/features/community/create/kit/WearBar';
import '@/styles/carnet-v2.css';
import '@/styles/lkdv-drawer-v2.css';
import '@/styles/explorer-glass.css';
import type {
  CompasRouteSegment,
  CompasV6BookingOffer,
  CompasV6BudgetLine,
  CompasV6Day,
  CompasV6Plan,
  FusionGearResolutionStatus,
  FusionKitItem,
} from '../types';
import { CompasBookingTicket } from './CompasBookingTicket';
import type { CompasInAppCheckoutSession } from './CompasInAppCheckoutSheet';
const CompasInAppCheckoutSheet = dynamic(
  () => import('./CompasInAppCheckoutSheet').then((m) => m.CompasInAppCheckoutSheet),
  { ssr: false },
);

import { CompasMapView } from './CompasMapView';
import {
  PlannerGroupTab,
  defaultPermissionsForRole,
  MEMBER_COLORS,
  type PlannerClubContext,
  type PlannerClubPermissions,
  type PlannerFollowerCandidate,
  type PlannerGroupMember,
} from '@/features/explorer-v2/redesign/planner/PlannerGroupTab';
import { rebalancePlanForGroup, type GroupWeakestLevel } from '../engine/groupEngine';

const KitProductSheetV2 = dynamic(
  () => import('@/features/community/v2/create/kit/KitProductSheetV2').then((m) => m.KitProductSheetV2),
  { ssr: false }
);
const StoriesViewer = dynamic(
  () => import('@/components/communaute/StoriesViewer'),
  { ssr: false }
);

const compasRouteLegCache = new Map<string, Array<[number, number]>>();
const compasRouteLegInFlight = new Map<string, Promise<Array<[number, number]> | null>>();
const CommunityFeedPost = dynamic(
  () => import('@/features/community/feed/CommunityFeedPost'),
  { ssr: false }
);
const FreedomCommentsDrawer = dynamic(
  () => import('@/features/community/reels/FreedomCommentsDrawer').then((m) => m.FreedomCommentsDrawer),
  { ssr: false }
);

type TabId = 'synthese' | 'jours' | 'groupe' | 'sac' | 'budget' | 'logistique' | 'securite';
type SheetDetent = 'closed' | 'peek' | 'half' | 'full';
type ResaLens = 'all' | 'hotel' | 'flight' | 'activity';

interface StatusToast {
  message: string;
  tone: 'good' | 'warn' | 'info';
  actionHref?: string;
  actionLabel?: string;
}

const TAB_ITEMS = [
  { id: 'synthese', label: 'Synthèse', icon: <Compass size={19} /> },
  { id: 'jours', label: 'Jours', icon: <CalendarDays size={19} /> },
  { id: 'groupe', label: 'Groupe', icon: <Users size={19} /> },
  { id: 'sac', label: 'Sac', icon: <Backpack size={19} /> },
  { id: 'budget', label: 'Budget', icon: <Wallet size={19} /> },
  { id: 'logistique', label: 'Résas', icon: <Ticket size={19} /> },
  { id: 'securite', label: 'Sécurité', icon: <ShieldCheck size={19} /> },
] as const;

const GROUPE_LENSES: SlotLens[] = [
  { id: 'members', label: 'Membres', icon: <Users size={15} /> },
  { id: 'club', label: 'Club', icon: <ShieldCheck size={15} /> },
];

const SAC_LENSES: SlotLens[] = [
  { id: 'all', label: 'Tout', icon: <Backpack size={15} /> },
  { id: 'alerts', label: 'Alertes', icon: <AlertTriangle size={15} /> },
  { id: 'todo', label: 'À faire', icon: <ListChecks size={15} /> },
];

const BUDGET_LENSES: SlotLens[] = [
  { id: 'lines', label: 'Postes', icon: <Wallet size={15} /> },
  { id: 'timeline', label: 'Timeline', icon: <Clock size={15} /> },
];

const RESA_LENSES: SlotLens[] = [
  { id: 'all', label: 'Tous', icon: <Ticket size={15} /> },
  { id: 'hotel', label: 'Hôtels', icon: <BedDouble size={15} /> },
  { id: 'flight', label: 'Transports', icon: <Plane size={15} /> },
  { id: 'activity', label: 'Activités', icon: <Compass size={15} /> },
];

function resolveDestinationCover(plan: CompasV6Plan): string {
  const hay = `${plan.destination} ${plan.title} ${plan.activity} ${plan.nights}`.toLowerCase();
  if (plan.activity === 'ski' || hay.includes('raquette') || hay.includes('neige')) {
    return '/assets/images/club-ski.jpg';
  }
  if (
    /(espagne|andalousie|portugal|lisbonne|italie|gr[èe]ce|cyclades|croatie|sardaigne|bali|costa rica|vietnam|maroc|jordanie|[ée]gypte|r[ée]union|prague|amsterdam|tokyo|japon|citytrip|cultural|beach|roadtrip)/.test(
      hay
    )
  ) {
    if (/(mer|plage|cyclades|gr[èe]ce|croatie|sardaigne|bali|beach|lac|bled|bretagne|corse|r[ée]union)/.test(hay)) {
      return '/assets/images/lake-1.jpg';
    }
    return '/assets/images/hero-editorial.jpg';
  }
  if (plan.nights === 'bivouac' || hay.includes('bivouac') || hay.includes('camp')) {
    return '/assets/images/adventure-bivouac.jpg';
  }
  if (plan.nights === 'refuge' || hay.includes('refuge') || hay.includes('gr20')) {
    return '/assets/images/journal-refuge.jpg';
  }
  if (hay.includes('lac') || hay.includes('kayak') || hay.includes('mer') || hay.includes('corse') || hay.includes('bretagne')) {
    return '/assets/images/lake-1.jpg';
  }
  if (hay.includes('alpin') || hay.includes('chamonix') || hay.includes('mont') || hay.includes('vercors') || hay.includes('pyr')) {
    return '/assets/images/club-alpin.jpg';
  }
  return '/assets/images/adventure-hiking.jpg';
}

function wearPercentForStatus(status: FusionGearResolutionStatus): number {
  switch (status) {
    case 'owned_ok':
      return 15;
    case 'owned_maintenance':
      return 55;
    case 'owned_worn':
      return 85;
    case 'owned_expired':
      return 100;
    case 'owned_lent_out':
      return 40;
    case 'missing':
    default:
      return 0;
  }
}

function triggerHaptic(ms = 10) {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(ms);
    } catch {
      // Haptics non disponibles
    }
  }
}

function buildMiniElevationPath(distanceKm: number | null, elevationGainM: number | null, seed: number): string {
  const dist = Math.max(2, Math.min(40, distanceKm ?? 10));
  const elev = Math.max(0, Math.min(2000, elevationGainM ?? 250));
  const peak = Math.max(4, Math.min(20, Math.round((elev / 1600) * 18) + 4));
  const midX = 18 + ((seed * 7) % 16);
  const peakY = 24 - peak;
  const shoulderY = Math.min(22, peakY + Math.round(peak * 0.38));
  const endY = dist > 15 ? Math.min(22, peakY + Math.round(peak * 0.55)) : Math.min(22, peakY + Math.round(peak * 0.25));
  return `M 2 22 C 10 21, ${midX - 6} ${shoulderY}, ${midX} ${peakY} C ${midX + 8} ${peakY}, 42 ${shoulderY}, 54 ${endY}`;
}

function WeatherCodeIcon({ code, size = 14 }: { code: number; size?: number }) {
  if (code >= 61) return <CloudRain size={size} aria-hidden="true" />;
  if (code >= 51) return <CloudDrizzle size={size} aria-hidden="true" />;
  if (code <= 1) return <Sun size={size} aria-hidden="true" />;
  return <CloudSun size={size} aria-hidden="true" />;
}

const BUDGET_CATEGORY_META: Record<
  CompasV6BudgetLine['category'],
  { label: string; color: string }
> = {
  transport: { label: 'Transport', color: 'var(--cp6-brand)' },
  hebergement: { label: 'Nuits', color: 'var(--cp6-action)' },
  repas: { label: 'Repas', color: 'var(--cp6-sage)' },
  activites: { label: 'Activités', color: 'var(--cp6-info)' },
  materiel: { label: 'Matériel', color: 'var(--cp6-warn)' },
  divers: { label: 'Divers', color: 'var(--cp6-ink2)' },
};

function BudgetCategoryIcon({ category }: { category: CompasV6BudgetLine['category'] }) {
  switch (category) {
    case 'transport':
      return <Plane size={12} aria-hidden="true" />;
    case 'hebergement':
      return <BedDouble size={12} aria-hidden="true" />;
    case 'repas':
      return <Utensils size={12} aria-hidden="true" />;
    case 'activites':
      return <Compass size={12} aria-hidden="true" />;
    case 'materiel':
      return <Backpack size={12} aria-hidden="true" />;
    default:
      return <Wallet size={12} aria-hidden="true" />;
  }
}

function recalcPlanTotals(next: CompasV6Plan): CompasV6Plan {
  const totalBudgetEur = next.budgetLines.reduce((s, b) => s + Math.max(0, Math.round(b.amountEur)), 0);
  const party = Math.max(1, next.partySize);
  const budgetPerPersonEur = Math.round(totalBudgetEur / party);
  const budgetLines = next.budgetLines.map((b) => ({
    ...b,
    perPersonEur: Math.round(b.amountEur / party),
  }));
  return {
    ...next,
    durationDays: Math.max(1, next.days.length),
    title: `${next.destination} · ${Math.max(1, next.days.length)}j`,
    budgetLines,
    totalBudgetEur,
    budgetPerPersonEur,
  };
}

export function CompasLivingWorkspace({
  plan,
  saveState = 'idle',
  canUndo = false,
  onUndo,
  onOpenTrips,
  onPlanChange,
  onRefinePrompt,
  onOpenSettings,
  onNewTrip,
  showAllPois = false,
  externalMap,
  onExitCompas,
}: {
  plan: CompasV6Plan;
  saveState?: 'idle' | 'saving' | 'saved' | 'offline';
  canUndo?: boolean;
  onUndo?: () => void;
  onOpenTrips?: () => void;
  onPlanChange: (next: CompasV6Plan) => void;
  onRefinePrompt: (prompt: string) => void;
  onOpenSettings: () => void;
  onNewTrip: () => void;
  /** Mode filtre œil : false = POIs essentiels sur le tracé uniquement, true = tous les POIs. */
  showAllPois?: boolean;
  /** Carte MapLibre partagée d'Explorer v2 (mode HUD fusionné). */
  externalMap?: MapLibreMap | null;
  /** Quitter le mode Compas pour revenir à Explorer v2. */
  onExitCompas?: () => void;
}) {
  const uiStorageKey = `lkdv.compas.v6.ui.${plan.tripId || plan.title || 'default'}`;
  const [savedUi] = useState<{
    tab?: TabId;
    expandedDay?: number | null;
    sheetHeightPct?: number;
    checkedSafety?: Record<string, boolean>;
    bookedRefs?: Record<string, string>;
    groupMembers?: PlannerGroupMember[];
    selectedClub?: PlannerClubContext | null;
    clubPermissions?: PlannerClubPermissions;
  }>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(uiStorageKey);
      return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  });

  const [tab, setTab] = useState<TabId>(savedUi.tab ?? 'synthese');
  const [groupeLens, setGroupeLens] = useState<'members' | 'club'>('members');
  const [sacLens, setSacLens] = useState<'all' | 'alerts' | 'todo'>('all');
  const [budgetLens, setBudgetLens] = useState<'lines' | 'timeline'>('lines');
  const [budgetViewMode, setBudgetViewMode] = useState<'per_person' | 'group'>('per_person');
  const [resaLens, setResaLens] = useState<ResaLens>('all');
  const [expandedDay, setExpandedDay] = useState<number | null>(savedUi.expandedDay ?? null);
  const [focusedDecisionId, setFocusedDecisionId] = useState<string | null>(null);
  const [openSafetySection, setOpenSafetySection] = useState<'weather' | 'papers' | 'safety' | null>(null);
  const [editingKitId, setEditingKitId] = useState<string | null>(null);
  const [selectedKitProduct, setSelectedKitProduct] = useState<{
    products: KitProductView[];
    index: number;
    kitTitle: string;
    totalWeightG: number;
  } | null>(null);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [newKitName, setNewKitName] = useState('');
  const [newExpenseLabel, setNewExpenseLabel] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newExpenseCategory, setNewExpenseCategory] =
    useState<CompasV6BudgetLine['category']>('divers');
  const [newExpenseAssignee, setNewExpenseAssignee] = useState<string>('Partagé');
  const [newSafetyNote, setNewSafetyNote] = useState('');
  const [groupMembers, setGroupMembers] = useState<PlannerGroupMember[]>(savedUi.groupMembers ?? []);
  const [selectedClub, setSelectedClub] = useState<PlannerClubContext | null>(savedUi.selectedClub ?? null);
  const [clubPermissions, setClubPermissions] = useState<PlannerClubPermissions>(
    savedUi.clubPermissions ?? defaultPermissionsForRole(null)
  );
  const [checkedSafety, setCheckedSafety] = useState<Record<string, boolean>>(savedUi.checkedSafety ?? {});
  const [sheetHeightPct, setSheetHeightPct] = useState<number>(savedUi.sheetHeightPct ?? 35);
  const [committedSheetPct, setCommittedSheetPct] = useState<number>(savedUi.sheetHeightPct ?? 35);
  const [isDraggingSheet, setIsDraggingSheet] = useState<boolean>(false);
  const sheetDetent: SheetDetent =
    sheetHeightPct <= 0
      ? 'closed'
      : sheetHeightPct < 45
        ? 'peek'
        : sheetHeightPct < 75
          ? 'half'
          : 'full';
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [followUp, setFollowUp] = useState('');
  const [listening, setListening] = useState(false);
  const [offersRefreshing, setOffersRefreshing] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const { user } = useAuth();
  const [activeStoryUser, setActiveStoryUser] = useState<StoryUser | null>(null);
  const [activeDiscoveryActivityId, setActiveDiscoveryActivityId] = useState<string | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [activePostNode, setActivePostNode] = useState<
    NonNullable<CompasV6Plan['brain']>['decisionNodes'][number] | null
  >(null);
  const [selectedTimelineNode, setSelectedTimelineNode] = useState<
    NonNullable<CompasV6Plan['brain']>['decisionNodes'][number] | null
  >(null);
  const handleCheckoutRef = useRef<((booking: CompasV6BookingOffer) => void) | null>(null);

  useEffect(() => {
    setActiveChapterId(null);
  }, [plan.tripId, plan.destination]);

  const chapters = useMemo(() => plan.chapters ?? [], [plan.chapters]);
  const hasMultipleChapters = chapters.length > 1;

  const visibleDays = useMemo(() => {
    if (!activeChapterId || !hasMultipleChapters) return plan.days;
    const matched = plan.days.filter((d) => d.chapterId === activeChapterId);
    return matched.length > 0 ? matched : plan.days;
  }, [plan.days, activeChapterId, hasMultipleChapters]);

  const activeChapterFocus = useMemo<{ coords: [number, number][]; label: string } | null>(() => {
    if (!activeChapterId || !hasMultipleChapters) return null;
    const ch = (plan.chapters ?? []).find((c) => c.id === activeChapterId);
    const pts = visibleDays
      .filter((d) => typeof d.lon === 'number' && typeof d.lat === 'number')
      .map((d) => [d.lon as number, d.lat as number] as [number, number]);
    if (pts.length < 2) return null;
    return { coords: pts, label: ch?.title ?? 'Chapitre actif' };
  }, [activeChapterId, hasMultipleChapters, plan.chapters, visibleDays]);

  const [activeCheckoutSession, setActiveCheckoutSession] = useState<CompasInAppCheckoutSession | null>(null);
  const [bookedRefs, setBookedRefs] = useState<Record<string, string>>(savedUi.bookedRefs ?? {});

  // Sauvegarde automatique de l'état UI (onglet, jour, hauteur tiroir, checklist, réservations)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        uiStorageKey,
        JSON.stringify({
          tab,
          expandedDay,
          sheetHeightPct: committedSheetPct,
          checkedSafety,
          bookedRefs,
          groupMembers,
          selectedClub,
          clubPermissions,
        })
      );
    } catch {
      /* ignore */
    }
  }, [uiStorageKey, tab, expandedDay, committedSheetPct, checkedSafety, bookedRefs, groupMembers, selectedClub, clubPermissions]);
  const [checkoutBusyId, setCheckoutBusyId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<StatusToast | null>(null);

  const grabberDragRef = useRef<{
    pointerId: number;
    startY: number;
    startHeightPx: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    moved: boolean;
    livePct: number;
  } | null>(null);
  const grabberSwipedRef = useRef(false);

  useEffect(() => {
    if (!statusToast || statusToast.actionHref) return;
    const timer = window.setTimeout(() => setStatusToast(null), 4200);
    return () => window.clearTimeout(timer);
  }, [statusToast]);

  // En mode Compas (autonome ou fusionné Explorer), la bottom bar est STRICTEMENT interdite
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const shouldHideNav = Boolean(externalMap) || sheetDetent !== 'closed';
    document.body.classList.toggle('lkdv-dialog-open', shouldHideNav);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
    };
  }, [sheetDetent, externalMap]);

  const totalKm = useMemo(
    () => Math.round(plan.days.reduce((s, d) => s + (d.distanceKm ?? 0), 0)),
    [plan.days]
  );

  const totalTransitKm = useMemo(() => {
    let sum = 0;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    for (let i = 1; i < plan.days.length; i += 1) {
      const a = plan.days[i - 1];
      const b = plan.days[i];
      if (a.lat == null || a.lon == null || b.lat == null || b.lon == null) continue;
      const dLat = toRad(b.lat - a.lat);
      const dLon = toRad(b.lon - a.lon);
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
      const km = 2 * 6371 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
      if (km > 25) sum += km;
    }
    return Math.round(sum);
  }, [plan.days]);

  const totalElevationM = useMemo(
    () => Math.round(plan.days.reduce((s, d) => s + (d.elevationGainM ?? 0), 0)),
    [plan.days]
  );

  // Auto-hydratation du tracé réel par mode pour les voyages déjà enregistrés sans `routeSegments`
  // (évite les anciens arcs synthétiques en ligne droite à travers reliefs/glaciers).
  const [hydratedRoute, setHydratedRoute] = useState<{
    sig: string;
    geojson: { type: 'LineString'; coordinates: [number, number][] };
    segments: CompasRouteSegment[];
  } | null>(null);

  const daysRouteSig = useMemo(
    () =>
      plan.days
        .filter((d) => d.lat != null && d.lon != null)
        .map((d) => `${d.lat?.toFixed(3)},${d.lon?.toFixed(3)},${d.move ?? ''}`)
        .join('|'),
    [plan.days]
  );

  const needsRouteHydration = useMemo(() => {
    const segs = plan.routeSegments;
    if (!Array.isArray(segs) || segs.length === 0) return true;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const segKm = (a: [number, number], b: [number, number]) => {
      const dLat = toRad(b[1] - a[1]);
      const dLon = toRad(b[0] - a[0]);
      const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
      return 2 * 6371 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
    };
    return segs.some((seg) => {
      if (seg.mode === 'flight' || seg.mode === 'ferry') return false;
      const pts = seg.coordinates;
      if (!Array.isArray(pts) || pts.length < 2) return true;
      let totalSegKm = 0;
      for (let i = 1; i < pts.length; i += 1) {
        totalSegKm += segKm(pts[i - 1], pts[i]);
      }
      // Un vrai tracé Valhalla/Geoapify compte typiquement 4 à 40 sommets/km,
      // tandis qu'une courbe Bézier synthétique tombe sous 0.3 sommet/km (< 0.8 = à ré-hydrater).
      return totalSegKm > 15 && pts.length / totalSegKm < 0.8;
    });
  }, [plan.routeSegments]);

  useEffect(() => {
    if (!needsRouteHydration || !daysRouteSig || plan.days.length < 2) return;
    if (hydratedRoute?.sig === daysRouteSig) return;

    const controller = new AbortController();
    const fallbackMode: 'pieton' | 'velo' | 'voiture' =
      plan.activity === 'velo'
        ? 'velo'
        : plan.activity === 'roadtrip' || plan.activity === 'van'
          ? 'voiture'
          : 'pieton';

    void buildHybridRouteGeometry({
      days: plan.days,
      routeMode: fallbackMode,
      maxRoutedLegs: 10,
      routeLegFn: async (pts, mode) => {
        const param = pts.map((p) => `${p.lon.toFixed(5)},${p.lat.toFixed(5)}`).join(';');
        const cacheKey = `${mode}:${param}`;
        const cached = compasRouteLegCache.get(cacheKey);
        if (cached !== undefined) return cached;
        let pending = compasRouteLegInFlight.get(cacheKey);
        if (!pending) {
          pending = fetch(`/api/route?points=${encodeURIComponent(param)}&mode=${mode}&snap=1`)
            .then(async (res) => {
              if (!res.ok) return null;
              const json = (await res.json().catch(() => null)) as {
                legs?: Array<{ geometry?: Array<[number, number]> }>;
              } | null;
              const geom = json?.legs?.[0]?.geometry;
              const coords =
                Array.isArray(geom) && geom.length >= 2
                  ? geom.map((pt) => [pt[0], pt[1]] as [number, number])
                  : null;
              if (coords) compasRouteLegCache.set(cacheKey, coords);
              return coords;
            })
            .catch(() => null)
            .finally(() => {
              compasRouteLegInFlight.delete(cacheKey);
            });
          compasRouteLegInFlight.set(cacheKey, pending);
        }
        return pending;
      },
    }).then((result) => {
      if (controller.signal.aborted || !result) return;
      const nextGeo = { type: 'LineString' as const, coordinates: result.coordinates };
      setHydratedRoute({
        sig: daysRouteSig,
        geojson: nextGeo,
        segments: result.segments,
      });
      // Met en cache local le tracé réel hydraté pour les prochains chargements instantanés
      try {
        const raw = window.localStorage.getItem('lkdv:compas-v6:last-plan:v1');
        if (raw) {
          const parsed = JSON.parse(raw) as CompasV6Plan;
          if (parsed && (parsed.tripId === plan.tripId || parsed.title === plan.title)) {
            window.localStorage.setItem(
              'lkdv:compas-v6:last-plan:v1',
              JSON.stringify({ ...parsed, routeGeojson: nextGeo, routeSegments: result.segments })
            );
          }
        }
      } catch {
        /* ignore quota */
      }
    });

    return () => controller.abort();
  }, [plan.days, plan.activity, needsRouteHydration, daysRouteSig, hydratedRoute?.sig]);

  const effectiveRouteGeojson =
    !needsRouteHydration && plan.routeSegments && plan.routeSegments.length > 0
      ? plan.routeGeojson ?? null
      : hydratedRoute?.sig === daysRouteSig
        ? hydratedRoute.geojson
        : plan.routeGeojson ?? null;

  const effectiveRouteSegments =
    !needsRouteHydration && plan.routeSegments && plan.routeSegments.length > 0
      ? plan.routeSegments
      : hydratedRoute?.sig === daysRouteSig
        ? hydratedRoute.segments
        : null;

  const heroCover = useMemo(() => resolveDestinationCover(plan), [plan]);

  // Frise chronologique horizontale canonique LKDV (`CarnetHorizontalTimeline`, identique /carnets/[id] & /clubs/[id])
  const horizontalTimelineGroups = useMemo<HorizontalTimelineDayGroup[]>(() => {
    const fmtMin = (m: number) => {
      const h = Math.floor(m / 60) % 24;
      const mm = Math.round(m % 60);
      return `${String(h).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
    };
    const weatherMap = new Map<number, { minC: number; maxC: number; code: number }>();
    for (const w of plan.dayWeather ?? []) {
      weatherMap.set(w.day, w);
    }

    return visibleDays.map((d) => {
      const dayState = plan.brain?.dayStates?.find((s) => s.dayIndex === d.day) ?? null;
      const dayWeather = weatherMap.get(d.day);
      const dayDecisions = (plan.brain?.decisionNodes ?? []).filter((n) => n.day === d.day);

      const startLabel = dayState ? fmtMin(dayState.startTimeMin) : '08h30';
      const midLabel = dayState
        ? fmtMin(Math.round((dayState.startTimeMin + dayState.arrivalTimeMin) / 2))
        : '13h00';
      const endLabel = dayState ? fmtMin(dayState.arrivalTimeMin) : '17h30';

      const focusDay = () => {
        setFocusedDecisionId(null);
        setExpandedDay(d.day);
      };

      const openBookingForOffer = (booking: CompasV6BookingOffer) => {
        setExpandedDay(d.day);
        setFocusedDecisionId(null);
        handleCheckoutRef.current?.(booking);
      };

      const openDecisionTarget = (
        dn: NonNullable<CompasV6Plan['brain']>['decisionNodes'][number]
      ) => {
        setExpandedDay(dn.day);
        setFocusedDecisionId(dn.id);
        if (dn.kind === 'social_story' && dn.storyUser && dn.storyUser.slides.length > 0) {
          setActiveStoryUser(dn.storyUser);
          return;
        }
        if (dn.kind === 'social_post' || dn.postId) {
          setActivePostNode(dn);
          return;
        }
        const matchedBooking = plan.bookings.find((b) => b.id === `offer-${dn.id}`);
        if (matchedBooking) {
          handleCheckoutRef.current?.(matchedBooking);
          return;
        }
        setSelectedTimelineNode(dn);
      };

      const events: HorizontalTimelineEvent[] = [
        {
          id: `cp6-h-stage-${d.day}`,
          day: d.day,
          kind: 'perf',
          badge: `Étape J${d.day}`,
          timeLabel: startLabel,
          title: d.title,
          subtitle: [
            d.distanceKm != null ? `${d.distanceKm} km` : null,
            d.elevationGainM != null ? `D+ ${d.elevationGainM} m` : null,
            d.dnaSourceTag ?? (d.notes ? d.notes.slice(0, 48) : null),
          ]
            .filter(Boolean)
            .join(' · '),
          onClick: focusDay,
        },
      ];

      dayDecisions.forEach((dn, idx) => {
        const kind: HorizontalTimelineKind =
          dn.kind === 'plan_b'
            ? 'inc'
            : dn.kind === 'scenic_detour' || dn.kind === 'social_post' || dn.kind === 'social_story'
              ? 'moment'
              : dn.kind === 'club_outing'
                ? 'rencontre'
                : dn.kind === 'grocery_resupply' || dn.kind === 'petit_plaisir'
                  ? 'spend'
                  : dn.kind === 'bivouac_spot'
                    ? 'night'
                    : 'pokedex';
        events.push({
          id: `cp6-h-dec-${d.day}-${dn.id}`,
          day: d.day,
          kind,
          badge: dn.badge,
          timeLabel: dn.timeSlot ?? (idx === 0 ? midLabel : `${14 + idx}h00`),
          title: dn.title,
          subtitle: dn.provenanceBadge ?? dn.impactLabel,
          incidentType: dn.kind === 'plan_b' ? 'meteo' : null,
          onClick: () => openDecisionTarget(dn),
        });
      });

      const dayLodgingBooking = plan.bookings.find(
        (b) => b.id === `stay-day-${d.day}` || (b.vertical === 'lodging' && d.date && b.date === d.date)
      );
      if (d.stayName) {
        events.push({
          id: `cp6-h-night-${d.day}`,
          day: d.day,
          kind: 'night',
          badge: d.stayKind === 'bivouac' ? 'Bivouac' : d.stayKind === 'refuge' ? 'Refuge' : 'Réservation',
          timeLabel: endLabel,
          title: d.stayName,
          subtitle: dayLodgingBooking
            ? `${dayLodgingBooking.amountEur} € · Ouvrir la fiche`
            : d.stayPriceEur
              ? `~${d.stayPriceEur} €/pers`
              : 'Étape du soir',
          onClick: () => {
            if (dayLodgingBooking) {
              openBookingForOffer(dayLodgingBooking);
            } else {
              focusDay();
              setTab('logistique');
            }
          },
        });
      }

      const daySpendEur =
        (d.stayPriceEur ?? 0) * Math.max(1, plan.partySize) +
        Math.round(
          (plan.budgetLines.find((b) => b.id === 'b-food')?.amountEur ?? 0) /
            Math.max(1, plan.days.length)
        );
      if (daySpendEur > 0) {
        events.push({
          id: `cp6-h-spend-${d.day}`,
          day: d.day,
          kind: 'spend',
          badge: 'Budget jour',
          timeLabel: 'Soir',
          title: `Dépenses estimées J${d.day}`,
          subtitle: `~${daySpendEur} € · Voir & imputer`,
          onClick: () => {
            focusDay();
            setTab('budget');
          },
        });
      }

      return {
        day: d.day,
        groupLabel: `Jour ${d.day}`,
        meta: dayWeather
          ? `${Math.round(dayWeather.minC)}°/${Math.round(dayWeather.maxC)}°`
          : d.distanceKm != null
            ? `${d.distanceKm} km`
            : undefined,
        events,
      };
    });
  }, [visibleDays, plan.brain?.dayStates, plan.brain?.decisionNodes, plan.dayWeather, plan.bookings, plan.budgetLines, plan.days.length, plan.partySize]);

  // Bloc Kit canonique LKDV (`KitCard` + sous-volets produits + fiche produit `KitProductSheetV2`)
  const compasKitEntry = useMemo<KitEntry>(() => {
    const products: KitProductView[] = plan.kit.map((item) => {
      const condLabel =
        item.status === 'owned_ok'
          ? 'En stock'
          : item.status === 'owned_worn'
            ? 'Usé'
            : item.status === 'owned_expired'
              ? 'Périmé'
              : item.status === 'owned_maintenance'
                ? 'Entretien'
                : item.status === 'owned_lent_out'
                  ? 'Prêté'
                  : 'À compléter';
      const priceEur = item.shopOffer?.priceEur ?? item.socialOffers[0]?.priceEur ?? null;
      return {
        id: item.id,
        name: item.name,
        category: item.category ?? 'Équipement',
        weightG: item.weightG ?? null,
        quantity: 1,
        condition: condLabel,
        priority: item.priority,
        vital: item.priority === 'essentiel',
        brand: item.ownedItem?.brand ?? null,
        description:
          item.explicitRecommendation ??
          `${condLabel} · ${item.category} pour ${plan.title}.`,
        image: resolveGearProductImage(
          item.name,
          item.category ?? '',
          item.shopOffer?.image ?? undefined
        ),
        priceCents: priceEur != null ? Math.round(priceEur * 100) : null,
        isLent: item.status === 'owned_lent_out',
        status: item.status,
      };
    });
    const totalWeightG = products.reduce((sum, p) => sum + (p.weightG ?? 0), 0);
    return {
      id: `compas-kit-${plan.tripId ?? plan.destination}`,
      name: `Kit ${plan.title}`,
      description: `Sac optimisé Compas (${plan.activity}) · ${products.length} équipements`,
      coverImage: heroCover,
      total_weight_g: totalWeightG,
      items: products.length,
      products,
    };
  }, [plan.kit, plan.tripId, plan.destination, plan.title, plan.activity, heroCover]);

  const kitStats = useMemo(() => {
    const total = plan.kit.length || 1;
    const ready = plan.kit.filter((k) => k.status === 'owned_ok' || k.packed).length;
    const alerts = plan.kit.filter((k) => k.status !== 'owned_ok');
    return { readyPct: Math.round((ready / total) * 100), alerts };
  }, [plan.kit]);

  const shopRailItems = useMemo(
    () => plan.kit.filter((k) => k.status !== 'owned_ok' && Boolean(k.shopOffer)),
    [plan.kit]
  );

  const filteredKit = useMemo(() => {
    if (sacLens === 'alerts') return plan.kit.filter((k) => k.status !== 'owned_ok');
    if (sacLens === 'todo') return plan.kit.filter((k) => !k.packed);
    return plan.kit;
  }, [plan.kit, sacLens]);

  const filteredBookings = useMemo(
    () => filterWorkspaceBookings(plan.bookings, resaLens, activeChapterId),
    [plan.bookings, resaLens, activeChapterId]
  );

  const budgetSegments = useMemo(() => {
    const order: CompasV6BudgetLine['category'][] = [
      'transport',
      'hebergement',
      'repas',
      'activites',
      'materiel',
      'divers',
    ];
    const totals = new Map<CompasV6BudgetLine['category'], number>();
    for (const line of plan.budgetLines) {
      totals.set(line.category, (totals.get(line.category) ?? 0) + Math.max(0, line.amountEur));
    }
    const grandTotal = Math.max(1, Array.from(totals.values()).reduce((a, b) => a + b, 0));
    return order
      .map((category) => {
        const amountEur = totals.get(category) ?? 0;
        return {
          category,
          amountEur,
          pct: Math.round((amountEur / grandTotal) * 100),
          meta: BUDGET_CATEGORY_META[category],
        };
      })
      .filter((s) => s.amountEur > 0);
  }, [plan.budgetLines]);

  const weatherByDay = useMemo(() => {
    const map = new Map<number, NonNullable<CompasV6Plan['dayWeather']>[number]>();
    for (const w of plan.dayWeather ?? []) {
      map.set(w.day, w);
    }
    return map;
  }, [plan.dayWeather]);

  // Répartition chronologique du budget (Avant départ → J1 → … → Jn)
  const budgetTimeline = useMemo(() => {
    const preTrip = plan.budgetLines
      .filter((b) => b.category === 'transport' || b.category === 'materiel' || b.category === 'divers')
      .reduce((s, b) => s + b.amountEur, 0);
    const mealsLine = plan.budgetLines.find((b) => b.category === 'repas');
    const mealsPerDay = mealsLine ? Math.round(mealsLine.amountEur / Math.max(1, plan.days.length)) : 0;

    return [
      {
        id: 'tl-pre',
        badge: 'Prépa',
        title: 'Avant le départ (trajet, matériel, assurance)',
        amountEur: preTrip,
      },
      ...plan.days.map((d) => ({
        id: `tl-d${d.day}`,
        badge: `J${d.day}`,
        title: `${d.title}${d.stayName ? ` · ${d.stayName}` : ''}`,
        amountEur: mealsPerDay + (d.stayPriceEur ?? 0) * Math.max(1, plan.partySize),
      })),
    ];
  }, [plan.budgetLines, plan.days, plan.partySize]);

  /* ---- Gestes & hauteur 100 % modulaire du drawer principal ---- */
  const DETENT_PCT: Record<SheetDetent, number> = {
    closed: 0,
    peek: 35,
    half: 58,
    full: 88,
  };

  const stepDetent = (next: SheetDetent) => {
    const pct = DETENT_PCT[next];
    setSheetHeightPct(pct);
    setCommittedSheetPct(pct);
    triggerHaptic(10);
  };

  const handleGrabberPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    const vh = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 844;
    const startPct = sheetHeightPct > 0 ? sheetHeightPct : 35;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    grabberDragRef.current = {
      pointerId: e.pointerId,
      startY: e.clientY,
      startHeightPx: (startPct / 100) * vh,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      moved: false,
      livePct: startPct,
    };
    grabberSwipedRef.current = false;
    setIsDraggingSheet(true);
  };

  const handleGrabberPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = grabberDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const deltaY = e.clientY - drag.startY;
    if (Math.abs(deltaY) > 4) {
      drag.moved = true;
    }
    if (!drag.moved) return;

    const now = performance.now();
    const dt = Math.max(1, now - drag.lastTime);
    drag.velocityY = (e.clientY - drag.lastY) / dt;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const vh = typeof window !== 'undefined' && window.innerHeight > 0 ? window.innerHeight : 844;
    const nextPx = drag.startHeightPx - deltaY;
    const nextPct = Math.max(0, Math.min(92, (nextPx / vh) * 100));
    drag.livePct = nextPct;
    setSheetHeightPct(nextPct);
  };

  const finishGrabberDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = grabberDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    grabberDragRef.current = null;
    setIsDraggingSheet(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      /* ignore */
    }

    if (!drag.moved) return;
    grabberSwipedRef.current = true;

    const deltaY = e.clientY - drag.startY;
    const flickDown = drag.velocityY > 0.55 && deltaY > 36;
    const flickUp = drag.velocityY < -0.65 && deltaY < -36;

    if (flickDown || drag.livePct < 16) {
      // Fermeture fluide complète
      setSheetHeightPct(0);
      setCommittedSheetPct(0);
      triggerHaptic(12);
      return;
    }

    if (flickUp && drag.livePct > 72) {
      setSheetHeightPct(90);
      setCommittedSheetPct(90);
      triggerHaptic(8);
      return;
    }

    // Hauteur libre 100 % modulaire : reste exactement là où l'utilisateur relâche (16 % .. 92 %)
    const finalPct = Math.round(Math.max(16, Math.min(92, drag.livePct)));
    setSheetHeightPct(finalPct);
    setCommittedSheetPct(finalPct);
    triggerHaptic(6);
  };

  const handleGrabberClick = () => {
    if (grabberSwipedRef.current) {
      grabberSwipedRef.current = false;
      return;
    }
    if (sheetDetent === 'peek') stepDetent('half');
    else if (sheetDetent === 'half') stepDetent('full');
    else if (sheetDetent === 'full') stepDetent('closed');
    else stepDetent('peek');
  };

  const handleShareTrip = async () => {
    triggerHaptic(12);
    const shareTitle = `${plan.title} — Le Kit du Voyageur`;
    const shareText = `${plan.destination} · ${plan.durationDays}j · ${plan.budgetPerPersonEur} €/pers · ${totalKm} km`;
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        setStatusToast({ message: 'Voyage partagé', tone: 'good' });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareTitle} — ${shareText}${shareUrl ? `\n${shareUrl}` : ''}`);
        setStatusToast({ message: 'Lien du voyage copié', tone: 'good' });
        return;
      }
      setStatusToast({ message: 'Partage prêt', tone: 'info' });
    } catch {
      // Annulation utilisateur
    }
  };

  /* ---- Mutations réactives (tout est modifiable et le moteur Compas recalibre tout le voyage) ---- */
  const autoCalibratedGroup = useMemo(() => {
    const physio = plan.brain?.physioState;
    const avgDayKm =
      plan.days.length > 0
        ? plan.days.reduce((s, d) => s + (d.distanceKm ?? 0), 0) / plan.days.length
        : 12;
    const avgDayDplus =
      plan.days.length > 0
        ? plan.days.reduce((s, d) => s + (d.elevationGainM ?? 0), 0) / plan.days.length
        : 450;

    let score = 0;
    if (plan.profileAdaptedAs === 'aventurier' || plan.profileAdaptedAs === 'sportif') score += 2;
    else if (plan.profileAdaptedAs === 'polyvalent') score += 1;

    if (physio) {
      if (physio.enduranceIndex >= 0.72) score += 2;
      else if (physio.enduranceIndex >= 0.45) score += 1;
      if (physio.kalmanFlatKmh >= 4.7) score += 1;
      if (physio.rehabPainHigh || physio.fatigueScore > 0.75) score -= 2;
      else if (physio.readinessScore < 0.42) score -= 1;
    }

    if (avgDayKm >= 18 || avgDayDplus >= 950) score += 1;
    if (plan.partySize >= 5) score -= 2;
    else if (plan.partySize >= 3) score -= 1;
    if ((plan.biomechanics?.packWeightKg ?? 0) >= 12) score -= 1;

    const weakestLevel: GroupWeakestLevel =
      score <= 0 ? 'debut' : score >= 3 ? 'aguerri' : 'regulier';
    const label =
      weakestLevel === 'debut'
        ? 'Tranquille'
        : weakestLevel === 'aguerri'
          ? 'Aguerri'
          : 'Régulier';

    const reasons: string[] = [];
    if (physio) {
      reasons.push(`${physio.kalmanFlatKmh.toFixed(1)} km/h Kalman`);
    } else {
      reasons.push(`Profil ${plan.profileAdaptedAs}`);
    }
    if (plan.partySize > 1) reasons.push(`Groupe ${plan.partySize} pers.`);
    if (plan.biomechanics?.packWeightKg) reasons.push(`Sac ${plan.biomechanics.packWeightKg} kg`);

    return {
      weakestLevel,
      label,
      reasonSummary: reasons.join(' · '),
    };
  }, [plan.brain?.physioState, plan.days, plan.profileAdaptedAs, plan.partySize, plan.biomechanics?.packWeightKg]);

  const updatePartySize = (delta: number) => {
    const nextParty = Math.max(1, Math.min(20, plan.partySize + delta));
    if (nextParty === plan.partySize) return;
    triggerHaptic(8);
    onPlanChange(rebalancePlanForGroup(plan, nextParty, autoCalibratedGroup.weakestLevel));
  };

  const updateDay = (dayNumber: number, patch: Partial<CompasV6Day>) => {
    const nextDays = plan.days.map((d) => (d.day === dayNumber ? { ...d, ...patch } : d));
    const lodgingSum = nextDays.reduce(
      (sum, d) => sum + (d.stayName && d.stayPriceEur ? d.stayPriceEur * Math.max(1, plan.partySize) : 0),
      0
    );
    const nextLines = plan.budgetLines.map((b) =>
      b.id === 'b-lodging' ? { ...b, amountEur: Math.round(lodgingSum) } : b
    );
    onPlanChange(recalcPlanTotals({ ...plan, days: nextDays, budgetLines: nextLines }));
  };

  const addDay = () => {
    const last = plan.days[plan.days.length - 1];
    const nextNum = plan.days.length + 1;
    const newDay: CompasV6Day = {
      day: nextNum,
      date: last?.date ?? plan.endDate,
      title: `${plan.destination} — Étape ${nextNum}`,
      from: last?.to ?? plan.destination,
      to: `${plan.destination} — Étape ${nextNum}`,
      lat: last?.lat ?? 45.18,
      lon: last?.lon ?? 5.72,
      distanceKm: 12,
      elevationGainM: 450,
      move: last?.move ?? 'marche',
      stayName: null,
      stayKind: last?.stayKind ?? 'hebergement',
      stayPriceEur: null,
      notes: 'Journée ajoutée manuellement',
    };
    const nextDays = [
      ...plan.days.map((d, i) =>
        i === plan.days.length - 1 && !d.stayName
          ? { ...d, stayName: `Étape ${d.day}`, stayPriceEur: 55 }
          : d
      ),
      newDay,
    ];
    onPlanChange(recalcPlanTotals({ ...plan, days: nextDays }));
    setExpandedDay(nextNum);
  };

  const removeDay = (dayNumber: number) => {
    if (plan.days.length <= 1) return;
    const nextDays = plan.days
      .filter((d) => d.day !== dayNumber)
      .map((d, idx, arr) => ({
        ...d,
        day: idx + 1,
        stayName: idx === arr.length - 1 ? null : d.stayName,
      }));
    onPlanChange(recalcPlanTotals({ ...plan, days: nextDays }));
    setExpandedDay(null);
  };

  const updateKitItem = (id: string, patch: Partial<FusionKitItem>) => {
    const nextKit = plan.kit.map((k) => (k.id === id ? { ...k, ...patch } : k));
    onPlanChange({ ...plan, kit: nextKit });
  };

  const addKitItem = () => {
    const name = newKitName.trim();
    if (name.length < 2) return;
    const added: FusionKitItem = {
      id: `kit-custom-${Date.now()}`,
      name,
      category: 'Perso',
      priority: 'recommande',
      weightG: 250,
      quantity: 1,
      packed: false,
      status: 'owned_ok',
      ownedItemName: name,
      ownedCondition: 'bon',
      alertMessage: null,
      socialOffers: [],
      shopOffer: null,
      explicitRecommendation: null,
    };
    onPlanChange({ ...plan, kit: [added, ...plan.kit] });
    setNewKitName('');
  };

  const removeKitItem = (id: string) => {
    onPlanChange({ ...plan, kit: plan.kit.filter((k) => k.id !== id) });
  };

  const updateBudgetLine = (
    id: string,
    amountEur: number,
    assignedTo?: string | null
  ) => {
    const clean = Math.max(0, Math.round(amountEur));
    const baseTarget = plan.targetBudgetEur ?? plan.totalBudgetEur;
    const nextLines = plan.budgetLines.map((b) =>
      b.id === id
        ? {
            ...b,
            amountEur: clean,
            perPersonEur: Math.round(clean / Math.max(1, plan.partySize)),
            assignedTo: assignedTo !== undefined ? assignedTo : b.assignedTo,
          }
        : b
    );
    const rebalanced = recalcPlanTotals({
      ...plan,
      targetBudgetEur: baseTarget,
      budgetLines: nextLines,
    });
    const over = rebalanced.totalBudgetEur - baseTarget;
    onPlanChange({
      ...rebalanced,
      budgetAlert:
        over > 0
          ? `Dépassement de +${over} € sur le budget prévu (${baseTarget} €) — marge imprévus réduite, ajuste une activité ou les nuitées. Le suivi live pendant le voyage se gère dans le Hub.`
          : null,
    });
  };

  const addBudgetLine = () => {
    const label = newExpenseLabel.trim();
    const amount = Number(newExpenseAmount);
    if (label.length < 2 || !Number.isFinite(amount) || amount <= 0) return;
    const baseTarget = plan.targetBudgetEur ?? plan.totalBudgetEur;
    const isShared = !newExpenseAssignee || newExpenseAssignee === 'Partagé';
    const line: CompasV6BudgetLine = {
      id: `b-custom-${Date.now()}`,
      category: newExpenseCategory,
      label,
      amountEur: Math.round(amount),
      perPersonEur: isShared
        ? Math.round(amount / Math.max(1, plan.partySize))
        : Math.round(amount),
      detail: isShared ? 'Partagé · ajouté manuellement' : `Imputé à ${newExpenseAssignee}`,
      assignedTo: newExpenseAssignee || 'Partagé',
    };
    const rebalanced = recalcPlanTotals({
      ...plan,
      targetBudgetEur: baseTarget,
      budgetLines: [...plan.budgetLines, line],
    });
    const over = rebalanced.totalBudgetEur - baseTarget;
    onPlanChange({
      ...rebalanced,
      budgetAlert:
        over > 0
          ? `Dépassement de +${over} € sur le budget prévu (${baseTarget} €) — marge imprévus réduite, ajuste une activité ou les nuitées. Le suivi live pendant le voyage se gère dans le Hub.`
          : null,
    });
    setNewExpenseLabel('');
    setNewExpenseAmount('');
    setShowAddExpense(false);
  };

  const removeBudgetLine = (id: string) => {
    const baseTarget = plan.targetBudgetEur ?? plan.totalBudgetEur;
    const rebalanced = recalcPlanTotals({
      ...plan,
      targetBudgetEur: baseTarget,
      budgetLines: plan.budgetLines.filter((b) => b.id !== id),
    });
    const over = rebalanced.totalBudgetEur - baseTarget;
    onPlanChange({
      ...rebalanced,
      budgetAlert:
        over > 0
          ? `Dépassement de +${over} € sur le budget prévu (${baseTarget} €) — marge imprévus réduite, ajuste une activité ou les nuitées. Le suivi live pendant le voyage se gère dans le Hub.`
          : null,
    });
  };

  const updateBookingAmount = (id: string, amountEur: number) => {
    const nextBookings = plan.bookings.map((b) =>
      b.id === id ? { ...b, amountEur: Math.max(1, Math.round(amountEur)) } : b
    );
    onPlanChange({ ...plan, bookings: nextBookings });
  };

  const addSafetyReminder = () => {
    const text = newSafetyNote.trim();
    if (text.length < 2) return;
    onPlanChange({ ...plan, safetyNotes: [...plan.safetyNotes, text] });
    setNewSafetyNote('');
  };

  const autoOffersFetchedKeyRef = useRef<string | null>(null);

  const handleRefreshLiveOffers = async () => {
    setOffersRefreshing(true);
    try {
      const stageRequests = plan.days
        .filter((d) => Boolean(d.date && (d.to || d.title)))
        .slice(0, 6)
        .map((d, idx, arr) => ({
          day: d.day,
          destination: (d.to || d.title || plan.destination).slice(0, 100),
          checkIn: d.date as string,
          checkOut: arr[idx + 1]?.date ?? plan.endDate,
        }));

      const res = await fetch('/api/compas/offers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origin: plan.origin,
          destination: plan.destination,
          startDate: plan.startDate,
          endDate: plan.endDate,
          partySize: plan.partySize,
          carFree: plan.carFree,
          stages: stageRequests.length > 0 ? stageRequests : undefined,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        offers?: CompasV6BookingOffer[];
        mode?: string;
      };
      if (res.ok && json.offers && json.offers.length > 0) {
        const merged = mergeStageLiveOffers(plan.bookings, json.offers);
        onPlanChange({ ...plan, bookings: merged });
        setStatusToast({
          message: `${json.offers.length} offre(s) en direct actualisée(s)`,
          tone: 'good',
        });
      } else {
        setStatusToast({
          message: 'Tarifs estimés à jour',
          tone: 'info',
        });
      }
    } catch {
      setStatusToast({
        message: 'Partenaires momentanément indisponibles',
        tone: 'warn',
      });
    } finally {
      setOffersRefreshing(false);
    }
  };

  // Charge automatiquement les vraies offres MoR (Nuitée / RouteStack / Viator) à l'ouverture de l'onglet Résas
  useEffect(() => {
    if (tab !== 'logistique') return;
    const key = `${plan.tripId ?? plan.destination}:${plan.startDate}:${plan.endDate}:${plan.partySize}`;
    if (autoOffersFetchedKeyRef.current === key) return;
    if (plan.bookings.some((b) => Boolean(b.providerReference))) {
      autoOffersFetchedKeyRef.current = key;
      return;
    }
    autoOffersFetchedKeyRef.current = key;
    void handleRefreshLiveOffers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, plan.tripId, plan.destination, plan.startDate, plan.endDate, plan.partySize]);

  const handleVoiceDictate = () => {
    if (typeof window === 'undefined') return;
    const SR =
      (window as unknown as { SpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void }; webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void } }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: new () => { lang: string; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void } }).webkitSpeechRecognition;
    if (!SR) return;
    try {
      const rec = new SR();
      rec.lang = 'fr-FR';
      setListening(true);
      rec.onresult = (e) => {
        const transcript = e.results?.[0]?.[0]?.transcript ?? '';
        if (transcript) setFollowUp((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const handleIntegratedCheckout = async (offer: {
    offerId: string;
    vertical: CompasV6BookingOffer['vertical'];
    provider: string;
    providerReference?: string | null;
    externalUrl?: string | null;
    title: string;
    subtitle?: string | null;
    date?: string | null;
    amountEur: number;
    currency?: string;
    productId?: string | null;
    imageUrl?: string | null;
    stars?: number | null;
    rating?: number | null;
    morLabel?: string | null;
    dayNumber?: number | null;
    provenanceBadge?: string | null;
  }) => {
    // Ouvre immédiatement la Fiche Réservation complète (façon Fiche Sortie Club) pour toutes les réservations
    if (offer.vertical !== 'gear' && !offer.providerReference) {
      setStatusToast(null);
      setActiveCheckoutSession({
        offerId: offer.offerId,
        vertical: offer.vertical,
        title: offer.title,
        subtitle: offer.subtitle ?? null,
        origin: plan.origin,
        destination: plan.destination,
        date: offer.date ?? plan.startDate,
        tripDates: `${plan.startDate} → ${plan.endDate}`,
        durationDays: plan.durationDays,
        dayNumber: offer.dayNumber ?? null,
        partySize: plan.partySize,
        amountEur: offer.amountEur,
        currency: offer.currency ?? 'EUR',
        provider: offer.provider,
        morLabel: offer.morLabel ?? 'Partenaire LKDV',
        checkoutChannel: 'in_app_sheet',
        checkoutUrl: offer.externalUrl ?? null,
        imageUrl: offer.imageUrl ?? null,
        stars: offer.stars ?? null,
        rating: offer.rating ?? null,
        provenanceBadge: offer.provenanceBadge ?? null,
        paymentSdk: null,
      });
      return;
    }
    setCheckoutBusyId(offer.offerId);
    try {
      const res = await fetch('/api/compas/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tripId: plan.tripId,
          offerId: offer.offerId,
          providerReference: offer.providerReference ?? null,
          externalUrl: offer.externalUrl ?? null,
          vertical: offer.vertical,
          provider: offer.provider,
          title: offer.title,
          amountEur: offer.amountEur,
          currency: offer.currency ?? 'EUR',
          productId: offer.productId ?? null,
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        checkoutChannel?: 'nuitee_sdk' | 'in_app_sheet' | 'lkdv_shop';
        checkoutUrl?: string | null;
        paymentSdk?: CompasInAppCheckoutSession['paymentSdk'];
        provider?: string;
        morLabel?: string;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.success) {
        setStatusToast({
          message: json.error ?? 'Checkout indisponible pour le moment',
          tone: 'warn',
        });
      } else if (
        json.checkoutChannel === 'nuitee_sdk' ||
        json.checkoutChannel === 'in_app_sheet'
      ) {
        setStatusToast(null);
        setActiveCheckoutSession({
          offerId: offer.offerId,
          vertical: offer.vertical,
          title: offer.title,
          subtitle: offer.subtitle ?? null,
          origin: plan.origin,
          destination: plan.destination,
          date: offer.date ?? plan.startDate,
          tripDates: `${plan.startDate} → ${plan.endDate}`,
          durationDays: plan.durationDays,
          dayNumber: offer.dayNumber ?? null,
          partySize: plan.partySize,
          amountEur: offer.amountEur,
          currency: offer.currency ?? 'EUR',
          provider: json.provider ?? offer.provider,
          morLabel: json.morLabel ?? offer.morLabel ?? offer.provider,
          checkoutChannel: json.checkoutChannel,
          checkoutUrl: json.checkoutUrl ?? null,
          imageUrl: offer.imageUrl ?? null,
          stars: offer.stars ?? null,
          rating: offer.rating ?? null,
          provenanceBadge: offer.provenanceBadge ?? null,
          paymentSdk: json.paymentSdk ?? null,
        });
      } else {
        setStatusToast({
          message: json.message ?? 'Ajouté au panier LKDV',
          tone: 'good',
          actionHref: json.checkoutUrl ?? '/checkout',
          actionLabel: 'Payer',
        });
      }
    } catch {
      setStatusToast({
        message: 'Erreur réseau lors de la réservation',
        tone: 'warn',
      });
    } finally {
      setCheckoutBusyId(null);
    }
  };

  handleCheckoutRef.current = (booking: CompasV6BookingOffer) => {
    void handleIntegratedCheckout({
      offerId: booking.id,
      vertical: booking.vertical,
      provider: booking.provider,
      providerReference: booking.providerReference,
      externalUrl: booking.externalUrl,
      title: booking.title,
      subtitle: booking.subtitle,
      date: booking.date,
      amountEur: booking.amountEur,
      currency: booking.currency,
      imageUrl: booking.imageUrl,
      stars: booking.stars,
      rating: booking.rating,
      morLabel: booking.morLabel,
      dayNumber: booking.dayNumber ?? null,
      provenanceBadge: booking.provenanceBadge ?? null,
    });
  };

  const renderGearStatusChip = (item: FusionKitItem) => {
    if (item.status === 'owned_ok') return <span className="cp6-chip" data-tone="good">En stock</span>;
    if (item.status === 'owned_worn') return <span className="cp6-chip" data-tone="bad">Usé</span>;
    if (item.status === 'owned_expired') return <span className="cp6-chip" data-tone="bad">Périmé</span>;
    if (item.status === 'owned_maintenance') return <span className="cp6-chip" data-tone="warn">Entretien</span>;
    if (item.status === 'owned_lent_out') return <span className="cp6-chip" data-tone="warn">Prêté</span>;
    return <span className="cp6-chip" data-tone="warn">À prévoir</span>;
  };

  const ringRadius = 15;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (kitStats.readyPct / 100) * ringCircumference;

  const papersChecked = plan.formalities.filter((_, i) => checkedSafety[`f-${i}`]).length;
  const safetyChecked = plan.safetyNotes.filter((_, i) => checkedSafety[`s-${i}`]).length;

  const joursChapterLenses: SlotLens[] = useMemo(() => {
    if (!hasMultipleChapters) return [{ id: 'main', label: 'Jours' }];
    return [
      { id: 'all', label: 'Tous', icon: <Compass size={14} /> },
      ...chapters.slice(0, 6).map((ch) => ({
        id: ch.id,
        label: `Ch.${ch.index}`,
        icon: <CalendarDays size={14} />,
      })),
    ];
  }, [hasMultipleChapters, chapters]);

  const activeTabLabel = TAB_ITEMS.find((t) => t.id === tab)?.label ?? 'Compas';
  const activeLenses: SlotLens[] =
    tab === 'jours' && hasMultipleChapters
      ? joursChapterLenses
      : tab === 'groupe'
        ? GROUPE_LENSES
        : tab === 'sac'
          ? SAC_LENSES
          : tab === 'budget'
            ? BUDGET_LENSES
            : tab === 'logistique'
              ? RESA_LENSES
              : [{ id: 'main', label: activeTabLabel }];

  const activeLensIndex =
    tab === 'jours' && hasMultipleChapters
      ? Math.max(0, joursChapterLenses.findIndex((l) => l.id === (activeChapterId ?? 'all')))
      : tab === 'groupe'
        ? Math.max(0, GROUPE_LENSES.findIndex((l) => l.id === groupeLens))
        : tab === 'sac'
          ? Math.max(0, SAC_LENSES.findIndex((l) => l.id === sacLens))
          : tab === 'budget'
            ? Math.max(0, BUDGET_LENSES.findIndex((l) => l.id === budgetLens))
            : tab === 'logistique'
              ? Math.max(0, RESA_LENSES.findIndex((l) => l.id === resaLens))
              : 0;

  const handleLensChange = (index: number) => {
    triggerHaptic(8);
    if (tab === 'jours' && hasMultipleChapters) {
      const next = joursChapterLenses[index]?.id;
      if (!next || next === 'all') {
        setActiveChapterId(null);
      } else {
        setActiveChapterId(next);
        const targetCh = chapters.find((c) => c.id === next);
        if (targetCh) setExpandedDay(targetCh.startDay);
      }
    } else if (tab === 'groupe') {
      const next = GROUPE_LENSES[index]?.id;
      if (next === 'members' || next === 'club') setGroupeLens(next);
    } else if (tab === 'sac') {
      const next = SAC_LENSES[index]?.id;
      if (next === 'all' || next === 'alerts' || next === 'todo') setSacLens(next);
    } else if (tab === 'budget') {
      const next = BUDGET_LENSES[index]?.id;
      if (next === 'lines' || next === 'timeline') setBudgetLens(next);
    } else if (tab === 'logistique') {
      const next = RESA_LENSES[index]?.id;
      if (next === 'all' || next === 'hotel' || next === 'flight' || next === 'activity') {
        setResaLens(next);
      }
    }
  };

  const applyDecisionAlternative = (node: NonNullable<CompasV6Plan['brain']>['decisionNodes'][number]) => {
    const nextDays = plan.days.map((d) => {
      if (d.day !== node.day) return d;
      const nextKm = Math.max(1, Math.round(((d.distanceKm ?? 0) + node.alternative.deltaKm) * 10) / 10);
      const nextDplus = Math.max(0, Math.round((d.elevationGainM ?? 0) + node.alternative.deltaDplusM));
      const altTag = `Alternative choisie : ${node.alternative.label}`;
      const nextNote = d.notes ? `${d.notes} · ${altTag}` : altTag;
      return {
        ...d,
        distanceKm: nextKm,
        elevationGainM: nextDplus,
        notes: nextNote,
      };
    });
    const remainingNodes = (plan.brain?.decisionNodes ?? []).filter((n) => n.id !== node.id);
    onPlanChange({
      ...plan,
      days: nextDays,
      brain: plan.brain
        ? {
            ...plan.brain,
            decisionNodes: remainingNodes,
          }
        : plan.brain,
    });
    if (focusedDecisionId === node.id) setFocusedDecisionId(null);
    setStatusToast({
      message: `J${node.day} adapté : ${node.alternative.label}`,
      tone: 'good',
    });
    void fetch('/api/compas/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tripId: plan.tripId ?? undefined,
        eventType: 'step_edited',
        dayNumber: node.day,
        payload: {
          decisionNodeId: node.id,
          kind: node.kind,
          alternativeApplied: node.alternative.label,
          deltaKm: node.alternative.deltaKm,
          deltaDplusM: node.alternative.deltaDplusM,
        },
      }),
    }).catch(() => {});
  };

  return (
    <div
      className="cp6-workspace"
      data-sheet-closed={sheetDetent === 'closed' ? 'true' : 'false'}
      data-embedded={externalMap ? 'true' : 'false'}
      style={
        externalMap
          ? {
              position: 'fixed',
              inset: 0,
              zIndex: 28,
              background: 'transparent',
              pointerEvents: 'none',
            }
          : undefined
      }
    >
      <style dangerouslySetInnerHTML={{ __html: DRAWER_V2_CSS }} />
      {/* Toast Liquid Glass flottant (zéro saut de layout, dismiss au tap) */}
      {statusToast && (
        <div
          className="cp6-toast"
          data-tone={statusToast.tone}
          role="status"
          onClick={() => setStatusToast(null)}
        >
          <span className="cp6-toast-dot" aria-hidden="true">
            {statusToast.tone === 'warn' ? (
              <AlertTriangle size={14} />
            ) : statusToast.tone === 'good' ? (
              <Check size={14} />
            ) : (
              <Sparkles size={14} />
            )}
          </span>
          <span className="cp6-toast-msg">{statusToast.message}</span>
          {statusToast.actionHref && (
            <Link
              href={statusToast.actionHref}
              className="cp6-toast-link"
              onClick={(e) => e.stopPropagation()}
            >
              <CreditCard size={12} aria-hidden="true" />
              {statusToast.actionLabel ?? 'Finaliser'}
            </Link>
          )}
        </div>
      )}

      {/* Zone Carte interactive interconnectée avec les 3 detents */}
      <div
        className="cp6-map-band"
        data-detent={sheetDetent}
        style={externalMap ? { background: 'transparent', pointerEvents: 'none' } : undefined}
      >
        <CompasMapView
          days={plan.days}
          routeGeojson={effectiveRouteGeojson}
          routeSegments={effectiveRouteSegments}
          mapPois={plan.mapPois ?? []}
          decisionNodes={plan.brain?.decisionNodes ?? []}
          expanded={sheetDetent === 'closed'}
          sheetDetent={sheetDetent}
          sheetHeightRatio={committedSheetPct / 100}
          activeTab={tab}
          activeDay={expandedDay}
          activeDecisionId={focusedDecisionId}
          focusChapterCoords={activeChapterFocus?.coords ?? null}
          focusChapterLabel={activeChapterFocus?.label ?? null}
          showAllPois={showAllPois}
          externalMap={externalMap}
          onSelectDay={(dayNum) => {
            setFocusedDecisionId(null);
            setTab('jours');
            setExpandedDay((prev) => (prev === dayNum ? null : dayNum));
            if (sheetDetent === 'closed') stepDetent('peek');
            window.setTimeout(() => {
              document.getElementById(`cp6-timeline-day-${dayNum}`)?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
              });
            }, 90);
          }}
          onSelectDecisionNode={(node) => {
            setExpandedDay(node.day);
            setFocusedDecisionId(node.id);
            if (node.kind === 'social_story' && node.storyUser && node.storyUser.slides.length > 0) {
              setActiveStoryUser(node.storyUser);
              return;
            }
            if (node.kind === 'social_post' || node.postId) {
              setActivePostNode(node);
              return;
            }
            const wikiActivityId =
              node.discoveryActivityId ??
              (node.id.startsWith('discovery-wiki-')
                ? node.id.slice('discovery-wiki-'.length)
                : null);
            if (wikiActivityId) {
              setActiveDiscoveryActivityId(wikiActivityId);
              return;
            }
            const matchedBooking = plan.bookings.find((b) => b.id === `offer-${node.id}`);
            if (matchedBooking) {
              handleCheckoutRef.current?.(matchedBooking);
              return;
            }
            setSelectedTimelineNode(node);
          }}
          onApplyDecisionAlternative={applyDecisionAlternative}
        />
        <div className="xp20-top-chrome cp6-map-overlay-top">
          <button
            type="button"
            className="xp20-loc-pill cp6-brand-pill"
            style={{ cursor: 'pointer' }}
            onClick={onOpenTrips}
            aria-label="Changer de voyage"
          >
            <Compass size={15} />
            <span>{plan.title}</span>
            {saveState === 'saving' && <small style={{ opacity: 0.7 }}>· …</small>}
            {saveState === 'offline' && <small style={{ color: 'var(--cp6-warn)' }}>· Offline</small>}
            <ChevronDown size={14} />
          </button>
          <div className="cp6-top-actions">
            {canUndo && onUndo && (
              <button
                type="button"
                className="cp6-icon-btn cp6-glass-capsule"
                aria-label="Annuler la dernière modification"
                title="Annuler (Ctrl/⌘+Z)"
                onClick={onUndo}
              >
                <RotateCcw size={15} />
              </button>
            )}
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label="Ajuster le voyage avec Compas"
              aria-expanded={copilotOpen}
              title="Ajuster avec Compas"
              onClick={() => {
                triggerHaptic(8);
                setCopilotOpen((prev) => !prev);
              }}
              style={copilotOpen ? { background: 'var(--cp6-mint)', color: 'var(--cp6-brand)' } : undefined}
            >
              <Sparkles size={16} />
            </button>
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label="Nouveau voyage"
              onClick={onNewTrip}
            >
              <Plus size={18} />
            </button>
            {onExitCompas && (
              <button
                type="button"
                className="cp6-icon-btn cp6-glass-capsule"
                aria-label="Quitter Compas et revenir à Explorer"
                title="Quitter Compas"
                onClick={onExitCompas}
              >
                <X size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Drawer Principal Bible Design : vrai moteur partagé SlotShell + hauteur 100 % modulaire */}
      <section
        className="cp6-sheet-main lkdv-club-carnet-drawer lkdv-carnet-drawer"
        data-detent={sheetDetent}
        data-dragging={isDraggingSheet ? 'true' : 'false'}
        style={
          {
            '--cp6-sheet-h': `${Math.max(0, Math.min(92, sheetHeightPct)).toFixed(2)}dvh`,
          } as React.CSSProperties
        }
        aria-label={`Dossier voyage ${plan.title}`}
        aria-hidden={sheetDetent === 'closed'}
      >
        <button
          type="button"
          className="lkdv-mgrab"
          aria-label="Glisser pour ajuster ou fermer le panneau"
          onPointerDown={handleGrabberPointerDown}
          onPointerMove={handleGrabberPointerMove}
          onPointerUp={finishGrabberDrag}
          onPointerCancel={finishGrabberDrag}
          onClick={handleGrabberClick}
        >
          <span aria-hidden="true" />
        </button>

        <SlotShell
          slot={tab}
          viewer="owner"
          title={activeTabLabel}
          lenses={activeLenses}
          activeLensIndex={activeLensIndex}
          onLensChange={handleLensChange}
          selector={
            <CapsuleTabs
              items={TAB_ITEMS}
              value={tab}
              onChange={(id) => {
                triggerHaptic(8);
                setTab(id as TabId);
              }}
              ariaLabel="Sections du voyage"
              className="lkdv-slot-selector"
              showLabels={false}
              idFor={(id) => `lkdv-slot-tab-${id}`}
              panelIdFor={(id) => `lkdv-slot-panel-${id}`}
              dataSlot
            />
          }
          bottomRightFilter={
            tab === 'logistique' ? (
              <button
                type="button"
                className="lkdv-sort-btn"
                aria-label="Actualiser les offres en direct"
                title="Actualiser les offres en direct"
                disabled={offersRefreshing}
                onClick={() => {
                  triggerHaptic(10);
                  void handleRefreshLiveOffers();
                }}
              >
                <RefreshCw size={15} className={offersRefreshing ? 'animate-spin' : undefined} />
              </button>
            ) : undefined
          }
        >
        {/* VOLET 1 : SYNTHÈSE (ÉPURÉ SANS PHOTO + 1 LIGNE KPI + CHIPS DÉDUITES + BANDEAU ALERTES) */}
        {tab === 'synthese' && (
          <div className="cp6-list cp6-animate-in">
            {/* En-tête compact sans photo : titre + badge profil + contrôle groupe */}
            <div className="cp6-synth-hero">
              <div className="cp6-synth-hero-body" style={{ paddingTop: 12 }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="cp6-synth-title-row">
                    <strong className="cp6-synth-title">{plan.title}</strong>
                    <span className="cp6-chip" data-tone="good">
                      {plan.profileAdaptedAs}
                    </span>
                  </div>
                  <span className="cp6-synth-dates">
                    {plan.startDate} → {plan.endDate}
                  </span>
                </div>
                <div className="cp6-party-pill" aria-label={`Voyageurs (${plan.partySize})`}>
                  <button
                    type="button"
                    className="cp6-party-btn"
                    aria-label="Retirer un voyageur"
                    onClick={() => updatePartySize(-1)}
                  >
                    <Minus size={13} />
                  </button>
                  <span className="cp6-party-val">
                    <Users size={12} aria-hidden="true" />
                    {plan.partySize}
                  </span>
                  <button
                    type="button"
                    className="cp6-party-btn"
                    aria-label="Ajouter un voyageur"
                    onClick={() => updatePartySize(1)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* 4 KPI cards visuels avec jauge / anneau */}
            {/* 1 seule ligne fine KPI Liquid Glass (Sac · Effort · Budget · Distance) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
                alignItems: 'center',
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.92)',
                border: '1px solid rgba(23, 64, 44, 0.1)',
                boxShadow: '0 2px 10px rgba(23, 64, 44, 0.05)',
                padding: '7px 2px',
              }}
            >
              <button
                type="button"
                onClick={() => setTab('sac')}
                aria-label="Ouvrir le sac intelligent"
                style={{
                  border: 0,
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                  padding: '2px 4px',
                  cursor: 'pointer',
                  borderRight: '1px solid rgba(23, 64, 44, 0.08)',
                }}
              >
                <strong style={{ fontSize: 13.5, color: '#17402C', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
                  {kitStats.readyPct}%
                </strong>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--cp6-ink2)' }}>Sac</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Modifier les réglages et l'effort"
                style={{
                  border: 0,
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                  padding: '2px 4px',
                  cursor: 'pointer',
                  borderRight: '1px solid rgba(23, 64, 44, 0.08)',
                }}
              >
                <strong style={{ fontSize: 13.5, color: '#17402C', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
                  {plan.biomechanics
                    ? `~${Math.max(1, Math.round(plan.biomechanics.totalDurationMin / 60))}h`
                    : `${plan.durationDays}j`}
                </strong>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--cp6-ink2)' }}>
                  {plan.biomechanics ? `${plan.biomechanics.packWeightKg} kg` : 'Durée'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTab('budget')}
                aria-label="Ouvrir le budget détaillé"
                style={{
                  border: 0,
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                  padding: '2px 4px',
                  cursor: 'pointer',
                  borderRight: '1px solid rgba(23, 64, 44, 0.08)',
                }}
              >
                <strong style={{ fontSize: 13.5, color: '#17402C', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
                  {plan.budgetPerPersonEur} €
                </strong>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--cp6-ink2)' }}>/pers</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('jours')}
                aria-label="Ouvrir la timeline des jours"
                style={{
                  border: 0,
                  background: 'transparent',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 1,
                  padding: '2px 4px',
                  cursor: 'pointer',
                }}
              >
                <strong style={{ fontSize: 13.5, color: '#17402C', fontVariantNumeric: 'tabular-nums', lineHeight: 1.15 }}>
                  {totalTransitKm >= 300
                    ? `${(totalKm + totalTransitKm).toLocaleString('fr-FR')} km`
                    : `${totalKm} km`}
                </strong>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--cp6-ink2)' }}>
                  {totalTransitKm >= 300
                    ? `${totalKm} km à pied`
                    : `D+ ${totalElevationM}m`}
                </span>
              </button>
            </div>

            {/* Bandeau visuel alertes matériel avec vignettes miniatures */}
            {kitStats.alerts.length > 0 && (
              <button
                type="button"
                className="cp6-alert-strip"
                onClick={() => {
                  setTab('sac');
                  setSacLens('alerts');
                }}
              >
                <div className="cp6-alert-thumbs" aria-hidden="true">
                  {kitStats.alerts.slice(0, 3).map((item) => (
                    <span key={item.id} className="cp6-alert-thumb">
                      <img
                        src={resolveGearProductImage(item.name, item.category, item.shopOffer?.image ?? undefined)}
                        alt=""
                        loading="lazy"
                      />
                    </span>
                  ))}
                </div>
                <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                  <strong className="cp6-alert-strip-title">
                    <AlertTriangle size={13} aria-hidden="true" />
                    {`${kitStats.alerts.length} ${kitStats.alerts.length > 1 ? 'points' : 'point'} sac & cercle`}
                  </strong>
                  <span className="cp6-alert-strip-sub">
                    {kitStats.alerts
                      .slice(0, 2)
                      .map((a) => a.name)
                      .join(' · ')}
                  </span>
                </div>
                <ChevronRight size={16} color="var(--cp6-warn)" />
              </button>
            )}

            {/* Paramètres du voyage — 1 seule carte blanche épurée en grille 2×3 (zéro nuage de pilules) */}
            {plan.deductions.length > 0 && (
              <div
                style={{
                  borderRadius: 18,
                  background: 'rgba(255, 255, 255, 0.92)',
                  border: '1px solid rgba(23, 64, 44, 0.09)',
                  padding: '12px 13px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#17402C' }}>
                    <Sparkles size={13} aria-hidden="true" />
                    Calibrage du voyage
                  </span>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    style={{
                      border: 0,
                      background: 'rgba(23, 64, 44, 0.07)',
                      color: '#17402C',
                      borderRadius: 9999,
                      padding: '4px 10px',
                      fontSize: 11.5,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      cursor: 'pointer',
                    }}
                  >
                    <SlidersHorizontal size={11} aria-hidden="true" />
                    Ajuster
                  </button>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                    gap: '8px 12px',
                  }}
                >
                  {plan.deductions.slice(0, 6).map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      onClick={onOpenSettings}
                      title={d.reason}
                      style={{
                        border: 0,
                        background: 'rgba(23, 64, 44, 0.035)',
                        borderRadius: 12,
                        padding: '7px 9px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 2,
                        minWidth: 0,
                      }}
                    >
                      <span style={{ fontSize: 10.5, fontWeight: 600, color: 'var(--cp6-ink2)' }}>
                        {d.label}
                      </span>
                      <strong
                        style={{
                          fontSize: 12.5,
                          color: '#172920',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {d.value}
                      </strong>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Panneau natif Compas Brain V6 (certification, 3 variantes, Copilote Replan, Pack hors-ligne) */}
            <CompasBrainPanel plan={plan} onPlanChange={onPlanChange} />
          </div>
        )}

        {/* VOLET 2 : JOURS (FRISE HORIZONTALE CANONIQUE LKDV + CHAPITRES + FICHE FOCALISÉE + PROLONGATION) */}
        {tab === 'jours' && (
          <div className="cp6-list cp6-animate-in" style={{ paddingBottom: 64 }}>
            {hasMultipleChapters && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  overflowX: 'auto',
                  paddingBottom: 2,
                  scrollbarWidth: 'none',
                }}
              >
                <button
                  type="button"
                  onClick={() => setActiveChapterId(null)}
                  style={{
                    border: 0,
                    borderRadius: 9999,
                    padding: '5px 11px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    background: !activeChapterId ? '#17402C' : 'rgba(23, 64, 44, 0.08)',
                    color: !activeChapterId ? '#ffffff' : '#17402C',
                  }}
                >
                  Tous ({plan.durationDays} j)
                </button>
                {chapters.map((ch) => {
                  const isAct = activeChapterId === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setActiveChapterId(ch.id);
                        setExpandedDay(ch.startDay);
                      }}
                      style={{
                        border: 0,
                        borderRadius: 9999,
                        padding: '5px 11px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        background: isAct ? '#17402C' : 'rgba(23, 64, 44, 0.08)',
                        color: isAct ? '#ffffff' : '#17402C',
                      }}
                    >
                      Ch.{ch.index} · {ch.title} (J{ch.startDay}–J{ch.endDay})
                    </button>
                  );
                })}
              </div>
            )}

            <CarnetHorizontalTimeline
              groups={horizontalTimelineGroups}
              ariaLabel={`Frise chronologique ${plan.title}`}
            />

            {/* Carte Prolongation d'Aventure automatique au terme du voyage */}
            {plan.prolongation && (
              <div
                className="cp6-panel"
                style={{
                  background: 'linear-gradient(135deg, rgba(236, 245, 240, 0.92), rgba(255, 255, 255, 0.96))',
                  border: '1px solid rgba(23, 64, 44, 0.14)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 7,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ fontSize: 13.5, color: '#17402C', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    <Sparkles size={14} aria-hidden="true" />
                    {plan.prolongation.title}
                  </strong>
                  <span className="cp6-chip" data-tone="good">
                    +{plan.prolongation.suggestedDays} j · ~{plan.prolongation.estimatedBudgetEur} €
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 12, lineHeight: 1.4, color: '#394D43' }}>
                  {plan.prolongation.reason} (départ depuis {plan.prolongation.startFromPlace} le {plan.prolongation.nextStartDate})
                </p>
                <button
                  type="button"
                  className="cp6-btn-primary"
                  style={{ minHeight: 36, fontSize: 12, alignSelf: 'flex-start' }}
                  onClick={() => onRefinePrompt(plan.prolongation!.prompt)}
                >
                  Prolonger vers {plan.prolongation.nextDestination} →
                </button>
              </div>
            )}
          </div>
        )}

        {/* VOLET GROUPE (VRAI DRAWER ÉQUIPAGE / CLUB LKDV INTERCONNECTÉ AVEC LE MOTEUR COMPAS) */}
        {tab === 'groupe' && (
          <div className="cp6-list cp6-animate-in">
            {/* Barre de calibration moteur groupe (nombre, niveau contraignant, impact budget/sac/km) */}
            <div className="cp6-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 14, color: '#172920', display: 'block' }}>
                    {plan.partySize <= 1 ? 'Solo · 1 voyageur' : `Équipage · ${plan.partySize} voyageurs`}
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    {plan.budgetPerPersonEur} €/pers · {plan.totalBudgetEur} € total
                  </span>
                </div>
                <div className="cp6-party-pill" aria-label={`Voyageurs (${plan.partySize})`}>
                  <button
                    type="button"
                    className="cp6-party-btn"
                    aria-label="Retirer un voyageur"
                    onClick={() => updatePartySize(-1)}
                  >
                    <Minus size={13} />
                  </button>
                  <span className="cp6-party-val">
                    <Users size={12} aria-hidden="true" />
                    {plan.partySize}
                  </span>
                  <button
                    type="button"
                    className="cp6-party-btn"
                    aria-label="Ajouter un voyageur"
                    onClick={() => updatePartySize(1)}
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>

              {/* Allure du groupe auto-calibrée depuis télémétrie Kalman, ADN LKDV, sac & taille d'équipage */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '8px 11px',
                  borderRadius: 14,
                  background: 'rgba(23, 64, 44, 0.06)',
                  border: '0.5px solid rgba(23, 64, 44, 0.12)',
                }}
              >
                <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        borderRadius: 9999,
                        padding: '3px 10px',
                        fontSize: 11.5,
                        fontWeight: 800,
                        background: '#17402C',
                        color: '#ffffff',
                      }}
                    >
                      {autoCalibratedGroup.label}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#226148' }}>
                      Auto-calibré · ADN &amp; Télémétrie
                    </span>
                  </div>
                  <span style={{ fontSize: 11, color: '#56665d' }}>
                    {autoCalibratedGroup.reasonSummary}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleShareTrip()}
                  style={{
                    flexShrink: 0,
                    border: 0,
                    borderRadius: 9999,
                    padding: '6px 12px',
                    fontSize: 11.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: '#ffffff',
                    color: '#17402C',
                    boxShadow: '0 2px 8px rgba(16, 36, 26, 0.08)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                  }}
                >
                  <Share2 size={12} aria-hidden="true" />
                  Inviter
                </button>
              </div>

              {plan.brain?.groupCapacity && (
                <div className="cp6-highlight-pills">
                  <span className="cp6-chip" data-tone="good">
                    Max {plan.brain.groupCapacity.maxDailyKm} km/j · D+ {plan.brain.groupCapacity.maxDailyDplusM} m
                  </span>
                  {plan.biomechanics && (
                    <span className="cp6-chip" data-tone="neutral">
                      Sac {plan.biomechanics.packWeightKg} kg/pers
                    </span>
                  )}
                  <span className="cp6-chip" data-tone="neutral">
                    {plan.kit.reduce((s, k) => s + k.socialOffers.length, 0)} prêt(s) cercle
                  </span>
                </div>
              )}
            </div>

            {/* Vrai module canonique LKDV de gestion d'équipage & clubs (followers Supabase, droits, club) */}
            <div className="cp6-panel cp6-rp-host">
              <PlannerGroupTab
                subLens={groupeLens}
                members={groupMembers}
                onInviteMember={(candidate: PlannerFollowerCandidate) => {
                  if (groupMembers.some((m) => m.id === candidate.id)) return;
                  const nextMember: PlannerGroupMember = {
                    ...candidate,
                    color: MEMBER_COLORS[groupMembers.length % MEMBER_COLORS.length],
                    online: true,
                    canEdit: true,
                    lastAction: 'Invité sur ce voyage',
                  };
                  const nextList = [...groupMembers, nextMember];
                  setGroupMembers(nextList);
                  const targetParty = Math.max(plan.partySize, 1 + nextList.length);
                  if (targetParty !== plan.partySize) {
                    onPlanChange(rebalancePlanForGroup(plan, targetParty));
                  }
                  setStatusToast({ message: `${candidate.name} ajouté à l'équipage`, tone: 'good' });
                }}
                onRemoveMember={(id) => {
                  const nextList = groupMembers.filter((m) => m.id !== id);
                  setGroupMembers(nextList);
                  const targetParty = Math.max(1, 1 + nextList.length);
                  if (targetParty !== plan.partySize) {
                    onPlanChange(rebalancePlanForGroup(plan, targetParty));
                  }
                }}
                onToggleMemberEdit={(id) => {
                  setGroupMembers((prev) =>
                    prev.map((m) => (m.id === id ? { ...m, canEdit: !m.canEdit } : m))
                  );
                }}
                realtimeConnected={saveState !== 'offline'}
                recentEdits={[]}
                selectedClub={selectedClub}
                onSelectClub={(club) => {
                  setSelectedClub(club);
                  setClubPermissions(defaultPermissionsForRole(club?.role ?? null));
                }}
                clubPermissions={clubPermissions}
                onChangeClubPermissions={setClubPermissions}
              />
            </div>
          </div>
        )}

        {/* VOLET 3 : SAC (UNIQUEMENT LE HERO KITCARD CANONIQUE LKDV AVEC SOUS-VOLETS PRODUITS & FICHE PRODUIT) */}
        {tab === 'sac' && (
          <div className="cp6-list cp6-animate-in">
            <style dangerouslySetInnerHTML={{ __html: KIT_CARD_CSS }} />
            <KitCard
              kit={compasKitEntry}
              viewer="owner"
              onSelectProduct={(_product, products, index) =>
                setSelectedKitProduct({
                  products,
                  index,
                  kitTitle: compasKitEntry.name ?? `Kit ${plan.title}`,
                  totalWeightG: compasKitEntry.total_weight_g ?? 0,
                })
              }
            />
          </div>
        )}

        {/* VOLET 4 : BUDGET — SOBRE, ÉPURÉ, VISUEL (SOLO & GROUPE) */}
        {tab === 'budget' && (() => {
          const isGroup = plan.partySize > 1;
          const showPerPerson = !isGroup || budgetViewMode === 'per_person';
          const divisor = showPerPerson ? Math.max(1, plan.partySize) : 1;
          const headlineAmount = showPerPerson ? plan.budgetPerPersonEur : plan.totalBudgetEur;
          const perDayEur = Math.max(1, Math.round(headlineAmount / Math.max(1, plan.durationDays)));

          return (
          <div className="cp6-list cp6-animate-in" style={{ paddingBottom: 64 }}>
            <style>{`
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs {
                background: rgba(255, 255, 255, 0.94) !important;
                border: 1px solid rgba(23, 64, 44, 0.14) !important;
                box-shadow: 0 8px 22px rgba(23, 64, 44, 0.14) !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs .ig-th {
                background: #17402C !important;
                border: 0 !important;
                box-shadow: 0 2px 8px rgba(23, 64, 44, 0.25) !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button {
                color: #56665D !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button.cur,
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button[aria-selected="true"] {
                color: #ffffff !important;
              }
            `}</style>
            {plan.budgetAlert && (
              <div className="cp6-panel cp6-panel-warn" style={{ gap: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--cp6-warn)' }}>
                    <AlertTriangle size={15} />
                    Attention · Dépassement budget
                  </strong>
                  <Link
                    href="/hub"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#17402C',
                      background: 'rgba(255,255,255,0.75)',
                      padding: '3px 9px',
                      borderRadius: 9999,
                      textDecoration: 'none',
                    }}
                  >
                    Suivi Hub ↗
                  </Link>
                </div>
                <p style={{ margin: 0, fontSize: 12, lineHeight: 1.4 }}>{plan.budgetAlert}</p>
              </div>
            )}

            {/* Carte synthèse épurée Solo / Groupe + bouton + ajout dépense */}
            <div
              className="cp6-panel"
              style={{
                gap: 12,
                padding: '16px 16px 14px',
                background: 'linear-gradient(180deg, rgba(236, 245, 240, 0.72), rgba(255, 255, 255, 0.92))',
                border: '1px solid rgba(23, 64, 44, 0.1)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--cp6-ink2)', letterSpacing: '0.01em' }}>
                    {isGroup
                      ? showPerPerson
                        ? `Part par personne (sur ${plan.partySize})`
                        : `Budget total (${plan.partySize} pers.)`
                      : `Budget estimé · ${plan.durationDays} j`}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 2 }}>
                    <strong style={{ fontSize: 28, lineHeight: 1.1, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                      {headlineAmount.toLocaleString('fr-FR')} €
                    </strong>
                    <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--cp6-ink2)' }}>
                      ~{perDayEur} €/j
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isGroup && (
                    <div
                      role="group"
                      aria-label="Mode d'affichage du budget"
                      style={{
                        display: 'inline-flex',
                        padding: 3,
                        borderRadius: 9999,
                        background: 'rgba(23, 64, 44, 0.08)',
                        gap: 2,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setBudgetViewMode('per_person')}
                        style={{
                          border: 0,
                          borderRadius: 9999,
                          padding: '5px 10px',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: showPerPerson ? '#17402C' : 'transparent',
                          color: showPerPerson ? '#ffffff' : '#394D43',
                        }}
                      >
                        / pers
                      </button>
                      <button
                        type="button"
                        onClick={() => setBudgetViewMode('group')}
                        style={{
                          border: 0,
                          borderRadius: 9999,
                          padding: '5px 10px',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: !showPerPerson ? '#17402C' : 'transparent',
                          color: !showPerPerson ? '#ffffff' : '#394D43',
                        }}
                      >
                        Groupe
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    aria-label="Ajouter une dépense"
                    title="Ajouter une dépense"
                    onClick={() => setShowAddExpense((v) => !v)}
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: 9999,
                      border: 0,
                      background: showAddExpense ? '#17402C' : 'rgba(23, 64, 44, 0.12)',
                      color: showAddExpense ? '#ffffff' : '#17402C',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <Plus size={15} />
                  </button>
                </div>
              </div>

              {/* Formulaire d'ajout de dépense (catégorie + personne imputée) */}
              {showAddExpense && (
                <div
                  className="cp6-animate-in"
                  style={{
                    padding: 10,
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.94)',
                    border: '1px solid rgba(23, 64, 44, 0.14)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="cp6-inline-input"
                      placeholder="Dépense (ex. Dîner, Forfait)"
                      value={newExpenseLabel}
                      onChange={(e) => setNewExpenseLabel(e.target.value)}
                    />
                    <input
                      type="number"
                      min={1}
                      className="cp6-inline-input"
                      style={{ width: 82 }}
                      placeholder="€"
                      value={newExpenseAmount}
                      onChange={(e) => setNewExpenseAmount(e.target.value)}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      aria-label="Catégorie de la dépense"
                      className="cp6-inline-input"
                      style={{ flex: '1 1 110px' }}
                      value={newExpenseCategory}
                      onChange={(e) => setNewExpenseCategory(e.target.value as CompasV6BudgetLine['category'])}
                    >
                      <option value="transport">Transport</option>
                      <option value="hebergement">Nuits</option>
                      <option value="repas">Repas</option>
                      <option value="activites">Activités</option>
                      <option value="materiel">Matériel</option>
                      <option value="divers">Divers</option>
                    </select>
                    <select
                      aria-label="Personne imputée"
                      className="cp6-inline-input"
                      style={{ flex: '1 1 110px' }}
                      value={newExpenseAssignee}
                      onChange={(e) => setNewExpenseAssignee(e.target.value)}
                    >
                      <option value="Partagé">Partagé (tous)</option>
                      <option value="Moi">Moi</option>
                      {groupMembers.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="cp6-btn-primary"
                      style={{ minHeight: 34, padding: '0 14px', fontSize: 12 }}
                      onClick={addBudgetLine}
                    >
                      Ajouter
                    </button>
                  </div>
                </div>
              )}

              {/* Barre segmentée fine & légende visuelle */}
              {budgetSegments.length > 0 && (
                <>
                  <div className="cp6-budget-bar" style={{ height: 7 }} role="img" aria-label="Répartition du budget par catégorie">
                    {budgetSegments.map((seg) => (
                      <span
                        key={seg.category}
                        className="cp6-budget-seg"
                        style={{
                          width: `${Math.max(4, seg.pct)}%`,
                          background: seg.meta.color,
                        }}
                        title={`${seg.meta.label} : ${Math.round(seg.amountEur / divisor)} € (${seg.pct}%)`}
                      />
                    ))}
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                      gap: 6,
                    }}
                  >
                    {budgetSegments.map((seg) => {
                      const val = Math.round(seg.amountEur / divisor);
                      return (
                        <div
                          key={seg.category}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '6px 9px',
                            borderRadius: 12,
                            background: 'rgba(255, 255, 255, 0.78)',
                            border: '0.5px solid rgba(23, 64, 44, 0.08)',
                            fontSize: 12,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#394D43' }}>
                            <span className="cp6-budget-dot" style={{ background: seg.meta.color }} aria-hidden="true" />
                            <span>{seg.meta.label}</span>
                          </span>
                          <strong style={{ color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                            {val} € <small style={{ fontWeight: 500, opacity: 0.65 }}>{seg.pct}%</small>
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            {budgetLens === 'lines' ? (
              <>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    borderRadius: 18,
                    background: 'rgba(255, 255, 255, 0.9)',
                    border: '1px solid rgba(23, 64, 44, 0.08)',
                    overflow: 'hidden',
                  }}
                >
                  {plan.budgetLines.map((line, idx) => {
                    const isEditing = editingBudgetId === line.id;
                    const displayAmount = showPerPerson ? line.perPersonEur : line.amountEur;
                    const shortSub = line.detail
                      ? line.detail.split('·')[0].replace(/barème[^)]+/i, '').trim()
                      : null;
                    return (
                      <div
                        key={line.id}
                        style={{
                          padding: '11px 13px',
                          borderTop: idx > 0 ? '1px solid rgba(23, 64, 44, 0.07)' : 'none',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 8,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: 9999,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              background: 'rgba(23, 64, 44, 0.08)',
                              color: '#17402C',
                              flexShrink: 0,
                            }}
                          >
                            <BudgetCategoryIcon category={line.category} />
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditingBudgetId(isEditing ? null : line.id)}
                            style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1, minWidth: 0 }}
                          >
                            <strong style={{ fontSize: 13.5, display: 'block', color: '#172920' }}>{line.label}</strong>
                            <span style={{ fontSize: 11.5, color: 'var(--cp6-ink2)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {[line.assignedTo && line.assignedTo !== 'Partagé' ? `Imputé à ${line.assignedTo}` : isGroup ? 'Partagé' : null, shortSub]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingBudgetId(isEditing ? null : line.id)}
                            aria-label={`Modifier ${line.label}`}
                            style={{ border: 0, background: 'transparent', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer', flexShrink: 0 }}
                          >
                            <strong style={{ fontSize: 14.5, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                              {displayAmount} €
                            </strong>
                            <Pencil size={12} color="var(--cp6-ink2)" />
                          </button>
                        </div>
                        {isEditing && (
                          <div style={{ display: 'flex', gap: 6, alignItems: 'center', paddingLeft: 40, flexWrap: 'wrap' }}>
                            <input
                              type="number"
                              min={0}
                              className="cp6-inline-input"
                              style={{ width: 88 }}
                              value={line.amountEur}
                              onChange={(e) => updateBudgetLine(line.id, Number(e.target.value) || 0)}
                            />
                            <select
                              aria-label={`Imputer ${line.label} à`}
                              className="cp6-inline-input"
                              style={{ flex: '1 1 110px' }}
                              value={line.assignedTo ?? 'Partagé'}
                              onChange={(e) => updateBudgetLine(line.id, line.amountEur, e.target.value)}
                            >
                              <option value="Partagé">Partagé (tous)</option>
                              <option value="Moi">Moi</option>
                              {groupMembers.map((m) => (
                                <option key={m.id} value={m.name}>
                                  {m.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              className="cp6-btn-ghost"
                              aria-label="Supprimer cette ligne"
                              style={{ minHeight: 36, color: 'var(--cp6-bad)' }}
                              onClick={() => removeBudgetLine(line.id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* Sous-volet TIMELINE du budget */
              <div className="cp6-timeline">
                {budgetTimeline.map((step) => (
                  <div key={step.id} className="cp6-tl-item">
                    <span className="cp6-tl-dot" aria-hidden="true" />
                    <div className="cp6-tl-head" style={{ cursor: 'default' }}>
                      <div>
                        <span className="cp6-chip" style={{ marginBottom: 4 }}>{step.badge}</span>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{step.title}</div>
                      </div>
                      <strong style={{ fontSize: 15, color: 'var(--cp6-brand)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
                        {Math.round(step.amountEur / divisor)} €
                      </strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          );
        })()}

        {/* VOLET 5 : RÉSERVATIONS (UNIQUEMENT NOS RÉSERVATIONS SÉLECTIONNÉES · LENTILLES = FILTRES) */}
        {tab === 'logistique' && (
          <div className="cp6-list cp6-animate-in" style={{ paddingBottom: 64 }}>
            <style>{`
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs {
                background: rgba(255, 255, 255, 0.94) !important;
                border: 1px solid rgba(23, 64, 44, 0.14) !important;
                box-shadow: 0 8px 22px rgba(23, 64, 44, 0.14) !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs .ig-th {
                background: #17402C !important;
                border: 0 !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button {
                color: #56665D !important;
              }
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button.cur,
              .cp6-sheet .lkdv-slot-shell > .lkdv-lens-tabs button[aria-selected="true"] {
                color: #ffffff !important;
              }
            `}</style>

            {offersRefreshing && (
              <div
                role="status"
                aria-label="Actualisation des offres en direct"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 12,
                  background: 'rgba(34, 97, 72, 0.08)',
                  color: 'var(--cp6-brand)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>Recherche des tarifs partenaires en direct…</span>
              </div>
            )}

            <div className="cp6-list">
              {hasMultipleChapters && (
                <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2, scrollbarWidth: 'none' }}>
                  <button
                    type="button"
                    onClick={() => setActiveChapterId(null)}
                    style={{
                      border: 0,
                      borderRadius: 9999,
                      padding: '4px 10px',
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                      background: !activeChapterId ? '#17402C' : 'rgba(23, 64, 44, 0.08)',
                      color: !activeChapterId ? '#ffffff' : '#17402C',
                    }}
                  >
                    Tous chapitres ({plan.bookings.length})
                  </button>
                  {chapters.map((ch) => (
                    <button
                      key={`resa-ch-${ch.id}`}
                      type="button"
                      onClick={() => setActiveChapterId(ch.id)}
                      style={{
                        border: 0,
                        borderRadius: 9999,
                        padding: '4px 10px',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                        background: activeChapterId === ch.id ? '#17402C' : 'rgba(23, 64, 44, 0.08)',
                        color: activeChapterId === ch.id ? '#ffffff' : '#17402C',
                      }}
                    >
                      Ch.{ch.index} · {ch.title}
                    </button>
                  ))}
                </div>
              )}

              {filteredBookings.map((b) => {
                const bookedRef = bookedRefs[b.id] ?? null;
                return (
                  <CompasBookingTicket
                    key={b.id}
                    offer={b}
                    booked={Boolean(bookedRef)}
                    confirmationRef={bookedRef === 'Confirmé' ? null : bookedRef}
                    busy={checkoutBusyId === b.id}
                    onAmountChange={(offerId, amount) => updateBookingAmount(offerId, amount)}
                    onSelectAlternative={(offerId, altId) => {
                      triggerHaptic(8);
                      onPlanChange(applyBookingAlternativeSelection(plan, offerId, altId));
                    }}
                    onBook={(offer, amountEur) =>
                      void handleIntegratedCheckout({
                        offerId: offer.id,
                        vertical: offer.vertical,
                        provider: offer.provider,
                        providerReference: offer.providerReference ?? null,
                        externalUrl: offer.externalUrl ?? null,
                        title: offer.title,
                        subtitle: offer.subtitle ?? null,
                        date: offer.date ?? null,
                        amountEur,
                        currency: offer.currency,
                        imageUrl: offer.imageUrl ?? null,
                        stars: offer.stars ?? null,
                        rating: offer.rating ?? null,
                        morLabel: offer.morLabel ?? null,
                        dayNumber: offer.dayNumber ?? null,
                        provenanceBadge: offer.provenanceBadge ?? null,
                      })
                    }
                  />
                );
              })}

              {!offersRefreshing && filteredBookings.length === 0 && (
                <div className="cp6-panel" style={{ alignItems: 'center', textAlign: 'center', padding: 18 }}>
                  <span style={{ fontSize: 13, color: 'var(--cp6-ink2)' }}>
                    Aucune réservation dans ce filtre.
                  </span>
                  <button
                    type="button"
                    className="cp6-btn-ghost"
                    style={{ minHeight: 34, fontSize: 12 }}
                    onClick={() => setResaLens('all')}
                  >
                    Tout afficher
                  </button>
                </div>
              )}
            </div>

            {/* Pilule flottante Kit Studio en bas (superposition Liquid Glass identique au sélecteur de lentilles) */}
            <Link
              href="/kit-studio"
              aria-label="Ouvrir Kit Studio"
              style={{
                position: 'fixed',
                left: 16,
                bottom: 18,
                zIndex: 15,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                height: 30,
                padding: '0 12px',
                borderRadius: 9999,
                background: 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(24px) saturate(180%)',
                WebkitBackdropFilter: 'blur(24px) saturate(180%)',
                border: '1px solid rgba(23, 64, 44, 0.14)',
                boxShadow: '0 8px 22px rgba(23, 64, 44, 0.14)',
                color: '#17402C',
                fontSize: 12,
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <Backpack size={13} aria-hidden="true" />
              Kit Studio
            </Link>
          </div>
        )}

        {/* VOLET 6 : SÉCURITÉ, MÉTÉO VISUELLE JOUR PAR JOUR & FORMALITÉS */}
        {tab === 'securite' && (
          <div className="cp6-list cp6-animate-in">
            {/* Carte visuelle 1 : Météo & Saison + Strip visuel jour par jour */}
            <article className="cp6-vis-card">
              <button
                type="button"
                className="cp6-vis-head"
                aria-expanded={openSafetySection === 'weather'}
                onClick={() => setOpenSafetySection(openSafetySection === 'weather' ? null : 'weather')}
              >
                <span className="cp6-vis-ico" data-tone="info">
                  <CloudSun size={20} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                    Météo & saison
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    {plan.startDate} → {plan.endDate}
                  </span>
                </div>
                <span className="cp6-chip" data-tone="good">OK</span>
                {openSafetySection === 'weather' ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
              </button>

              {plan.dayWeather && plan.dayWeather.length > 0 && (
                <div className="cp6-weather-strip" role="list" aria-label="Prévisions météo jour par jour">
                  {plan.dayWeather.map((w) => (
                    <div key={w.day} className="cp6-weather-day" role="listitem">
                      <span className="cp6-weather-j">J{w.day}</span>
                      <span className="cp6-weather-ico">
                        <WeatherCodeIcon code={w.code} size={16} />
                      </span>
                      <strong className="cp6-weather-temp">
                        {Math.round(w.minC)}°/{Math.round(w.maxC)}°
                      </strong>
                      <span className="cp6-weather-extra">
                        {w.precipMm != null && w.precipMm > 0
                          ? `${w.precipMm.toFixed(1)}mm`
                          : w.windKmh != null
                            ? (
                              <>
                                <Wind size={10} aria-hidden="true" />
                                {Math.round(w.windKmh)}
                              </>
                            )
                            : 'Sec'}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {openSafetySection === 'weather' && (
                <div className="cp6-tl-body cp6-animate-in" style={{ paddingTop: 10 }}>
                  <p style={{ margin: 0, fontSize: 13 }}>{plan.weatherSummary}</p>
                </div>
              )}
            </article>

            {/* Tuiles rapides visuelles Visa / Prises / Offline */}
            <div className="cp6-safety-tiles">
              <button
                type="button"
                className="cp6-safety-tile"
                onClick={() => setOpenSafetySection('papers')}
              >
                <FileCheck size={16} aria-hidden="true" />
                <strong>{plan.countryCode ?? 'FR'}</strong>
                <span>Papiers</span>
              </button>
              <button
                type="button"
                className="cp6-safety-tile"
                onClick={() => setOpenSafetySection('papers')}
              >
                <Plug size={16} aria-hidden="true" />
                <strong>{plan.countryCode === 'US' || plan.countryCode === 'JP' ? 'Type A/B' : 'Type C/E'}</strong>
                <span>Prises</span>
              </button>
              <Link href="/explorer" className="cp6-safety-tile" style={{ textDecoration: 'none' }}>
                <WifiOff size={16} aria-hidden="true" />
                <strong>Offline</strong>
                <span>Carte</span>
              </Link>
            </div>

            {/* Carte visuelle 2 : Papiers & Formalités */}
            <article className="cp6-vis-card">
              <button
                type="button"
                className="cp6-vis-head"
                aria-expanded={openSafetySection === 'papers'}
                onClick={() => setOpenSafetySection(openSafetySection === 'papers' ? null : 'papers')}
              >
                <span className="cp6-vis-ico">
                  <FileCheck size={20} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                    Papiers & prises
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    {plan.countryCode ?? 'Local'} · {plan.formalities.length} point{plan.formalities.length > 1 ? 's' : ''}
                  </span>
                </div>
                <span
                  className="cp6-chip"
                  data-tone={papersChecked === plan.formalities.length && plan.formalities.length > 0 ? 'good' : undefined}
                >
                  {papersChecked}/{plan.formalities.length}
                </span>
                {openSafetySection === 'papers' ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
              </button>
              {openSafetySection === 'papers' && (
                <div
                  className="cp6-animate-in"
                  style={{
                    marginTop: 8,
                    borderTop: '1px solid rgba(23, 64, 44, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {plan.formalities.map((rawF, i) => {
                    const key = `f-${i}`;
                    const checked = Boolean(checkedSafety[key]);
                    const f = rawF.includes('(undefined)')
                      ? 'Carte d’identité valide + carte Vitale / attestation mutuelle.'
                      : rawF;
                    return (
                      <button
                        key={key}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => setCheckedSafety((m) => ({ ...m, [key]: !m[key] }))}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 4px',
                          border: 0,
                          borderTop: i > 0 ? '1px solid rgba(23, 64, 44, 0.06)' : 'none',
                          background: 'transparent',
                          textAlign: 'left',
                          cursor: 'pointer',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: 9999,
                            flexShrink: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: checked ? '1.5px solid #17402C' : '1.5px solid rgba(23, 64, 44, 0.25)',
                            background: checked ? '#17402C' : '#ffffff',
                            color: '#ffffff',
                            transition: 'all 160ms ease',
                          }}
                        >
                          {checked && <Check size={11} strokeWidth={3} />}
                        </span>
                        <span
                          style={{
                            fontSize: 12.5,
                            lineHeight: 1.4,
                            color: checked ? 'var(--cp6-ink2)' : '#172920',
                            textDecoration: checked ? 'line-through' : 'none',
                            opacity: checked ? 0.7 : 1,
                          }}
                        >
                          {f}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Carte visuelle 3 : Sécurité & Hors-ligne (design checklist moderne) */}
            <article className="cp6-vis-card">
              <button
                type="button"
                className="cp6-vis-head"
                aria-expanded={openSafetySection === 'safety'}
                onClick={() => setOpenSafetySection(openSafetySection === 'safety' ? null : 'safety')}
              >
                <span className="cp6-vis-ico" data-tone="warn">
                  <ShieldCheck size={20} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                    Sécurité & offline
                  </strong>
                  <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                    {plan.safetyNotes.length} vérifications terrain
                  </span>
                </div>
                <span
                  className="cp6-chip"
                  data-tone={safetyChecked === plan.safetyNotes.length && plan.safetyNotes.length > 0 ? 'good' : 'warn'}
                >
                  {safetyChecked}/{plan.safetyNotes.length}
                </span>
                {openSafetySection === 'safety' ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
              </button>
              {openSafetySection === 'safety' && (
                <div
                  className="cp6-animate-in"
                  style={{
                    marginTop: 8,
                    borderTop: '1px solid rgba(23, 64, 44, 0.08)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    {plan.safetyNotes.map((s, i) => {
                      const key = `s-${i}`;
                      const checked = Boolean(checkedSafety[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => setCheckedSafety((m) => ({ ...m, [key]: !m[key] }))}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '10px 4px',
                            border: 0,
                            borderTop: i > 0 ? '1px solid rgba(23, 64, 44, 0.06)' : 'none',
                            background: 'transparent',
                            textAlign: 'left',
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            aria-hidden="true"
                            style={{
                              width: 20,
                              height: 20,
                              borderRadius: 9999,
                              flexShrink: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              border: checked ? '1.5px solid #17402C' : '1.5px solid rgba(23, 64, 44, 0.25)',
                              background: checked ? '#17402C' : '#ffffff',
                              color: '#ffffff',
                              transition: 'all 160ms ease',
                            }}
                          >
                            {checked && <Check size={11} strokeWidth={3} />}
                          </span>
                          <span
                            style={{
                              fontSize: 12.5,
                              lineHeight: 1.4,
                              color: checked ? 'var(--cp6-ink2)' : '#172920',
                              textDecoration: checked ? 'line-through' : 'none',
                              opacity: checked ? 0.7 : 1,
                            }}
                          >
                            {s}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="cp6-inline-input"
                      placeholder="Ajouter un rappel…"
                      value={newSafetyNote}
                      onChange={(e) => setNewSafetyNote(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') addSafetyReminder();
                      }}
                    />
                    <button
                      type="button"
                      className="cp6-btn-primary"
                      aria-label="Ajouter un rappel sécurité"
                      style={{ minHeight: 36, padding: '0 12px' }}
                      onClick={addSafetyReminder}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <Link
                    href="/explorer"
                    className="cp6-btn-primary"
                    style={{ alignSelf: 'flex-start', minHeight: 34, padding: '0 14px', fontSize: 12, textDecoration: 'none' }}
                  >
                    <WifiOff size={13} aria-hidden="true" />
                    Carte offline Explorer
                  </Link>
                </div>
              )}
            </article>
          </div>
        )}
        </SlotShell>
      </section>

      {/* Pilule Liquid Glass « 3 petits points » pour rouvrir le drawer quand fermé */}
      {sheetDetent === 'closed' && (
        <button
          type="button"
          className="cp6-reopen-pill cp6-glass-capsule cp6-animate-in"
          aria-label="Rouvrir le dossier voyage"
          onClick={() => stepDetent('peek')}
        >
          <span className="xp20-peek-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        </button>
      )}

      {/* Popover Copilote déployé depuis le bouton haut-droite */}
      {copilotOpen && (
        <form
          className="cp6-copilot-popover cp6-glass-capsule cp6-animate-in"
          onSubmit={(e) => {
            e.preventDefault();
            const q = followUp.trim();
            if (q.length < 2) return;
            setFollowUp('');
            setCopilotOpen(false);
            onRefinePrompt(`${plan.prompt}. Ajustement : ${q}`);
          }}
        >
          <button
            type="button"
            className="cp6-icon-btn"
            aria-label="Ouvrir les réglages en dur"
            onClick={() => {
              setCopilotOpen(false);
              onOpenSettings();
            }}
          >
            <SlidersHorizontal size={17} />
          </button>
          <input
            type="text"
            autoFocus
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setCopilotOpen(false);
            }}
            placeholder="Ajuste ton voyage… (ex. à 4, +1 jour)"
            aria-label="Ajuster le voyage par message"
          />
          <button
            type="button"
            className="cp6-icon-btn"
            aria-label="Dicter à la voix"
            onClick={handleVoiceDictate}
            style={listening ? { background: 'var(--cp6-warn-bg)', color: 'var(--cp6-warn)' } : undefined}
          >
            <Mic size={16} />
          </button>
          <button
            type="submit"
            className="cp6-icon-btn"
            data-primary="true"
            disabled={followUp.trim().length < 2}
            aria-label="Mettre à jour le voyage"
          >
            <ArrowUp size={17} />
          </button>
        </form>
      )}
      {activeStoryUser && (
        <StoriesViewer
          users={[activeStoryUser]}
          startUser={0}
          onClose={() => setActiveStoryUser(null)}
        />
      )}
      {activePostNode && (
        <PostSheet
          title={activePostNode.title}
          onClose={() => setActivePostNode(null)}
        >
          <CommunityFeedPost
            post={
              {
                id: activePostNode.postId ?? activePostNode.id,
                title: activePostNode.title,
                content: activePostNode.whyChosen,
                image_url: activePostNode.mediaUrl ?? null,
                likes_count: activePostNode.likesCount ?? 0,
                comments_count: 0,
                author_id: null,
                author: activePostNode.author
                  ? {
                      id: activePostNode.author.name,
                      full_name: activePostNode.author.name,
                      avatar_url: activePostNode.author.avatarUrl ?? null,
                    }
                  : undefined,
                location: plan.destination,
                post_type: 'billet',
              } satisfies FeedPost
            }
            user={user}
            embedded
            onRequireAuth={() => {
              setStatusToast({
                message: 'Connecte-toi pour interagir avec cette publication',
                tone: 'info',
              });
            }}
          />
        </PostSheet>
      )}
      {commentsPostId && (
        <FreedomCommentsDrawer
          isOpen={Boolean(commentsPostId)}
          reelId={commentsPostId}
          onClose={() => setCommentsPostId(null)}
        />
      )}
      {selectedTimelineNode &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={selectedTimelineNode.title}
            onClick={() => setSelectedTimelineNode(null)}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 62,
              background: 'rgba(23, 43, 36, 0.28)',
              backdropFilter: 'blur(6px)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              padding: 12,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                width: '100%',
                maxWidth: 440,
                borderRadius: 24,
                background: 'rgba(251, 250, 246, 0.96)',
                border: '1px solid rgba(23, 64, 44, 0.14)',
                boxShadow: '0 20px 50px rgba(17, 41, 29, 0.24)',
                padding: '16px 16px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                color: '#172b24',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="cp6-chip" data-tone="good">
                  J{selectedTimelineNode.day} · {selectedTimelineNode.badge}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTimelineNode(null)}
                  aria-label="Fermer la fiche"
                  style={{
                    border: 0,
                    width: 28,
                    height: 28,
                    borderRadius: 9999,
                    background: 'rgba(23, 64, 44, 0.08)',
                    color: '#17402C',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              </div>
              {(selectedTimelineNode.mediaUrl || selectedTimelineNode.pokedex?.photoUrl) && (
                <img
                  src={(selectedTimelineNode.mediaUrl || selectedTimelineNode.pokedex?.photoUrl) as string}
                  alt={selectedTimelineNode.title}
                  style={{ width: '100%', height: 150, objectFit: 'cover', borderRadius: 14 }}
                />
              )}
              <strong style={{ fontSize: 16, lineHeight: 1.25 }}>{selectedTimelineNode.title}</strong>
              {selectedTimelineNode.pokedex && (
                <span style={{ fontSize: 12, fontStyle: 'italic', color: '#394D43' }}>
                  Pokédex · {selectedTimelineNode.pokedex.commonName}
                  {selectedTimelineNode.pokedex.scientificName
                    ? ` (${selectedTimelineNode.pokedex.scientificName})`
                    : ''}
                </span>
              )}
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.45, color: '#394D43' }}>
                {selectedTimelineNode.whyChosen}
              </p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 2 }}>
                <button
                  type="button"
                  onClick={() => {
                    applyDecisionAlternative(selectedTimelineNode);
                    setSelectedTimelineNode(null);
                  }}
                  style={{
                    flex: '1 1 auto',
                    border: 0,
                    borderRadius: 12,
                    padding: '10px 14px',
                    background: '#17402C',
                    color: '#ffffff',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  ↪ {selectedTimelineNode.alternative.label}
                </button>
                {selectedTimelineNode.externalUrl && (
                  <a
                    href={selectedTimelineNode.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      borderRadius: 12,
                      padding: '10px 14px',
                      background: 'rgba(23, 64, 44, 0.1)',
                      color: '#17402C',
                      fontSize: 12.5,
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    Ouvrir ↗
                  </a>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
      {activeCheckoutSession && (
        <CompasInAppCheckoutSheet
          key={activeCheckoutSession.offerId}
          session={activeCheckoutSession}
          onClose={() => setActiveCheckoutSession(null)}
          onBooked={(offerId, confirmationRef) => {
            setBookedRefs((prev) => ({
              ...prev,
              [offerId]: confirmationRef ?? 'Confirmé',
            }));
            setStatusToast({
              message: confirmationRef ? `Réservé · ${confirmationRef}` : 'Réservation confirmée',
              tone: 'good',
            });
            if (activeCheckoutSession.checkoutChannel === 'in_app_sheet') {
              setActiveCheckoutSession(null);
            }
          }}
        />
      )}
      {selectedKitProduct &&
        selectedKitProduct.products[selectedKitProduct.index] &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const p = selectedKitProduct.products[selectedKitProduct.index];
            const kitItem = plan.kit.find((k) => k.id === p.id);
            const product: PickerProduct = {
              key: p.id,
              source: 'inventory',
              id: p.id,
              name: p.name,
              brand: p.brand || null,
              category: p.category || null,
              weightG: p.weightG || null,
              image: p.image || null,
              wear: kitItem ? wearPercentForStatus(kitItem.status) : null,
              conditionLabel: p.condition || 'Équipement du voyage',
              description: p.description || `Inclus dans ${selectedKitProduct.kitTitle}.`,
              priceLabel:
                p.priceCents != null && p.priceCents > 0
                  ? `${Math.round(p.priceCents / 100)} €`
                  : null,
              owner: null,
              cartable: null,
              ownershipId: null,
              productId: kitItem?.shopOffer?.id ?? null,
            };
            return (
              <KitProductSheetV2
                product={product}
                initialCategory={p.category || undefined}
                currentKitWeightG={selectedKitProduct.totalWeightG}
                alreadyInKit
                positionLabel={`${selectedKitProduct.index + 1} / ${selectedKitProduct.products.length}`}
                hasPrev={selectedKitProduct.index > 0}
                hasNext={selectedKitProduct.index < selectedKitProduct.products.length - 1}
                onPrev={() =>
                  setSelectedKitProduct((s) =>
                    s && s.index > 0 ? { ...s, index: s.index - 1 } : s
                  )
                }
                onNext={() =>
                  setSelectedKitProduct((s) =>
                    s && s.index < s.products.length - 1 ? { ...s, index: s.index + 1 } : s
                  )
                }
                onAdd={() => {
                  if (kitItem && !kitItem.packed) {
                    toggleKitPacked(kitItem.id);
                  }
                  setSelectedKitProduct(null);
                }}
                onClose={() => setSelectedKitProduct(null)}
              />
            );
          })(),
          document.body
        )}

      <DiscoveryActivityDrawer
        open={Boolean(activeDiscoveryActivityId)}
        activityId={activeDiscoveryActivityId}
        onClose={() => setActiveDiscoveryActivityId(null)}
      />
    </div>
  );
}
