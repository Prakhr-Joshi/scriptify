export type SeededRng = () => number;

/**
 * Deterministic Mulberry32 PRNG.
 * Identical seed values always produce identical sequences.
 */
export function createSeededRng(seed: number): SeededRng {
  let state = (Math.floor(seed) >>> 0) || 1;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function signedRange(rng: SeededRng, maxAbs: number): number {
  return (rng() * 2 - 1) * maxAbs;
}

export interface LineVariation {
  rotationRad: number;
  baselineShiftPx: number;
  xShiftPx: number;
}

export interface WordVariation {
  yOffsetPx: number;
  spacingJitterPx: number;
}

export function computeLineVariation(rng: SeededRng, enabled: boolean): LineVariation {
  if (!enabled) {
    return { rotationRad: 0, baselineShiftPx: 0, xShiftPx: 0 };
  }

  return {
    rotationRad: signedRange(rng, 0.0035),
    baselineShiftPx: signedRange(rng, 0.75),
    xShiftPx: signedRange(rng, 1.2),
  };
}

export function computeWordVariation(rng: SeededRng, enabled: boolean): WordVariation {
  if (!enabled) {
    return { yOffsetPx: 0, spacingJitterPx: 0 };
  }

  return {
    yOffsetPx: signedRange(rng, 0.65),
    spacingJitterPx: signedRange(rng, 0.55),
  };
}
