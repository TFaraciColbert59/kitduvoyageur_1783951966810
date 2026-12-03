import { describe, it, expect } from 'vitest';
import { detectPerfTier, type PerfTierEnv } from '../perfTier';

describe('detectPerfTier', () => {
  it('returns "lite" on iOS WebKit without deviceMemory/connection when hardwareConcurrency <= 4', () => {
    const iosSeEnv: PerfTierEnv = {
      hardwareConcurrency: 4,
      prefersReducedTransparency: false,
    };
    expect(detectPerfTier(iosSeEnv)).toBe('lite');
    expect(detectPerfTier({ hardwareConcurrency: 2 })).toBe('lite');
  });

  it('returns "lite" on iOS WebKit when prefers-reduced-transparency is active', () => {
    const reducedTransparencyEnv: PerfTierEnv = {
      hardwareConcurrency: 6,
      prefersReducedTransparency: true,
    };
    expect(detectPerfTier(reducedTransparencyEnv)).toBe('lite');
  });

  it('returns "lite" when deviceMemory <= 4 or saveData is enabled', () => {
    expect(detectPerfTier({ deviceMemory: 4, hardwareConcurrency: 8 })).toBe('lite');
    expect(detectPerfTier({ deviceMemory: 8, hardwareConcurrency: 8, saveData: true })).toBe('lite');
  });

  it('respects explicit user preference override', () => {
    expect(detectPerfTier({ hardwareConcurrency: 8, deviceMemory: 8, userPreference: 'lite' })).toBe('lite');
    expect(detectPerfTier({ hardwareConcurrency: 4, userPreference: 'full' })).toBe('full');
  });

  it('returns "full" on desktop or iPhone Pro (hardwareConcurrency: 6, no reduced transparency, no saveData)', () => {
    const iphoneProEnv: PerfTierEnv = {
      hardwareConcurrency: 6,
      prefersReducedTransparency: false,
      saveData: false,
    };
    expect(detectPerfTier(iphoneProEnv)).toBe('full');

    const desktopEnv: PerfTierEnv = {
      deviceMemory: 8,
      hardwareConcurrency: 8,
      prefersReducedTransparency: false,
      saveData: false,
    };
    expect(detectPerfTier(desktopEnv)).toBe('full');
  });

  it('defaults to "full" when no low-tier signals are present', () => {
    expect(detectPerfTier({})).toBe('full');
  });
});
