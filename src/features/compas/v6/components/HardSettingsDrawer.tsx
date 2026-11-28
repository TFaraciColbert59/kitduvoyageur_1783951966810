'use client';

import { useEffect, useRef } from 'react';
import type { CompasActivity } from '../../engine/compasModel';
import type { CompasHardSettings } from '../types';

const ACTIVITY_OPTIONS: Array<{ value: CompasActivity; label: string }> = [
  { value: 'mixed', label: 'Découverte / Mixte' },
  { value: 'hiking', label: 'Randonnée' },
  { value: 'trekking', label: 'Trek itinérant' },
  { value: 'bivouac', label: 'Bivouac' },
  { value: 'citytrip', label: 'City-trip' },
  { value: 'roadtrip', label: 'Road-trip' },
  { value: 'vanlife', label: 'Vanlife' },
  { value: 'beach', label: 'Plage & Mer' },
  { value: 'cultural', label: 'Culturel' },
  { value: 'cycling', label: 'Vélo / Bikepacking' },
  { value: 'ski', label: 'Ski / Raquettes' },
  { value: 'mountaineering', label: 'Alpinisme' },
  { value: 'water', label: 'Sports d’eau' },
  { value: 'trail', label: 'Trail' },
];

export function countHardSettings(s: CompasHardSettings): number {
  let n = 0;
  if (s.origin?.trim()) n++;
  if (s.destination?.trim()) n++;
  if (s.startDate) n++;
  if (s.endDate) n++;
  if (s.durationDays) n++;
  if (s.partySize) n++;
  if (s.activity) n++;
  if (s.pace) n++;
  if (s.nights) n++;
  if (s.budgetEur) n++;
  if (s.level) n++;
  if (s.carFree) n++;
  return n;
}

/**
 * Drawer de réglages en dur (Bible Design : encoche grabber centrée sans croix × redondante).
 * Tout réglage saisi ici a priorité absolue sur la déduction automatique.
 */
export function HardSettingsDrawer({
  open,
  settings,
  onChange,
  onReset,
  onClose,
}: {
  open: boolean;
  settings: CompasHardSettings;
  onChange: (next: CompasHardSettings) => void;
  onReset: () => void;
  onClose: () => void;
}) {
  const dragStartY = useRef<number | null>(null);

  useEffect(() => {
    if (!open) return;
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

  if (!open) return null;

  const set = <K extends keyof CompasHardSettings>(key: K, val: CompasHardSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div
      className="cp6-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Réglages précis du voyage"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cp6-drawer-panel">
        <button
          type="button"
          className="cp6-grabber"
          aria-label="Fermer les réglages"
          onClick={onClose}
          onPointerDown={(e) => {
            dragStartY.current = e.clientY;
          }}
          onPointerMove={(e) => {
            if (dragStartY.current != null && e.clientY - dragStartY.current > 44) {
              dragStartY.current = null;
              onClose();
            }
          }}
          onPointerUp={() => {
            dragStartY.current = null;
          }}
        >
          <span />
        </button>

        <div className="cp6-drawer-body">
          <div>
            <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700, color: 'var(--cp6-brand)' }}>
              Réglages précis
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--cp6-ink2)' }}>
              Tout champ laissé vide sera déduit intelligemment depuis ton profil et ton message.
            </p>
          </div>

          <div className="cp6-field-grid">
            <div className="cp6-field">
              <label htmlFor="cp6-origin">Lieu de départ</label>
              <input
                id="cp6-origin"
                type="text"
                placeholder="Ex. Lyon, Paris…"
                value={settings.origin ?? ''}
                onChange={(e) => set('origin', e.target.value || null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-dest">Destination / Arrivée</label>
              <input
                id="cp6-dest"
                type="text"
                placeholder="Ex. Vercors, Lisbonne, Japon…"
                value={settings.destination ?? ''}
                onChange={(e) => set('destination', e.target.value || null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-start">Date de départ</label>
              <input
                id="cp6-start"
                type="date"
                value={settings.startDate ?? ''}
                onChange={(e) => set('startDate', e.target.value || null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-end">Date de retour</label>
              <input
                id="cp6-end"
                type="date"
                value={settings.endDate ?? ''}
                onChange={(e) => set('endDate', e.target.value || null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-days">Durée (jours)</label>
              <input
                id="cp6-days"
                type="number"
                min={1}
                max={21}
                placeholder="Auto"
                value={settings.durationDays ?? ''}
                onChange={(e) => set('durationDays', e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-party">Voyageurs</label>
              <input
                id="cp6-party"
                type="number"
                min={1}
                max={20}
                placeholder="Auto"
                value={settings.partySize ?? ''}
                onChange={(e) => set('partySize', e.target.value ? Number(e.target.value) : null)}
              />
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-activity">Activité</label>
              <select
                id="cp6-activity"
                value={settings.activity ?? ''}
                onChange={(e) => set('activity', (e.target.value || null) as CompasActivity | null)}
              >
                <option value="">Déduite automatiquement</option>
                {ACTIVITY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-nights">Hébergement</label>
              <select
                id="cp6-nights"
                value={settings.nights ?? ''}
                onChange={(e) =>
                  set('nights', (e.target.value || null) as CompasHardSettings['nights'])
                }
              >
                <option value="">Déduit automatiquement</option>
                <option value="hebergement">Hôtel / Gîte / Confort</option>
                <option value="refuge">Refuges</option>
                <option value="bivouac">Bivouac</option>
                <option value="mixte">Mixte</option>
              </select>
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-pace">Rythme</label>
              <select
                id="cp6-pace"
                value={settings.pace ?? ''}
                onChange={(e) =>
                  set('pace', (e.target.value || null) as CompasHardSettings['pace'])
                }
              >
                <option value="">Calibré sur ton profil</option>
                <option value="tranquille">Tranquille</option>
                <option value="normal">Équilibré</option>
                <option value="soutenu">Soutenu</option>
              </select>
            </div>
            <div className="cp6-field">
              <label htmlFor="cp6-budget">Budget max (€)</label>
              <input
                id="cp6-budget"
                type="number"
                min={0}
                step={50}
                placeholder="Auto"
                value={settings.budgetEur ?? ''}
                onChange={(e) => set('budgetEur', e.target.value ? Number(e.target.value) : null)}
              />
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 14,
              background: 'var(--cp6-grouped)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(settings.carFree)}
              onChange={(e) => set('carFree', e.target.checked)}
            />
            Sans voiture (train, bus, transports en commun uniquement)
          </label>
        </div>

        <div className="cp6-drawer-footer">
          <button type="button" className="cp6-btn-ghost" onClick={onReset}>
            Tout remettre en auto
          </button>
          <button type="button" className="cp6-btn-primary" onClick={onClose}>
            Valider les réglages
          </button>
        </div>
      </div>
    </div>
  );
}
