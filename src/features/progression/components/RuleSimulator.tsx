'use client';

import { useState } from 'react';
import type { RuleSimulationReport } from '@/features/progression/server/rulePublication';

interface SampleRow {
  action: string;
  count: string;
}

const DEFAULT_ROW: SampleRow = { action: 'hike_session_processed', count: '1' };

/**
 * T42 — Simulateur de barème (admin) : prévisualisation SANS écriture.
 * Harmonisé sur le Design System Admin Ron Design (Urbanist · #D0CCFF · #F39E9E · #242424).
 */
export default function RuleSimulator() {
  const [samples, setSamples] = useState<SampleRow[]>([DEFAULT_ROW]);
  const [report, setReport] = useState<RuleSimulationReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const updateRow = (index: number, patch: Partial<SampleRow>) => {
    setSamples((current) => current.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const addRow = () => setSamples((current) => [...current, { ...DEFAULT_ROW, count: '0' }]);

  const removeRow = (index: number) => {
    setSamples((current) => (current.length <= 1 ? current : current.filter((_, i) => i !== index)));
  };

  const run = async () => {
    setLoading(true);
    setError(null);
    try {
      const payload = samples.map((row) => ({
        action: row.action.trim(),
        count: Number(row.count),
      }));
      const response = await fetch('/api/admin/progression/simulate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ samples: payload }),
      });
      const body = (await response.json().catch(() => null)) as
        | { success?: boolean; report?: RuleSimulationReport; error?: string }
        | null;
      if (!response.ok || !body?.success || !body.report) {
        setReport(null);
        setError(body?.error ?? 'Simulation impossible');
        return;
      }
      setReport(body.report);
    } catch {
      setReport(null);
      setError('Simulation impossible');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#F8F8FC] p-5">
        <h3 className="text-[14px] font-medium text-[#242424]">Faits échantillonnés</h3>
        <p className="mt-1 text-[12px] text-[#8D8D9B]">
          Simulation pure : aucune écriture de solde ni de règle. Seules les actions
          publiées produisent des XP projetés ; toute autre est refusée avec son motif.
        </p>

        <div className="mt-4 space-y-3">
          {samples.map((row, index) => (
            <div key={index} className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <label
                  htmlFor={`sim-action-${index}`}
                  className="mb-1 block text-[11.5px] font-medium text-[#595966]"
                >
                  Action
                </label>
                <input
                  id={`sim-action-${index}`}
                  type="text"
                  value={row.action}
                  onChange={(event) => updateRow(index, { action: event.target.value })}
                  placeholder="hike_session_processed"
                  className="adm-input"
                />
              </div>
              <div className="w-full sm:w-40">
                <label
                  htmlFor={`sim-count-${index}`}
                  className="mb-1 block text-[11.5px] font-medium text-[#595966]"
                >
                  Nombre de faits
                </label>
                <input
                  id={`sim-count-${index}`}
                  type="number"
                  min={0}
                  value={row.count}
                  onChange={(event) => updateRow(index, { count: event.target.value })}
                  className="adm-input"
                />
              </div>
              <button
                type="button"
                onClick={() => removeRow(index)}
                disabled={samples.length <= 1}
                className="adm-ghost-pill !bg-white disabled:opacity-35"
                aria-label={`Retirer la ligne ${index + 1}`}
              >
                Retirer
              </button>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={addRow}
            className="adm-primary-pill"
          >
            + Ajouter une action
          </button>
          <button
            type="button"
            onClick={run}
            disabled={loading}
            className="adm-ink-pill disabled:opacity-50"
          >
            {loading ? 'Simulation…' : 'Simuler'}
          </button>
        </div>

        {error ? (
          <p role="alert" className="mt-3 text-[12.5px] font-medium text-[#7A2929]">
            {error}
          </p>
        ) : null}
      </div>

      {report ? (
        <div className="rounded-2xl bg-white p-5 shadow-[0_4px_16px_rgba(36,36,36,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14.5px] font-medium text-[#242424]">
              Rapport projeté — registre {report.version}
            </h3>
            <span className="adm-badge-lavender-soft">
              {report.totalProjectedXp} XP projetés · {report.refused} refus
            </span>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Faits</th>
                  <th>XP projetés</th>
                  <th>Refus</th>
                  <th>Motif</th>
                </tr>
              </thead>
              <tbody>
                {report.lines.map((line, index) => (
                  <tr key={index}>
                    <td className="font-medium">{line.action}</td>
                    <td>{line.count}</td>
                    <td className="font-medium text-[#3E378B]">{line.projectedXp}</td>
                    <td>{line.refusals}</td>
                    <td className="text-[#8D8D9B]">{line.reason ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[11.5px] text-[#8D8D9B]">
            Prévisualisation uniquement : la publication d&apos;une version du barème reste une opération journalisée distincte.
          </p>
        </div>
      ) : null}
    </div>
  );
}
