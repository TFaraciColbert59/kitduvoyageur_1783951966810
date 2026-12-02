'use client';

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Compass, MapPin, Navigation, Play } from 'lucide-react';
import { CARNET_SPRING } from '@/components/carnet/v2/CarnetDrawerMotion';

export interface ProximityLaunchPromptState {
  targetId: string;
  targetName: string;
  targetKind: string;
  targetSubtype?: string;
  targetCoords: [number, number]; // [lng, lat]
  distanceKm: number;
  onProceed: () => void;
}

function formatProximityDistance(km: number): string {
  if (km < 1) return `${Math.max(50, Math.round(km * 1000))} m`;
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}

export function ExplorerProximityLaunchModal({
  prompt,
  onPlanItinerary,
  onLaunchAnyway,
  onClose,
}: {
  prompt: ProximityLaunchPromptState;
  onPlanItinerary: () => void;
  onLaunchAnyway: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const distText = formatProximityDistance(prompt.distanceKm);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Départ éloigné de votre position"
      className="xp20-prox-scrim"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 26, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 18, scale: 0.96 }}
        transition={CARNET_SPRING}
        className="xp20-prox-card"
      >
        <button
          type="button"
          className="lkdv-mgrab xp20-prox-grab"
          aria-label="Fermer la proposition d'itinéraire"
          onClick={onClose}
        >
          <span aria-hidden="true" />
        </button>

        <div className="xp20-prox-head">
          <span className="xp20-prox-badge">
            <Compass size={12} aria-hidden="true" />
            <span>Départ à {distText}</span>
          </span>
          <h3 className="xp20-prox-title">Vous n’êtes pas sur place</h3>
          <p className="xp20-prox-body">
            <strong>{prompt.targetName}</strong> se trouve à <strong>{distText}</strong> de votre
            position actuelle. Souhaitez-vous d’abord lancer l’itinéraire pour vous rendre au départ ?
          </p>
        </div>

        <div className="xp20-prox-target-pill">
          <MapPin size={14} aria-hidden="true" />
          <span>{prompt.targetName}</span>
          <span className="xp20-prox-target-dist">{distText}</span>
        </div>

        <div className="xp20-prox-actions">
          <button
            type="button"
            className="xp20-prox-btn-primary xp20-tactile"
            onClick={onPlanItinerary}
          >
            <Navigation size={15} aria-hidden="true" />
            <span>Itinéraire vers le départ</span>
          </button>
          <button
            type="button"
            className="xp20-prox-btn-secondary xp20-tactile"
            onClick={onLaunchAnyway}
          >
            <Play size={14} fill="currentColor" aria-hidden="true" />
            <span>Lancer quand même</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
}
