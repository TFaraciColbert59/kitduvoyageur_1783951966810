// @vitest-environment jsdom
import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { listActivityProfiles } from '@/features/explorer-v2/specs/resolveActivityProfile';
import { resolveActivityMapProfile } from '@/features/explorer-v2/redesign/activityMapSync';
import {
  COCKPIT_FIELD_LABELS,
  GpsCockpitGrid,
} from '@/features/explorer-v2/redesign/hud/GpsCockpitGrid';
import { getProfileSubtitleFr } from '@/features/explorer-v2/redesign/primitives/IosGlassControls';
import { ActivityVisualDial } from '@/features/explorer-v2/redesign/primitives/ActivityVisualDial';
import { resolvePolymorphicActivitySlots } from '../polymorphicSlots';

describe('88/88 Activités LKDV — Différenciation totale, zéro uniforme & zéro snake_case', () => {
  const allProfiles = listActivityProfiles();

  it('couvre exactement les 88 profils du catalogue avec zéro undefined, NaN ou cadran générique', () => {
    expect(allProfiles.length).toBe(88);

    const fingerprints = new Set<string>();
    const instrumentsUsed = new Set<string>();

    for (const profile of allProfiles) {
      const slug = profile.identity.slugId;
      const briefing = resolvePolymorphicActivitySlots(slug, {
        tempC: 12,
        windKmh: 18,
        windDirectionDeg: 215,
        humidityPct: 58,
        elevationM: 1250,
        cloudCoverPct: 24,
        precipLast24hMm: 1.5,
        precipLast72hMm: 8,
        waterTempC: 14,
        swellHeightM: 1.3,
        swellPeriodS: 11,
      });

      const serialized = JSON.stringify(briefing);
      expect(serialized, `${slug} ne doit contenir aucun undefined`).not.toContain('undefined');
      expect(serialized, `${slug} ne doit contenir aucun NaN`).not.toContain('NaN');
      expect(serialized, `${slug} ne doit pas afficher le bandeau générique`).not.toContain(
        '15 °C · Vent 12 km/h',
      );
      expect(briefing.instrumentKind, `${slug} doit avoir un instrumentKind`).toBeDefined();
      expect(briefing.instrumentKind, `${slug} ne doit pas utiliser generic_radial`).not.toBe(
        'generic_radial',
      );
      instrumentsUsed.add(briefing.instrumentKind!);

      expect(briefing.preflightTiles, `${slug} doit avoir 4 tuiles sur-mesure`).toHaveLength(4);
      expect(briefing.specialtyContext, `${slug} doit avoir un specialtyContext`).toBeDefined();
      expect(
        briefing.specialtyContext!.safetyChecklistFr.length,
        `${slug} doit avoir >= 3 checks sécurité`,
      ).toBeGreaterThanOrEqual(3);
      expect(briefing.specialtyContext!.wearRuleFr.length).toBeGreaterThan(8);
      expect(briefing.specialtyContext!.deviceAdviceFr.length).toBeGreaterThan(8);
      expect(briefing.specialtyContext!.emergencyNumber.label.length).toBeGreaterThanOrEqual(3);
      expect(briefing.specialtyContext!.emergencyNumber.tel.length).toBeGreaterThanOrEqual(3);
      expect(briefing.specialtyContext!.familyCockpitMetrics).toHaveLength(3);
      expect(briefing.liveEyePreview.specialMode).toBeDefined();

      // Carte 3D interactive synchronisée
      const mapProfile = resolveActivityMapProfile(slug);
      expect(mapProfile.quickFilterChips.length).toBeGreaterThanOrEqual(2);
      expect(mapProfile.mapLegendFr.length).toBeGreaterThan(10);

      // Sous-titre Launcher intuitif et sans snake_case
      const subtitle = getProfileSubtitleFr(profile);
      expect(subtitle.length).toBeGreaterThan(4);
      expect(subtitle).not.toMatch(/[a-z]+_[a-z]+/);

      const fp = [
        briefing.instrumentKind,
        briefing.spotConditionBadge.labelFr,
        briefing.preflightTiles!.map((t) => `${t.titleFr}:${t.subtitleFr}`).join('|'),
        briefing.summaryTrophyHintFr,
      ].join('::');
      fingerprints.add(fp);
    }

    expect(instrumentsUsed.size).toBeGreaterThanOrEqual(12);
    expect(fingerprints.size).toBe(88);
  });

  it('mappe 100 % des cockpitGridFields des 88 profils dans COCKPIT_FIELD_LABELS (zéro snake_case live)', () => {
    const missing: string[] = [];
    for (const profile of allProfiles) {
      for (const field of profile.ui.cockpitGridFields) {
        if (!COCKPIT_FIELD_LABELS[field]) {
          missing.push(`${profile.identity.slugId}:${field}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('rend sans erreur le cadran SVG métier et le cockpit HUD live sur les 12 familles', () => {
    const sampleSlugs = [
      'ski_touring',
      'running',
      'gravel_cycling',
      'hiking',
      'mountaineering',
      'scuba_diving',
      'kitesurf',
      'vanlife_camper',
      'astrophotography_stargazing',
      'indoor_cycling',
      'rehab_physio_mobility',
      'multisport_enchainement',
    ];

    for (const slug of sampleSlugs) {
      const profile = allProfiles.find((p) => p.identity.slugId === slug)!;
      expect(profile, `profil manquant ${slug}`).toBeDefined();
      const briefing = resolvePolymorphicActivitySlots(slug);

      const { unmount } = render(
        <div>
          <ActivityVisualDial
            briefing={briefing}
            shortLabelFr={profile.identity.shortLabelFr}
            tempC={14}
            windKmh={15}
            onOpenDetail={() => {}}
          />
          <GpsCockpitGrid
            profile={profile}
            telemetry={{
              distanceM: 4250,
              movingS: 1420,
              elevGainM: 210,
              altitudeM: 940,
              speedKmh: 10.8,
              gradePct: 4.5,
            }}
          />
        </div>,
      );

      expect(screen.getByTestId('xp20-visual-condition-dial')).toBeTruthy();
      expect(screen.getByTestId('xp20-cockpit-grid')).toBeTruthy();
      expect(screen.getByTestId('xp20-cockpit-specialty-strip')).toBeTruthy();

      // Vérifie qu'aucun identifiant snake_case brut n'est affiché dans le cockpit
      const gridText = screen.getByTestId('xp20-cockpit-grid').textContent ?? '';
      expect(gridText).not.toMatch(/\b[a-z]+_[a-z]+\b/);
      unmount();
    }
  });
});
