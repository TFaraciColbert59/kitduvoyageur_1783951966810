'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Check,
  Compass,
  Package,
  Pencil,
  Plane,
  Plus,
  Receipt,
  Scale,
  Trash2,
  UserPlus,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import type { CompasV6BudgetLine } from '../types';
import type { PlannerGroupMember } from '@/features/explorer-v2/redesign/planner/PlannerGroupTab';

export interface TricountBudgetLine extends CompasV6BudgetLine {
  paidBy?: string;
  splitAmong?: string[];
  isSettlement?: boolean;
}

export interface TricountBalance {
  member: string;
  paidEur: number;
  owedEur: number;
  netEur: number;
}

export interface TricountSettlement {
  from: string;
  to: string;
  amountEur: number;
}

export function computeTricountLedger(
  lines: readonly TricountBudgetLine[],
  participants: readonly string[],
): {
  totalEur: number;
  balances: TricountBalance[];
  settlements: TricountSettlement[];
} {
  const members = participants.length > 0 ? [...participants] : ['Moi'];
  const paidMap = new Map<string, number>();
  const owedMap = new Map<string, number>();
  for (const m of members) {
    paidMap.set(m, 0);
    owedMap.set(m, 0);
  }

  let totalEur = 0;
  for (const line of lines) {
    const amt = Math.max(0, Number(line.amountEur) || 0);
    if (amt <= 0) continue;
    if (!line.isSettlement) {
      totalEur += amt;
    }
    const payer =
      line.paidBy && members.includes(line.paidBy)
        ? line.paidBy
        : line.assignedTo && line.assignedTo !== 'Partagé' && members.includes(line.assignedTo)
          ? line.assignedTo
          : members[0];
    const beneficiaries =
      line.splitAmong && line.splitAmong.length > 0
        ? line.splitAmong.filter((m) => members.includes(m))
        : line.assignedTo && line.assignedTo !== 'Partagé' && members.includes(line.assignedTo)
          ? [line.assignedTo]
          : members;
    const activeSplit = beneficiaries.length > 0 ? beneficiaries : members;
    paidMap.set(payer, (paidMap.get(payer) ?? 0) + amt);
    const share = amt / activeSplit.length;
    for (const b of activeSplit) {
      owedMap.set(b, (owedMap.get(b) ?? 0) + share);
    }
  }

  const balances: TricountBalance[] = members.map((member) => {
    const paidEur = Math.round((paidMap.get(member) ?? 0) * 100) / 100;
    const owedEur = Math.round((owedMap.get(member) ?? 0) * 100) / 100;
    const netEur = Math.round((paidEur - owedEur) * 100) / 100;
    return { member, paidEur, owedEur, netEur };
  });

  // Greedy Tricount minimum-transfer settlement solver
  const debtors = balances
    .filter((b) => b.netEur < -0.01)
    .map((b) => ({ member: b.member, amount: -b.netEur }))
    .sort((a, b) => b.amount - a.amount);
  const creditors = balances
    .filter((b) => b.netEur > 0.01)
    .map((b) => ({ member: b.member, amount: b.netEur }))
    .sort((a, b) => b.amount - a.amount);

  const settlements: TricountSettlement[] = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i];
    const c = creditors[j];
    const transfer = Math.round(Math.min(d.amount, c.amount) * 100) / 100;
    if (transfer >= 0.01) {
      settlements.push({ from: d.member, to: c.member, amountEur: transfer });
    }
    d.amount = Math.round((d.amount - transfer) * 100) / 100;
    c.amount = Math.round((c.amount - transfer) * 100) / 100;
    if (d.amount <= 0.01) i += 1;
    if (c.amount <= 0.01) j += 1;
  }

  return { totalEur: Math.round(totalEur * 100) / 100, balances, settlements };
}

function CategoryGlyph({ category }: { category: CompasV6BudgetLine['category'] }) {
  switch (category) {
    case 'transport':
      return <Plane size={14} aria-hidden="true" />;
    case 'hebergement':
      return <BedDouble size={14} aria-hidden="true" />;
    case 'repas':
      return <Utensils size={14} aria-hidden="true" />;
    case 'activites':
      return <Compass size={14} aria-hidden="true" />;
    case 'materiel':
      return <Package size={14} aria-hidden="true" />;
    default:
      return <Wallet size={14} aria-hidden="true" />;
  }
}

