'use client';

import { useCallback, useId, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar,
  Check,
  Compass,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

import {
  LoanCard,
  isLoanActive,
  isLoanOverdue,
  type LoanAction,
  type LoanActionHandler,
  type LoanActionOutcome,
  type LoanRecord,
  type LoanViewer,
} from '../cards/LoanCard';
import { SlotUnavailable } from './SlotUnavailable';

export type LoansLens = 'lend' | 'borrow' | 'trust';

export interface TrustSummary {
  verified: boolean;
  active: number;
  /** `null` quand aucun retour côté emprunteur n'existe. */
  onTimeRate: number | null;
  /** `null` quand le propriétaire n'a encore reçu aucune note. */
  rating: number | null;
  /** Lecture des prêts en échec : ne pas afficher de faux zéro. */
  unavailable?: boolean;
}

export interface LoansSlotProps {
  /** `lend` / `lender` · `borrow` / `borrower` · `trust` (ids de la coquille). */
  lens?: string;
  /** Payload du bootstrap : `{ loans, trust, gearItems }`. Aucune donnée inventée. */
  payload?: unknown;
  loans?: LoanRecord[];
  trust?: TrustSummary;
  viewer?: LoanViewer;
  onAction?: LoanActionHandler;
}

interface LendableGearItem {
  id: string;
  name: string;
  category: string;
  weightG: number | null;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Les ids de lentille de `ProfileDrawerHost` sont `lender`/`borrower`. */
export function normalizeLoansLens(lens?: string): LoansLens {
  if (lens === 'trust') return 'trust';
  if (lens === 'borrow' || lens === 'borrower') return 'borrow';
  return 'lend';
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function isoDaysFromNow(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Propriétaire par défaut, visiteur si l'appelant le dit : prop directe,
 * `payload.viewer`, puis `payload.profile.viewer` (profil public).
 */
export function resolveLoansViewer(viewer: LoanViewer | undefined, payload: unknown): LoanViewer {
  if (viewer === 'owner' || viewer === 'visitor') return viewer;
  const root = asRecord(payload);
  if (root?.viewer === 'visitor') return 'visitor';
  const profile = asRecord(root?.profile);
  if (profile?.viewer === 'visitor') return 'visitor';
  return 'owner';
}

/** Lecture défensive du payload bootstrap : aucune ligne sans identifiant. */
export function readLoansPayload(payload: unknown): LoanRecord[] {
  const root = asRecord(payload);
  if (!root || !Array.isArray(root.loans)) return [];

  return root.loans.flatMap((entry) => {
    const row = asRecord(entry);
    const id = asString(row?.id);
    if (!row || !id) return [];
    return [
      {
        id,
        itemName: asString(row.itemName),
        counterpart: asString(row.counterpart),
        role: row.role === 'borrower' || row.role === 'borrow' ? ('borrower' as const) : ('lender' as const),
        status: asString(row.status),
        loanedAt: asString(row.loanedAt),
        dueDate: asString(row.dueDate),
        returnedAt: asString(row.returnedAt),
        rating: asNumber(row.rating),
        imageUrl: asString(row.imageUrl) || null,
      },
    ];
  });
}

function readLendableGear(payload: unknown): LendableGearItem[] {
  const root = asRecord(payload);
  if (!root || !Array.isArray(root.gearItems)) return [];
  const items: LendableGearItem[] = [];
  for (const entry of root.gearItems) {
    const row = asRecord(entry);
    if (!row) continue;
    const rawId = asString(row.realId) || asString(row.id);
    if (!UUID_RE.test(rawId)) continue;
    const name = asString(row.n) || asString(row.name) || 'Matériel';
    const category = asString(row.c) || asString(row.category) || '';
    const weightG = asNumber(row.w) ?? asNumber(row.weight_g);
    items.push({ id: rawId, name, category, weightG });
  }
  return items;
}

/** Carte agrégée : les quatre nombres du bootstrap, rien de plus. */
export function readTrustPayload(payload: unknown): TrustSummary | null {
  const root = asRecord(payload);
  const row = asRecord(root?.trust);
  if (!row) return null;
  return {
    verified: row.verified === true,
    active: asNumber(row.active) ?? 0,
    onTimeRate: asNumber(row.onTimeRate),
    rating: asNumber(row.rating),
    unavailable: root?.trustUnavailable === true,
  };
}

function formatRating(value: number): string {
  return value.toLocaleString('fr-FR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="lkdv-slot-state" data-state="empty">
      <span className="lkdv-slot-state-ico" aria-hidden="true">
        ○
      </span>
      <p>{label}</p>
    </div>
  );
}

function TrustCard({ trust }: { trust: TrustSummary | null }) {
  const titleId = useId();
  if (!trust) return <EmptyState label="Aucune donnée de confiance." />;
  const unavailable = trust.unavailable === true;
  const verified = !unavailable && trust.verified;
  const scorePct =
    !unavailable && trust.onTimeRate !== null
      ? Math.max(0, Math.min(100, trust.onTimeRate))
      : !unavailable && trust.rating !== null
        ? Math.round((trust.rating / 5) * 100)
        : null;

  return (
    <article
      className="lkdv-trust-card"
      aria-labelledby={titleId}
      role="button"
      tabIndex={0}
      onClick={() => (window as any).__lkdvOpenTrust?.()}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          (window as any).__lkdvOpenTrust?.();
        }
      }}
    >
      <header className="lkdv-trust-head">
        <div className="lkdv-trust-ico-wrap" aria-hidden="true">
          <ShieldCheck size={20} strokeWidth={1.9} />
        </div>
        <div className="lkdv-trust-head-txt">
          <h3 className="lkdv-trust-title" id={titleId}>
            Indice de confiance
          </h3>
          <p className="lkdv-trust-sub">Agrégat de tes prêts, sans historique détaillé.</p>
        </div>
        <span className={`lkdv-trust-badge ${verified ? 'is-on' : 'is-off'}`}>
          <span className="lkdv-trust-badge-ico" aria-hidden="true">
            {verified ? '✓' : '○'}
          </span>
          <span className="lkdv-trust-badge-txt">
            {unavailable ? 'Vérification indisponible' : verified ? 'Profil vérifié' : 'Profil non vérifié'}
          </span>
        </span>
      </header>

      {scorePct !== null ? (
        <div className="lkdv-trust-bar-wrap" aria-hidden="true">
          <div className="lkdv-trust-bar">
            <i style={{ width: `${scorePct}%` }} />
          </div>
        </div>
      ) : null}

      <div className="lkdv-trust-grid" role="group" aria-label="Agrégats de confiance">
        <div className="lkdv-trust-stat">
          <b>{unavailable ? '—' : trust.active}</b>
          <span>Prêts actifs</span>
        </div>
        <div className="lkdv-trust-stat">
          <b>{unavailable ? '—' : trust.onTimeRate === null ? 'Aucun retour' : `${trust.onTimeRate} %`}</b>
          <span>Taux de retour à temps</span>
        </div>
        <div className="lkdv-trust-stat">
          <b>{unavailable ? '—' : trust.rating === null ? 'Pas encore noté' : `${formatRating(trust.rating)} / 5`}</b>
          <span>Note moyenne</span>
        </div>
      </div>

      <p className="lkdv-trust-tip">
        Chaque retour à temps et chaque évaluation renforcent ta fiabilité auprès de la communauté.
      </p>
    </article>
  );
}

type LoanFilter = 'all' | 'encours' | 'j7' | 'retard' | 'histo';

/**
 * Slot Prêts — Gestion intuitive en verre liquide Apple LKDV.
 *
 * - **Je prête** : en-tête clair + bouton « + Prêter » (formulaire express relié
 *   à `/api/compte/loans`), KPIs filtrables au tap, filtres par statut, recherche
 *   rapide et cartes enrichies (photos réelles, compte à rebours, progression).
 * - **J'emprunte** : même clarté côté emprunteur + accès direct à `/hub?section=materiel`.
 * - **Confiance** : carte agrégée uniquement — aucun historique de prêts.
 */
export function LoansSlot({
  lens,
  payload,
  loans,
  trust,
  viewer,
  onAction,
}: LoansSlotProps) {
  const activeLens = normalizeLoansLens(lens);
  const [overrides, setOverrides] = useState<Record<string, Partial<LoanRecord>>>({});
  const [createdLoans, setCreatedLoans] = useState<LoanRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<LoanFilter>('all');
  const [search, setSearch] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [selectedGearId, setSelectedGearId] = useState('');
  const [counterpartInput, setCounterpartInput] = useState('');
  const [dueDateInput, setDueDateInput] = useState(() => isoDaysFromNow(14));
  const [creating, setCreating] = useState(false);
  const [createFeedback, setCreateFeedback] = useState<{ tone: 'info' | 'error'; text: string } | null>(null);

  const sourceLoans = useMemo(() => loans ?? readLoansPayload(payload), [loans, payload]);
  const sourceTrust = useMemo(() => trust ?? readTrustPayload(payload), [trust, payload]);
  const lendableGear = useMemo(() => readLendableGear(payload), [payload]);
  const loansUnavailable =
    !Array.isArray(loans) && asRecord(payload)?.trustUnavailable === true;
  const viewerMode = resolveLoansViewer(viewer, payload);
  const isOwner = viewerMode === 'owner';

  const effectiveLoans = useMemo(
    () =>
      [...createdLoans, ...sourceLoans].map((loan) => ({
        ...loan,
        ...(overrides[loan.id] ?? {}),
      })),
    [createdLoans, sourceLoans, overrides]
  );

  const roleLoans = useMemo(() => {
    const role = activeLens === 'borrow' ? 'borrower' : 'lender';
    const rank = (loan: LoanRecord) =>
      loan.status === 'en_attente'
        ? 0
        : isLoanActive(loan)
          ? isLoanOverdue(loan)
            ? 1
            : 2
          : 3;
    return effectiveLoans
      .filter((loan) => loan.role === role)
      .slice()
      .sort((a, b) => {
        const byRank = rank(a) - rank(b);
        if (byRank !== 0) return byRank;
        return (a.dueDate || a.loanedAt).localeCompare(b.dueDate || b.loanedAt);
      });
  }, [effectiveLoans, activeLens]);

  const recentCounterparts = useMemo(() => {
    const seen = new Set<string>();
    const names: string[] = [];
    for (const loan of roleLoans) {
      const name = loan.counterpart?.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        names.push(name);
      }
      if (names.length >= 4) break;
    }
    return names;
  }, [roleLoans]);

  const summary = useMemo(() => {
    const year = String(new Date().getFullYear());
    const inSevenDays = isoDaysFromNow(7);
    const today = new Date().toISOString().slice(0, 10);
    return {
      active: roleLoans.filter(isLoanActive).length,
      pending: roleLoans.filter((loan) => loan.status === 'en_attente').length,
      overdue: roleLoans.filter((loan) => isLoanOverdue(loan)).length,
      thisYear: roleLoans.filter((loan) => loan.loanedAt.startsWith(year)).length,
      dueSoon: roleLoans.filter(
        (loan) => isLoanActive(loan) && loan.dueDate >= today && loan.dueDate <= inSevenDays
      ).length,
      history: roleLoans.filter((loan) => !isLoanActive(loan) && loan.status !== 'en_attente').length,
    };
  }, [roleLoans]);

  const visibleLoans = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const today = new Date().toISOString().slice(0, 10);
    const inSevenDays = isoDaysFromNow(7);
    return roleLoans.filter((loan) => {
      if (needle) {
        const hay = `${loan.itemName} ${loan.counterpart}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      if (statusFilter === 'all') return true;
      if (statusFilter === 'histo') return !isLoanActive(loan) && loan.status !== 'en_attente';
      if (statusFilter === 'retard') return isLoanOverdue(loan);
      if (statusFilter === 'j7') {
        return isLoanActive(loan) && loan.dueDate >= today && loan.dueDate <= inSevenDays;
      }
      return isLoanActive(loan) || loan.status === 'en_attente';
    });
  }, [roleLoans, search, statusFilter]);

  const runDefaultAction = useCallback(
    async (
      action: LoanAction,
      loan: LoanRecord,
      rating?: number
    ): Promise<LoanActionOutcome> => {
      if (action === 'remind') {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(
            new CustomEvent('lkdv:loan-remind', { detail: { loanId: loan.id } })
          );
        }
        return { ok: false, reason: 'no_channel' };
      }

      try {
        const response = await fetch('/api/compte/loans', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action, loanId: loan.id, rating }),
        });
        if (!response.ok) return { ok: false, reason: 'request_failed' };
        if (action === 'accept') {
          setOverrides((current) => ({ ...current, [loan.id]: { status: 'en_cours' } }));
        } else if (action === 'decline') {
          setOverrides((current) => ({ ...current, [loan.id]: { status: 'annule' } }));
        } else if (action === 'return') {
          setOverrides((current) => ({
            ...current,
            [loan.id]: {
              status: 'rendu',
              returnedAt: new Date().toISOString().slice(0, 10),
            },
          }));
        } else if (action === 'rate' && rating !== undefined) {
          setOverrides((current) => ({ ...current, [loan.id]: { rating } }));
        } else if (action === 'dispute') {
          setOverrides((current) => ({ ...current, [loan.id]: { status: 'litige' } }));
        }
        return { ok: true };
      } catch {
        return { ok: false, reason: 'network_error' };
      }
    },
    []
  );

  const handleAction = useCallback<LoanActionHandler>(
    (action, loan, rating) => {
      if (onAction) return onAction(action, loan, rating);
      return runDefaultAction(action, loan, rating);
    },
    [onAction, runDefaultAction]
  );

  const handleCreateLoan = async (event: React.FormEvent) => {
    event.preventDefault();
    const gearId = selectedGearId || lendableGear[0]?.id || '';
    const counterpart = counterpartInput.trim();
    if (!gearId || !counterpart) {
      setCreateFeedback({ tone: 'error', text: 'Choisis un objet et un emprunteur.' });
      return;
    }
    setCreating(true);
    setCreateFeedback(null);
    try {
      const response = await fetch('/api/compte/loans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'request',
          itemId: gearId,
          counterpart,
          dueDate: dueDateInput || undefined,
        }),
      });
      if (!response.ok) throw new Error('create_failed');
      const data = (await response.json()) as { loan?: { id?: string; status?: string; loaned_at?: string; due_date?: string } };
      const gear = lendableGear.find((g) => g.id === gearId);
      const created: LoanRecord = {
        id: data.loan?.id || `local-${Date.now()}`,
        itemName: gear?.name || 'Matériel',
        counterpart,
        role: 'lender',
        status: data.loan?.status || 'en_cours',
        loanedAt: data.loan?.loaned_at || new Date().toISOString().slice(0, 10),
        dueDate: data.loan?.due_date || dueDateInput || '',
        returnedAt: '',
        rating: null,
      };
      setCreatedLoans((prev) => [created, ...prev]);
      setCounterpartInput('');
      setComposerOpen(false);
      setStatusFilter('all');
      setCreateFeedback({ tone: 'info', text: `Prêt enregistré pour ${counterpart}.` });
    } catch {
      setCreateFeedback({ tone: 'error', text: 'Impossible d’enregistrer ce prêt pour le moment.' });
    } finally {
      setCreating(false);
    }
  };

  if (activeLens === 'trust') {
    return (
      <section
        className="lkdv-loans"
        data-testid="slot-content"
        data-slot="prets"
        data-lens="trust"
      >
        <style dangerouslySetInnerHTML={{ __html: LOANS_CSS }} />
        <TrustCard trust={sourceTrust} />
      </section>
    );
  }

  if (loansUnavailable) {
    return (
      <section
        className="lkdv-loans"
        data-testid="slot-content"
        data-slot="prets"
        data-lens={activeLens}
        data-state="error"
      >
        <style dangerouslySetInnerHTML={{ __html: LOANS_CSS }} />
        <SlotUnavailable
          label="Prêts momentanément indisponibles."
          slot="prets"
          lens={activeLens}
          testId=""
        />
      </section>
    );
  }

  const isLend = activeLens === 'lend';
  const listLabel = isLend ? 'Prêts que tu accordes' : 'Prêts que tu empruntes';
  const toggleFilter = (next: LoanFilter) =>
    setStatusFilter((cur) => (cur === next ? 'all' : next));

  const filterChips: Array<[LoanFilter, string, number]> = isLend
    ? [
        ['all', 'Tous', roleLoans.length],
        ['encours', 'Actifs', summary.active + summary.pending],
        ['retard', 'En retard', summary.overdue],
        ['histo', 'Terminés', summary.history],
      ]
    : [
        ['all', 'Tous', roleLoans.length],
        ['encours', 'Actifs', summary.active + summary.pending],
        ['j7', 'À rendre', summary.dueSoon],
        ['retard', 'Retards', summary.overdue],
        ['histo', 'Historique', summary.history],
      ];

  const activeItems = visibleLoans.filter((l) => isLoanActive(l) || l.status === 'en_attente');
  const historyItems = visibleLoans.filter((l) => !isLoanActive(l) && l.status !== 'en_attente');
  const showSplitSections = statusFilter === 'all' && activeItems.length > 0 && historyItems.length > 0;

  return (
    <section
      className="lkdv-loans"
      data-testid="slot-content"
      data-slot="prets"
      data-lens={activeLens}
    >
      <style dangerouslySetInnerHTML={{ __html: LOANS_CSS }} />

      {/* En-tête contextuel clair + action rapide */}
      <header className="lkdv-loans-header">
        <div className="lkdv-loans-header-txt">
          <div className="lkdv-loans-title-row">
            <span className="lkdv-loans-role-ico" aria-hidden="true">
              {isLend ? <ArrowUpRight size={15} strokeWidth={2.2} /> : <ArrowDownLeft size={15} strokeWidth={2.2} />}
            </span>
            <h2 className="lkdv-loans-heading">{isLend ? 'Matériel prêté' : 'Matériel emprunté'}</h2>
          </div>
          <p className="lkdv-loans-sub">
            {summary.active > 0
              ? `${summary.active} en cours${summary.overdue > 0 ? ` · ${summary.overdue} en retard` : ''}`
              : summary.history > 0
                ? `Tout est rendu · ${summary.history} terminé${summary.history > 1 ? 's' : ''}`
                : isLend
                  ? 'Prête ton équipement et suis les retours'
                  : 'Retrouve ici le matériel emprunté'}
          </p>
        </div>

        {isOwner ? (
          isLend ? (
            <button
              type="button"
              className={`lkdv-loans-new-btn${composerOpen ? ' is-open' : ''}`}
              aria-expanded={composerOpen}
              onClick={() => {
                setCreateFeedback(null);
                setComposerOpen((open) => !open);
              }}
            >
              {composerOpen ? <X size={14} aria-hidden="true" /> : <Plus size={14} aria-hidden="true" />}
              <span>{composerOpen ? 'Fermer' : 'Prêter'}</span>
            </button>
          ) : (
            <Link className="lkdv-loans-explore-btn" href="/hub?section=materiel">
              <Compass size={13} aria-hidden="true" />
              <span>Explorer</span>
            </Link>
          )
        ) : null}
      </header>

      {/* Formulaire express "+ Prêter" sur place */}
      {isOwner && isLend && composerOpen ? (
        <form className="lkdv-loan-composer" onSubmit={(e) => void handleCreateLoan(e)}>
          <div className="lkdv-loan-comp-field">
            <label htmlFor="lkdv-loan-gear-select">Matériel à prêter</label>
            {lendableGear.length > 0 ? (
              <select
                id="lkdv-loan-gear-select"
                value={selectedGearId || lendableGear[0]?.id || ''}
                onChange={(e) => setSelectedGearId(e.target.value)}
              >
                {lendableGear.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                    {item.category ? ` · ${item.category}` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="lkdv-loan-comp-empty">
                <span>Ajoute d’abord un objet dans ton inventaire pour l’associer à un prêt.</span>
                <Link href="/hub?section=materiel">Ouvrir mon matériel</Link>
              </div>
            )}
          </div>

          <div className="lkdv-loan-comp-field">
            <label htmlFor="lkdv-loan-borrower-input">Prêté à</label>
            <input
              id="lkdv-loan-borrower-input"
              type="text"
              placeholder="Prénom et nom (ex. Lucas Petit)"
              value={counterpartInput}
              onChange={(e) => setCounterpartInput(e.target.value)}
              maxLength={120}
            />
            {recentCounterparts.length > 0 ? (
              <div className="lkdv-loan-comp-chips">
                {recentCounterparts.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={counterpartInput === name ? 'on' : ''}
                    onClick={() => setCounterpartInput(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="lkdv-loan-comp-field">
            <label htmlFor="lkdv-loan-due-input">
              <Calendar size={12} aria-hidden="true" />
              <span>Retour prévu</span>
            </label>
            <div className="lkdv-loan-comp-due-row">
              <div className="lkdv-loan-comp-presets">
                {[
                  [7, '+7 j'],
                  [14, '+14 j'],
                  [30, '+30 j'],
                ].map(([days, label]) => {
                  const target = isoDaysFromNow(Number(days));
                  return (
                    <button
                      key={String(days)}
                      type="button"
                      className={dueDateInput === target ? 'on' : ''}
                      onClick={() => setDueDateInput(target)}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
              <input
                id="lkdv-loan-due-input"
                type="date"
                value={dueDateInput}
                onChange={(e) => setDueDateInput(e.target.value)}
              />
            </div>
          </div>

          <div className="lkdv-loan-comp-footer">
            <button
              type="submit"
              className="lkdv-loan-comp-submit"
              disabled={creating || lendableGear.length === 0 || !counterpartInput.trim()}
            >
              <Check size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>{creating ? 'Enregistrement…' : 'Enregistrer le prêt'}</span>
            </button>
          </div>
        </form>
      ) : null}

      {createFeedback ? (
        <p
          className={`lkdv-loan-feedback is-${createFeedback.tone}`}
          role={createFeedback.tone === 'error' ? 'alert' : 'status'}
        >
          {createFeedback.text}
        </p>
      ) : null}

      {/* Résumé KPI cliquable pour filtrer en 1 tap */}
      <div
        className="lkdv-loans-summary"
        role="group"
        aria-label={isLend ? 'Résumé des prêts' : 'Résumé des emprunts'}
      >
        <button
          type="button"
          className={`lkdv-loans-stat${statusFilter === 'encours' ? ' is-selected' : ''}${summary.active > 0 ? ' is-accent' : ''}`}
          onClick={() => toggleFilter('encours')}
        >
          <b>{summary.active}</b>
          <span>Actifs</span>
        </button>
        <button
          type="button"
          className={`lkdv-loans-stat${
            (isLend ? statusFilter === 'retard' : statusFilter === 'j7') ? ' is-selected' : ''
          }${isLend && summary.overdue > 0 ? ' is-danger' : ''}`}
          onClick={() => toggleFilter(isLend ? 'retard' : 'j7')}
        >
          <b>{isLend ? summary.overdue : summary.dueSoon}</b>
          <span>{isLend ? 'En retard' : 'À rendre'}</span>
        </button>
        <button
          type="button"
          className={`lkdv-loans-stat${
            (!isLend && statusFilter === 'retard') ? ' is-selected' : ''
          }${!isLend && summary.overdue > 0 ? ' is-danger' : ''}`}
          onClick={() => toggleFilter(isLend ? 'all' : 'retard')}
        >
          <b>{isLend ? summary.thisYear : summary.overdue}</b>
          <span>{isLend ? 'Cette année' : 'Retards'}</span>
        </button>
      </div>

      {/* Filtres rapides + recherche (disponibles sur Prêtés ET Empruntés) */}
      {roleLoans.length > 0 ? (
        <div className="lkdv-loans-controls">
          <div
            className="lkdv-loans-filter"
            role="group"
            aria-label={isLend ? 'Filtrer mes prêts' : 'Filtrer mes emprunts'}
          >
            {filterChips.map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                aria-pressed={statusFilter === id}
                className={statusFilter === id ? 'on' : ''}
                onClick={() => setStatusFilter(id)}
              >
                <span>{label}</span>
                {count > 0 ? <em className="lkdv-loans-chip-n">{count}</em> : null}
              </button>
            ))}
          </div>

          {roleLoans.length >= 4 ? (
            <label className="lkdv-loans-search">
              <Search size={14} aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrer par objet ou personne…"
                aria-label="Rechercher un prêt"
              />
              {search ? (
                <button
                  type="button"
                  className="lkdv-loans-search-clear"
                  aria-label="Effacer la recherche"
                  onClick={() => setSearch('')}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              ) : null}
            </label>
          ) : null}
        </div>
      ) : null}

      {/* Liste des prêts */}
      {visibleLoans.length ? (
        showSplitSections ? (
          <div className="lkdv-loans-sections">
            <div className="lkdv-loans-sec-label">En cours ({activeItems.length})</div>
            <ul className="lkdv-loans-list" aria-label={listLabel}>
              {activeItems.map((loan) => (
                <li key={loan.id}>
                  <LoanCard loan={loan} viewer={viewerMode} onAction={handleAction} />
                </li>
              ))}
            </ul>
            <div className="lkdv-loans-sec-label">Historique ({historyItems.length})</div>
            <ul className="lkdv-loans-list" aria-label={`Historique · ${listLabel}`}>
              {historyItems.map((loan) => (
                <li key={loan.id}>
                  <LoanCard loan={loan} viewer={viewerMode} onAction={handleAction} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="lkdv-loans-list" aria-label={listLabel}>
            {visibleLoans.map((loan) => (
              <li key={loan.id}>
                <LoanCard loan={loan} viewer={viewerMode} onAction={handleAction} />
              </li>
            ))}
          </ul>
        )
      ) : roleLoans.length ? (
        <EmptyState
          label={
            search.trim()
              ? 'Aucun prêt ne correspond à ta recherche.'
              : isLend
                ? 'Aucun prêt dans ce filtre.'
                : 'Aucun emprunt dans ce filtre.'
          }
        />
      ) : (
        <div className="lkdv-loans-empty">
          <b>{isLend ? 'Aucun prêt en cours.' : 'Tu n’empruntes rien pour le moment.'}</b>
          <p>
            {isLend
              ? 'Les objets que tu prêtes à la communauté apparaîtront ici, avec leur échéance.'
              : 'Le matériel de la communauté peut t’aider à partir plus léger. Regarde ce qui est disponible près de toi.'}
          </p>
          <Link className="lkdv-loans-empty-cta" href="/hub?section=materiel">
            {isLend ? 'Voir mon matériel' : 'Découvrir le matériel'}
          </Link>
        </div>
      )}
    </section>
  );
}

/**
 * Styles locaux du slot Prêts — Apple Liquid Glass LKDV.
 * Conserve les contrats d'accessibilité (44 px, min-height:84px, prefers-reduced-motion).
 */
export const LOANS_CSS = `
.lkdv-loans{display:flex!important;flex-direction:column!important;gap:10px!important;padding:2px 0 6px!important;}
.lkdv-loans-header{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:10px!important;padding:2px 2px 0!important;}
.lkdv-loans-header-txt{min-width:0!important;display:flex!important;flex-direction:column!important;gap:2px!important;}
.lkdv-loans-title-row{display:flex!important;align-items:center!important;gap:6px!important;}
.lkdv-loans-role-ico{width:24px!important;height:24px!important;border-radius:999px!important;display:grid!important;place-items:center!important;background:rgba(23,64,44,.1)!important;color:#17402C!important;flex:none!important;}
.lkdv-loans-heading{margin:0!important;font:700 15.5px/1.15 var(--sf)!important;letter-spacing:-.015em!important;color:var(--label,#172B24)!important;}
.lkdv-loans-sub{margin:0!important;font:500 11.5px/1.3 var(--sf)!important;color:var(--label2,#56665D)!important;}
.lkdv-loans-new-btn,.lkdv-loans-explore-btn{flex:none!important;display:inline-flex!important;align-items:center!important;gap:5px!important;height:34px!important;padding:0 13px!important;border:0!important;border-radius:999px!important;font:600 12px/1 var(--sf)!important;cursor:pointer!important;text-decoration:none!important;transition:transform .15s ease,background .18s ease!important;}
.lkdv-loans-new-btn{background:#17402C!important;color:#fff!important;box-shadow:0 4px 14px rgba(23,64,44,.22)!important;}
.lkdv-loans-new-btn.is-open{background:rgba(255,255,255,.72)!important;color:#172B24!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12)!important;}
.lkdv-loans-explore-btn{background:rgba(255,255,255,.68)!important;color:#17402C!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12),0 2px 8px rgba(23,43,36,.06)!important;}
.lkdv-loans-new-btn:active,.lkdv-loans-explore-btn:active{transform:scale(.96)!important;}
.lkdv-loan-composer{display:flex!important;flex-direction:column!important;gap:10px!important;padding:12px!important;border-radius:18px!important;background:rgba(255,255,255,.68)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.96),0 0 0 .5px rgba(23,64,44,.12),0 8px 22px rgba(16,32,25,.07)!important;}
.lkdv-loan-comp-field{display:flex!important;flex-direction:column!important;gap:5px!important;}
.lkdv-loan-comp-field label{display:inline-flex!important;align-items:center!important;gap:5px!important;font:600 11px/1.2 var(--sf)!important;color:var(--label2,#56665D)!important;letter-spacing:.01em!important;}
.lkdv-loan-comp-field select,.lkdv-loan-comp-field input{height:38px!important;padding:0 11px!important;border:0!important;border-radius:12px!important;background:rgba(255,255,255,.82)!important;box-shadow:inset 0 0 0 .5px rgba(23,43,36,.14)!important;color:#172B24!important;font:500 13px var(--sf)!important;outline:none!important;}
.lkdv-loan-comp-field select:focus,.lkdv-loan-comp-field input:focus{box-shadow:inset 0 0 0 1.5px #17402C!important;}
.lkdv-loan-comp-chips,.lkdv-loan-comp-presets{display:flex!important;flex-wrap:wrap!important;gap:5px!important;}
.lkdv-loan-comp-chips button,.lkdv-loan-comp-presets button{height:26px!important;padding:0 9px!important;border:0!important;border-radius:999px!important;background:rgba(23,64,44,.07)!important;color:#17402C!important;font:600 11px var(--sf)!important;cursor:pointer!important;}
.lkdv-loan-comp-chips button.on,.lkdv-loan-comp-presets button.on{background:#17402C!important;color:#fff!important;}
.lkdv-loan-comp-due-row{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;flex-wrap:wrap!important;}
.lkdv-loan-comp-due-row input[type="date"]{flex:1 1 130px!important;min-width:130px!important;}
.lkdv-loan-comp-empty{display:flex!important;flex-direction:column!important;gap:4px!important;padding:8px 10px!important;border-radius:12px!important;background:rgba(23,64,44,.05)!important;font:400 11.5px/1.35 var(--sf)!important;color:var(--label2)!important;}
.lkdv-loan-comp-empty a{color:#17402C!important;font-weight:600!important;text-decoration:underline!important;}
.lkdv-loan-comp-footer{display:flex!important;justify-content:flex-end!important;}
.lkdv-loan-comp-submit{display:inline-flex!important;align-items:center!important;gap:6px!important;height:38px!important;padding:0 16px!important;border:0!important;border-radius:999px!important;background:#17402C!important;color:#fff!important;font:600 12.5px var(--sf)!important;box-shadow:0 4px 14px rgba(23,64,44,.22)!important;cursor:pointer!important;}
.lkdv-loan-comp-submit:disabled{opacity:.45!important;cursor:default!important;}
.lkdv-loans-summary{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:6px!important;padding:6px!important;border-radius:18px!important;background:rgba(255,255,255,.52)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 0 0 .5px rgba(23,43,36,.08),0 6px 18px rgba(23,43,36,.05)!important;}
.lkdv-loans-stat{display:flex!important;flex-direction:column!important;align-items:center!important;gap:2px!important;text-align:center!important;min-width:0!important;padding:8px 4px!important;border:0!important;border-radius:13px!important;background:transparent!important;cursor:pointer!important;transition:background .18s ease,box-shadow .18s ease!important;}
.lkdv-loans-stat.is-selected{background:rgba(255,255,255,.86)!important;box-shadow:0 2px 8px rgba(23,43,36,.08),inset 0 1px 0 #fff!important;}
.lkdv-loans-stat b{font:700 20px/1.1 var(--sf)!important;font-variant-numeric:tabular-nums!important;color:var(--label)!important;}
.lkdv-loans-stat.is-accent b{color:#17402C!important;}
.lkdv-loans-stat.is-danger b{color:#B33A2C!important;}
.lkdv-loans-stat span{font:500 11px/1.2 var(--sf)!important;color:var(--label2)!important;}
.lkdv-loans-controls{display:flex!important;flex-direction:column!important;gap:7px!important;}
.lkdv-loans-filter{display:flex!important;gap:5px!important;overflow-x:auto!important;scrollbar-width:none!important;padding:1px 0!important;}
.lkdv-loans-filter::-webkit-scrollbar{display:none!important;}
.lkdv-loans-filter button{flex:0 0 auto!important;display:inline-flex!important;align-items:center!important;gap:5px!important;height:30px!important;padding:0 11px!important;border:0!important;border-radius:999px!important;background:rgba(255,255,255,.54)!important;color:var(--label2)!important;font:600 11.5px var(--sf)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.88),0 0 0 .5px rgba(23,43,36,.08)!important;cursor:pointer!important;transition:background .16s ease,color .16s ease!important;}
.lkdv-loans-filter button.on{background:#17402C!important;color:#fff!important;box-shadow:0 3px 10px rgba(23,64,44,.2)!important;}
.lkdv-loans-chip-n{font-style:normal!important;font-size:10px!important;opacity:.76!important;font-variant-numeric:tabular-nums!important;}
.lkdv-loans-search{display:flex!important;align-items:center!important;gap:8px!important;height:36px!important;padding:0 12px!important;border-radius:999px!important;background:rgba(255,255,255,.6)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.92),0 0 0 .5px rgba(23,43,36,.09)!important;color:var(--label2)!important;}
.lkdv-loans-search input{flex:1!important;min-width:0!important;border:0!important;background:none!important;outline:none!important;font:500 12.5px var(--sf)!important;color:var(--label)!important;}
.lkdv-loans-search input::placeholder{color:var(--label3,rgba(23,43,36,.52))!important;}
.lkdv-loans-search-clear{width:22px!important;height:22px!important;border:0!important;border-radius:50%!important;background:rgba(23,43,36,.08)!important;color:#172B24!important;display:grid!important;place-items:center!important;cursor:pointer!important;padding:0!important;}
.lkdv-loans-sections{display:flex!important;flex-direction:column!important;gap:8px!important;}
.lkdv-loans-sec-label{font:700 10.5px/1 var(--sf)!important;letter-spacing:.05em!important;text-transform:uppercase!important;color:var(--label2)!important;padding:4px 4px 0!important;}
.lkdv-loans-empty{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;text-align:center!important;gap:7px!important;padding:26px 16px!important;min-height:220px!important;}
.lkdv-loans-empty b{font:650 14px var(--sf)!important;color:var(--label)!important;}
.lkdv-loans-empty p{margin:0!important;font:400 12px/1.45 var(--sf)!important;color:var(--label2)!important;max-width:280px!important;}
.lkdv-loans-empty-cta{display:inline-flex!important;align-items:center!important;justify-content:center!important;height:36px!important;padding:0 15px!important;margin-top:3px!important;border-radius:999px!important;background:#17402C!important;color:#fff!important;font:600 12px var(--sf)!important;text-decoration:none!important;box-shadow:0 4px 14px rgba(23,64,44,.2)!important;}
.lkdv-loans-list{list-style:none!important;margin:0!important;padding:0!important;display:flex!important;flex-direction:column!important;gap:8px!important;}
.lkdv-loan-card{display:grid!important;grid-template-columns:56px minmax(0,1fr)!important;column-gap:11px!important;row-gap:8px!important;align-items:start!important;padding:11px 12px!important;border-radius:18px!important;background:rgba(255,255,255,.6)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 .5px rgba(23,43,36,.08),0 6px 18px rgba(23,43,36,.05)!important;transition:box-shadow .2s ease!important;}
.lkdv-loan-card.is-history{background:rgba(255,255,255,.48)!important;}
.lkdv-loan-card.is-overdue{box-shadow:inset 0 1px 0 rgba(255,255,255,.95),0 0 0 1px rgba(179,58,44,.22),0 6px 18px rgba(179,58,44,.07)!important;}
.lkdv-loan-thumb-wrap{position:relative!important;width:56px!important;height:56px!important;flex:none!important;}
.lkdv-loan-thumb{width:56px!important;height:56px!important;border-radius:14px!important;object-fit:cover!important;display:block!important;background:#e5eee2!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 2px 8px rgba(16,32,25,.1)!important;}
.lkdv-loan-thumb-dot{position:absolute!important;right:-2px!important;bottom:-2px!important;width:12px!important;height:12px!important;border-radius:50%!important;border:2px solid rgba(255,255,255,.95)!important;background:#94a39a!important;}
.lkdv-loan-thumb-dot.is-en_cours{background:#2d7a4d!important;}
.lkdv-loan-thumb-dot.is-en_retard{background:#c2412d!important;}
.lkdv-loan-thumb-dot.is-en_attente{background:#c88824!important;}
.lkdv-loan-thumb-dot.is-rendu{background:#5b7f55!important;}
.lkdv-loan-main{grid-column:2!important;display:flex!important;flex-direction:column!important;justify-content:center!important;gap:4px!important;min-width:0!important;min-height:84px!important;}
.lkdv-loan-head{display:flex!important;align-items:center!important;gap:8px!important;}
.lkdv-loan-item{margin:0!important;flex:1!important;min-width:0!important;font:650 14.5px/1.22 var(--sf)!important;letter-spacing:-.01em!important;color:var(--label)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-loan-status{flex:none!important;display:inline-flex!important;align-items:center!important;gap:4px!important;height:22px!important;padding:0 8px!important;border-radius:999px!important;font:600 10.5px/1 var(--sf)!important;letter-spacing:.01em!important;white-space:nowrap!important;}
.lkdv-loan-status.is-en_attente{background:rgba(200,136,36,.16)!important;color:#7A4A12!important;}
.lkdv-loan-status.is-en_cours{background:rgba(91,127,85,.18)!important;color:#17402C!important;}
.lkdv-loan-status.is-en_retard{background:rgba(194,65,45,.15)!important;color:#992B1E!important;}
.lkdv-loan-status.is-rendu{background:rgba(91,127,85,.12)!important;color:#355942!important;}
.lkdv-loan-status.is-litige{background:rgba(140,80,120,.16)!important;color:#6B2E56!important;}
.lkdv-loan-status.is-annule{background:rgba(23,43,36,.07)!important;color:#56665D!important;}
.lkdv-loan-person{margin:0!important;display:flex!important;align-items:center!important;gap:5px!important;min-width:0!important;flex-wrap:wrap!important;}
.lkdv-loan-person-av{width:18px!important;height:18px!important;border-radius:50%!important;display:grid!important;place-items:center!important;background:rgba(23,64,44,.1)!important;color:#17402C!important;font:700 10px/1 var(--sf)!important;flex:none!important;}
.lkdv-loan-person-name{font:600 12.5px/1.25 var(--sf)!important;color:var(--label)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;}
.lkdv-loan-person-role{font:500 10.5px/1.2 var(--sf)!important;color:var(--label2)!important;}
.lkdv-loan-delta{margin-left:auto!important;display:inline-flex!important;align-items:center!important;height:18px!important;padding:0 7px!important;border-radius:999px!important;font:650 10px/1 var(--sf)!important;font-variant-numeric:tabular-nums!important;white-space:nowrap!important;}
.lkdv-loan-delta.is-ok{background:rgba(23,64,44,.08)!important;color:#17402C!important;}
.lkdv-loan-delta.is-warn{background:rgba(200,136,36,.16)!important;color:#854D0E!important;}
.lkdv-loan-delta.is-danger{background:rgba(194,65,45,.15)!important;color:#992B1E!important;}
.lkdv-loan-delta.is-muted{background:rgba(23,43,36,.06)!important;color:#56665D!important;}
.lkdv-loan-dates{margin:0!important;font:400 11.5px/1.35 var(--sf)!important;color:var(--label2)!important;}
.lkdv-loan-steps{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:4px!important;margin-top:2px!important;}
.lkdv-loan-steps span{height:3px!important;border-radius:999px!important;background:rgba(23,43,36,.1)!important;}
.lkdv-loan-steps span.on{background:#3D7A52!important;}
.lkdv-loan-steps span.warn{background:#C2412D!important;}
.lkdv-loan-rate-row{display:flex!important;align-items:center!important;gap:6px!important;margin-top:1px!important;}
.lkdv-loan-rate-stars{display:inline-flex!important;gap:1px!important;font-size:12px!important;line-height:1!important;color:rgba(23,43,36,.18)!important;}
.lkdv-loan-rate-stars span.on{color:#C98A1A!important;}
.lkdv-loan-rate{margin:0!important;font:600 11.5px/1.3 var(--sf)!important;color:#2E5E40!important;}
.lkdv-loan-actions{grid-column:1/-1!important;display:flex!important;align-items:center!important;gap:6px!important;overflow-x:auto!important;padding:2px 0 1px!important;scrollbar-width:none!important;}
.lkdv-loan-actions.is-calm{justify-content:flex-end!important;padding-top:0!important;}
.lkdv-loan-actions::-webkit-scrollbar{display:none!important;}
.lkdv-loan-action{flex:0 0 auto!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;gap:5px!important;min-height:44px!important;padding:0 13px!important;border:0!important;border-radius:999px!important;background:rgba(255,255,255,.76)!important;color:#17402C!important;font:600 12px/1 var(--sf)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.12),0 2px 8px rgba(23,43,36,.05)!important;cursor:pointer!important;transition:transform .15s ease,opacity .15s ease,background .16s ease!important;}
.lkdv-loan-action.is-primary{background:#17402C!important;color:#fff!important;box-shadow:0 4px 12px rgba(23,64,44,.22)!important;}
.lkdv-loan-action.is-warm{background:rgba(217,155,38,.18)!important;color:#7C4D07!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 .5px rgba(201,138,26,.24)!important;}
.lkdv-loan-action.is-danger{background:rgba(194,65,45,.1)!important;color:#992B1E!important;box-shadow:inset 0 0 0 .5px rgba(194,65,45,.2)!important;}
.lkdv-loan-action.is-ghost{background:rgba(23,43,36,.04)!important;color:#56665D!important;box-shadow:none!important;padding:0 10px!important;font-weight:500!important;}
.lkdv-loan-act-ic{display:inline-flex!important;align-items:center!important;justify-content:center!important;}
.lkdv-loan-action[disabled]{opacity:.45!important;cursor:default!important;}
.lkdv-loan-action:active:not([disabled]){transform:scale(.96)!important;}
.lkdv-loan-action:focus-visible,.lkdv-loan-star:focus-visible{outline:2px solid rgba(23,64,44,.45)!important;outline-offset:2px!important;}
.lkdv-loan-rate-picker{grid-column:1/-1!important;display:flex!important;flex-direction:column!important;gap:7px!important;padding:10px!important;border-radius:14px!important;background:rgba(255,255,255,.72)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.09)!important;}
.lkdv-loan-rate-picker-head{display:flex!important;align-items:center!important;justify-content:space-between!important;gap:8px!important;}
.lkdv-loan-rate-label{margin:0!important;font:600 12px/1.3 var(--sf)!important;color:var(--label)!important;}
.lkdv-loan-rate-close{width:26px!important;height:26px!important;border:0!important;border-radius:50%!important;background:rgba(23,43,36,.07)!important;color:#56665D!important;display:grid!important;place-items:center!important;cursor:pointer!important;}
.lkdv-loan-stars{display:flex!important;gap:6px!important;}
.lkdv-loan-star{width:44px!important;height:44px!important;display:grid!important;place-items:center!important;border:0!important;border-radius:12px!important;background:rgba(255,255,255,.86)!important;color:#C98A1A!important;font-size:20px!important;line-height:1!important;box-shadow:inset 0 1px 0 #fff,0 0 0 .5px rgba(23,43,36,.1)!important;cursor:pointer!important;transition:transform .14s ease,background .14s ease!important;}
.lkdv-loan-star.is-lit,.lkdv-loan-star:hover{background:rgba(217,155,38,.18)!important;transform:scale(1.05)!important;}
.lkdv-loan-dispute{grid-column:1/-1!important;margin:0!important;font:500 11.5px/1.35 var(--sf)!important;color:#6B2E56!important;}
.lkdv-loan-feedback{grid-column:1/-1!important;margin:0!important;padding:8px 11px!important;border-radius:12px!important;font:500 11.5px/1.4 var(--sf)!important;}
.lkdv-loan-feedback.is-info{background:rgba(150,186,142,.22)!important;color:#17402C!important;}
.lkdv-loan-feedback.is-error{background:rgba(196,90,74,.1)!important;color:#8C2F25!important;}
.lkdv-trust-card{cursor:pointer!important;display:flex!important;flex-direction:column!important;gap:12px!important;padding:14px!important;border-radius:20px!important;background:rgba(255,255,255,.58)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.94),0 0 0 .5px rgba(23,43,36,.08),0 6px 18px rgba(23,43,36,.05)!important;transition:box-shadow .2s ease!important;}
.lkdv-trust-head{display:flex!important;align-items:flex-start!important;gap:10px!important;}
.lkdv-trust-ico-wrap{width:38px!important;height:38px!important;border-radius:12px!important;display:grid!important;place-items:center!important;background:rgba(23,64,44,.1)!important;color:#17402C!important;flex:none!important;}
.lkdv-trust-head-txt{flex:1!important;min-width:0!important;}
.lkdv-trust-title{margin:0!important;font:650 15.5px/1.2 var(--sf)!important;letter-spacing:-.01em!important;color:var(--label)!important;}
.lkdv-trust-sub{margin:3px 0 0!important;font:400 11.5px/1.35 var(--sf)!important;color:var(--label2)!important;}
.lkdv-trust-badge{flex:none!important;display:inline-flex!important;align-items:center!important;gap:4px!important;height:24px!important;padding:0 9px!important;border-radius:999px!important;font:600 10.5px/1 var(--sf)!important;white-space:nowrap!important;}
.lkdv-trust-badge.is-on{background:rgba(150,186,142,.32)!important;color:#17402C!important;}
.lkdv-trust-badge.is-off{background:rgba(23,43,36,.07)!important;color:#56665D!important;}
.lkdv-trust-badge-ico{font-size:11px!important;}
.lkdv-trust-bar-wrap{padding:0 2px!important;}
.lkdv-trust-bar{height:6px!important;border-radius:999px!important;background:rgba(23,43,36,.09)!important;overflow:hidden!important;}
.lkdv-trust-bar i{display:block!important;height:100%!important;border-radius:999px!important;background:linear-gradient(90deg,#5B7F55,#17402C)!important;}
.lkdv-trust-grid{display:grid!important;grid-template-columns:repeat(3,1fr)!important;gap:4px!important;}
.lkdv-trust-stat{display:flex!important;flex-direction:column!important;align-items:center!important;gap:3px!important;text-align:center!important;min-width:0!important;padding:8px 4px!important;border-radius:12px!important;background:rgba(255,255,255,.46)!important;}
.lkdv-trust-stat b{font:700 20px/1.1 var(--sf)!important;font-variant-numeric:tabular-nums!important;color:var(--label)!important;}
.lkdv-trust-stat span{font:500 10.5px/1.25 var(--sf)!important;color:var(--label2)!important;}
.lkdv-trust-tip{margin:0!important;padding:8px 10px!important;border-radius:12px!important;background:rgba(23,64,44,.05)!important;font:500 11px/1.4 var(--sf)!important;color:var(--label2)!important;}
@media (prefers-reduced-motion:reduce){.lkdv-loan-card,.lkdv-trust-card,.lkdv-loan-action,.lkdv-loan-star{transition:none!important;animation:none!important;}.lkdv-loan-action:active:not([disabled]){transform:none!important;}}
`;

export default LoansSlot;
