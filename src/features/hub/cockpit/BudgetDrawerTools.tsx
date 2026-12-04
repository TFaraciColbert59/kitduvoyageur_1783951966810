'use client';

import { useEffect, useMemo, useState, useTransition, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Plus,
  Receipt,
  Scale,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { CapsuleTabs } from '@/components/ui/CapsuleTabs';
import Icon from '@/components/ui/Icon';
import { newId } from '@/lib/uuid';
import { createCockpitExpense } from './budgetActions';
import { groupExpensesByCategory, projectRemainingBudget } from './budgetMath';
import { computeExactSettlements } from './settlementsAndGear';
import { enqueueOfflineOp, type ExpenseCreatePayload } from './offlineQueue';
import type { CockpitData, CockpitExpense } from './model';
import { DrawerSection, ProgressBar, StatusBadge } from './DrawerPrimitives';
import ds from './cockpitDrawers.module.css';

const CATEGORIES = ['Hébergement', 'Nourriture', 'Transport', 'Activité', 'Matériel', 'Autre'] as const;

const CATEGORY_ICONS: Record<string, string> = {
  Hébergement: 'home',
  Nourriture: 'utensils',
  Transport: 'train',
  Activité: 'compass',
  Matériel: 'backpack',
  Autre: 'receipt',
};

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency }).format(amount);

interface TricountParticipant {
  id: string;
  name: string;
  isCustom?: boolean;
}

interface ExpenseSplitMeta {
  payerId: string;
  beneficiaryWeights: Record<string, number>;
}

interface SettledTransfer {
  id: string;
  fromId: string;
  toId: string;
  cents: number;
  settledAt: string;
}

interface LocalTricountState {
  customPeople: TricountParticipant[];
  splitsByExpenseKey: Record<string, ExpenseSplitMeta>;
  reimbursements: SettledTransfer[];
}

function storageKey(tripId: string): string {
  return `lkdv:hub-tricount:v1:${tripId || 'default'}`;
}

function readLocalTricount(tripId: string): LocalTricountState {
  if (typeof window === 'undefined') {
    return { customPeople: [], splitsByExpenseKey: {}, reimbursements: [] };
  }
  try {
    const raw = window.localStorage.getItem(storageKey(tripId));
    if (!raw) return { customPeople: [], splitsByExpenseKey: {}, reimbursements: [] };
    const parsed = JSON.parse(raw) as Partial<LocalTricountState>;
    return {
      customPeople: Array.isArray(parsed.customPeople) ? parsed.customPeople : [],
      splitsByExpenseKey:
        parsed.splitsByExpenseKey && typeof parsed.splitsByExpenseKey === 'object'
          ? parsed.splitsByExpenseKey
          : {},
      reimbursements: Array.isArray(parsed.reimbursements) ? parsed.reimbursements : [],
    };
  } catch {
    return { customPeople: [], splitsByExpenseKey: {}, reimbursements: [] };
  }
}

function writeLocalTricount(tripId: string, state: LocalTricountState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey(tripId), JSON.stringify(state));
  } catch {
    /* ignore quota */
  }
}

function expenseLookupKey(exp: Pick<CockpitExpense, 'id' | 'title' | 'amount'>): string {
  return exp.id || `${exp.title.trim().toLowerCase()}:${Math.round(exp.amount * 100)}`;
}

