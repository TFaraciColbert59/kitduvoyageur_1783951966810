'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  BedDouble,
  Bike,
  Building2,
  Car,
  Coffee,
  Compass,
  Flame,
  Footprints,
  Gauge,
  Home,
  Landmark,
  Layers,
  Minus,
  Mountain,
  Plus,
  RotateCcw,
  Snowflake,
  Sparkles,
  Sun,
  Tent,
  TrainFront,
  Truck,
  Waves,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CompasActivity } from '../../engine/compasModel';
import type { CompasHardSettings } from '../types';

const ACTIVITY_OPTIONS: Array<{ value: CompasActivity; label: string; Icon: LucideIcon }> = [
  { value: 'mixed', label: 'Mixte', Icon: Sparkles },
  { value: 'hiking', label: 'Rando', Icon: Footprints },
  { value: 'trekking', label: 'Trek', Icon: Compass },
  { value: 'bivouac', label: 'Bivouac', Icon: Tent },
  { value: 'citytrip', label: 'Ville', Icon: Building2 },
  { value: 'roadtrip', label: 'Route', Icon: Car },
  { value: 'vanlife', label: 'Vanlife', Icon: Truck },
  { value: 'beach', label: 'Plage', Icon: Sun },
  { value: 'cultural', label: 'Culture', Icon: Landmark },
  { value: 'cycling', label: 'Vélo', Icon: Bike },
  { value: 'ski', label: 'Ski', Icon: Snowflake },
  { value: 'mountaineering', label: 'Alpin', Icon: Mountain },
  { value: 'water', label: 'Eau', Icon: Waves },
  { value: 'trail', label: 'Trail', Icon: Flame },
];

const NIGHTS_OPTIONS: Array<{
  value: NonNullable<CompasHardSettings['nights']>;
  label: string;
  Icon: LucideIcon;
}> = [
  { value: 'bivouac', label: 'Bivouac', Icon: Tent },
  { value: 'refuge', label: 'Refuge', Icon: Home },
  { value: 'hebergement', label: 'Confort', Icon: BedDouble },
  { value: 'mixte', label: 'Mixte', Icon: Layers },
];

const DURATION_PRESETS = [4, 7, 14, 30, 90, 365] as const;

const PACE_OPTIONS: Array<{
  value: NonNullable<CompasHardSettings['pace']>;
  label: string;
  Icon: LucideIcon;
}> = [
  { value: 'tranquille', label: 'Tranquille', Icon: Coffee },
  { value: 'normal', label: 'Équilibré', Icon: Gauge },
  { value: 'soutenu', label: 'Soutenu', Icon: Zap },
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
  if (s.maxPackKg) n++;
  if (s.level) n++;
  if (s.carFree) n++;
  return n;
}

