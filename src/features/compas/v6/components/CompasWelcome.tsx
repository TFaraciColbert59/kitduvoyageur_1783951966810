'use client';

import { useState } from 'react';
import { ArrowUp, Compass, SlidersHorizontal, Sparkles, FolderOpen } from 'lucide-react';
import type { CompasHardSettings, PersonalizedRecommendation } from '../types';
import { countHardSettings } from './HardSettingsDrawer';

const REC_TONE_COVER: Record<PersonalizedRecommendation['tone'], string> = {
  mountain: '/assets/images/club-alpin.jpg',
  nature: '/assets/images/adventure-bivouac.jpg',
  coast: '/assets/images/adventure-kayak.jpg',
  city: '/assets/images/hero-editorial.jpg',
};

export function CompasWelcome({
  displayName,
  profileLabel,
  recommendations,
  hardSettings,
  hasSavedPlan,
  onOpenSettings,
  onSubmitPrompt,
  onResumeSaved,
}: {
  displayName: string | null;
  profileLabel: string;
  recommendations: PersonalizedRecommendation[];
  hardSettings: CompasHardSettings;
  hasSavedPlan: boolean;
  onOpenSettings: () => void;
  onSubmitPrompt: (prompt: string) => void;
  onResumeSaved?: () => void;
}) {
  const [text, setText] = useState('');
  const settingsCount = countHardSettings(hardSettings);
  const canSend = text.trim().length >= 2 || Boolean(hardSettings.destination?.trim());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSend) return;
    const prompt =
      text.trim() ||
      `Prépare un voyage vers ${hardSettings.destination} ${hardSettings.durationDays ? `de ${hardSettings.durationDays} jours` : ''}`.trim();
    onSubmitPrompt(prompt);
  };

  return (
    <main className="cp6-welcome">
      <div className="cp6-welcome-head">
        <span className="cp6-brand-pill cp6-glass-capsule">
          <Compass size={16} />
          Compas · {profileLabel}
        </span>
        {hasSavedPlan && onResumeSaved && (
          <button type="button" className="cp6-btn-ghost" onClick={onResumeSaved}>
            <FolderOpen size={15} />
            Reprendre mon voyage
          </button>
        )}
      </div>

      <section className="cp6-hero">
        <h1>
          {displayName ? `Où pars-tu, ${displayName} ?` : 'Où veux-tu partir ?'}
        </h1>
        <p>
          Dis simplement ce que tu veux : Compas déduit tout ce qui manque avec ton profil, ton
          matériel, tes abonnés et prépare ton voyage complet sans rien oublier.
        </p>
      </section>

      {/* Recommandations personnalisées au-dessus de l'invite */}
      <section aria-label="Recommandations personnalisées pour toi">
        <div className="cp6-recs-grid">
          {recommendations.map((rec) => (
            <button
              key={rec.id}
              type="button"
              className="cp6-rec-card cp6-glass-card"
              onClick={() => onSubmitPrompt(rec.prompt)}
            >
              <div className="cp6-rec-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={REC_TONE_COVER[rec.tone]} alt="" loading="lazy" />
                <span className="cp6-rec-cover-fade" aria-hidden="true" />
                <span className="cp6-rec-tag cp6-rec-tag-float">
                  <Sparkles size={11} />
                  {rec.reasonTag}
                </span>
                <span className="cp6-rec-budget-pill">~{rec.estimatedBudgetEur} €</span>
              </div>
              <div className="cp6-rec-body">
                <h2 className="cp6-rec-title">{rec.title}</h2>
                <p className="cp6-rec-sub">{rec.subtitle}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Invite de message façon ChatGPT + bouton drawer Réglages */}
      <form className="cp6-composer" onSubmit={handleSubmit}>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              if (canSend) handleSubmit(e);
            }
          }}
          placeholder="Ex. « 4 jours de rando dans le Vercors avec bivouac », « week-end au soleil sans voiture », « road-trip en famille en Bretagne »…"
          aria-label="Décris le voyage que tu veux préparer"
        />

        <div className="cp6-composer-bar">
          <div className="cp6-composer-left">
            <button
              type="button"
              className="cp6-btn-ghost"
              onClick={onOpenSettings}
              aria-label="Ouvrir les réglages précis du voyage"
            >
              <SlidersHorizontal size={16} />
              Réglages
              {settingsCount > 0 && <span className="cp6-badge-count">{settingsCount}</span>}
            </button>
            {hardSettings.destination && (
              <span className="cp6-chip">{hardSettings.destination}</span>
            )}
            {hardSettings.startDate && <span className="cp6-chip">{hardSettings.startDate}</span>}
            {hardSettings.partySize && (
              <span className="cp6-chip">{hardSettings.partySize} pers.</span>
            )}
          </div>

          <button type="submit" className="cp6-btn-primary" disabled={!canSend}>
            Préparer tout
            <ArrowUp size={16} />
          </button>
        </div>
      </form>
    </main>
  );
}
