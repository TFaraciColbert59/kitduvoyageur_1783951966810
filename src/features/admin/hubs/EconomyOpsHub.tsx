'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Check, RefreshCw, ShieldAlert, X } from 'lucide-react';
import RuleSimulator from '@/features/progression/components/RuleSimulator';
import PartnerCampaignsPanel from '@/components/progression/PartnerCampaignsPanel';
import { computeCortexAdminHealth, LKDV_13_AGENTS } from '@/brains';
import type { AdminModerationItem, AdminSnapshot } from '@/features/admin/types';
import {
  AdminBentoCard,
  AdminHeroHeader,
  AdminSplitNumber,
} from '@/features/admin/ui/AdminPrimitives';

export function EconomyOpsHub({
  snapshot,
  subTab,
  onSelectSubTab,
  onToggleRewardSwitch,
  onFinalizeRewardPeriod,
  onResolveModeration,
  onUpdateFeatureFlag,
}: {
  snapshot: AdminSnapshot;
  subTab: string;
  onSelectSubTab: (tab: string) => void;
  onToggleRewardSwitch: (field: 'rewards_active' | 'cashout_active', nextVal: boolean) => Promise<void>;
  onFinalizeRewardPeriod: (periodId: string, eligibleRevenue: number) => Promise<void>;
  onResolveModeration: (item: AdminModerationItem, approve: boolean) => void;
  onUpdateFeatureFlag: (flagId: string, percentage: number) => Promise<void>;
}) {
  const killSwitches = (snapshot.rewards.config.kill_switches ?? {
    rewards_active: true,
    cashout_active: true,
  }) as { rewards_active?: boolean; cashout_active?: boolean };

  const poolPctDefault = Math.round(Number(snapshot.rewards.config.pool_percentage ?? 0.15) * 100);
  const reserveDefault = Number(snapshot.rewards.config.security_reserve ?? 500);

  const [simRevenue, setSimRevenue] = useState(Math.max(12000, snapshot.kpis.totalRevenueEur || 25000));
  const [simEarners, setSimEarners] = useState(140);
  const [simPoolPct, setSimPoolPct] = useState(poolPctDefault);
  const [finalizeRev, setFinalizeRev] = useState(String(snapshot.kpis.totalRevenueEur || 20000));

  const [liveCortex, setLiveCortex] = useState<{
    dbConnected: boolean;
    twinsCount: number;
    capsulesTotal: number;
    capsulesProbation: number;
    capsulesVerified: number;
    capsulesGoldOffline: number;
    totalTokensSaved: number;
    geoCachedCells: number;
    proposalsPending: number;
    proposalsApplied: number;
    proposalsIgnored: number;
    acceptanceRatePct: number;
  } | null>(null);
  const [cortexBusy, setCortexBusy] = useState(false);
  const [sleepNotice, setSleepNotice] = useState<string | null>(null);

  const loadLiveCortexHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/cortex-health');
      if (!res.ok) return;
      const data = await res.json();
      if (data?.ok) {
        setLiveCortex(data);
      }
    } catch {
      /* fallback local */
    }
  }, []);

  useEffect(() => {
    if (subTab === 'cortex') {
      void loadLiveCortexHealth();
    }
  }, [subTab, loadLiveCortexHealth]);

  const handleTriggerNightlySleep = useCallback(async () => {
    setCortexBusy(true);
    setSleepNotice(null);
    try {
      const res = await fetch('/api/cron/cortex-nightly-sleep', { method: 'POST' });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setSleepNotice(
          `Sommeil OK (0 LLM) · ${data.dbReport?.purgedStaleProbationDb ?? 0} probation purgées · ${data.dbReport?.expiredProposalsMarked ?? 0} propositions expirées · ${data.dbReport?.purgedExpiredGeoCellsDb ?? 0} géo-cellules nettoyées`
        );
        await loadLiveCortexHealth();
      } else {
        setSleepNotice('Sommeil nocturne indisponible pour le moment.');
      }
    } finally {
      setCortexBusy(false);
    }
  }, [loadLiveCortexHealth]);

  const openPeriod = snapshot.rewards.periods.find((p) => p.status === 'OPEN') ?? snapshot.rewards.periods[0];
  const contributions = snapshot.moderation.filter((m) => m.source === 'contribution');

  const grossPool = Math.min(simRevenue * (simPoolPct / 100), 5000);
  const netPool = Math.max(0, grossPool - reserveDefault);
  const medianGain = simEarners > 0 ? (netPool / simEarners).toFixed(2) : '0.00';

  return (
    <div>
      <AdminHeroHeader
        title="Économie XP & Santé Ops"
        subTabs={[
          { id: 'rewards', label: 'Récompenses & Pool' },
          { id: 'contributions', label: 'Contributions à valider', count: contributions.length },
          { id: 'progression', label: 'Barème XP 2.0 & Campagnes' },
          { id: 'ops', label: 'Santé Ops & Audit', count: snapshot.ops.auditLogs.length },
          { id: 'cortex', label: 'Cortex & 13 Agents', count: LKDV_13_AGENTS.length },
        ]}
        activeSubTab={subTab}
        onSelectSubTab={onSelectSubTab}
      />

      {/* ─── ONGLET 1 : RÉCOMPENSES, KILL SWITCHES RÉELS & SIMULATEUR ────────── */}
      {subTab === 'rewards' && (
        <div className="grid grid-cols-12 gap-5">
          <AdminBentoCard
            className="col-span-12 md:col-span-5"
            title="Coupe-circuits temps réel (reward_config)"
            subtitle="Pilotage direct de l'acquisition et des retraits"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-2xl bg-[#F8F8FC] p-4">
                <div>
                  <p className="text-[13.5px] font-medium text-[#242424]">Acquisition Récompenses</p>
                  <p className="text-[11.5px] text-[#8D8D9B]">Attribution de points sur contributions</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void onToggleRewardSwitch('rewards_active', !killSwitches.rewards_active)
                  }
                  className={
                    killSwitches.rewards_active
                      ? 'adm-badge-lavender cursor-pointer !px-3.5 !py-1.5'
                      : 'adm-badge-coral cursor-pointer !px-3.5 !py-1.5'
                  }
                >
                  {killSwitches.rewards_active ? 'Actif' : 'En pause'}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[#F8F8FC] p-4">
                <div>
                  <p className="text-[13.5px] font-medium text-[#242424]">Retraits Cash-out</p>
                  <p className="text-[11.5px] text-[#8D8D9B]">Virements SEPA &amp; conversion cagnotte</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void onToggleRewardSwitch('cashout_active', !killSwitches.cashout_active)
                  }
                  className={
                    killSwitches.cashout_active
                      ? 'adm-badge-lavender cursor-pointer !px-3.5 !py-1.5'
                      : 'adm-badge-coral cursor-pointer !px-3.5 !py-1.5'
                  }
                >
                  {killSwitches.cashout_active ? 'Actif' : 'En pause'}
                </button>
              </div>
            </div>
          </AdminBentoCard>

          <AdminBentoCard
            className="col-span-12 md:col-span-7"
            title="Période de distribution active"
            subtitle={openPeriod ? `Période ${openPeriod.id} (${openPeriod.status})` : 'Aucune période'}
          >
            {openPeriod ? (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[11px] text-[#8D8D9B]">Début</p>
                    <p className="mt-0.5 text-[14px] font-medium text-[#242424]">
                      {new Date(openPeriod.start_date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[11px] text-[#8D8D9B]">Fin</p>
                    <p className="mt-0.5 text-[14px] font-medium text-[#242424]">
                      {new Date(openPeriod.end_date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-[#F8F8FC] p-3">
                    <p className="text-[11px] text-[#8D8D9B]">Statut</p>
                    <p className="mt-0.5 text-[14px] font-medium text-[#3E378B]">{openPeriod.status}</p>
                  </div>
                </div>

                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className="mb-1 block text-[11.5px] text-[#595966]">
                      Revenu éligible net (€) prérempli depuis le CA réel
                    </label>
                    <input
                      type="number"
                      className="adm-input"
                      value={finalizeRev}
                      onChange={(e) => setFinalizeRev(e.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => void onFinalizeRewardPeriod(openPeriod.id, Number(finalizeRev))}
                    className="adm-ink-pill !py-2.5"
                  >
                    Clôturer &amp; distribuer
                  </button>
                </div>
              </div>
            ) : (
              <p className="py-6 text-[13px] text-[#8D8D9B]">Aucune période active ouverte.</p>
            )}
          </AdminBentoCard>

          {/* Simulateur économique épuré Urbanist */}
          <AdminBentoCard
            className="col-span-12"
            title="Simulateur Économique Pool & Marge"
            subtitle="Projection instantanée sans écriture en base"
          >
            <div className="grid grid-cols-12 items-center gap-6">
              <div className="col-span-12 md:col-span-7 space-y-4">
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="text-[#595966]">Revenu mensuel simulé</span>
                    <strong className="text-[#242424]">{simRevenue.toLocaleString('fr-FR')} €</strong>
                  </div>
                  <input
                    type="range"
                    min={2000}
                    max={120000}
                    step={1000}
                    value={simRevenue}
                    onChange={(e) => setSimRevenue(Number(e.target.value))}
                    className="w-full accent-[#3E378B]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="text-[#595966]">Contributeurs actifs rémunérés</span>
                    <strong className="text-[#242424]">{simEarners} membres</strong>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={1500}
                    step={10}
                    value={simEarners}
                    onChange={(e) => setSimEarners(Number(e.target.value))}
                    className="w-full accent-[#3E378B]"
                  />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="text-[#595966]">Part reversée au Pool</span>
                    <strong className="text-[#242424]">{simPoolPct}% (plafond 5 000 €)</strong>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={30}
                    step={1}
                    value={simPoolPct}
                    onChange={(e) => setSimPoolPct(Number(e.target.value))}
                    className="w-full accent-[#3E378B]"
                  />
                </div>
              </div>

              <div className="col-span-12 md:col-span-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F8F8FC] p-4">
                  <p className="text-[11px] text-[#8D8D9B]">Pool distribuable net</p>
                  <AdminSplitNumber main={String(Math.round(netPool))} suffix=" €" size="md" />
                </div>
                <div className="rounded-2xl bg-[#F8F8FC] p-4">
                  <p className="text-[11px] text-[#8D8D9B]">Gain moyen / membre</p>
                  <AdminSplitNumber main={medianGain} suffix=" €" size="md" />
                </div>
                <div className="col-span-2 rounded-2xl bg-[#D0CCFF]/25 p-4 flex items-center justify-between">
                  <span className="text-[12.5px] font-medium text-[#3E378B]">Marge nette conservée LKDV</span>
                  <span className="text-[18px] font-medium text-[#242424]">
                    {Math.round(simRevenue - netPool).toLocaleString('fr-FR')} €
                  </span>
                </div>
              </div>
            </div>
          </AdminBentoCard>
        </div>
      )}

      {/* ─── ONGLET 2 : CONTRIBUTIONS EN ATTENTE ─────────────────────────────── */}
      {subTab === 'contributions' && (
        <div className="space-y-3">
          {contributions.length === 0 ? (
            <AdminBentoCard title="Aucune contribution en attente">
              <p className="py-6 text-[13px] text-[#8D8D9B]">Toutes les contributions ont été traitées.</p>
            </AdminBentoCard>
          ) : (
            contributions.map((c) => (
              <div
                key={c.id}
                className="adm-bento-card flex items-center justify-between gap-4 px-6 py-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="adm-badge-lavender-soft">{c.subtitle}</span>
                    <span className="text-[13px] font-medium text-[#242424]">{c.author_name}</span>
                  </div>
                  <p className="mt-1 text-[14px] font-medium text-[#242424]">{c.title}</p>
                  <p className="text-[12px] text-[#8D8D9B]">{c.excerpt}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onResolveModeration(c, true)}
                    className="adm-primary-pill !bg-[#D0CCFF]/45"
                  >
                    <Check size={14} /> Créditer
                  </button>
                  <button
                    type="button"
                    onClick={() => onResolveModeration(c, false)}
                    className="adm-primary-pill !bg-[#F39E9E]/30 !text-[#7A2929]"
                  >
                    <X size={14} /> Refuser
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ─── ONGLET 3 : SIMULATEUR BARÈME XP 2.0 & CAMPAGNES B2B UNIFIÉS ────── */}
      {subTab === 'progression' && (
        <div className="space-y-6">
          <AdminBentoCard
            title="Simulateur du registre fermé XP 2.0"
            subtitle="Prévisualisation sans écriture de solde (intégré directement dans /admin)"
          >
            <RuleSimulator />
          </AdminBentoCard>

          <AdminBentoCard
            title="Campagnes partenaires & défis sponsorisés"
            subtitle="Création et suivi des campagnes d'engagement"
          >
            <PartnerCampaignsPanel />
          </AdminBentoCard>
        </div>
      )}

      {/* ─── ONGLET 4 : SANTÉ OPS (53 RAPPORTS RÉELS), FLAGS & AUDIT ─────────── */}
      {subTab === 'ops' && (
        <div className="grid grid-cols-12 gap-5">
          <AdminBentoCard
            className="col-span-12 md:col-span-5"
            title="Feature Flags & Cohortes"
            subtitle="Déploiement progressif en direct"
          >
            {snapshot.ops.featureFlags.length === 0 ? (
              <p className="text-[12.5px] text-[#8D8D9B]">Aucun flag configuré.</p>
            ) : (
              <div className="space-y-3">
                {snapshot.ops.featureFlags.map((f) => (
                  <div key={f.flag_id} className="rounded-2xl bg-[#F8F8FC] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-medium text-[#242424]">{f.flag_id}</span>
                      <span className="adm-badge-lavender">{f.percentage}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      defaultValue={f.percentage}
                      onMouseUp={(e) =>
                        void onUpdateFeatureFlag(f.flag_id, Number((e.target as HTMLInputElement).value))
                      }
                      className="w-full accent-[#3E378B]"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#F39E9E]/20 p-3.5 text-[12.5px] text-[#7A2929]">
              <span className="flex items-center gap-2 font-medium">
                <ShieldAlert size={15} /> Compteur historique app_errors
              </span>
              <strong>{snapshot.ops.recentErrorsCount.toLocaleString('fr-FR')}</strong>
            </div>
          </AdminBentoCard>

          <AdminBentoCard
            className="col-span-12 md:col-span-7"
            title="Rapports quotidiens d'infrastructure (ops_daily_reports)"
            subtitle="Volumétrie PostGIS, caches géo/routage et rapports CSP"
          >
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Jour</th>
                  <th>Taille BDD</th>
                  <th>Cache Géo</th>
                  <th>Cache Routes</th>
                  <th>CSP</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.ops.reports.slice(0, 7).map((r) => (
                  <tr key={r.day}>
                    <td className="font-medium">{r.day}</td>
                    <td>{(r.db_bytes / (1024 * 1024)).toFixed(1)} Mo</td>
                    <td>{r.geo_cache_rows}</td>
                    <td>{r.route_cache_rows}</td>
                    <td>{r.csp_reports}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </AdminBentoCard>

          <AdminBentoCard
            className="col-span-12"
            title="Journal d'audit administratif temps réel (admin_audit_logs)"
            subtitle="Chaque action effectuée dans le cockpit est tracée automatiquement"
          >
            {snapshot.ops.auditLogs.length === 0 ? (
              <p className="py-6 text-center text-[13px] text-[#8D8D9B]">
                Aucune écriture d&apos;audit enregistrée pour l&apos;instant — modifiez un stock, un produit ou une commande pour voir la trace apparaître instantanément.
              </p>
            ) : (
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Horodatage</th>
                    <th>Action</th>
                    <th>Table</th>
                    <th>Cible</th>
                    <th>Administrateur</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshot.ops.auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="text-[#8D8D9B]">
                        {new Date(log.created_at).toLocaleString('fr-FR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td>
                        <span className="adm-badge-lavender-soft">{log.action}</span>
                      </td>
                      <td className="text-[#595966]">{log.target_table}</td>
                      <td className="font-medium">{log.target_name}</td>
                      <td className="text-[#8D8D9B]">{log.admin_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </AdminBentoCard>
        </div>
      )}

      {/* ─── ONGLET 5 : TOUR DE CONTRÔLE LKDV CORTEX & 13 AGENTS ──────────────── */}
      {subTab === 'cortex' && (() => {
        const cortexHealth = computeCortexAdminHealth({ totalAgents: LKDV_13_AGENTS.length });
        const capsulesTotal = liveCortex ? liveCortex.capsulesTotal : cortexHealth.capsulesTotal;
        const capsulesGoldOffline = liveCortex ? liveCortex.capsulesGoldOffline : cortexHealth.capsulesGoldOffline;
        const capsulesVerified = liveCortex ? liveCortex.capsulesVerified : cortexHealth.capsulesVerified;
        const capsulesProbation = liveCortex ? liveCortex.capsulesProbation : 0;
        const totalTokensSaved = liveCortex ? liveCortex.totalTokensSaved : cortexHealth.totalTokensSaved;
        const geoCachedCells = liveCortex ? liveCortex.geoCachedCells : cortexHealth.geoCachedCells;

        return (
          <div className="grid grid-cols-12 gap-5">
            <AdminBentoCard
              className="col-span-12 md:col-span-3"
              title="Agents actifs"
              subtitle={liveCortex?.dbConnected ? 'Supabase live connecté' : 'Registre canonique (< 40 ms)'}
            >
              <AdminSplitNumber main={String(cortexHealth.totalAgents)} suffix="/13" size="md" />
              <p className="mt-2 text-[12px] text-[#8D8D9B]">
                Jumeaux en base : <strong>{liveCortex?.twinsCount ?? 0}</strong> · ETA :{' '}
                <strong>En calibration</strong>
              </p>
            </AdminBentoCard>

            <AdminBentoCard
              className="col-span-12 md:col-span-3"
              title="Capsules Système 0"
              subtitle="Intérêts composés (Système 2 → Système 0)"
            >
              <AdminSplitNumber main={String(capsulesTotal)} suffix=" cap." size="md" />
              <p className="mt-2 text-[12px] text-[#8D8D9B]">
                Or : {capsulesGoldOffline} · Vérifiées : {capsulesVerified} · Probation : {capsulesProbation} ·{' '}
                <strong>{totalTokensSaved.toLocaleString('fr-FR')} tokens</strong> économisés
              </p>
            </AdminBentoCard>

            <AdminBentoCard
              className="col-span-12 md:col-span-3"
              title="Propositions 1-Tap"
              subtitle="Taux d'adoption réel terrain"
            >
              <AdminSplitNumber
                main={String(liveCortex?.acceptanceRatePct ?? 0)}
                suffix="%"
                size="md"
              />
              <p className="mt-2 text-[12px] text-[#8D8D9B]">
                En attente : {liveCortex?.proposalsPending ?? 0} · Appliquées : {liveCortex?.proposalsApplied ?? 0} ·
                Ignorées : {liveCortex?.proposalsIgnored ?? 0}
              </p>
            </AdminBentoCard>

            <AdminBentoCard
              className="col-span-12 md:col-span-3"
              title="Cellules Géo Mutualisées"
              subtitle="k >= 5 · floutage 250 m"
            >
              <AdminSplitNumber main={String(geoCachedCells)} suffix=" cel." size="md" />
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  disabled={cortexBusy}
                  onClick={() => void handleTriggerNightlySleep()}
                  className="adm-ink-pill inline-flex items-center gap-1.5 !px-3 !py-1.5 text-[11.5px] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${cortexBusy ? 'animate-spin' : ''}`} />
                  <span>Sommeil nocturne (0 LLM)</span>
                </button>
              </div>
              {sleepNotice && (
                <p className="mt-1.5 text-[11px] text-[#3E378B]">{sleepNotice}</p>
              )}
            </AdminBentoCard>

            <AdminBentoCard
              className="col-span-12"
              title="Escouade complète des 13 Agents-Cerveaux"
              subtitle="Verrou Privacy & Anti-Triche (Agent 11) actif sur publication, GPS, modération et signaux"
            >
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Version</th>
                    <th>Déclencheurs actifs</th>
                  </tr>
                </thead>
                <tbody>
                  {LKDV_13_AGENTS.map((agent) => (
                    <tr key={agent.id}>
                      <td className="font-medium">{agent.id}</td>
                      <td>
                        <span className="adm-badge-lavender-soft">{agent.version}</span>
                      </td>
                      <td className="text-[#595966]">{agent.triggers.join(' · ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </AdminBentoCard>
          </div>
        );
      })()}
    </div>
  );
}