export function BudgetDrawerTools({
  tripId,
  currency,
  date,
  allExpenses,
  plannedEnvelope,
  day,
  dayCount,
  people,
  canEdit,
  isOnline,
  fixture,
  onAdded,
  onQueued,
}: {
  tripId: string;
  currency: string;
  date: string;
  allExpenses: CockpitExpense[];
  plannedEnvelope: number | null;
  day: number;
  dayCount: number | null;
  people: CockpitData['people'];
  canEdit: boolean;
  isOnline: boolean;
  fixture?: boolean;
  onAdded: (expense: CockpitExpense) => void;
  onQueued?: (payload: ExpenseCreatePayload, operationId: string) => void;
}) {
  const [tab, setTab] = useState<'depenses' | 'tricount' | 'analyse'>('depenses');
  const [openForm, setOpenForm] = useState(false);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>('Nourriture');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [pending, startTransition] = useTransition();

  const [localState, setLocalState] = useState<LocalTricountState>(() => readLocalTricount(tripId));
  const [addingPerson, setAddingPerson] = useState(false);
  const [newPersonName, setNewPersonName] = useState('');

  useEffect(() => {
    setLocalState(readLocalTricount(tripId));
  }, [tripId]);

  const updateLocalState = (updater: (prev: LocalTricountState) => LocalTricountState) => {
    setLocalState((prev) => {
      const next = updater(prev);
      writeLocalTricount(tripId, next);
      return next;
    });
  };

  // Liste unifiée des participants (membres du voyage + participants ajoutés au Tricount)
  const participants = useMemo<TricountParticipant[]>(() => {
    const base: TricountParticipant[] =
      people.length > 0
        ? people.map((p) => ({ id: p.id, name: p.name }))
        : [{ id: 'self', name: 'Moi' }];
    const existingIds = new Set(base.map((p) => p.id));
    const extras = localState.customPeople.filter((p) => !existingIds.has(p.id));
    return [...base, ...extras];
  }, [people, localState.customPeople]);

  const [payerId, setPayerId] = useState<string>('');
  const [splitWeights, setSplitWeights] = useState<Record<string, number>>({});

  // Synchronise le payeur et les parts par défaut dès que la liste de participants évolue
  useEffect(() => {
    if (participants.length === 0) return;
    setPayerId((cur) => (cur && participants.some((p) => p.id === cur) ? cur : participants[0]!.id));
    setSplitWeights((prev) => {
      const next: Record<string, number> = {};
      for (const p of participants) {
        next[p.id] = prev[p.id] ?? 1;
      }
      return next;
    });
  }, [participants]);

  const realExpenses = useMemo(
    () => allExpenses.filter((e) => !e.planned && e.currency === currency),
    [allExpenses, currency],
  );
  const totalSpent = useMemo(
    () => realExpenses.reduce((sum, e) => sum + Math.round(e.amount * 100), 0) / 100,
    [realExpenses],
  );
  const categories = useMemo(() => groupExpensesByCategory(realExpenses), [realExpenses]);
  const projection = useMemo(
    () =>
      dayCount && dayCount > 1
        ? projectRemainingBudget(totalSpent, plannedEnvelope, day, dayCount)
        : null,
    [totalSpent, plannedEnvelope, day, dayCount],
  );

  // Moteur Tricount exact (au centime près, parts pondérées + remboursements enregistrés)
  const tricount = useMemo(() => {
    const paidCents: Record<string, number> = {};
    const owedCents: Record<string, number> = {};
    for (const p of participants) {
      paidCents[p.id] = 0;
      owedCents[p.id] = 0;
    }

    const participantByName = new Map(
      participants.map((p) => [p.name.trim().toLowerCase(), p.id]),
    );
    const defaultPayer = participants[0]?.id ?? 'self';

    for (const exp of realExpenses) {
      const cents = Math.round(exp.amount * 100);
      if (cents <= 0) continue;

      const meta =
        localState.splitsByExpenseKey[expenseLookupKey(exp)] ??
        localState.splitsByExpenseKey[`${exp.title.trim().toLowerCase()}:${cents}`];

      const resolvedPayer =
        (meta?.payerId && Object.hasOwn(paidCents, meta.payerId) ? meta.payerId : null) ??
        (exp.payer ? participantByName.get(exp.payer.trim().toLowerCase()) ?? null : null) ??
        defaultPayer;

      paidCents[resolvedPayer] = (paidCents[resolvedPayer] ?? 0) + cents;

      // Bénéficiaires pondérés (ou répartition égale sur tous les participants par défaut)
      const activeEntries: Array<[string, number]> = meta?.beneficiaryWeights
        ? Object.entries(meta.beneficiaryWeights).filter(
            ([id, w]) => Object.hasOwn(owedCents, id) && w > 0,
          )
        : participants.map((p) => [p.id, 1]);

      const safeEntries: Array<[string, number]> =
        activeEntries.length > 0 ? activeEntries : participants.map((p) => [p.id, 1]);
      const totalWeight = safeEntries.reduce((acc, [, w]) => acc + w, 0);

      let distributed = 0;
      const remainders: Array<{ id: string; rem: number }> = [];
      for (const [id, w] of safeEntries) {
        const exact = (cents * w) / totalWeight;
        const floorVal = Math.floor(exact);
        owedCents[id] = (owedCents[id] ?? 0) + floorVal;
        distributed += floorVal;
        remainders.push({ id, rem: exact - floorVal });
      }
      remainders.sort((a, b) => b.rem - a.rem);
      let left = cents - distributed;
      for (let i = 0; i < left; i += 1) {
        const target = remainders[i % remainders.length]!;
        owedCents[target.id] = (owedCents[target.id] ?? 0) + 1;
      }
    }

    // Intègre les remboursements marqués comme réglés
    for (const r of localState.reimbursements) {
      if (Object.hasOwn(paidCents, r.fromId) && Object.hasOwn(paidCents, r.toId)) {
        paidCents[r.fromId] += r.cents;
        paidCents[r.toId] -= r.cents;
      }
    }

    const netByUser: Record<string, number> = {};
    let maxAbsNet = 100;
    for (const p of participants) {
      const net = (paidCents[p.id] ?? 0) - (owedCents[p.id] ?? 0);
      netByUser[p.id] = net;
      if (Math.abs(net) > maxAbsNet) maxAbsNet = Math.abs(net);
    }

    const settlements = computeExactSettlements(netByUser);
    return { paidCents, owedCents, netByUser, maxAbsNet, settlements };
  }, [participants, realExpenses, localState.splitsByExpenseKey, localState.reimbursements]);

  const nameOf = (id: string) => participants.find((p) => p.id === id)?.name ?? 'Participant';

  const numericAmount = Number(amount.replace(',', '.'));
  const totalSelectedWeights = Object.values(splitWeights).reduce((s, w) => s + (w > 0 ? w : 0), 0);
  const perSharePreview =
    Number.isFinite(numericAmount) && numericAmount > 0 && totalSelectedWeights > 0
      ? numericAmount / totalSelectedWeights
      : null;

  function handleAddParticipant(e: FormEvent) {
    e.preventDefault();
    const trimmed = newPersonName.trim();
    if (!trimmed) return;
    const newMember: TricountParticipant = {
      id: `tri-${Date.now()}`,
      name: trimmed,
      isCustom: true,
    };
    updateLocalState((prev) => ({
      ...prev,
      customPeople: [...prev.customPeople, newMember],
    }));
    setNewPersonName('');
    setAddingPerson(false);
    setFeedback(`${trimmed} ajouté au partage Tricount.`);
  }

  function handleRemoveCustomParticipant(id: string) {
    updateLocalState((prev) => ({
      ...prev,
      customPeople: prev.customPeople.filter((p) => p.id !== id),
    }));
  }

  function handleMarkSettled(fromId: string, toId: string, cents: number) {
    updateLocalState((prev) => ({
      ...prev,
      reimbursements: [
        ...prev.reimbursements,
        { id: `set-${Date.now()}`, fromId, toId, cents, settledAt: new Date().toISOString() },
      ],
    }));
    setFeedback(`Remboursement enregistré : ${nameOf(fromId)} → ${nameOf(toId)} (${money(cents / 100, currency)}).`);
  }

  function handleCopyTricountSummary() {
    const lines: string[] = [
      `Bilan Tricount (${participants.length} participants · Total ${money(totalSpent, currency)})`,
      '',
      'Soldes :',
      ...participants.map((p) => {
        const net = (tricount.netByUser[p.id] ?? 0) / 100;
        const sign = net > 0 ? '+' : '';
        return `• ${p.name} : ${sign}${money(net, currency)}`;
      }),
    ];
    if (tricount.settlements.length > 0) {
      lines.push('', 'Remboursements à faire :');
      for (const s of tricount.settlements) {
        lines.push(`• ${nameOf(s.fromId)} doit ${money(s.cents / 100, currency)} à ${nameOf(s.toId)}`);
      }
    } else {
      lines.push('', 'Tout le monde est équilibré !');
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(lines.join('\n')).then(() => {
        setCopiedSummary(true);
        window.setTimeout(() => setCopiedSummary(false), 2000);
      });
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numeric = Number(amount.replace(',', '.'));
    if (!title.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      setFeedback('Saisis un intitulé et un montant valide.');
      return;
    }
    const activeWeights: Record<string, number> = {};
    for (const [id, w] of Object.entries(splitWeights)) {
      if (w > 0) activeWeights[id] = w;
    }
    if (Object.keys(activeWeights).length === 0) {
      setFeedback('Sélectionne au moins un participant concerné.');
      return;
    }

    setFeedback(null);
    const operationId = newId();
    const cleanAmount = Math.round(numeric * 100) / 100;
    const payload: ExpenseCreatePayload = {
      tripId,
      title: title.trim(),
      amount: cleanAmount,
      currency,
      category,
      date,
    };
    const chosenPayer = payerId || participants[0]?.id || 'self';
    const fallbackSplitKey = `${title.trim().toLowerCase()}:${Math.round(cleanAmount * 100)}`;

    startTransition(async () => {
      if (!isOnline) {
        await enqueueOfflineOp({ operationId, tripId, kind: 'expense_create', payload });
        updateLocalState((prev) => ({
          ...prev,
          splitsByExpenseKey: {
            ...prev.splitsByExpenseKey,
            [fallbackSplitKey]: { payerId: chosenPayer, beneficiaryWeights: activeWeights },
          },
        }));
        onQueued?.(payload, operationId);
        setTitle('');
        setAmount('');
        setOpenForm(false);
        setFeedback('Dépense enregistrée hors ligne. Synchronisation au retour réseau.');
        return;
      }
      const res = await createCockpitExpense({ ...payload, operationId });
      if (res.ok) {
        const enrichedExpense: CockpitExpense = {
          ...res.expense,
          payer: res.expense.payer || nameOf(chosenPayer),
        };
        updateLocalState((prev) => ({
          ...prev,
          splitsByExpenseKey: {
            ...prev.splitsByExpenseKey,
            [expenseLookupKey(enrichedExpense)]: {
              payerId: chosenPayer,
              beneficiaryWeights: activeWeights,
            },
            [fallbackSplitKey]: { payerId: chosenPayer, beneficiaryWeights: activeWeights },
          },
        }));
        onAdded(enrichedExpense);
        setTitle('');
        setAmount('');
        setOpenForm(false);
        setFeedback(`Dépense ajoutée · payée par ${nameOf(chosenPayer)}.`);
      } else {
        setFeedback(res.message);
      }
    });
  }

  const tabs = useMemo(
    () => [
      { id: 'depenses', label: `Dépenses (${realExpenses.length})` },
      { id: 'tricount', label: `Tricount (${participants.length})` },
      { id: 'analyse', label: 'Analyse' },
    ],
    [realExpenses.length, participants.length],
  );

  return (
    <div className={ds.drawerRoot} style={{ paddingBottom: 0 }}>
      {/* Navigation 3 volets toujours visible */}
      <CapsuleTabs
        items={tabs}
        value={tab}
        onChange={(v) => setTab(v as 'depenses' | 'tricount' | 'analyse')}
        showLabels
        ariaLabel="Vues budget et partage"
      />

      {feedback && (
        <div className={ds.alertBanner} data-tone="good" role="status">
          {feedback}
        </div>
      )}

      {/* ==================== VOLET 1 : DÉPENSES & AJOUT TRICOUNT ==================== */}
      {tab === 'depenses' && (
        <>
          {canEdit && !fixture && (
            !openForm ? (
              <button type="button" className={ds.btnPrimary} onClick={() => setOpenForm(true)}>
                <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> Ajouter une dépense partagée
              </button>
            ) : (
              <DrawerSection title="Nouvelle dépense" padded>
                <form onSubmit={submit} className={ds.drawerRoot} style={{ paddingBottom: 0 }} aria-label="Nouvelle dépense">
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: 8 }}>
                    <label className={ds.fieldGroup}>
                      <span className={ds.fieldLabel}>Montant ({currency})</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        className={`${ds.fieldInput} ${ds.amountInput}`}
                        value={amount}
                        required
                        placeholder="42,50"
                        onChange={(e) => setAmount(e.currentTarget.value)}
                      />
                    </label>
                    <label className={ds.fieldGroup}>
                      <span className={ds.fieldLabel}>Intitulé</span>
                      <input
                        type="text"
                        className={ds.fieldInput}
                        value={title}
                        maxLength={120}
                        required
                        placeholder="Refuge, courses, essence…"
                        onChange={(e) => setTitle(e.currentTarget.value)}
                      />
                    </label>
                  </div>

                  {/* Catégories en pilules icônes */}
                  <div className={ds.fieldGroup}>
                    <span className={ds.fieldLabel}>Catégorie</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {CATEGORIES.map((cat) => {
                        const active = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            style={{
                              minHeight: 32,
                              padding: '0 10px',
                              borderRadius: 999,
                              border: active ? '1px solid #17402C' : '0.5px solid rgba(23,43,36,0.14)',
                              background: active ? '#17402C' : 'rgba(255,255,255,0.8)',
                              color: active ? '#FFFFFF' : '#172B24',
                              fontSize: 11.5,
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 5,
                              cursor: 'pointer',
                            }}
                          >
                            <Icon name={CATEGORY_ICONS[cat] ?? 'receipt'} size={13} />
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payé par */}
                  <div className={ds.fieldGroup}>
                    <span className={ds.fieldLabel}>Payé par</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {participants.map((p) => {
                        const active = payerId === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setPayerId(p.id)}
                            style={{
                              minHeight: 32,
                              padding: '0 11px',
                              borderRadius: 999,
                              border: active ? '1px solid #17402C' : '0.5px solid rgba(23,43,36,0.14)',
                              background: active ? '#EAF3E9' : 'rgba(255,255,255,0.8)',
                              color: active ? '#17402C' : '#172B24',
                              fontSize: 12,
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {p.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Partagé entre (parts ajustables ×1 / ×2 / ×3) */}
                  <div className={ds.fieldGroup}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className={ds.fieldLabel}>Pour qui (parts)</span>
                      {perSharePreview != null && (
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#226148' }}>
                          {money(perSharePreview, currency)} / part
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {participants.map((p) => {
                        const w = splitWeights[p.id] ?? 0;
                        const included = w > 0;
                        return (
                          <div
                            key={p.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '6px 10px',
                              borderRadius: 12,
                              background: included ? '#F2F7EE' : 'rgba(23,43,36,0.04)',
                              border: '0.5px solid rgba(23,43,36,0.1)',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setSplitWeights((prev) => ({ ...prev, [p.id]: included ? 0 : 1 }))
                              }
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 8,
                                border: 'none',
                                background: 'transparent',
                                padding: 0,
                                fontSize: 12.5,
                                fontWeight: 700,
                                color: included ? '#172B24' : '#6E7F76',
                                cursor: 'pointer',
                              }}
                            >
                              <span
                                style={{
                                  width: 20,
                                  height: 20,
                                  borderRadius: 999,
                                  background: included ? '#17402C' : 'transparent',
                                  border: included ? 'none' : '1.5px solid rgba(23,43,36,0.28)',
                                  color: '#FFFFFF',
                                  display: 'grid',
                                  placeItems: 'center',
                                }}
                              >
                                {included && <Check size={12} strokeWidth={3} />}
                              </span>
                              <span>{p.name}</span>
                            </button>
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                              {included && perSharePreview != null && (
                                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                                  {money(perSharePreview * w, currency)}
                                </span>
                              )}
                              <button
                                type="button"
                                aria-label={`Ajuster les parts de ${p.name}`}
                                onClick={() =>
                                  setSplitWeights((prev) => ({
                                    ...prev,
                                    [p.id]: w === 0 ? 1 : w >= 3 ? 1 : w + 1,
                                  }))
                                }
                                style={{
                                  minWidth: 32,
                                  height: 26,
                                  borderRadius: 8,
                                  border: '0.5px solid rgba(23,43,36,0.16)',
                                  background: '#FFFFFF',
                                  fontSize: 11,
                                  fontWeight: 800,
                                  color: '#17402C',
                                  cursor: 'pointer',
                                }}
                              >
                                ×{w}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className={ds.btnRow}>
                    <button type="submit" className={ds.btnPrimary} disabled={pending}>
                      {pending ? 'Enregistrement…' : 'Enregistrer'}
                    </button>
                    <button type="button" className={ds.btnSecondary} onClick={() => setOpenForm(false)}>
                      Annuler
                    </button>
                  </div>
                </form>
              </DrawerSection>
            )
          )}

          {/* Liste des dépenses réelles */}
          <DrawerSection
            title="Journal des dépenses"
            right={<StatusBadge tone="neutral">{realExpenses.length}</StatusBadge>}
          >
            {realExpenses.length === 0 ? (
              <div style={{ padding: '16px 14px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <Receipt size={20} color="#56665D" />
                <strong style={{ fontSize: 13, color: '#172B24' }}>Aucune dépense enregistrée</strong>
                <span style={{ fontSize: 11.5, color: '#56665D' }}>
                  Ajoute une première dépense pour suivre le budget et équilibrer les comptes entre participants.
                </span>
              </div>
            ) : (
              realExpenses.map((exp) => {
                const meta =
                  localState.splitsByExpenseKey[expenseLookupKey(exp)] ??
                  localState.splitsByExpenseKey[`${exp.title.trim().toLowerCase()}:${Math.round(exp.amount * 100)}`];
                const payerLabel = meta?.payerId ? nameOf(meta.payerId) : exp.payer || nameOf(participants[0]?.id ?? 'self');
                const splitCount = meta?.beneficiaryWeights
                  ? Object.values(meta.beneficiaryWeights).filter((w) => w > 0).length
                  : participants.length;
                return (
                  <div key={exp.id} className={ds.row}>
                    <span className={ds.rowIcon} data-tone="good" aria-hidden="true">
                      <Icon name={CATEGORY_ICONS[exp.category ?? 'Autre'] ?? 'receipt'} size={16} />
                    </span>
                    <span className={ds.rowBody}>
                      <span className={ds.rowTitle}>{exp.title}</span>
                      <span className={ds.rowSub}>
                        Payé par {payerLabel} · {exp.category || 'Autre'}
                        {splitCount > 1 ? ` · ÷${splitCount}` : ''}
                      </span>
                    </span>
                    <span className={ds.rowRight} style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {money(exp.amount, exp.currency)}
                    </span>
                  </div>
                );
              })
            )}
          </DrawerSection>
        </>
      )}

      {/* ==================== VOLET 2 : TRICOUNT (ÉQUILIBRE & REMBOURSEMENTS) ==================== */}
      {tab === 'tricount' && (
        <>
          {/* Participants du groupe + ajout rapide */}
          <DrawerSection
            title={`Participants (${participants.length})`}
            right={
              !addingPerson ? (
                <button
                  type="button"
                  onClick={() => setAddingPerson(true)}
                  aria-label="Ajouter un participant au partage"
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: 999,
                    border: '0.5px solid rgba(23,64,44,0.2)',
                    background: '#17402C',
                    color: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <UserPlus size={14} />
                </button>
              ) : null
            }
            padded
          >
            {addingPerson && (
              <form
                onSubmit={handleAddParticipant}
                style={{ display: 'flex', gap: 6, marginBottom: 10 }}
              >
                <input
                  type="text"
                  className={ds.fieldInput}
                  value={newPersonName}
                  placeholder="Prénom du pote…"
                  maxLength={32}
                  autoFocus
                  onChange={(e) => setNewPersonName(e.currentTarget.value)}
                  style={{ flex: 1, minHeight: 36, padding: '6px 10px' }}
                />
                <button type="submit" className={ds.btnPrimary} style={{ minHeight: 36, padding: '0 12px', fontSize: 12 }}>
                  Ajouter
                </button>
                <button
                  type="button"
                  aria-label="Annuler"
                  onClick={() => {
                    setAddingPerson(false);
                    setNewPersonName('');
                  }}
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 10,
                    border: '0.5px solid rgba(23,43,36,0.14)',
                    background: '#FFFFFF',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <X size={14} />
                </button>
              </form>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {participants.map((p) => (
                <span
                  key={p.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 10px',
                    borderRadius: 999,
                    background: '#F2F7EE',
                    border: '0.5px solid rgba(23,64,44,0.16)',
                    fontSize: 12,
                    fontWeight: 700,
                    color: '#172B24',
                  }}
                >
                  <Users size={12} color="#17402C" />
                  {p.name}
                  {p.isCustom && (
                    <button
                      type="button"
                      aria-label={`Retirer ${p.name}`}
                      onClick={() => handleRemoveCustomParticipant(p.id)}
                      style={{
                        border: 'none',
                        background: 'transparent',
                        padding: 0,
                        display: 'grid',
                        placeItems: 'center',
                        color: '#56665D',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={12} />
                    </button>
                  )}
                </span>
              ))}
            </div>
            {participants.length < 2 && (
              <p className={ds.heroSub} style={{ marginTop: 8, fontSize: 11.5 }}>
                Ajoute au moins un participant avec le bouton + pour partager les frais à plusieurs.
              </p>
            )}
          </DrawerSection>

          {/* Soldes nets symétriques façon Tricount */}
          <DrawerSection
            title="Équilibre des comptes"
            right={<StatusBadge tone="good">Au centime</StatusBadge>}
            padded
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {participants.map((p) => {
                const netCents = tricount.netByUser[p.id] ?? 0;
                const paid = (tricount.paidCents[p.id] ?? 0) / 100;
                const barPct = Math.min(100, Math.round((Math.abs(netCents) / tricount.maxAbsNet) * 100));
                const isPositive = netCents > 0;
                const isNegative = netCents < 0;

                return (
                  <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <div>
                        <strong style={{ fontSize: 13, fontWeight: 700, color: '#172B24' }}>{p.name}</strong>
                        <span style={{ fontSize: 11, color: '#56665D', marginLeft: 6 }}>
                          Payé {money(paid, currency)}
                        </span>
                      </div>
                      <b
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          fontVariantNumeric: 'tabular-nums',
                          color: isPositive ? '#226148' : isNegative ? '#A8443A' : '#56665D',
                        }}
                      >
                        {isPositive ? '+' : ''}
                        {money(netCents / 100, currency)}
                      </b>
                    </div>
                    {/* Barre divergente symétrique (gauche = doit, droite = à recevoir) */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 2px 1fr',
                        alignItems: 'center',
                        height: 8,
                        borderRadius: 999,
                        background: 'rgba(23,43,36,0.06)',
                        overflow: 'hidden',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'flex-end', height: '100%' }}>
                        {isNegative && (
                          <div style={{ width: `${barPct}%`, height: '100%', background: '#C95A4E', borderRadius: '999px 0 0 999px' }} />
                        )}
                      </div>
                      <div style={{ height: '100%', background: 'rgba(23,43,36,0.22)' }} />
                      <div style={{ display: 'flex', justifyContent: 'flex-start', height: '100%' }}>
                        {isPositive && (
                          <div style={{ width: `${barPct}%`, height: '100%', background: '#2E7D52', borderRadius: '0 999px 999px 0' }} />
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </DrawerSection>

          {/* Remboursements optimaux (Qui doit à qui) */}
          <DrawerSection
            title="Qui doit à qui"
            right={
              <button
                type="button"
                onClick={handleCopyTricountSummary}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: '0.5px solid rgba(23,64,44,0.18)',
                  background: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#17402C',
                  cursor: 'pointer',
                }}
              >
                {copiedSummary ? <Check size={12} /> : <Copy size={12} />}
                {copiedSummary ? 'Copié' : 'Copier'}
              </button>
            }
          >
            {tricount.settlements.length === 0 ? (
              <div style={{ padding: '14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <Scale size={18} color="#226148" />
                <div>
                  <strong style={{ display: 'block', fontSize: 13, color: '#172B24' }}>Comptes équilibrés</strong>
                  <span style={{ fontSize: 11.5, color: '#56665D' }}>Aucun remboursement à effectuer.</span>
                </div>
              </div>
            ) : (
              tricount.settlements.map((s) => (
                <div key={`${s.fromId}-${s.toId}`} className={ds.row} style={{ justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
                    <strong style={{ fontSize: 13, color: '#172B24', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {nameOf(s.fromId)}
                    </strong>
                    <ArrowRight size={13} color="#56665D" style={{ flexShrink: 0 }} />
                    <strong style={{ fontSize: 13, color: '#17402C', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {nameOf(s.toId)}
                    </strong>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <b style={{ fontSize: 13, fontWeight: 800, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                      {money(s.cents / 100, currency)}
                    </b>
                    <button
                      type="button"
                      onClick={() => handleMarkSettled(s.fromId, s.toId, s.cents)}
                      style={{
                        minHeight: 30,
                        padding: '0 10px',
                        borderRadius: 999,
                        border: 'none',
                        background: '#17402C',
                        color: '#FFFFFF',
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Réglé
                    </button>
                  </div>
                </div>
              ))
            )}
          </DrawerSection>
        </>
      )}

      {/* ==================== VOLET 3 : ANALYSE & CATÉGORIES ==================== */}
      {tab === 'analyse' && (
        <>
          {projection && (
            <div className={ds.kpiGrid3} role="region" aria-label="Projection budgétaire">
              <div className={ds.kpiTile}>
                <span className={ds.kpiLabel}>Rythme / jour</span>
                <span className={ds.kpiValue}>{money(projection.dailyPaceCents / 100, currency)}</span>
              </div>
              <div className={ds.kpiTile}>
                <span className={ds.kpiLabel}>Projection fin</span>
                <span className={ds.kpiValue}>{money(projection.projectedTotalCents / 100, currency)}</span>
              </div>
              <div className={ds.kpiTile}>
                <span className={ds.kpiLabel}>
                  {projection.remainingBudgetCents == null
                    ? 'Jours restants'
                    : projection.remainingBudgetCents >= 0
                      ? 'Marge'
                      : 'Dépassement'}
                </span>
                <span
                  className={ds.kpiValue}
                  style={{
                    color:
                      projection.remainingBudgetCents != null
                        ? projection.remainingBudgetCents >= 0
                          ? 'var(--hub-good)'
                          : 'var(--hub-bad)'
                        : undefined,
                  }}
                >
                  {projection.remainingBudgetCents != null
                    ? money(Math.abs(projection.remainingBudgetCents) / 100, currency)
                    : `${projection.remainingDays} j`}
                </span>
              </div>
            </div>
          )}

          <div className={ds.kpiGrid2}>
            <div className={ds.kpiTile}>
              <span className={ds.kpiLabel}>Coût / personne</span>
              <span className={ds.kpiValue}>
                {money(totalSpent / Math.max(1, participants.length), currency)}
              </span>
            </div>
            <div className={ds.kpiTile}>
              <span className={ds.kpiLabel}>Enveloppe / pers.</span>
              <span className={ds.kpiValue}>
                {plannedEnvelope != null
                  ? money(plannedEnvelope / Math.max(1, participants.length), currency)
                  : '—'}
              </span>
            </div>
          </div>

          <DrawerSection title="Répartition par catégorie">
            {CATEGORIES.map((catName) => {
              const found = categories.find((c) => c.category === catName);
              const amt = found?.amount ?? 0;
              const cnt = found?.count ?? 0;
              const pct = totalSpent > 0 ? Math.round((amt / totalSpent) * 100) : 0;
              return (
                <div
                  key={catName}
                  className={ds.row}
                  style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                    <span className={ds.rowTitle} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Icon name={CATEGORY_ICONS[catName] ?? 'receipt'} size={14} />
                      {catName} {cnt > 0 && <span className={ds.rowSub}>({cnt})</span>}
                    </span>
                    <span className={ds.rowRight} style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {money(amt, currency)}
                      {pct > 0 ? ` · ${pct} %` : ''}
                    </span>
                  </div>
                  <ProgressBar value={pct} tone="tint" />
                </div>
              );
            })}
          </DrawerSection>
        </>
      )}
    </div>
  );
}
