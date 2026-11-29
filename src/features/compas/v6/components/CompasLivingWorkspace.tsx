'use client';

/* eslint-disable @next/next/no-img-element -- vignettes produits locales /assets/images/*.jpg */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Map as MapLibreMap } from 'maplibre-gl';
import { CompasBrainPanel } from './CompasBrainPanel';
import { selectEssentialBookings } from '../brain/bookingAutoSelector';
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
import { resolveGearProductImage } from '@/components/clubs/drawer/ClubGearProductCard';
import { WearBar } from '@/features/community/create/kit/WearBar';
import '@/styles/carnet-v2.css';
import '@/components/clubs/drawer/club-drawers-v2.css';
import '@/styles/explorer-glass.css';
import type {
  CompasV6BookingOffer,
  CompasV6BudgetLine,
  CompasV6Day,
  CompasV6Plan,
  FusionGearResolutionStatus,
  FusionKitItem,
} from '../types';
import { CompasBookingTicket } from './CompasBookingTicket';
import {
  CompasInAppCheckoutSheet,
  type CompasInAppCheckoutSession,
} from './CompasInAppCheckoutSheet';

import { CompasMapView } from './CompasMapView';

const KitProductSheetV2 = dynamic(
  () => import('@/features/community/v2/create/kit/KitProductSheetV2').then((m) => m.KitProductSheetV2),
  { ssr: false }
);