function fmtEur(val: number): string {
  const rounded = Math.round(val * 100) / 100;
  return `${rounded.toLocaleString('fr-FR', {
    minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2,
    maximumFractionDigits: 2,
  })} €`;
}

export interface CompasTricountBudgetProps {
  lines: readonly TricountBudgetLine[];
  durationDays: number;
  groupMembers: readonly PlannerGroupMember[];
  activeView: 'expenses' | 'balances';
  onChangeView: (view: 'expenses' | 'balances') => void;
  onUpdateLines: (nextLines: TricountBudgetLine[]) => void;
  onOpenGroupInvite: () => void;
}

export function CompasTricountBudget({
  lines,
  durationDays,
  groupMembers,
  activeView,
  onChangeView,
  onUpdateLines,
  onOpenGroupInvite,
}: CompasTricountBudgetProps) {
  const participants = useMemo(
    () => ['Moi', ...groupMembers.map((m) => m.name)],
    [groupMembers],
  );
  const isGroup = participants.length > 1;

  const [showComposer, setShowComposer] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<CompasV6BudgetLine['category']>('repas');
  const [paidBy, setPaidBy] = useState('Moi');
  const [splitAmong, setSplitAmong] = useState<string[]>(participants);

  const ledger = useMemo(
    () => computeTricountLedger(lines, participants),
    [lines, participants],
  );

  const myBalance = ledger.balances.find((b) => b.member === 'Moi') ?? {
    member: 'Moi',
    paidEur: 0,
    owedEur: 0,
    netEur: 0,
  };
  const maxAbsNet = Math.max(
    1,
    ...ledger.balances.map((b) => Math.abs(b.netEur)),
  );

  const openNewExpense = () => {
    setEditingId(null);
    setTitle('');
    setAmount('');
    setCategory('repas');
    setPaidBy('Moi');
    setSplitAmong(participants);
    setShowComposer(true);
  };

  const openEditExpense = (line: TricountBudgetLine) => {
    setEditingId(line.id);
    setTitle(line.label);
    setAmount(String(line.amountEur));
    setCategory(line.category);
    setPaidBy(
      line.paidBy && participants.includes(line.paidBy)
        ? line.paidBy
        : line.assignedTo && line.assignedTo !== 'Partagé' && participants.includes(line.assignedTo)
          ? line.assignedTo
          : 'Moi',
    );
    setSplitAmong(
      line.splitAmong && line.splitAmong.length > 0
        ? line.splitAmong.filter((p) => participants.includes(p))
        : participants,
    );
    setShowComposer(true);
  };

  const toggleSplitMember = (name: string) => {
    setSplitAmong((prev) => {
      if (prev.includes(name)) {
        if (prev.length <= 1) return prev;
        return prev.filter((p) => p !== name);
      }
      return [...prev, name];
    });
  };

  const saveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0.01, Math.round((Number(amount) || 0) * 100) / 100);
    const cleanLabel = title.trim();
    if (!cleanLabel || !Number.isFinite(num) || num <= 0) return;
    const finalSplit = splitAmong.length > 0 ? splitAmong : participants;
    const perPersonEur = Math.round((num / finalSplit.length) * 100) / 100;

    if (editingId) {
      onUpdateLines(
        lines.map((l) =>
          l.id === editingId
            ? {
                ...l,
                label: cleanLabel,
                category,
                amountEur: num,
                perPersonEur,
                paidBy,
                splitAmong: finalSplit,
                assignedTo: finalSplit.length === participants.length ? 'Partagé' : paidBy,
              }
            : l,
        ),
      );
    } else {
      const nextLine: TricountBudgetLine = {
        id: `tc-${Date.now()}`,
        label: cleanLabel,
        category,
        amountEur: num,
        perPersonEur,
        detail: `Payé par ${paidBy} · pour ${finalSplit.length === participants.length ? 'tous' : finalSplit.join(', ')}`,
        paidBy,
        splitAmong: finalSplit,
        assignedTo: finalSplit.length === participants.length ? 'Partagé' : paidBy,
      };
      onUpdateLines([nextLine, ...lines]);
    }
    setShowComposer(false);
    setEditingId(null);
  };

  const recordSettlement = (s: TricountSettlement) => {
    const settlementLine: TricountBudgetLine = {
      id: `tc-settle-${Date.now()}`,
      label: `Remboursement ${s.from} → ${s.to}`,
      category: 'divers',
      amountEur: s.amountEur,
      perPersonEur: s.amountEur,
      detail: 'Remboursement enregistré',
      paidBy: s.from,
      splitAmong: [s.to],
      assignedTo: s.from,
      isSettlement: true,
    };
    onUpdateLines([settlementLine, ...lines]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingBottom: 76 }}>
      {/* En-tête Tricount : Total groupe / Mes dépenses / Solde + Segmented Dépenses / Équilibres */}
      <div
        className="cp6-panel"
        style={{
          gap: 12,
          padding: '15px 15px 14px',
          background:
            'linear-gradient(180deg, rgba(236, 245, 240, 0.78), rgba(255, 255, 255, 0.92))',
          border: '0.5px solid rgba(23, 64, 44, 0.12)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, flex: 1 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#56665D' }}>
                {isGroup ? `Total groupe (${participants.length})` : `Total (${durationDays} j)`}
              </div>
              <strong style={{ fontSize: 22, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                {fmtEur(ledger.totalEur)}
              </strong>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#56665D' }}>
                {isGroup ? 'Ma part' : 'Par jour'}
              </div>
              <strong style={{ fontSize: 22, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                {isGroup
                  ? fmtEur(myBalance.owedEur)
                  : fmtEur(ledger.totalEur / Math.max(1, durationDays))}
              </strong>
            </div>
          </div>

          <button
            type="button"
            aria-label="Ajouter une dépense"
            title="Ajouter une dépense"
            onClick={() => (showComposer ? setShowComposer(false) : openNewExpense())}
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              border: 0,
              background: '#17402C',
              color: '#FBFAF6',
              display: 'inline-grid',
              placeItems: 'center',
              cursor: 'pointer',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(23, 64, 44, 0.22)',
            }}
          >
            {showComposer ? <X size={16} /> : <Plus size={17} />}
          </button>
        </div>

        {/* Sélecteur Tricount : Dépenses vs Équilibres */}
        <div
          role="tablist"
          aria-label="Vues Tricount"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: 4,
            padding: 3,
            borderRadius: 9999,
            background: 'rgba(23, 64, 44, 0.08)',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'expenses'}
            onClick={() => onChangeView('expenses')}
            style={{
              height: 34,
              borderRadius: 9999,
              border: 0,
              background: activeView === 'expenses' ? '#17402C' : 'transparent',
              color: activeView === 'expenses' ? '#FBFAF6' : '#172B24',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <Receipt size={13} aria-hidden="true" />
            <span>Dépenses ({lines.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === 'balances'}
            onClick={() => onChangeView('balances')}
            style={{
              height: 34,
              borderRadius: 9999,
              border: 0,
              background: activeView === 'balances' ? '#17402C' : 'transparent',
              color: activeView === 'balances' ? '#FBFAF6' : '#172B24',
              fontSize: 12.5,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              cursor: 'pointer',
            }}
          >
            <Scale size={13} aria-hidden="true" />
            <span>Équilibres</span>
          </button>
        </div>

        {/* Formulaire Tricount Ajout / Édition dépense */}
        {showComposer && (
          <form
            onSubmit={saveExpense}
            style={{
              padding: 12,
              borderRadius: 16,
              background: 'rgba(255, 255, 255, 0.94)',
              border: '0.5px solid rgba(23, 64, 44, 0.16)',
              display: 'flex',
              flexDirection: 'column',
              gap: 9,
            }}
          >
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                required
                className="cp6-inline-input"
                placeholder="Titre (ex. Refuge, Dîner, Vol)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                style={{ flex: 1 }}
              />
              <input
                type="number"
                required
                min={0.01}
                step="0.01"
                className="cp6-inline-input"
                placeholder="€"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                style={{ width: 88 }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6 }}>
              <select
                aria-label="Catégorie"
                className="cp6-inline-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as CompasV6BudgetLine['category'])}
              >
                <option value="transport">Transport</option>
                <option value="hebergement">Nuits</option>
                <option value="repas">Repas</option>
                <option value="activites">Activités</option>
                <option value="materiel">Matériel</option>
                <option value="divers">Divers</option>
              </select>

              <select
                aria-label="Payé par"
                className="cp6-inline-input"
                value={paidBy}
                onChange={(e) => setPaidBy(e.target.value)}
              >
                {participants.map((p) => (
                  <option key={p} value={p}>
                    Payé par : {p}
                  </option>
                ))}
              </select>
            </div>

            {isGroup && (
              <div>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    color: '#56665D',
                    marginBottom: 5,
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>Pour qui (partage égal)</span>
                  {Number(amount) > 0 && splitAmong.length > 0 ? (
                    <span style={{ color: '#17402C' }}>
                      {fmtEur(Number(amount) / splitAmong.length)} / pers.
                    </span>
                  ) : null}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {participants.map((p) => {
                    const selected = splitAmong.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => toggleSplitMember(p)}
                        style={{
                          padding: '5px 10px',
                          borderRadius: 9999,
                          border: selected
                            ? '1px solid #17402C'
                            : '0.5px solid rgba(23, 64, 44, 0.18)',
                          background: selected ? '#17402C' : 'rgba(255, 255, 255, 0.85)',
                          color: selected ? '#FBFAF6' : '#172B24',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {p}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
              {editingId ? (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateLines(lines.filter((l) => l.id !== editingId));
                    setShowComposer(false);
                    setEditingId(null);
                  }}
                  aria-label="Supprimer cette dépense"
                  style={{
                    height: 36,
                    width: 36,
                    borderRadius: 9999,
                    border: '0.5px solid rgba(180, 83, 9, 0.28)',
                    background: 'rgba(255, 251, 235, 0.9)',
                    color: '#B45309',
                    display: 'inline-grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <Trash2 size={14} />
                </button>
              ) : null}
              <button
                type="submit"
                className="cp6-btn-primary"
                style={{ minHeight: 36, padding: '0 16px', fontSize: 12.5 }}
              >
                {editingId ? 'Enregistrer' : 'Valider la dépense'}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* VUE 1 : DÉPENSES (LISTE TRICOUNT) */}
      {activeView === 'expenses' ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 20,
            background: 'rgba(255, 255, 255, 0.88)',
            border: '0.5px solid rgba(23, 64, 44, 0.11)',
            overflow: 'hidden',
          }}
        >
          {lines.length === 0 ? (
            <div style={{ padding: '26px 16px', textAlign: 'center', fontSize: 13, color: '#56665D' }}>
              Aucune dépense enregistrée pour ce projet.
            </div>
          ) : (
            lines.map((line, idx) => {
              const payer =
                line.paidBy && participants.includes(line.paidBy)
                  ? line.paidBy
                  : line.assignedTo && line.assignedTo !== 'Partagé'
                    ? line.assignedTo
                    : 'Moi';
              const splitCount =
                line.splitAmong && line.splitAmong.length > 0
                  ? line.splitAmong.length
                  : participants.length;
              return (
                <button
                  key={line.id}
                  type="button"
                  onClick={() => openEditExpense(line)}
                  style={{
                    width: '100%',
                    border: 0,
                    borderTop: idx > 0 ? '0.5px solid rgba(23, 64, 44, 0.08)' : 'none',
                    background: line.isSettlement ? 'rgba(236, 245, 240, 0.5)' : 'transparent',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 12,
                      background: line.isSettlement
                        ? 'rgba(34, 97, 72, 0.14)'
                        : 'rgba(23, 64, 44, 0.08)',
                      color: '#17402C',
                      display: 'inline-grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {line.isSettlement ? <Check size={15} /> : <CategoryGlyph category={line.category} />}
                  </span>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong
                      style={{
                        display: 'block',
                        fontSize: 13.5,
                        color: '#172B24',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {line.label}
                    </strong>
                    <span
                      style={{
                        display: 'block',
                        fontSize: 11.5,
                        color: '#56665D',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {line.isSettlement
                        ? 'Remboursement effectué'
                        : `Payé par ${payer}${isGroup ? ` · ${splitCount} pers.` : ''}`}
                    </span>
                  </div>

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <strong style={{ fontSize: 14.5, color: '#17402C', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtEur(line.amountEur)}
                    </strong>
                    <Pencil size={12} color="#7c9085" aria-hidden="true" />
                  </div>
                </button>
              );
            })
          )}
        </div>
      ) : (
        /* VUE 2 : ÉQUILIBRES & "QUI DOIT À QUI" (TRICOUNT) */
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Barres de solde par participant */}
          <div className="cp6-panel" style={{ gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 13, color: '#172B24' }}>Équilibres du groupe</strong>
              {!isGroup ? (
                <button
                  type="button"
                  onClick={onOpenGroupInvite}
                  aria-label="Inviter un abonné pour partager les dépenses"
                  style={{
                    height: 30,
                    padding: '0 10px',
                    borderRadius: 9999,
                    border: '0.5px solid rgba(23, 64, 44, 0.18)',
                    background: 'rgba(255, 255, 255, 0.86)',
                    color: '#17402C',
                    fontSize: 11.5,
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5,
                    cursor: 'pointer',
                  }}
                >
                  <UserPlus size={12} aria-hidden="true" />
                  <span>Inviter un abonné</span>
                </button>
              ) : null}
            </div>

            {ledger.balances.map((b) => {
              const pct = Math.min(100, Math.round((Math.abs(b.netEur) / maxAbsNet) * 100));
              const isPositive = b.netEur > 0.01;
              const isNegative = b.netEur < -0.01;
              return (
                <div key={b.member} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                    <span style={{ fontWeight: 700, color: '#172B24' }}>
                      {b.member}
                      <small style={{ fontWeight: 500, color: '#56665D', marginLeft: 6 }}>
                        (payé {fmtEur(b.paidEur)})
                      </small>
                    </span>
                    <strong
                      style={{
                        fontVariantNumeric: 'tabular-nums',
                        color: isPositive ? '#15803D' : isNegative ? '#B45309' : '#56665D',
                      }}
                    >
                      {isPositive ? `+${fmtEur(b.netEur)}` : fmtEur(b.netEur)}
                    </strong>
                  </div>
                  <div
                    style={{
                      height: 7,
                      borderRadius: 999,
                      background: 'rgba(23, 64, 44, 0.08)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.max(isPositive || isNegative ? 8 : 0, pct)}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: isPositive ? '#226148' : '#C26D3A',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Remboursements simplifiés ("Qui doit à qui") */}
          <div className="cp6-panel" style={{ gap: 10 }}>
            <strong style={{ fontSize: 13, color: '#172B24' }}>Remboursements (Qui doit à qui)</strong>
            {ledger.settlements.length === 0 ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 10px',
                  borderRadius: 12,
                  background: 'rgba(236, 245, 240, 0.8)',
                  color: '#17402C',
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                <Check size={15} aria-hidden="true" />
                <span>
                  {isGroup
                    ? 'Tous les comptes sont équilibrés !'
                    : 'Ajoutez au moins un abonné dans l’onglet Groupe pour partager vos dépenses.'}
                </span>
              </div>
            ) : (
              ledger.settlements.map((s, idx) => (
                <div
                  key={`${s.from}-${s.to}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '10px 12px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.9)',
                    border: '0.5px solid rgba(23, 64, 44, 0.12)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, fontSize: 13 }}>
                    <strong style={{ color: '#92400E' }}>{s.from}</strong>
                    <ArrowRight size={13} color="#56665D" aria-hidden="true" />
                    <strong style={{ color: '#17402C' }}>{s.to}</strong>
                  </div>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                    <strong style={{ fontSize: 14, color: '#172B24', fontVariantNumeric: 'tabular-nums' }}>
                      {fmtEur(s.amountEur)}
                    </strong>
                    <button
                      type="button"
                      onClick={() => recordSettlement(s)}
                      aria-label={`Marquer ${s.from} vers ${s.to} remboursé`}
                      title="Marquer comme remboursé"
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        border: 0,
                        background: '#17402C',
                        color: '#FBFAF6',
                        display: 'inline-grid',
                        placeItems: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <Check size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
