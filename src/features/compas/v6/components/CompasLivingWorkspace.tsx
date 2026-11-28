'use client';

/* eslint-disable @next/next/no-img-element -- vignettes produits locales /assets/images/product-*.jpg */

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Backpack,
  BedDouble,
  CalendarDays,
  Car,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CloudSun,
  Compass,
  CreditCard,
  FileCheck,
  ListChecks,
  Maximize2,
  MessageCircle,
  Mic,
  Minimize2,
  Minus,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { CapsuleTabs } from '@/components/ui/CapsuleTabs';
import { resolveGearProductImage } from '@/components/clubs/drawer/ClubGearProductCard';
import type {
  CompasV6BookingOffer,
  CompasV6BudgetLine,
  CompasV6Day,
  CompasV6Plan,
  FusionKitItem,
} from '../types';
import {
  CompasInAppCheckoutSheet,
  type CompasInAppCheckoutSession,
} from './CompasInAppCheckoutSheet';

const CompasMapView = dynamic(
  () => import('./CompasMapView').then((m) => m.CompasMapView),
  { ssr: false }
);

type TabId = 'synthese' | 'jours' | 'sac' | 'budget' | 'logistique' | 'securite';

const TAB_ITEMS = [
  { id: 'synthese', label: 'Synthèse', icon: <Compass size={19} /> },
  { id: 'jours', label: 'Jours', icon: <CalendarDays size={19} /> },
  { id: 'sac', label: 'Sac', icon: <Backpack size={19} /> },
  { id: 'budget', label: 'Budget', icon: <Wallet size={19} /> },
  { id: 'logistique', label: 'Résas', icon: <Ticket size={19} /> },
  { id: 'securite', label: 'Sécurité', icon: <ShieldCheck size={19} /> },
] as const;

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
}) {
  const [tab, setTab] = useState<TabId>('synthese');
  const [sacLens, setSacLens] = useState<'all' | 'alerts' | 'todo'>('all');
  const [budgetLens, setBudgetLens] = useState<'lines' | 'timeline'>('lines');
  const [expandedDay, setExpandedDay] = useState<number | null>(null);
  const [expandedBookingId, setExpandedBookingId] = useState<string | null>(null);
  const [openSafetySection, setOpenSafetySection] = useState<'weather' | 'papers' | 'safety' | null>(null);
  const [editingKitId, setEditingKitId] = useState<string | null>(null);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [newKitName, setNewKitName] = useState('');
  const [newExpenseLabel, setNewExpenseLabel] = useState('');
  const [newExpenseAmount, setNewExpenseAmount] = useState('');
  const [newSafetyNote, setNewSafetyNote] = useState('');
  const [checkedSafety, setCheckedSafety] = useState<Record<string, boolean>>({});
  const [mapExpanded, setMapExpanded] = useState(false);
  const [followUp, setFollowUp] = useState('');
  const [listening, setListening] = useState(false);
  const [offersRefreshing, setOffersRefreshing] = useState(false);
  const [offersNotice, setOffersNotice] = useState<string | null>(null);
  const [activeCheckoutSession, setActiveCheckoutSession] = useState<CompasInAppCheckoutSession | null>(null);
  const [bookedRefs, setBookedRefs] = useState<Record<string, string>>({});
  const [checkoutBusyId, setCheckoutBusyId] = useState<string | null>(null);
  const [checkoutFeedback, setCheckoutFeedback] = useState<{
    message: string;
    checkoutUrl?: string;
    isError?: boolean;
  } | null>(null);

  const totalKm = useMemo(
    () => Math.round(plan.days.reduce((s, d) => s + (d.distanceKm ?? 0), 0)),
    [plan.days]
  );

  const kitStats = useMemo(() => {
    const total = plan.kit.length || 1;
    const ready = plan.kit.filter((k) => k.status === 'owned_ok' || k.packed).length;
    const alerts = plan.kit.filter((k) => k.status !== 'owned_ok');
    return { readyPct: Math.round((ready / total) * 100), alerts };
  }, [plan.kit]);

  const filteredKit = useMemo(() => {
    if (sacLens === 'alerts') return plan.kit.filter((k) => k.status !== 'owned_ok');
    if (sacLens === 'todo') return plan.kit.filter((k) => !k.packed);
    return plan.kit;
  }, [plan.kit, sacLens]);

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

  /* ---- Mutations réactives (tout est modifiable et le reste s'adapte) ---- */
  const updatePartySize = (delta: number) => {
    const nextParty = Math.max(1, Math.min(20, plan.partySize + delta));
    if (nextParty === plan.partySize) return;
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
    setOffersNotice(null);
    setCheckoutFeedback(null);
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
        setOffersNotice(
          `${json.offers.length} offre(s) en direct actualisée(s)${json.mode ? ` (${json.mode})` : ''}.`
        );
      } else {
        setOffersNotice(
          'Tarifs estimés à jour (aucune offre partenaire supplémentaire sur ces dates).'
        );
      }
    } catch {
      setOffersNotice('Impossible de joindre les partenaires pour le moment.');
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
    amountEur: number;
    currency?: string;
    productId?: string | null;
  }) => {
    if (offer.vertical !== 'gear' && !offer.providerReference && !offer.externalUrl) {
      setCheckoutFeedback({
        message: 'Offre estimée — chargement des offres réelles réservables (Nuitée / Viator)…',
        isError: false,
      });
      if (!offersRefreshing) void handleRefreshLiveOffers();
      return;
    }
    setCheckoutBusyId(offer.offerId);
    setCheckoutFeedback(null);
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
        setCheckoutFeedback({
          message: json.error ?? 'Impossible de lancer le checkout pour le moment.',
          isError: true,
        });
      } else if (
        json.checkoutChannel === 'nuitee_sdk' ||
        json.checkoutChannel === 'in_app_sheet'
      ) {
        setCheckoutFeedback(null);
        setActiveCheckoutSession({
          offerId: offer.offerId,
          title: offer.title,
          amountEur: offer.amountEur,
          currency: offer.currency ?? 'EUR',
          provider: json.provider ?? offer.provider,
          morLabel: json.morLabel ?? offer.provider,
          checkoutChannel: json.checkoutChannel,
          checkoutUrl: json.checkoutUrl ?? null,
          paymentSdk: json.paymentSdk ?? null,
        });
      } else {
        setCheckoutFeedback({
          message: json.message ?? 'Ajouté au checkout LKDV.',
          checkoutUrl: json.checkoutUrl ?? '/checkout',
        });
      }
    } catch {
      setCheckoutFeedback({
        message: 'Erreur réseau lors de la réservation.',
        isError: true,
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

  return (
    <div className="cp6-workspace">
      {/* Zone Carte interactive interconnectée avec les drawers */}
      <div className="cp6-map-band" data-expanded={mapExpanded ? 'true' : 'false'}>
        <CompasMapView
          days={plan.days}
          routeGeojson={plan.routeGeojson ?? null}
          mapPois={plan.mapPois ?? []}
          expanded={mapExpanded}
          activeDay={expandedDay}
          onSelectDay={(dayNum) => {
            setTab('jours');
            setExpandedDay((prev) => (prev === dayNum ? null : dayNum));
          }}
        />
        <div className="cp6-map-overlay-top">
          <button
            type="button"
            className="cp6-brand-pill cp6-glass-capsule"
            style={{ border: 0, cursor: 'pointer' }}
            onClick={onOpenTrips}
            aria-label="Changer de voyage"
          >
            <Compass size={15} />
            <span>{plan.title}</span>
            {saveState === 'saving' && <small style={{ opacity: 0.7 }}>· …</small>}
            {saveState === 'offline' && <small style={{ color: 'var(--cp6-warn)' }}>· Offline</small>}
            <ChevronDown size={14} />
          </button>
          <div style={{ display: 'flex', gap: 6 }}>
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
              aria-label={mapExpanded ? 'Réduire la carte' : 'Agrandir la carte'}
              onClick={() => setMapExpanded((v) => !v)}
            >
              {mapExpanded ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </button>
            <button
              type="button"
              className="cp6-icon-btn cp6-glass-capsule"
              aria-label="Nouveau voyage"
              onClick={onNewTrip}
            >
              <Plus size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Drawer Principal Bible Design : Grabber centré (zéro ×) + CapsuleTabs ICÔNES PURES SANS LIBELLÉ */}
      <section className="cp6-sheet-main" aria-label={`Dossier voyage ${plan.title}`}>
        <button
          type="button"
          className="cp6-grabber"
          aria-label="Ajuster la hauteur de la carte"
          onClick={() => setMapExpanded((v) => !v)}
        >
          <span />
        </button>

        <CapsuleTabs
          items={TAB_ITEMS}
          value={tab}
          onChange={(id) => setTab(id as TabId)}
          ariaLabel="Sections du voyage"
          showLabels={false}
        />

        {checkoutFeedback && (
          <div
            className={`cp6-panel ${checkoutFeedback.isError ? 'cp6-panel-warn' : 'cp6-panel-good'}`}
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}
          >
            <span style={{ fontSize: 13, fontWeight: 600 }}>{checkoutFeedback.message}</span>
            {checkoutFeedback.checkoutUrl && (
              <Link
                href={checkoutFeedback.checkoutUrl}
                className="cp6-btn-primary"
                style={{ minHeight: 36, padding: '0 14px', fontSize: 13, textDecoration: 'none' }}
              >
                <CreditCard size={14} />
                Finaliser le paiement
              </Link>
            )}
          </div>
        )}

        {/* VOLET 1 : SYNTHÈSE (KPIs 100 % INTERACTIFS + RETOUCHE RAPIDE) */}
        {tab === 'synthese' && (
          <div className="cp6-list">
            <div className="cp6-kpi-grid">
              <button type="button" className="cp6-kpi" onClick={onOpenSettings} aria-label="Modifier les dates et la durée">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{plan.durationDays} j</strong>
                  <Pencil size={13} color="var(--cp6-ink2)" />
                </div>
                <span>{plan.startDate}</span>
              </button>
              <button type="button" className="cp6-kpi" onClick={() => setTab('jours')} aria-label="Ouvrir la timeline des jours">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{totalKm} km</strong>
                  <ChevronRight size={14} color="var(--cp6-ink2)" />
                </div>
                <span>{plan.partySize} pers.</span>
              </button>
              <button type="button" className="cp6-kpi" onClick={() => setTab('budget')} aria-label="Ouvrir le budget détaillé">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{plan.budgetPerPersonEur} €</strong>
                  <ChevronRight size={14} color="var(--cp6-ink2)" />
                </div>
                <span>par personne</span>
              </button>
              <button type="button" className="cp6-kpi" onClick={() => setTab('sac')} aria-label="Ouvrir le sac intelligent">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{kitStats.readyPct} %</strong>
                  <ChevronRight size={14} color="var(--cp6-ink2)" />
                </div>
                <span>sac prêt</span>
              </button>
            </div>

            {/* Ajustement instantané du groupe (adapte le budget en direct) */}
            <div className="cp6-panel" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--cp6-brand)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Users size={15} />
                Voyageurs ({plan.partySize})
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button type="button" className="cp6-icon-btn" style={{ width: 34, height: 34 }} aria-label="Retirer un voyageur" onClick={() => updatePartySize(-1)}>
                  <Minus size={15} />
                </button>
                <strong style={{ minWidth: 20, textAlign: 'center' }}>{plan.partySize}</strong>
                <button type="button" className="cp6-icon-btn" style={{ width: 34, height: 34 }} aria-label="Ajouter un voyageur" onClick={() => updatePartySize(1)}>
                  <Plus size={15} />
                </button>
              </div>
            </div>

            {kitStats.alerts.some((a) => a.explicitRecommendation) && (
              <div className="cp6-panel cp6-panel-warn">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 14, color: 'var(--cp6-warn)' }}>
                  <AlertTriangle size={16} />
                  Détecté dans ton matériel & ton cercle
                </div>
                {kitStats.alerts
                  .filter((a) => a.explicitRecommendation)
                  .slice(0, 3)
                  .map((a) => (
                    <p key={a.id} style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
                      • {a.explicitRecommendation}
                    </p>
                  ))}
                <button
                  type="button"
                  className="cp6-btn-ghost"
                  style={{ alignSelf: 'flex-start', minHeight: 36 }}
                  onClick={() => {
                    setTab('sac');
                    setSacLens('alerts');
                  }}
                >
                  Gérer dans le sac ({kitStats.alerts.length})
                </button>
              </div>
            )}

            {plan.deductions.length > 0 && (
              <div className="cp6-panel">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 14, color: 'var(--cp6-brand)' }}>
                    <Sparkles size={15} />
                    Déduit automatiquement
                  </span>
                  <button type="button" className="cp6-btn-ghost" style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }} onClick={onOpenSettings}>
                    Retoucher
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {plan.deductions.map((d) => (
                    <div key={d.key} style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <span>
                        <strong>{d.label}</strong> : {d.value}
                      </span>
                      <span style={{ color: 'var(--cp6-ink2)', textAlign: 'right' }}>{d.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="cp6-panel cp6-panel-good">
              <strong style={{ fontSize: 14, color: 'var(--cp6-good)' }}>Synthèse profil ({plan.profileAdaptedAs})</strong>
              {plan.highlights.map((h, i) => (
                <p key={i} style={{ margin: 0, fontSize: 13 }}>
                  ✓ {h}
                </p>
              ))}
              {plan.biomechanics && (
                <p style={{ margin: 0, fontSize: 12, color: 'var(--cp6-ink2)' }}>
                  Effort ({plan.biomechanics.engineUsed === 'rust_wasm_local' ? 'Rust/WASM' : 'Local'} · {plan.biomechanics.computeTimeMs} ms) : ~{Math.round(plan.biomechanics.totalDurationMin / 60)}h · {plan.biomechanics.totalKcal} kcal · sac {plan.biomechanics.packWeightKg} kg.
                </p>
              )}
            </div>
          </div>
        )}

        {/* VOLET 2 : JOURS (TIMELINE COMPACTE PLIABLE + ÉDITION COMPLÈTE) */}
        {tab === 'jours' && (
          <div className="cp6-list">
            <div className="cp6-timeline">
              {plan.days.map((d) => {
                const isOpen = expandedDay === d.day;
                return (
                  <article key={d.day} className="cp6-tl-item">
                    <span className="cp6-tl-dot" aria-hidden="true" />
                    <button
                      type="button"
                      className="cp6-tl-head"
                      aria-expanded={isOpen}
                      onClick={() => setExpandedDay(isOpen ? null : d.day)}
                    >
                      <div style={{ minWidth: 0 }}>
                        <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                          J{d.day} · {d.title}
                        </strong>
                        <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                          {[
                            d.distanceKm != null ? `${d.distanceKm} km` : null,
                            d.elevationGainM != null ? `D+ ${d.elevationGainM} m` : null,
                            d.stayPriceEur ? `~${d.stayPriceEur} €` : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                      {isOpen ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
                    </button>

                    {isOpen && (
                      <div className="cp6-tl-body">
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
                            style={{ alignSelf: 'flex-end', minHeight: 34, fontSize: 12, color: 'var(--cp6-bad)' }}
                            onClick={() => removeDay(d.day)}
                          >
                            <Trash2 size={13} />
                            Supprimer ce jour
                          </button>
                        )}
                      </div>
                    )}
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

        {/* VOLET 3 : SAC (BLOCS PRODUIT CANONIQUES 2 COLONNES + RETOUCHE & OFFRES ABONNÉS/CLUB) */}
        {tab === 'sac' && (
          <div className="cp6-list">
            {/* Ajout rapide d'équipement */}
            <div style={{ display: 'flex', gap: 8 }}>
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

                return (
                  <article key={item.id} className="cp6-product-card">
                    <div className="cp6-product-thumb">
                      <img src={imgSrc} alt={item.name} loading="lazy" />
                      <div style={{ position: 'absolute', top: 6, left: 6 }}>
                        {renderGearStatusChip(item)}
                      </div>
                      {weightLabel && (
                        <span
                          style={{
                            position: 'absolute',
                            bottom: 6,
                            right: 6,
                            padding: '2px 7px',
                            borderRadius: 9999,
                            fontSize: 10,
                            fontWeight: 700,
                            background: 'rgba(255,255,255,0.9)',
                            color: 'var(--cp6-brand)',
                          }}
                        >
                          {weightLabel}
                        </span>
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

                    {/* Offre explicite d'abonné / club */}
                    {item.socialOffers[0] && (
                      <div style={{ padding: 7, borderRadius: 12, background: 'var(--cp6-mint)', display: 'flex', flexDirection: 'column', gap: 5 }}>
                        <span style={{ fontSize: 11, lineHeight: 1.3 }}>
                          <strong>{item.socialOffers[0].ownerName}</strong> ({item.socialOffers[0].clubName ?? item.socialOffers[0].relation}) ·{' '}
                          {item.socialOffers[0].listingMode === 'pret'
                            ? 'Prêt gratuit'
                            : item.socialOffers[0].listingMode === 'location'
                              ? `Loc. ${item.socialOffers[0].priceEur ?? 8} €/j`
                              : `Vente ${item.socialOffers[0].priceEur ?? 30} €`}
                        </span>
                        <div style={{ display: 'flex', gap: 4 }}>
                          <Link
                            href={`/messagerie?to=${encodeURIComponent(item.socialOffers[0].ownerId)}&item=${encodeURIComponent(item.socialOffers[0].itemName)}`}
                            className="cp6-btn-primary"
                            style={{ minHeight: 28, padding: '0 8px', fontSize: 11, textDecoration: 'none', flex: 1 }}
                          >
                            <MessageCircle size={12} />
                            Contacter
                          </Link>
                        </div>
                      </div>
                    )}

                    {/* Alternative Boutique LKDV */}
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

            {/* Lentilles icônes bas-droite (Sac) */}
            <div className="cp6-bottom-right-lenses" role="group" aria-label="Filtrer le sac">
              <button type="button" className="cp6-lens-btn" aria-pressed={sacLens === 'all'} aria-label="Tout le sac" title="Tout le sac" onClick={() => setSacLens('all')}>
                <Backpack size={18} />
              </button>
              <button type="button" className="cp6-lens-btn" aria-pressed={sacLens === 'alerts'} aria-label="Alertes et réseau" title="Alertes et réseau" onClick={() => setSacLens('alerts')}>
                <AlertTriangle size={18} />
              </button>
              <button type="button" className="cp6-lens-btn" aria-pressed={sacLens === 'todo'} aria-label="Reste à préparer" title="Reste à préparer" onClick={() => setSacLens('todo')}>
                <ListChecks size={18} />
              </button>
            </div>
          </div>
        )}

        {/* VOLET 4 : BUDGET (POSTES ÉDITABLES + SOUS-VOLET TIMELINE) */}
        {tab === 'budget' && (
          <div className="cp6-list">
            {plan.budgetAlert && (
              <div className="cp6-panel cp6-panel-warn">
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--cp6-warn)' }}>
                  <AlertTriangle size={15} />
                  Alerte budget cible
                </strong>
                <p style={{ margin: 0, fontSize: 13 }}>{plan.budgetAlert}</p>
              </div>
            )}

            <div className="cp6-panel cp6-panel-good" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>Total ({plan.partySize} pers.)</div>
                <strong style={{ fontSize: 24, color: 'var(--cp6-brand)' }}>{plan.totalBudgetEur} €</strong>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>Par personne</div>
                <strong style={{ fontSize: 18, color: 'var(--cp6-good)' }}>{plan.budgetPerPersonEur} €</strong>
              </div>
            </div>

            {budgetLens === 'lines' ? (
              <>
                {plan.budgetLines.map((line) => {
                  const isEditing = editingBudgetId === line.id;
                  return (
                    <div key={line.id} className="cp6-item-row">
                      <div className="cp6-item-head">
                        <button
                          type="button"
                          onClick={() => setEditingBudgetId(isEditing ? null : line.id)}
                          style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', cursor: 'pointer', flex: 1 }}
                        >
                          <strong style={{ fontSize: 14, display: 'block' }}>{line.label}</strong>
                          {line.detail && <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>{line.detail}</span>}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBudgetId(isEditing ? null : line.id)}
                          style={{ border: 0, background: 'transparent', display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
                        >
                          <strong style={{ fontSize: 15, color: 'var(--cp6-brand)' }}>{line.amountEur} €</strong>
                          <Pencil size={13} color="var(--cp6-ink2)" />
                        </button>
                      </div>
                      {isEditing && (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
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

                {/* Ajouter une dépense personnalisée */}
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    className="cp6-inline-input"
                    placeholder="Nouveau poste (ex. forfait ski)"
                    value={newExpenseLabel}
                    onChange={(e) => setNewExpenseLabel(e.target.value)}
                  />
                  <input
                    type="number"
                    min={1}
                    className="cp6-inline-input"
                    style={{ width: 92 }}
                    placeholder="€"
                    value={newExpenseAmount}
                    onChange={(e) => setNewExpenseAmount(e.target.value)}
                  />
                  <button type="button" className="cp6-btn-primary" style={{ minHeight: 36, padding: '0 12px' }} onClick={addBudgetLine}>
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
                      <strong style={{ fontSize: 15, color: 'var(--cp6-brand)', whiteSpace: 'nowrap' }}>{step.amountEur} €</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Lentilles icônes bas-droite (Budget : Postes ↔ Timeline) */}
            <div className="cp6-bottom-right-lenses" role="group" aria-label="Vue budget">
              <button
                type="button"
                className="cp6-lens-btn"
                aria-pressed={budgetLens === 'lines'}
                aria-label="Postes de dépenses"
                title="Postes de dépenses"
                onClick={() => setBudgetLens('lines')}
              >
                <Wallet size={18} />
              </button>
              <button
                type="button"
                className="cp6-lens-btn"
                aria-pressed={budgetLens === 'timeline'}
                aria-label="Timeline des dépenses"
                title="Timeline des dépenses"
                onClick={() => setBudgetLens('timeline')}
              >
                <Clock size={18} />
              </button>
            </div>
          </div>
        )}

        {/* VOLET 5 : RÉSAS EN TIMELINE + FICHES RÉSERVATION INTERCONNECTÉES CARTE */}
        {tab === 'logistique' && (
          <div className="cp6-list cp6-animate-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="cp6-btn-ghost"
                style={{ minHeight: 36, fontSize: 12 }}
                disabled={offersRefreshing}
                onClick={() => void handleRefreshLiveOffers()}
              >
                <RefreshCw size={13} className={offersRefreshing ? 'animate-spin' : undefined} />
                {offersRefreshing ? 'Actualisation…' : 'Actualiser les offres en direct'}
              </button>
              <Link
                href="/kit-studio"
                className="cp6-btn-ghost"
                style={{ minHeight: 36, fontSize: 12, textDecoration: 'none' }}
              >
                Sac 3D Kit Studio
              </Link>
            </div>
            {offersRefreshing && (
              <div className="cp6-panel cp6-panel-good" role="status">
                <span style={{ fontSize: 12, fontWeight: 600 }}>
                  Chargement des offres réelles réservables (Nuitée Connect · Viator)…
                </span>
              </div>
            )}
            {!offersRefreshing && offersNotice && (
              <div className="cp6-panel cp6-panel-good" role="status">
                <span style={{ fontSize: 12, fontWeight: 600 }}>{offersNotice}</span>
              </div>
            )}
            <div className="cp6-timeline">
              {plan.bookings.map((b, idx) => {
                const isOpen = expandedBookingId === b.id;
                const bookedRef = bookedRefs[b.id];
                const TicketIcon =
                  b.vertical === 'flight'
                    ? Plane
                    : b.vertical === 'car'
                      ? Car
                      : b.vertical === 'hotel'
                        ? BedDouble
                        : Compass;
                const linkedDay = Math.min(plan.days.length, idx + 1);

                return (
                  <article key={b.id} className="cp6-tl-item">
                    <span className="cp6-tl-dot" aria-hidden="true" />
                    <button
                      type="button"
                      className="cp6-ticket-head"
                      aria-expanded={isOpen}
                      onClick={() => {
                        setExpandedBookingId(isOpen ? null : b.id);
                        setExpandedDay(isOpen ? null : linkedDay);
                      }}
                    >
                      <span className="cp6-ticket-ico">
                        <TicketIcon size={18} />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ fontSize: 14, color: 'var(--cp6-brand)', display: 'block' }}>
                          {b.title}
                        </strong>
                        <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>
                          {b.date ?? plan.startDate} · {b.morLabel ?? b.provider}
                        </span>
                      </div>
                      {bookedRef && (
                        <span className="cp6-chip" data-tone="good">
                          Réservé
                        </span>
                      )}
                      <strong style={{ fontSize: 15, color: 'var(--cp6-brand)', whiteSpace: 'nowrap' }}>
                        {b.amountEur} €
                      </strong>
                      {isOpen ? <ChevronDown size={15} color="var(--cp6-ink2)" /> : <ChevronRight size={15} color="var(--cp6-ink2)" />}
                    </button>

                    {isOpen && (
                      <div className="cp6-animate-in">
                        <div className="cp6-ticket-divider" />
                        <div style={{ padding: '10px 13px 13px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                            <span style={{ fontSize: 12, color: 'var(--cp6-ink2)' }}>{b.subtitle}</span>
                            <input
                              type="number"
                              min={1}
                              aria-label={`Montant ${b.title}`}
                              className="cp6-inline-input"
                              style={{ width: 88, textAlign: 'right', fontWeight: 700 }}
                              value={b.amountEur}
                              onChange={(e) => updateBookingAmount(b.id, Number(e.target.value) || 1)}
                            />
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                            <span className="cp6-chip">
                              Paiement sécurisé · {b.morLabel ?? b.provider}
                            </span>
                            {bookedRef ? (
                              <span className="cp6-chip" data-tone="good">
                                <Check size={13} aria-hidden="true" />
                                {bookedRef === 'Confirmé' ? 'Réservé' : `Réservé · ${bookedRef}`}
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="cp6-btn-primary"
                                style={{ minHeight: 38, padding: '0 14px', fontSize: 13 }}
                                disabled={checkoutBusyId === b.id}
                                onClick={() =>
                                  void handleIntegratedCheckout({
                                    offerId: b.id,
                                    vertical: b.vertical,
                                    provider: b.provider,
                                    providerReference: b.providerReference ?? null,
                                    externalUrl: b.externalUrl ?? null,
                                    title: b.title,
                                    amountEur: b.amountEur,
                                    currency: b.currency,
                                  })
                                }
                              >
                                <CreditCard size={14} />
                                {checkoutBusyId === b.id ? 'Ouverture…' : 'Réserver & payer'}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* VOLET 6 : SÉCURITÉ, MÉTÉO & FORMALITÉS (FORMAT VISUEL RÉDUIT → DÉVELOPPABLE AU CLIC) */}
        {tab === 'securite' && (
          <div className="cp6-list cp6-animate-in">
            {/* Carte visuelle 1 : Météo & Saison */}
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
              {openSafetySection === 'weather' && (
                <div className="cp6-tl-body cp6-animate-in" style={{ paddingTop: 10 }}>
                  <p style={{ margin: 0, fontSize: 13 }}>{plan.weatherSummary}</p>
                </div>
              )}
            </article>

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
                <span className="cp6-chip">
                  {plan.formalities.filter((_, i) => checkedSafety[`f-${i}`]).length}/{plan.formalities.length}
                </span>
                {openSafetySection === 'papers' ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
              </button>
              {openSafetySection === 'papers' && (
                <div className="cp6-tl-body cp6-animate-in" style={{ paddingTop: 10 }}>
                  {plan.formalities.map((rawF, i) => {
                    const key = `f-${i}`;
                    const f = rawF.includes('(undefined)')
                      ? 'Carte d’identité valide + carte Vitale / attestation mutuelle.'
                      : rawF;
                    return (
                      <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(checkedSafety[key])}
                          onChange={() => setCheckedSafety((m) => ({ ...m, [key]: !m[key] }))}
                        />
                        <span style={{ textDecoration: checkedSafety[key] ? 'line-through' : 'none' }}>{f}</span>
                      </label>
                    );
                  })}
                </div>
              )}
            </article>

            {/* Carte visuelle 3 : Sécurité & Hors-ligne */}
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
                <span className="cp6-chip" data-tone="warn">
                  {plan.safetyNotes.filter((_, i) => checkedSafety[`s-${i}`]).length}/{plan.safetyNotes.length}
                </span>
                {openSafetySection === 'safety' ? <ChevronDown size={16} color="var(--cp6-ink2)" /> : <ChevronRight size={16} color="var(--cp6-ink2)" />}
              </button>
              {openSafetySection === 'safety' && (
                <div className="cp6-tl-body cp6-animate-in" style={{ paddingTop: 10 }}>
                  {plan.safetyNotes.map((s, i) => {
                    const key = `s-${i}`;
                    return (
                      <label key={key} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(checkedSafety[key])}
                          onChange={() => setCheckedSafety((m) => ({ ...m, [key]: !m[key] }))}
                        />
                        <span style={{ textDecoration: checkedSafety[key] ? 'line-through' : 'none' }}>
                          <Check size={12} style={{ display: 'inline', marginRight: 4 }} />
                          {s}
                        </span>
                      </label>
                    );
                  })}
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <input
                      className="cp6-inline-input"
                      placeholder="Ajouter un rappel…"
                      value={newSafetyNote}
                      onChange={(e) => setNewSafetyNote(e.target.value)}
                    />
                    <button type="button" className="cp6-btn-ghost" style={{ minHeight: 36 }} onClick={addSafetyReminder}>
                      <Plus size={14} />
                    </button>
                  </div>
                  <Link href="/explorer" className="cp6-btn-ghost" style={{ alignSelf: 'flex-start', minHeight: 36, textDecoration: 'none' }}>
                    Carte offline Explorer
                  </Link>
                </div>
              )}
            </article>
          </div>
        )}
      </section>

      {/* Barre Copilote flottante en bas */}
      <form
        className="cp6-copilot-dock cp6-glass-capsule"
        onSubmit={(e) => {
          e.preventDefault();
          const q = followUp.trim();
          if (q.length < 2) return;
          setFollowUp('');
          onRefinePrompt(`${plan.prompt}. Ajustement : ${q}`);
        }}
      >
        <button
          type="button"
          className="cp6-icon-btn"
          aria-label="Ouvrir les réglages en dur"
          onClick={onOpenSettings}
        >
          <SlidersHorizontal size={17} />
        </button>
        <input
          type="text"
          value={followUp}
          onChange={(e) => setFollowUp(e.target.value)}
          placeholder="Ajuste ton voyage… (ex. on part à 4, ajoute 1 jour)"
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
            if (activeCheckoutSession.checkoutChannel === 'in_app_sheet') {
              setActiveCheckoutSession(null);
            }
          }}
        />
      )}
    </div>
  );
}
