import { describe, expect, it } from 'vitest';
import {
  computeLiveBuildDurationMs,
  lerpAngleDeg,
  resamplePolyline,
  smoothLinearEnds,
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

  it('computeLiveBuildDurationMs stays slow, cinematic, and bounded between 6200ms and 8800ms', () => {
    expect(computeLiveBuildDurationMs(1)).toBeGreaterThanOrEqual(6200);
    expect(computeLiveBuildDurationMs(3)).toBeLessThanOrEqual(6800);
    expect(computeLiveBuildDurationMs(14)).toBeLessThanOrEqual(8800);
    expect(computeLiveBuildDurationMs(21)).toBe(8800);
  });

  it('smoothLinearEnds is monotonic, normalized, and steady through the middle', () => {
    expect(smoothLinearEnds(0)).toBe(0);
    expect(smoothLinearEnds(0.5)).toBeCloseTo(0.5, 4);
    expect(smoothLinearEnds(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 20; i += 1) {
      const val = smoothLinearEnds(i / 20);
      expect(val).toBeGreaterThanOrEqual(prev);
      prev = val;
    }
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
