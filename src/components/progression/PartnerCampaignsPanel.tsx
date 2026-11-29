'use client';

import React, { useCallback, useEffect, useState } from 'react';
import type { CampaignParticipationMetrics } from '@/features/rankings/types';

interface CampaignItem {
  campaignId: string;
  sponsorId: string;
  sponsorName: string;
  title: string;
  startsAt: string;
  endsAt: string;
  allowedSports: string[];
  minDistanceMeters?: number;
  minElevationGainMeters?: number;
  requiresPublicVisibility: boolean;
  metrics: CampaignParticipationMetrics;
}

export default function PartnerCampaignsPanel() {
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [sponsorName, setSponsorName] = useState('');
  const [sport, setSport] = useState<'all' | 'hiking' | 'trail_running' | 'running' | 'cycling'>('all');
  const [minDistanceMeters, setMinDistanceMeters] = useState('5000');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/progression/campaigns', { cache: 'no-store' });
      const json = (await res.json().catch(() => null)) as {
        campaigns?: CampaignItem[];
        error?: string;
      } | null;
      if (!res.ok) {
        setError(json?.error || 'Impossible de charger les campagnes.');
        return;
      }
      setCampaigns(Array.isArray(json?.campaigns) ? json.campaigns : []);
    } catch {
      setError('Erreur réseau.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !sponsorName.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const now = new Date();
      const ends = new Date(now.getTime() + 30 * 86_400_000);
      const res = await fetch('/api/admin/progression/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          sponsorId: sponsorName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          sponsorName: sponsorName.trim(),
          startsAt: now.toISOString(),
          endsAt: ends.toISOString(),
          allowedSports: [sport],
          minDistanceMeters: Number(minDistanceMeters) > 0 ? Number(minDistanceMeters) : null,
          requiresPublicVisibility: true,
        }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) {
        setError(json?.error || 'Création impossible.');
        return;
      }
      setTitle('');
      setSponsorName('');
      await load();
    } catch {
      setError('Erreur réseau.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label="Campagnes partenaires B2B"
      className="space-y-4 rounded-2xl bg-[#F8F8FC] p-5"
    >
      <p className="text-[12.5px] text-[#595966]">
        Métriques agrégées uniquement : activités publiques validées, opt-outs et comptes bloqués exclus. Aucun export nominatif.
      </p>

      <form onSubmit={handleCreate} className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Titre de la campagne"
          className="adm-input"
        />
        <input
          type="text"
          required
          value={sponsorName}
          onChange={(e) => setSponsorName(e.target.value)}
          placeholder="Nom du partenaire"
          className="adm-input"
        />
        <select
          value={sport}
          onChange={(e) => setSport(e.target.value as typeof sport)}
          className="adm-select"
        >
          <option value="all">Tous sports</option>
          <option value="hiking">Randonnée</option>
          <option value="trail_running">Trail</option>
          <option value="running">Course à pied</option>
          <option value="cycling">Vélo</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            value={minDistanceMeters}
            onChange={(e) => setMinDistanceMeters(e.target.value)}
            placeholder="Distance min (m)"
            className="adm-input"
          />
          <button
            type="submit"
            disabled={saving}
            className="adm-ink-pill shrink-0 disabled:opacity-50"
          >
            {saving ? 'Création…' : 'Créer'}
          </button>
        </div>
      </form>

      {error && (
        <p role="alert" className="text-[12.5px] font-medium text-[#7A2929]">
          {error}
        </p>
      )}

      {loading ? (
        <p className="text-[12.5px] text-[#8D8D9B]">Chargement des campagnes…</p>
      ) : campaigns.length === 0 ? (
        <p className="text-[12.5px] text-[#8D8D9B]">Aucune campagne partenaire enregistrée.</p>
      ) : (
        <ul className="space-y-2.5">
          {campaigns.map((camp) => (
            <li
              key={camp.campaignId}
              className="rounded-2xl bg-white p-4 shadow-[0_2px_8px_rgba(36,36,36,0.03)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-medium text-[#242424]">{camp.title}</p>
                  <p className="text-[11.5px] text-[#8D8D9B]">Partenaire : {camp.sponsorName}</p>
                </div>
                <span className="adm-badge-lavender-soft">
                  {camp.metrics.uniqueParticipants} participant(s) uniques
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] text-[#595966] sm:grid-cols-4">
                <span>Validées : <strong>{camp.metrics.validatedActivities}</strong></span>
                <span>Rejetées : <strong>{camp.metrics.rejectedActivities}</strong></span>
                <span>Distance : <strong>{Math.round(camp.metrics.totalDistanceMeters / 1000)} km</strong></span>
                <span>D+ : <strong>{Math.round(camp.metrics.totalElevationGainMeters)} m</strong></span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