function NumberStepper({
  label,
  value,
  unit,
  min,
  max,
  step = 1,
  initialValue,
  onChange,
}: {
  label: string;
  value: number | null | undefined;
  unit: string;
  min: number;
  max: number;
  step?: number;
  initialValue: number;
  onChange: (next: number | null) => void;
}) {
  const decrement = () => {
    if (value == null) return;
    const next = value - step;
    onChange(next < min ? null : next);
  };

  const increment = () => {
    if (value == null) {
      onChange(initialValue);
      return;
    }
    onChange(Math.min(max, value + step));
  };

  return (
    <div className="cp6-stepper">
      <span className="cp6-stepper-label">{label}</span>
      <div className="cp6-stepper-ctrl">
        <button
          type="button"
          className="cp6-stepper-btn"
          aria-label={`Diminuer ${label}`}
          disabled={value == null}
          onClick={decrement}
        >
          <Minus size={14} />
        </button>
        <span className="cp6-stepper-val" data-auto={value == null ? 'true' : undefined}>
          {value == null ? 'Auto' : `${value} ${unit}`}
        </span>
        <button
          type="button"
          className="cp6-stepper-btn"
          aria-label={`Augmenter ${label}`}
          disabled={value != null && value >= max}
          onClick={increment}
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

/**
 * Drawer de réglages en dur (Bible Design : portail z-9999, sélecteurs 100 % visuels, grabber centré sans ×).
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

  if (!open || typeof document === 'undefined') return null;

  const set = <K extends keyof CompasHardSettings>(key: K, val: CompasHardSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return createPortal(
    <div className="cp6-root cp6-checkout-portal">
      <div
        className="cp6-drawer-backdrop"
        role="dialog"
        aria-modal="true"
        aria-label="Réglages du voyage"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="cp6-drawer-panel lkdv-club-carnet-drawer lkdv-carnet-drawer">
          <button
            type="button"
            className="lkdv-mgrab"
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
            <span aria-hidden="true" />
          </button>

          <div className="cp6-drawer-body">
            <div className="cp6-drawer-head">
              <h2 className="cp6-drawer-title">Réglages</h2>
              <button
                type="button"
                className="cp6-btn-ghost lkdv-carnet-btn-soft"
                style={{ minHeight: 34, padding: '0 12px', fontSize: 12 }}
                onClick={onReset}
              >
                <RotateCcw size={13} />
                Réinitialiser
              </button>
            </div>

            <div className="cp6-field-grid">
              <div className="cp6-field">
                <label htmlFor="cp6-origin">Départ</label>
                <input
                  id="cp6-origin"
                  type="text"
                  placeholder="Lyon, Paris…"
                  value={settings.origin ?? ''}
                  onChange={(e) => set('origin', e.target.value || null)}
                />
              </div>
              <div className="cp6-field">
                <label htmlFor="cp6-dest">Destination</label>
                <input
                  id="cp6-dest"
                  type="text"
                  placeholder="Vercors, Lisbonne…"
                  value={settings.destination ?? ''}
                  onChange={(e) => set('destination', e.target.value || null)}
                />
              </div>
              <div className="cp6-field">
                <label htmlFor="cp6-start">Aller</label>
                <input
                  id="cp6-start"
                  type="date"
                  value={settings.startDate ?? ''}
                  onChange={(e) => set('startDate', e.target.value || null)}
                />
              </div>
              <div className="cp6-field">
                <label htmlFor="cp6-end">Retour</label>
                <input
                  id="cp6-end"
                  type="date"
                  value={settings.endDate ?? ''}
                  onChange={(e) => set('endDate', e.target.value || null)}
                />
              </div>
            </div>

            <div className="cp6-stepper-grid">
              <NumberStepper
                label="Voyageurs"
                value={settings.partySize}
                unit="pers."
                min={1}
                max={20}
                step={1}
                initialValue={2}
                onChange={(v) => set('partySize', v)}
              />
              <NumberStepper
                label="Durée"
                value={settings.durationDays}
                unit="j"
                min={1}
                max={365}
                step={1}
                initialValue={4}
                onChange={(v) => set('durationDays', v)}
              />
              <NumberStepper
                label="Budget max"
                value={settings.budgetEur}
                unit="€"
                min={50}
                max={10000}
                step={50}
                initialValue={300}
                onChange={(v) => set('budgetEur', v)}
              />
              <NumberStepper
                label="Sac max"
                value={settings.maxPackKg}
                unit="kg"
                min={2}
                max={25}
                step={1}
                initialValue={10}
                onChange={(v) => set('maxPackKg', v)}
              />
            </div>

            <div className="cp6-field">
              <span className="cp6-section-label">Durée rapide (1 j → 1 an)</span>
              <div
                className="cp6-seg-group"
                role="group"
                aria-label="Durée rapide"
                style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr))' }}
              >
                {DURATION_PRESETS.map((days) => {
                  const selected = settings.durationDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      className="cp6-seg-pill"
                      aria-pressed={selected}
                      onClick={() => set('durationDays', selected ? null : days)}
                    >
                      <span>{days}j</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cp6-field">
              <span className="cp6-section-label">Activité</span>
              <div className="cp6-activity-grid" role="group" aria-label="Activité">
                {ACTIVITY_OPTIONS.map(({ value, label, Icon }) => {
                  const selected = settings.activity === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      className="cp6-activity-chip"
                      aria-pressed={selected}
                      onClick={() => set('activity', selected ? null : value)}
                    >
                      <Icon size={15} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cp6-field">
              <span className="cp6-section-label">Nuits</span>
              <div className="cp6-seg-group" role="group" aria-label="Hébergement">
                {NIGHTS_OPTIONS.map(({ value, label, Icon }) => {
                  const selected = settings.nights === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      className="cp6-seg-pill"
                      aria-pressed={selected}
                      onClick={() => set('nights', selected ? null : value)}
                    >
                      <Icon size={14} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="cp6-field">
              <span className="cp6-section-label">Rythme</span>
              <div className="cp6-seg-group cp6-seg-3" role="group" aria-label="Rythme">
                {PACE_OPTIONS.map(({ value, label, Icon }) => {
                  const selected = settings.pace === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      className="cp6-seg-pill"
                      aria-pressed={selected}
                      onClick={() => set('pace', selected ? null : value)}
                    >
                      <Icon size={14} />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="cp6-carfree-row">
              <span className="cp6-carfree-label">
                <TrainFront size={16} />
                Sans voiture (train & bus)
              </span>
              <input
                type="checkbox"
                checked={Boolean(settings.carFree)}
                onChange={(e) => set('carFree', e.target.checked)}
              />
            </label>
          </div>

          <div className="cp6-drawer-footer cp6-drawer-footer-sticky">
            <button
              type="button"
              className="cp6-btn-primary lkdv-carnet-btn-primary"
              style={{ width: '100%' }}
              onClick={onClose}
            >
              Appliquer
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
