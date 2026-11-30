'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { LocateFixed, MapPin, Plus, Search, Sparkles } from 'lucide-react';
import { queryGearItems } from '@/lib/materiel/taxonomy';
import {
  DISCOVERY_ACTIVITY_TYPES,
  type DiscoveryActivity,
  type DiscoveryActivityTypeId,
} from '../types';
import './discovery-activities.css';

export interface DiscoveryActivityCreateDrawerProps {
  open: boolean;
  initialLat?: number | null;
  initialLon?: number | null;
  initialLocationLabel?: string;
  onClose: () => void;
  onCreated?: (activity: DiscoveryActivity) => void;
}

export function DiscoveryActivityCreateDrawer({
  open,
  initialLat = null,
  initialLon = null,
  initialLocationLabel = '',
  onClose,
  onCreated,
}: DiscoveryActivityCreateDrawerProps) {
  const [name, setName] = useState('');
  const [activityType, setActivityType] = useState<DiscoveryActivityTypeId>('insolite');
  const [locationLabel, setLocationLabel] = useState(initialLocationLabel);
  const [lat, setLat] = useState<number>(initialLat ?? 46.2);
  const [lon, setLon] = useState<number>(initialLon ?? 6.15);
  const [priceLabel, setPriceLabel] = useState('Gratuit');
  const [priceEur, setPriceEur] = useState('');
  const [openingHours, setOpeningHours] = useState('Accès libre 24h/24');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [durationMin, setDurationMin] = useState('90');
  const [accessNotes, setAccessNotes] = useState('');
  const [description, setDescription] = useState('');
  const [selectedGearIds, setSelectedGearIds] = useState<string[]>([]);
  const [publishToFeed, setPublishToFeed] = useState(true);
  const [geoQuery, setGeoQuery] = useState('');
  const [geoBusy, setGeoBusy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (typeof initialLat === 'number' && Number.isFinite(initialLat)) setLat(initialLat);
    if (typeof initialLon === 'number' && Number.isFinite(initialLon)) setLon(initialLon);
    if (initialLocationLabel) setLocationLabel(initialLocationLabel);
    setError(null);
  }, [open, initialLat, initialLon, initialLocationLabel]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('lkdv-dialog-open');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('lkdv-dialog-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  // Suggestions d'équipement canoniques LKDV adaptées au type d'activité
  const suggestedGear = useMemo(() => {
    const actMap: Partial<Record<DiscoveryActivityTypeId, Parameters<typeof queryGearItems>[0]['activities']>> = {
      escalade: ['escalade_via_ferrata'],
      via_ferrata: ['escalade_via_ferrata'],
      kayak_paddle: ['nautique_pagaie'],
      surf_glisse: ['surf'],
      velo_spot: ['velo_bikepacking'],
      bivouac_spot: ['bivouac_camping'],
      baignade: ['nautique_pagaie'],
      bien_etre_source: ['nautique_pagaie', 'rando_trek'],
    };
    const items = queryGearItems({
      activities: actMap[activityType] ?? ['rando_trek'],
      necessities: ['vital', 'essentiel'],
    });
    return items.slice(0, 8);
  }, [activityType]);

  const handleGeocode = async () => {
    const q = geoQuery.trim();
    if (q.length < 2 || geoBusy) return;
    setGeoBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const json = (await res.json().catch(() => null)) as {
        results?: Array<{ lat?: number; lon?: number; label?: string; display_name?: string }>;
        lat?: number;
        lon?: number;
        label?: string;
      } | null;
      const first = json?.results?.[0] ?? (typeof json?.lat === 'number' ? json : null);
      if (first && typeof first.lat === 'number' && typeof first.lon === 'number') {
        setLat(Number(first.lat.toFixed(5)));
        setLon(Number(first.lon.toFixed(5)));
        setLocationLabel(first.label ?? first.display_name ?? q);
      } else {
        setError('Lieu introuvable. Essayez une commune ou un massif voisin.');
      }
    } catch {
      setError('Recherche géographique indisponible.');
    } finally {
      setGeoBusy(false);
    }
  };

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(Number(pos.coords.latitude.toFixed(5)));
        setLon(Number(pos.coords.longitude.toFixed(5)));
        if (!locationLabel) setLocationLabel('Ma position GPS');
      },
      () => setError('Géolocalisation refusée sur cet appareil.')
    );
  };

  const toggleGear = (id: string) => {
    setSelectedGearIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 8)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || name.trim().length < 2) return;
    setSubmitting(true);
    setError(null);
    try {
      const parsedPrice = priceEur.trim() ? Number(priceEur.replace(',', '.')) : null;
      const parsedDur = durationMin.trim() ? Math.round(Number(durationMin)) : null;

      const res = await fetch('/api/discovery-activities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          activityType,
          description: description.trim(),
          lat,
          lon,
          locationLabel: locationLabel.trim(),
          priceLabel: priceLabel.trim() || 'Gratuit',
          priceEur: parsedPrice != null && Number.isFinite(parsedPrice) ? parsedPrice : null,
          openingHours: openingHours.trim() || 'Accès libre',
          websiteUrl: websiteUrl.trim() || null,
          accessNotes: accessNotes.trim(),
          durationMin: parsedDur != null && Number.isFinite(parsedDur) ? parsedDur : null,
          recommendedGearIds: selectedGearIds,
          publishToFeed,
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        activity?: DiscoveryActivity;
        error?: string;
      } | null;
      if (!res.ok || !json?.activity) {
        setError(json?.error ?? 'Connectez-vous pour publier une activité découverte.');
        return;
      }
      setName('');
      setDescription('');
      setAccessNotes('');
      setWebsiteUrl('');
      setSelectedGearIds([]);
      onCreated?.(json.activity);
      onClose();
    } catch {
      setError('Erreur réseau lors de la publication.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="lkdv-disc-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Ajouter une activité découverte"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lkdv-disc-sheet" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lkdv-disc-grabber-hit"
          aria-label="Fermer"
          onClick={onClose}
        >
          <span className="lkdv-disc-grabber" />
        </button>

        <div className="lkdv-disc-header">
          <div>
            <h2 className="lkdv-disc-title" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={16} color="#17402c" /> Ajouter une activité découverte
            </h2>
            <p className="lkdv-disc-sub">
              Fiche collaborative Wikipédia × Reddit · enrichit Explorer, le fil d’actu et le Compas IA
            </p>
          </div>
        </div>

        <form className="lkdv-disc-body" onSubmit={(e) => void handleSubmit(e)}>
          {error && (
            <div className="lkdv-disc-card" style={{ borderColor: 'rgba(180,83,9,0.35)', color: '#92400e', fontSize: 13 }}>
              {error}
            </div>
          )}

          <div>
            <label className="lkdv-disc-field-label" htmlFor="lkdv-da-name">
              Nom de l’activité ou du spot *
            </label>
            <input
              id="lkdv-da-name"
              type="text"
              className="lkdv-disc-input"
              placeholder="Ex. Source chaude sauvage, cascade cachée, ginguette locale…"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
            />
          </div>

          <div>
            <span className="lkdv-disc-field-label">Type d’activité *</span>
            <div className="lkdv-disc-chip-row">
              {DISCOVERY_ACTIVITY_TYPES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="lkdv-disc-chip"
                  data-selected={activityType === t.id}
                  onClick={() => setActivityType(t.id)}
                >
                  {t.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="lkdv-disc-card">
            <span className="lkdv-disc-field-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <MapPin size={13} /> Localisation (n’importe où sur la carte)
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type="text"
                className="lkdv-disc-input"
                placeholder="Rechercher un lieu / commune…"
                value={geoQuery}
                onChange={(e) => setGeoQuery(e.target.value)}
              />
              <button
                type="button"
                className="lkdv-disc-btn-ghost"
                disabled={geoBusy}
                onClick={() => void handleGeocode()}
                aria-label="Chercher ce lieu"
              >
                <Search size={14} />
              </button>
              <button
                type="button"
                className="lkdv-disc-btn-ghost"
                onClick={handleUseMyGps}
                aria-label="Utiliser ma position GPS"
              >
                <LocateFixed size={14} />
              </button>
            </div>
            <input
              type="text"
              className="lkdv-disc-input"
              placeholder="Nom du lieu affiché (ex. Chamonix, Haute-Savoie)"
              value={locationLabel}
              onChange={(e) => setLocationLabel(e.target.value)}
            />
            <div style={{ fontSize: 11.5, color: '#496057' }}>
              GPS : <strong>{lat.toFixed(4)}, {lon.toFixed(4)}</strong>
            </div>
          </div>

          <div className="lkdv-disc-info-grid">
            <div>
              <label className="lkdv-disc-field-label" htmlFor="lkdv-da-price">
                Tarif affiché
              </label>
              <input
                id="lkdv-da-price"
                type="text"
                className="lkdv-disc-input"
                placeholder="Gratuit, 15 € / pers…"
                value={priceLabel}
                onChange={(e) => setPriceLabel(e.target.value)}
              />
            </div>
            <div>
              <label className="lkdv-disc-field-label" htmlFor="lkdv-da-eur">
                Budget estimé (€)
              </label>
              <input
                id="lkdv-da-eur"
                type="number"
                min={0}
                step="0.5"
                className="lkdv-disc-input"
                placeholder="0"
                value={priceEur}
                onChange={(e) => setPriceEur(e.target.value)}
              />
            </div>
          </div>

          <div className="lkdv-disc-info-grid">
            <div>
              <label className="lkdv-disc-field-label" htmlFor="lkdv-da-hours">
                Horaires & saisons
              </label>
              <input
                id="lkdv-da-hours"
                type="text"
                className="lkdv-disc-input"
                placeholder="Avr–Oct · 09h–19h"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
              />
            </div>
            <div>
              <label className="lkdv-disc-field-label" htmlFor="lkdv-da-dur">
                Durée sur place (min)
              </label>
              <input
                id="lkdv-da-dur"
                type="number"
                min={5}
                max={1440}
                className="lkdv-disc-input"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="lkdv-disc-field-label" htmlFor="lkdv-da-url">
              Site internet / réservation (optionnel)
            </label>
            <input
              id="lkdv-da-url"
              type="text"
              className="lkdv-disc-input"
              placeholder="https://…"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
            />
          </div>

          <div>
            <label className="lkdv-disc-field-label" htmlFor="lkdv-da-desc">
              Description & astuces terrain
            </label>
            <textarea
              id="lkdv-da-desc"
              className="lkdv-disc-textarea"
              rows={3}
              placeholder="Pourquoi cet endroit vaut le détour, meilleur moment de la journée, niveau…"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <label className="lkdv-disc-field-label" htmlFor="lkdv-da-access">
              Accès & parking (optionnel)
            </label>
            <input
              id="lkdv-da-access"
              type="text"
              className="lkdv-disc-input"
              placeholder="Ex. 20 min de marche depuis le col, parking gratuit"
              value={accessNotes}
              onChange={(e) => setAccessNotes(e.target.value)}
            />
          </div>

          {suggestedGear.length > 0 && (
            <div>
              <span className="lkdv-disc-field-label">Matériel conseillé (Taxonomie LKDV)</span>
              <div className="lkdv-disc-chip-row">
                {suggestedGear.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className="lkdv-disc-chip"
                    data-selected={selectedGearIds.includes(g.id)}
                    onClick={() => toggleGear(g.id)}
                  >
                    {g.label.split('(')[0].trim()}
                  </button>
                ))}
              </div>
            </div>
          )}

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 13,
              fontWeight: 600,
              color: '#172b24',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={publishToFeed}
              onChange={(e) => setPublishToFeed(e.target.checked)}
            />
            Publier aussi cette découverte dans le fil d’actu Communauté
          </label>

          <button
            type="submit"
            className="lkdv-disc-btn-primary"
            disabled={submitting || name.trim().length < 2}
          >
            <Plus size={15} />
            {submitting ? 'Publication…' : 'Publier l’activité découverte'}
          </button>
        </form>
      </div>
    </div>,
    document.body
  );
}
