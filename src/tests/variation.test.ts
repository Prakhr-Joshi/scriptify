import { describe, expect, it } from 'vitest';
import {
  computeLineVariation,
  computeWordVariation,
  createSeededRng,
} from '../engine/variation';

describe('variation', () => {
  it('produces identical sequences for the same seed', () => {
    const rngA = createSeededRng(12345);
    const rngB = createSeededRng(12345);

    const lineA = computeLineVariation(rngA, true);
    const lineB = computeLineVariation(rngB, true);
    expect(lineA).toEqual(lineB);

    const wordA = computeWordVariation(rngA, true);
    const wordB = computeWordVariation(rngB, true);
    expect(wordA).toEqual(wordB);
  });

  it('produces different arrangements for different seeds', () => {
    const rngA = createSeededRng(100);
    const rngB = createSeededRng(999);

    const lineA = computeLineVariation(rngA, true);
    const lineB = computeLineVariation(rngB, true);
    expect(lineA).not.toEqual(lineB);
  });

  it('returns zero variation when disabled', () => {
    const rng = createSeededRng(42);
    expect(computeLineVariation(rng, false)).toEqual({
      rotationRad: 0,
      baselineShiftPx: 0,
      xShiftPx: 0,
    });
    expect(computeWordVariation(rng, false)).toEqual({
      yOffsetPx: 0,
      spacingJitterPx: 0,
    });
  });
});
