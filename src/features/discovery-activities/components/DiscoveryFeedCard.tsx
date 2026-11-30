'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowBigDown,
  ArrowBigUp,
  CheckCircle2,
  Clock,
  Edit3,
  Globe,
  MapPin,
  Sparkles,
  Wallet,
} from 'lucide-react';
import {
  activityTypeShortLabel,
  type DiscoveryActivity,
  type DiscoveryFeedSnapshot,
} from '../types';
import './discovery-activities.css';

const DiscoveryActivityDrawer = dynamic(
  () => import('./DiscoveryActivityDrawer').then((m) => m.DiscoveryActivityDrawer),
  { ssr: false }
);

export function DiscoveryFeedCard({
  snapshot,
  userId,
}: {
  snapshot: DiscoveryFeedSnapshot;
  userId?: string | null;
}) {
  const [live, setLive] = useState<DiscoveryActivity | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void fetch(`/api/discovery-activities/${encodeURIComponent(snapshot.activity_id)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { activity?: DiscoveryActivity } | null) => {
        if (alive && json?.activity) setLive(json.activity);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [snapshot.activity_id]);

  const score = live?.score ?? 1;
  const userVote = live?.userVote ?? 0;
  const name = live?.name ?? snapshot.name;
  const typeId = live?.activityType ?? snapshot.activity_type;
  const priceLabel = live?.priceLabel ?? snapshot.price_label;
  const openingHours = live?.openingHours ?? snapshot.opening_hours;
  const locationLabel = live?.locationLabel ?? snapshot.location_label;
  const websiteUrl = live?.websiteUrl ?? snapshot.website_url ?? null;
  const trustStatus = live?.trustStatus ?? snapshot.trust_status ?? 'nouveau';
  const lat = live?.lat ?? snapshot.lat;
  const lon = live?.lon ?? snapshot.lon;

  const handleVote = async (target: -1 | 1) => {
    if (busy || !userId) return;
    const nextVote: -1 | 0 | 1 = userVote === target ? 0 : target;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/discovery-activities/${encodeURIComponent(snapshot.activity_id)}/vote`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vote: nextVote }),
        }
      );
      const json = (await res.json().catch(() => null)) as {
        score?: number;
        trustStatus?: DiscoveryActivity['trustStatus'];
        userVote?: -1 | 0 | 1;
      } | null;
      if (res.ok && json) {
        setLive((prev) =>
          prev
            ? {
                ...prev,
                score: json.score ?? prev.score,
                trustStatus: json.trustStatus ?? prev.trustStatus,
                userVote: json.userVote ?? nextVote,
              }
            : prev
        );
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="lkdv-disc-feed-card" role="region" aria-label={`Fiche collaborative ${name}`}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <span className="lkdv-disc-badge">
                <Sparkles size={11} /> {activityTypeShortLabel(typeId)}
              </span>
              <span
                className="lkdv-disc-badge"
                data-tone={trustStatus === 'verifie_communaute' ? 'verified' : undefined}
              >
                <CheckCircle2 size={11} />
                {trustStatus === 'verifie_communaute' ? 'Vérifié Wiki' : 'Fiche Wiki'}
              </span>
            </div>
            <strong style={{ fontSize: 14.5, color: '#172b24', display: 'block', lineHeight: 1.25 }}>
              {name}
            </strong>
            <span style={{ fontSize: 12, color: '#496057', display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
              <MapPin size={12} /> {locationLabel || `${lat.toFixed(3)}, ${lon.toFixed(3)}`}
            </span>
          </div>

          <div className="lkdv-disc-vote-bar">
            <button
              type="button"
              className="lkdv-disc-vote-btn"
              data-active={userVote === 1 ? 'up' : undefined}
              aria-label="Voter pour cette activité"
              disabled={busy || !userId}
              onClick={() => void handleVote(1)}
            >
              <ArrowBigUp size={17} />
            </button>
            <span className="lkdv-disc-vote-score">{score > 0 ? `+${score}` : score}</span>
            <button
              type="button"
              className="lkdv-disc-vote-btn"
              data-active={userVote === -1 ? 'down' : undefined}
              aria-label="Voter contre cette activité"
              disabled={busy || !userId}
              onClick={() => void handleVote(-1)}
            >
              <ArrowBigDown size={17} />
            </button>
          </div>
        </div>

        <div className="lkdv-disc-chip-row">
          <span className="lkdv-disc-badge">
            <Wallet size={11} /> {priceLabel}
          </span>
          <span className="lkdv-disc-badge">
            <Clock size={11} /> {openingHours}
          </span>
          {websiteUrl ? (
            <a
              href={websiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="lkdv-disc-badge"
              style={{ textDecoration: 'none' }}
            >
              <Globe size={11} /> Site web
            </a>
          ) : null}
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="lkdv-disc-btn-primary"
            style={{ flex: 1, minHeight: 38, fontSize: 12.5 }}
            onClick={() => setDrawerOpen(true)}
          >
            <Edit3 size={13} /> Modifier / Voter les infos
          </button>
          <Link
            href={`/explorer?lat=${lat.toFixed(5)}&lng=${lon.toFixed(5)}&zoom=13&discoveryActivity=${snapshot.activity_id}`}
            className="lkdv-disc-btn-ghost"
            style={{ minHeight: 38, fontSize: 12.5 }}
          >
            <MapPin size={13} /> Carte
          </Link>
        </div>
      </div>

      <DiscoveryActivityDrawer
        open={drawerOpen}
        activityId={snapshot.activity_id}
        initialActivity={live}
        onClose={() => setDrawerOpen(false)}
        onUpdated={(updated) => setLive(updated)}
      />
    </>
  );
}