type TabId = 'synthese' | 'jours' | 'sac' | 'budget' | 'logistique' | 'securite';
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
  { id: 'sac', label: 'Sac', icon: <Backpack size={19} /> },
  { id: 'budget', label: 'Budget', icon: <Wallet size={19} /> },
  { id: 'logistique', label: 'Résas', icon: <Ticket size={19} /> },
  { id: 'securite', label: 'Sécurité', icon: <ShieldCheck size={19} /> },
] as const;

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
  externalMap = null,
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
  const [newKitName, setNewKitName] = useState('');
  const [newExpenseLabel, setNewExpenseLabel] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newSafetyNote, setNewSafetyNote] = useState('');
  const [checkedSafety, setCheckedSafety] = useState<Record<string, boolean>>(savedUi.checkedSafety ?? {});
  const [sheetHeightPct, setSheetHeightPct] = useState<number>(savedUi.sheetHeightPct ?? 36);
  const [committedSheetPct, setCommittedSheetPct] = useState<number>(savedUi.sheetHeightPct ?? 36);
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
  const [selectedBookingIds, setSelectedBookingIds] = useState<string[]>(() =>
    plan.bookings.map((b) => b.id)
  );

  // Sélectionne automatiquement toutes les réservations du voyage dès que le plan ou les offres live changent
  useEffect(() => {
    const essential = selectEssentialBookings(plan).selectedIds;
    const allIds = plan.bookings.map((b) => b.id);
    setSelectedBookingIds(allIds.length > 0 ? allIds : essential);
  }, [plan]);

  const selectedBookings = useMemo(
    () => plan.bookings.filter((b) => selectedBookingIds.includes(b.id)),
    [plan.bookings, selectedBookingIds]
  );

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
        })
      );
    } catch {
      /* ignore */
    }
  }, [uiStorageKey, tab, expandedDay, committedSheetPct, checkedSafety, bookedRefs]);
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

  const totalElevationM = useMemo(
    () => Math.round(plan.days.reduce((s, d) => s + (d.elevationGainM ?? 0), 0)),
    [plan.days]
  );

  const heroCover = useMemo(() => resolveDestinationCover(plan), [plan]);

  // Frise chronologique horizontale canonique LKDV (`CarnetHorizontalTimeline`, identique /carnets/[id] & /clubs/[id])
  const horizontalTimelineGroups = useMemo<HorizontalTimelineDayGroup[]>(() => {
    const fmtMin = (m: number) => {
      const h = Math.floor(m / 60) % 24;
      const mm = Math.round(m % 60);
      return `${String(h).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
    };
    const weatherMap = new Map<number, { minC: number; maxC: number; code: number }>();
    for (const w of plan.weather ?? []) {
      weatherMap.set(w.day, w);
    }

    return plan.days.map((d) => {
      const dayState = plan.brain?.dayStates?.find((s) => s.dayIndex === d.day) ?? null;
      const dayWeather = weatherMap.get(d.day);
      const dayDecisions = (plan.brain?.decisionNodes ?? []).filter((n) => n.day === d.day);

      const startLabel = dayState ? fmtMin(dayState.startTimeMin) : '08h30';
      const midLabel = dayState
        ? fmtMin(Math.round((dayState.startTimeMin + dayState.arrivalTimeMin) / 2))
        : '13h00';
      const endLabel = dayState ? fmtMin(dayState.arrivalTimeMin) : '17h30';

      const focusDay = () => {
        setExpandedDay(d.day);
        const el = document.getElementById(`cp6-timeline-day-${d.day}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
            d.notes ? d.notes.slice(0, 48) : null,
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
            : dn.kind === 'scenic_detour'
              ? 'moment'
              : dn.kind === 'club_outing'
                ? 'rencontre'
                : dn.kind === 'grocery_resupply'
                  ? 'spend'
                  : 'pokedex';
        events.push({
          id: `cp6-h-dec-${d.day}-${dn.id}`,
          day: d.day,
          kind,
          badge: dn.badge,
          timeLabel: idx === 0 ? midLabel : `${14 + idx}h00`,
          title: dn.title,
          subtitle: dn.impactLabel,
          incidentType: dn.kind === 'plan_b' ? 'meteo' : null,
          onClick: focusDay,
        });
      });

      if (d.stayName) {
        events.push({
          id: `cp6-h-night-${d.day}`,
          day: d.day,
          kind: 'night',
          badge: d.stayKind === 'bivouac' ? 'Bivouac' : d.stayKind === 'refuge' ? 'Refuge' : 'Nuitée',
          timeLabel: endLabel,
          title: d.stayName,
          subtitle: d.stayPriceEur ? `~${d.stayPriceEur} €/pers` : 'Étape du soir',
          onClick: focusDay,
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
  }, [plan.days, plan.brain?.dayStates, plan.brain?.decisionNodes, plan.weather]);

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

  const filteredBookings = useMemo(() => {
    if (resaLens === 'all') return selectedBookings;
    if (resaLens === 'flight') {
      return selectedBookings.filter((b) => b.vertical === 'flight' || b.vertical === 'car');
    }
    return selectedBookings.filter((b) => b.vertical === resaLens);
  }, [selectedBookings, resaLens]);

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
    peek: 36,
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
    const startPct = sheetHeightPct > 0 ? sheetHeightPct : 36;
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

  /* ---- Mutations réactives (tout est modifiable et le reste s'adapte) ---- */
  const updatePartySize = (delta: number) => {
    const nextParty = Math.max(1, Math.min(20, plan.partySize + delta));
    if (nextParty === plan.partySize) return;
    triggerHaptic(8);
    const ratio = nextParty / Math.max(1, plan.partySize);
    const nextLines = plan.budgetLines.map((b) =>
      b.category === 'hebergement' || b.category === 'repas' || b.category === 'divers'
        ? { ...b, amountEur: Math.round(b.amountEur * ratio) }
        : b
    );
    onPlanChange(recalcPlanTotals({ ...plan, partySize: nextParty, budgetLines: nextLines }));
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

  const updateBudgetLine = (id: string, amountEur: number) => {
    const nextLines = plan.budgetLines.map((b) =>
      b.id === id ? { ...b, amountEur: Math.max(0, Math.round(amountEur)) } : b
    );
    onPlanChange(recalcPlanTotals({ ...plan, budgetLines: nextLines }));
  };

  const addBudgetLine = () => {
    const label = newExpenseLabel.trim();
    const amount = Number(newExpenseAmount);
    if (label.length < 2 || !Number.isFinite(amount) || amount <= 0) return;
    const line: CompasV6BudgetLine = {
      id: `b-custom-${Date.now()}`,
      category: 'divers',
      label,
      amountEur: Math.round(amount),
      perPersonEur: Math.round(amount / Math.max(1, plan.partySize)),
      detail: 'Ajouté manuellement',
    };
    onPlanChange(recalcPlanTotals({ ...plan, budgetLines: [...plan.budgetLines, line] }));
    setNewExpenseLabel('');
    setNewExpenseAmount('');
  };

  const removeBudgetLine = (id: string) => {
    onPlanChange(recalcPlanTotals({ ...plan, budgetLines: plan.budgetLines.filter((b) => b.id !== id) }));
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
        }),
      });
      const json = (await res.json()) as {
        success?: boolean;
        offers?: CompasV6BookingOffer[];
        mode?: string;
      };
      if (res.ok && json.offers && json.offers.length > 0) {
        const liveVerticals = new Set(json.offers.map((o) => o.vertical));
        const liveIds = new Set(json.offers.map((o) => o.id));
        const keptExisting = plan.bookings.filter(
          (b) => !liveVerticals.has(b.vertical) && !liveIds.has(b.id)
        );
        const merged = [...json.offers, ...keptExisting];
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
  }) => {
    // Ouvre immédiatement la Fiche Réservation complète (façon Fiche Sortie Club) pour toutes les réservations
    if (offer.vertical !== 'gear' && !offer.providerReference) {
      setStatusToast(null);
      setActiveCheckoutSession({
        offerId: offer.offerId,
        vertical: offer.vertical,
        title: offer.title,
        subtitle: offer.subtitle ?? null,
        destination: plan.destination,
        date: offer.date ?? plan.startDate,
        tripDates: `${plan.startDate} → ${plan.endDate}`,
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
          destination: plan.destination,
          date: offer.date ?? plan.startDate,
          tripDates: `${plan.startDate} → ${plan.endDate}`,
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

  const activeTabLabel = TAB_ITEMS.find((t) => t.id === tab)?.label ?? 'Compas';
  const activeLenses: SlotLens[] =
    tab === 'sac'
      ? SAC_LENSES
      : tab === 'budget'
        ? BUDGET_LENSES
        : tab === 'logistique'
          ? RESA_LENSES
          : [{ id: 'main', label: activeTabLabel }];

  const activeLensIndex =
    tab === 'sac'
      ? Math.max(0, SAC_LENSES.findIndex((l) => l.id === sacLens))
      : tab === 'budget'
        ? Math.max(0, BUDGET_LENSES.findIndex((l) => l.id === budgetLens))
        : tab === 'logistique'
          ? Math.max(0, RESA_LENSES.findIndex((l) => l.id === resaLens))
          : 0;

  const handleLensChange = (index: number) => {
    triggerHaptic(8);
    if (tab === 'sac') {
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
          routeGeojson={plan.routeGeojson ?? null}
          mapPois={plan.mapPois ?? []}
          decisionNodes={plan.brain?.decisionNodes ?? []}
          expanded={sheetDetent === 'closed'}
          sheetDetent={sheetDetent}
          sheetHeightRatio={committedSheetPct / 100}
          activeTab={tab}
          activeDay={expandedDay}
          activeDecisionId={focusedDecisionId}
          externalMap={externalMap}
          onSelectDay={(dayNum) => {
            setFocusedDecisionId(null);
            setTab('jours');
            setExpandedDay((prev) => (prev === dayNum ? null : dayNum));
            if (sheetDetent === 'closed') stepDetent('peek');
            else if (sheetDetent === 'peek') stepDetent('half');
            window.setTimeout(() => {
              document.getElementById(`cp6-timeline-day-${dayNum}`)?.scrollIntoView({
                behavior: 'smooth',
                block: 'nearest',
              });
            }, 90);
          }}
          onSelectDecisionNode={(node) => {
            setFocusedDecisionId((prev) => (prev === node.id ? null : node.id));
            setTab('jours');
            setExpandedDay(node.day);
            if (sheetDetent === 'closed') stepDetent('peek');
            else if (sheetDetent === 'peek') stepDetent('half');
            window.setTimeout(() => {
              const target =
                document.getElementById(`cp6-decision-card-${node.id}`) ??
                document.getElementById(`cp6-timeline-day-${node.day}`);
              target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, 120);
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
              aria-label="Partager ce voyage"
              title="Partager"
              onClick={() => void handleShareTrip()}
            >
              <Share2 size={15} />
            </button>
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label={sheetDetent === 'closed' ? 'Rouvrir le panneau' : 'Plein écran carte'}
              onClick={() => stepDetent(sheetDetent === 'closed' ? 'peek' : 'closed')}
            >
              {sheetDetent === 'closed' ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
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
        {/* VOLET 1 : SYNTHÈSE (HERO THÉMATIQUE + 4 KPI VISUELS + CHIPS DÉDUITES + BANDEAU ALERTES) */}
        {tab === 'synthese' && (
          <div className="cp6-list cp6-animate-in">
            {/* Hero Strip compact avec photo destination + badge profil + contrôle groupe */}
            <div className="cp6-synth-hero">
              <div className="cp6-synth-cover">
                <img src={heroCover} alt={plan.destination} />
                <div className="cp6-synth-cover-fade" aria-hidden="true" />
              </div>
              <div className="cp6-synth-hero-body">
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
                  {totalKm} km
                </strong>
                <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--cp6-ink2)' }}>D+ {totalElevationM}m</span>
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
                    {kitStats.alerts.length} point{kitStats.alerts.length > 1 ? 's' : ''} sac & cercle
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

        {/* VOLET 2 : JOURS (TIMELINE CANONIQUE CARNETS/CLUBS : FRISE HORIZONTALE + RAIL VERTICAL RICHE & INTERCONNECTÉ) */}
        {tab === 'jours' && (
          <div className="cp6-list cp6-animate-in">
            {/* 1. Vraie frise chronologique horizontale canonique LKDV (identique /carnets/[id] & /clubs/[id]) */}
            <CarnetHorizontalTimeline
              groups={horizontalTimelineGroups}
              ariaLabel={`Frise chronologique ${plan.title}`}
            />

            {/* 2. Timeline verticale canonique Carnets / Clubs avec rail continu & interconnexions LKDV */}
            <div className="lkdv-carnet-timeline">
              {plan.days.map((d) => {
                const isOpen = expandedDay === d.day;
                const dayWeather = weatherByDay.get(d.day);
                const StayIcon =
                  d.stayKind === 'bivouac' ? Tent : d.stayKind === 'refuge' ? Home : BedDouble;
                const profilePath = buildMiniElevationPath(d.distanceKm, d.elevationGainM, d.day);
                const dayState = plan.brain?.dayStates?.find((s) => s.dayIndex === d.day) ?? null;
                const dayDecisions = (plan.brain?.decisionNodes ?? []).filter((n) => n.day === d.day);
                const dayPois = (plan.mapPois ?? []).filter((p) => p.day === d.day).slice(0, 5);
                const fmtMin = (m: number) => {
                  const h = Math.floor(m / 60) % 24;
                  const mm = Math.round(m % 60);
                  return `${String(h).padStart(2, '0')}h${String(mm).padStart(2, '0')}`;
                };

                return (
                  <article
                    key={d.day}
                    id={`cp6-timeline-day-${d.day}`}
                    className="lkdv-carnet-timeline-row"
                    style={{ cursor: 'default' }}
                  >
                    <div className="lkdv-carnet-timeline-rail" aria-hidden="true">
                      <span
                        className="lkdv-carnet-timeline-dot"
                        style={
                          isOpen
                            ? { background: '#226148', transform: 'scale(1.25)', boxShadow: '0 0 0 4px rgba(34, 97, 72, 0.24)' }
                            : undefined
                        }
                      />
                    </div>

                    <div
                      className="lkdv-carnet-timeline-card"
                      style={
                        isOpen
                          ? { boxShadow: 'inset 0 0 0 1.5px rgba(34, 97, 72, 0.34), 0 8px 22px rgba(23, 64, 44, 0.08)' }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        className="cp6-tl-head cp6-stage-head"
                        style={{ padding: 0, background: 'none', border: 0, width: '100%' }}
                        aria-expanded={isOpen}
                        onClick={() => setExpandedDay(isOpen ? null : d.day)}
                      >
                        <div className="cp6-stage-left">
                          <div className="lkdv-carnet-timeline-meta">
                            <span className="cp6-day-pill">J{d.day}</span>
                            {d.date && (
                              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--cp6-ink2)' }}>
                                {d.date}
                              </span>
                            )}
                            <span className="cp6-stage-ico" title={d.stayKind}>
                              <StayIcon size={13} aria-hidden="true" />
                            </span>
                            {dayWeather && (
                              <span className="cp6-stage-weather">
                                <WeatherCodeIcon code={dayWeather.code} size={12} />
                                {Math.round(dayWeather.minC)}°/{Math.round(dayWeather.maxC)}°
                              </span>
                            )}
                          </div>
                          <strong className="lkdv-carnet-timeline-quote" style={{ fontSize: 14, textAlign: 'left' }}>
                            {d.title}
                          </strong>
                          <span className="cp6-stage-metrics">
                            {[
                              d.distanceKm != null ? `${d.distanceKm} km` : null,
                              d.elevationGainM != null ? `D+ ${d.elevationGainM} m` : null,
                              d.stayPriceEur ? `~${d.stayPriceEur} €` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                          {d.notes && !isOpen && (
                            <span className="lkdv-carnet-timeline-author" style={{ textAlign: 'left' }}>
                              {d.notes}
                            </span>
                          )}
                        </div>

                        <div className="cp6-stage-right">
                          <svg
                            className="cp6-stage-elev"
                            width="56"
                            height="26"
                            viewBox="0 0 56 26"
                            aria-hidden="true"
                          >
                            <path
                              d={`${profilePath} L 54 25 L 2 25 Z`}
                              fill="var(--cp6-subtle)"
                              fillOpacity="0.65"
                            />
                            <path
                              d={profilePath}
                              fill="none"
                              stroke="var(--cp6-action)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                          </svg>
                          {isOpen ? (
                            <ChevronDown size={15} color="var(--cp6-ink2)" />
                          ) : (
                            <ChevronRight size={15} color="var(--cp6-ink2)" />
                          )}
                        </div>
                      </button>

                      {/* Pépites & décisions du tracé sur cette journée (cliquables pour cibler sur la carte) */}
                      {dayDecisions.length > 0 && (
                        <div className="cp6-highlight-pills" style={{ marginTop: 2 }}>
                          {dayDecisions.map((dn) => {
                            const isDecFocused = focusedDecisionId === dn.id;
                            return (
                              <button
                                key={dn.id}
                                type="button"
                                className="cp6-chip"
                                data-tone={dn.kind === 'plan_b' ? 'warn' : 'good'}
                                title={dn.whyChosen}
                                onClick={() => {
                                  setExpandedDay(d.day);
                                  setFocusedDecisionId((prev) => (prev === dn.id ? null : dn.id));
                                }}
                                style={{
                                  border: isDecFocused ? '1.5px solid #17402C' : 0,
                                  cursor: 'pointer',
                                }}
                              >
                                {dn.badge} · {dn.impactLabel}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {isOpen && (
                        <div className="cp6-tl-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 6 }}>
                          {/* Fiches détaillées des moments/décisions Compas (affichées directement dans le drawer, zéro tooltip sur carte) */}
                          {dayDecisions.map((dn) => {
                            const isDecFocused = focusedDecisionId === dn.id;
                            return (
                              <div
                                key={`card-${dn.id}`}
                                id={`cp6-decision-card-${dn.id}`}
                                style={{
                                  padding: '10px 12px',
                                  borderRadius: 14,
                                  background: isDecFocused
                                    ? 'rgba(23, 64, 44, 0.08)'
                                    : 'rgba(23, 64, 44, 0.04)',
                                  border: isDecFocused
                                    ? '1.5px solid rgba(23, 64, 44, 0.36)'
                                    : '1px solid rgba(23, 64, 44, 0.1)',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: 6,
                                  transition: 'background 200ms ease, border-color 200ms ease',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                                  <strong style={{ fontSize: 12.5, color: '#172920' }}>{dn.title}</strong>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: '#226148', whiteSpace: 'nowrap' }}>
                                    {dn.impactLabel}
                                  </span>
                                </div>
                                <p style={{ margin: 0, fontSize: 11.5, lineHeight: 1.4, color: '#394D43' }}>
                                  {dn.whyChosen}
                                </p>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                                  <button
                                    type="button"
                                    onClick={() => applyDecisionAlternative(dn)}
                                    style={{
                                      flex: '1 1 auto',
                                      border: 0,
                                      borderRadius: 10,
                                      padding: '7px 10px',
                                      background: '#17402C',
                                      color: '#ffffff',
                                      fontSize: 11,
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                      textAlign: 'left',
                                    }}
                                  >
                                    ↪ {dn.alternative.label}
                                  </button>
                                  {dn.externalUrl && (
                                    <a
                                      href={dn.externalUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        padding: '7px 10px',
                                        borderRadius: 10,
                                        background: 'rgba(23, 64, 44, 0.1)',
                                        color: '#17402C',
                                        fontSize: 11,
                                        fontWeight: 700,
                                        textDecoration: 'none',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      Ouvrir ↗
                                    </a>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                          {/* Programme & métriques couplées de la journée */}
                          <div style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--cp6-ink)' }}>
                            {d.notes || `Découverte et traversée vers ${d.title}.`}
                          </div>
                          {dayState && (
                            <div className="cp6-highlight-pills">
                              <span className="cp6-chip" data-tone="neutral">
                                <Clock size={11} aria-hidden="true" />
                                {fmtMin(dayState.startTimeMin)} → {fmtMin(dayState.arrivalTimeMin)} (~{Math.round((dayState.estimatedDurationMin / 60) * 10) / 10}h)
                              </span>
                              <span className="cp6-chip" data-tone="neutral">
                                <Backpack size={11} aria-hidden="true" />
                                Sac {dayState.packWeightKg} kg · Eau {dayState.hydrationLiters} L
                              </span>
                              <span className="cp6-chip" data-tone={dayState.fitScore >= 60 ? 'good' : 'warn'}>
                                <ShieldCheck size={11} aria-hidden="true" />
                                Fit {dayState.fitScore}/100
                              </span>
                            </div>
                          )}
                          {d.stayName && (
                            <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                              <strong>Nuitée :</strong> {d.stayName}
                              {d.stayPriceEur ? ` (~${d.stayPriceEur} €/pers)` : ''}
                            </div>
                          )}
                          {dayState?.planB && (
                            <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                              <strong>Plan B :</strong> {dayState.planB.label} ({dayState.planB.distanceKm} km · ~{dayState.planB.durationMin} min)
                            </div>
                          )}

                          {/* Lieux & POIs réels géolocalisés sur cette étape */}
                          {dayPois.length > 0 && (
                            <div className="cp6-highlight-pills">
                              {dayPois.map((poi) => (
                                <span key={poi.id} className="cp6-chip" data-tone="good">
                                  <Compass size={11} aria-hidden="true" />
                                  {poi.name}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Barre d'interconnexion directe LKDV (Carte 3D · Réservations · Sac) */}
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', paddingTop: 2 }}>
                            <button
                              type="button"
                              className="cp6-btn-ghost"
                              style={{ minHeight: 32, padding: '0 10px', fontSize: 11.5 }}
                              onClick={() => stepDetent('peek')}
                            >
                              <Compass size={12} aria-hidden="true" />
                              Centrer carte 3D
                            </button>
                            <button
                              type="button"
                              className="cp6-btn-ghost"
                              style={{ minHeight: 32, padding: '0 10px', fontSize: 11.5 }}
                              onClick={() => {
                                setResaLens('all');
                                setTab('logistique');
                              }}
                            >
                              <Ticket size={12} aria-hidden="true" />
                              Réserver cette étape
                            </button>
                            <button
                              type="button"
                              className="cp6-btn-ghost"
                              style={{ minHeight: 32, padding: '0 10px', fontSize: 11.5 }}
                              onClick={() => setTab('sac')}
                            >
                              <Backpack size={12} aria-hidden="true" />
                              Sac du jour
                            </button>
                          </div>

                          {/* Édition fine repliable */}
                          <details>
                            <summary style={{ fontSize: 12, fontWeight: 600, color: 'var(--cp6-brand)', cursor: 'pointer' }}>
                              Modifier cette étape
                            </summary>
                            <div className="cp6-field-grid" style={{ paddingTop: 8 }}>
                              <div className="cp6-field">
                                <label>Titre étape</label>
                                <input
                                  className="cp6-inline-input"
                                  value={d.title}
                                  onChange={(e) => updateDay(d.day, { title: e.target.value, to: e.target.value })}
                                />
                              </div>
                              <div className="cp6-field">
                                <label>Distance (km)</label>
                                <input
                                  type="number"
                                  min={0}
                                  className="cp6-inline-input"
                                  value={d.distanceKm ?? 0}
                                  onChange={(e) => updateDay(d.day, { distanceKm: Number(e.target.value) || 0 })}
                                />
                              </div>
                              <div className="cp6-field">
                                <label>Hébergement</label>
                                <input
                                  className="cp6-inline-input"
                                  placeholder="Aucun (dernier jour)"
                                  value={d.stayName ?? ''}
                                  onChange={(e) => updateDay(d.day, { stayName: e.target.value || null })}
                                />
                              </div>
                              <div className="cp6-field">
                                <label>Prix nuit (€ / pers)</label>
                                <input
                                  type="number"
                                  min={0}
                                  className="cp6-inline-input"
                                  value={d.stayPriceEur ?? 0}
                                  onChange={(e) => updateDay(d.day, { stayPriceEur: Number(e.target.value) || 0 })}
                                />
                              </div>
                            </div>
                            {plan.days.length > 1 && (
                              <button
                                type="button"
                                className="cp6-btn-ghost"
                                style={{ marginTop: 8, minHeight: 34, fontSize: 12, color: 'var(--cp6-bad)' }}
                                onClick={() => removeDay(d.day)}
                              >
                                <Trash2 size={13} />
                                Supprimer ce jour
                              </button>
                            )}
                          </details>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            <button type="button" className="cp6-btn-ghost" onClick={addDay}>
              <Plus size={15} />
              Ajouter une étape
            </button>
          </div>
        )}

        {/* VOLET 3 : SAC (VRAI BLOC KIT CANONIQUE LKDV + SOUS-VOLETS PRODUITS + FICHE PRODUIT KITPRODUCTSHEETV2) */}
        {tab === 'sac' && (
          <div className="cp6-list cp6-animate-in">
            <style dangerouslySetInnerHTML={{ __html: KIT_CARD_CSS }} />

            {/* Bloc Kit complet LKDV (couverture, sous-volet produits par catégorie, actions kit, fiche produit) */}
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

            {/* Rail horizontal Boutique LKDV pour objets manquants / usés */}
            {shopRailItems.length > 0 && (
              <div className="cp6-shop-rail-wrap">
                <div className="cp6-deduced-head">
                  <span className="cp6-deduced-label">
                    <ShoppingBag size={13} aria-hidden="true" />
                    À compléter · Boutique LKDV
                  </span>
                  <Link href="/kit-studio" className="cp6-deduced-edit" style={{ textDecoration: 'none' }}>
                    Kit Studio 3D
                  </Link>
                </div>
                <div className="cp6-shop-rail" role="list" aria-label="Offres boutique pour le sac">
                  {shopRailItems.map((item) => {
                    const offer = item.shopOffer!;
                    const thumb = resolveGearProductImage(offer.name, offer.category ?? item.category, offer.image ?? undefined);
                    return (
                      <article key={`rail-${item.id}`} className="cp6-shop-card" role="listitem">
                        <div className="cp6-shop-card-photo">
                          <img src={thumb} alt={offer.name} loading="lazy" />
                          <span className="cp6-shop-card-badge">Boutique</span>
                        </div>
                        <div className="cp6-shop-card-body">
                          <strong className="cp6-shop-card-title">{offer.name}</strong>
                          <div className="cp6-shop-card-foot">
                            <span className="cp6-shop-card-price">
                              {offer.priceEur ? `${Math.round(offer.priceEur)} €` : 'Voir'}
                            </span>
                            <button
                              type="button"
                              className="cp6-shop-card-add"
                              aria-label={`Ajouter ${offer.name} au panier`}
                              disabled={checkoutBusyId === offer.id}
                              onClick={() =>
                                void handleIntegratedCheckout({
                                  offerId: offer.id,
                                  vertical: 'gear',
                                  provider: 'lkdv-shop',
                                  title: offer.name,
                                  amountEur: offer.priceEur ?? 39,
                                  productId: offer.id,
                                })
                              }
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Ajout rapide d'équipement + raccourci Kit Studio si pas de rail */}
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                className="cp6-inline-input"
                placeholder="Ajouter un objet au sac…"
                value={newKitName}
                onChange={(e) => setNewKitName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') addKitItem();
                }}
              />
              <button type="button" className="cp6-btn-primary" style={{ minHeight: 38, padding: '0 14px' }} onClick={addKitItem}>
                <Plus size={15} />
              </button>
              {shopRailItems.length === 0 && (
                <Link
                  href="/kit-studio"
                  className="cp6-btn-ghost"
                  style={{ minHeight: 38, padding: '0 10px', fontSize: 12, textDecoration: 'none', whiteSpace: 'nowrap' }}
                >
                  Kit 3D
                </Link>
              )}
            </div>

            <div className="cp6-product-grid">
              {filteredKit.map((item) => {
                const imgSrc = resolveGearProductImage(item.name, item.category, item.shopOffer?.image ?? undefined);
                const weightLabel = item.weightG
                  ? item.weightG >= 1000
                    ? `${(item.weightG / 1000).toFixed(1)} kg`
                    : `${item.weightG} g`
                  : null;
                const isEditing = editingKitId === item.id;
                const social = item.socialOffers[0] ?? null;

                return (
                  <article key={item.id} className="cp6-product-card">
                    <div className="cp6-product-thumb">
                      <img src={imgSrc} alt={item.name} loading="lazy" />
                      <div style={{ position: 'absolute', top: 6, left: 6 }}>
                        {renderGearStatusChip(item)}
                      </div>
                      {weightLabel && (
                        <span className="cp6-weight-pill">{weightLabel}</span>
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 4 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer', lineHeight: 1.25 }}>
                        <input
                          type="checkbox"
                          checked={item.packed}
                          onChange={() => updateKitItem(item.id, { packed: !item.packed })}
                        />
                        <span style={{ textDecoration: item.packed ? 'line-through' : 'none' }}>{item.name}</span>
                      </label>
                      <button
                        type="button"
                        aria-label={`Modifier ${item.name}`}
                        onClick={() => setEditingKitId(isEditing ? null : item.id)}
                        style={{ border: 0, background: 'transparent', padding: 4, cursor: 'pointer', color: 'var(--cp6-ink2)' }}
                      >
                        <Pencil size={13} />
                      </button>
                    </div>

                    {/* Jauge d'usure canonique WearBar */}
                    {item.status !== 'missing' && (
                      <WearBar percent={wearPercentForStatus(item.status)} />
                    )}

                    {isEditing && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingTop: 4 }}>
                        <input
                          type="number"
                          min={0}
                          className="cp6-inline-input"
                          placeholder="Poids (g)"
                          value={item.weightG ?? 0}
                          onChange={(e) => updateKitItem(item.id, { weightG: Number(e.target.value) || 0 })}
                        />
                        <button
                          type="button"
                          className="cp6-btn-ghost"
                          style={{ minHeight: 30, fontSize: 11, color: 'var(--cp6-bad)' }}
                          onClick={() => removeKitItem(item.id)}
                        >
                          <Trash2 size={12} />
                          Retirer
                        </button>
                      </div>
                    )}

                    {/* Capsule IdentityPill-style pour offre abonné / club */}
                    {social && (
                      <div className="cp6-social-capsule">
                        {social.ownerAvatar ? (
                          <img
                            className="cp6-social-av"
                            src={social.ownerAvatar}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <span className="cp6-social-av cp6-social-av-init" aria-hidden="true">
                            {social.ownerName.charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div className="cp6-social-meta">
                          <strong className="cp6-social-name">{social.ownerName}</strong>
                          <div className="cp6-social-tags">
                            <span className="cp6-social-ctx">
                              {social.clubName ?? social.relation}
                            </span>
                            <span className="cp6-social-mode">
                              {social.listingMode === 'pret'
                                ? 'Prêt'
                                : social.listingMode === 'location'
                                  ? `Loc. ${social.priceEur ?? 8}€`
                                  : `Vente ${social.priceEur ?? 30}€`}
                            </span>
                          </div>
                        </div>
                        <Link
                          href={`/messagerie?to=${encodeURIComponent(social.ownerId)}&item=${encodeURIComponent(social.itemName)}`}
                          className="cp6-social-msg-btn"
                          aria-label={`Contacter ${social.ownerName}`}
                        >
                          <MessageCircle size={14} />
                        </Link>
                      </div>
                    )}

                    {/* Alternative Boutique LKDV directe */}
                    {item.status !== 'owned_ok' && item.shopOffer && (
                      <button
                        type="button"
                        className="cp6-btn-ghost"
                        style={{ minHeight: 30, padding: '0 8px', fontSize: 11 }}
                        disabled={checkoutBusyId === item.shopOffer.id}
                        onClick={() =>
                          void handleIntegratedCheckout({
                            offerId: item.shopOffer!.id,
                            vertical: 'gear',
                            provider: 'lkdv-shop',
                            title: item.shopOffer!.name,
                            amountEur: item.shopOffer!.priceEur ?? 39,
                            productId: item.shopOffer!.id,
                          })
                        }
                      >
                        <ShoppingBag size={12} />
                        {item.shopOffer.priceEur ? `${Math.round(item.shopOffer.priceEur)} €` : 'Boutique'}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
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
              <div className="cp6-panel cp6-panel-warn">
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--cp6-warn)' }}>
                  <AlertTriangle size={15} />
                  Alerte budget cible
                </strong>
                <p style={{ margin: 0, fontSize: 12.5 }}>{plan.budgetAlert}</p>
              </div>
            )}

            {/* Carte synthèse épurée Solo / Groupe */}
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
              </div>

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
                            {shortSub && (
                              <span style={{ fontSize: 11.5, color: 'var(--cp6-ink2)', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {shortSub}
                              </span>
                            )}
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
                          <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingLeft: 40 }}>
                            <input
                              type="number"
                              min={0}
                              className="cp6-inline-input"
                              value={line.amountEur}
                              onChange={(e) => updateBudgetLine(line.id, Number(e.target.value) || 0)}
                            />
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

                {/* Ajouter une dépense personnalisée */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="cp6-inline-input"
                    placeholder="Ajouter un poste (ex. forfait ski)"
                    value={newExpenseLabel}
                    onChange={(e) => setNewExpenseLabel(e.target.value)}
                  />
                  <input
                    type="number"
                    min={1}
                    className="cp6-inline-input"
                    style={{ width: 84 }}
                    placeholder="€"
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                  />
                  <button
                    type="button"
                    className="cp6-btn-primary"
                    aria-label="Ajouter ce poste au budget"
                    style={{ minHeight: 36, padding: '0 12px' }}
                    onClick={addBudgetLine}
                  >
                    <Plus size={15} />
                  </button>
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
    </div>
  );
}
