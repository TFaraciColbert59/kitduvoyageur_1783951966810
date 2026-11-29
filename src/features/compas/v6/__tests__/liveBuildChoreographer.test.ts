import { describe, expect, it } from 'vitest';
import {
  computeLiveBuildDurationMs,
  lerpAngleDeg,
  resamplePolyline,
} from '../map/compasLiveBuildChoreographer';
import { easeRealisticGimbal } from '../map/compasCameraDirector';

describe('CompasLiveBuildChoreographer primitives', () => {
  it('resamplePolyline distributes points smoothly and strips invalid coords', () => {
    const raw: [number, number][] = [
      [6.3, 44.9],
      [Number.NaN, 45.0],
      [6.4, 44.95],
      [6.5, 45.0],
    ];
    const sampled = resamplePolyline(raw, 60);
    expect(sampled.length).toBe(60);
    expect(sampled[0]).toEqual([6.3, 44.9]);
    expect(sampled[sampled.length - 1][0]).toBeCloseTo(6.5, 4);
    expect(sampled[sampled.length - 1][1]).toBeCloseTo(45.0, 4);
  });

  it('computeLiveBuildDurationMs stays smooth and bounded between 2250ms and 2900ms', () => {
    expect(computeLiveBuildDurationMs(1)).toBeGreaterThanOrEqual(2250);
    expect(computeLiveBuildDurationMs(3)).toBeLessThanOrEqual(2500);
    expect(computeLiveBuildDurationMs(14)).toBeLessThanOrEqual(2900);
    expect(computeLiveBuildDurationMs(21)).toBe(2900);
  });

  it('lerpAngleDeg takes the shortest arc across the -180/180 boundary', () => {
    const mid = lerpAngleDeg(170, -170, 0.5);
    expect(Math.abs(mid)).toBeCloseTo(180, 3);
    expect(lerpAngleDeg(10, 30, 0.5)).toBeCloseTo(20, 3);
  });

  it('easeRealisticGimbal is monotonic and normalized on [0, 1]', () => {
    expect(easeRealisticGimbal(0)).toBe(0);
    expect(easeRealisticGimbal(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 20; i += 1) {
      const val = easeRealisticGimbal(i / 20);
      expect(val).toBeGreaterThanOrEqual(prev);
      prev = val;
    }
  });
});
