import { describe, expect, it, vi } from 'vitest';
import { buildCanvasFontString } from '../engine/font-utils';
import { measureTextMetrics, measureTextWidth } from '../engine/text-measurement';

function createMockMeasureContext(charWidthRatio = 0.55) {
  let currentFontSize = 16;
  const ctx = {
    _font: '16px sans-serif',
    set font(val: string) {
      this._font = val;
      const match = /(\d+(?:\.\d+)?)px/.exec(val);
      if (match) currentFontSize = Number(match[1]);
    },
    get font() {
      return this._font;
    },
    measureText: vi.fn((text: string) => ({
      width: text.length * currentFontSize * charWidthRatio,
      actualBoundingBoxAscent: currentFontSize * 0.78,
      actualBoundingBoxDescent: currentFontSize * 0.22,
    })),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe('text-measurement', () => {
  it('builds canvas font strings with bold and italic styles', () => {
    expect(
      buildCanvasFontString({
        fontFamily: 'Scriptify Caveat',
        fallbackFamily: 'cursive',
        fontSizePx: 20,
        bold: true,
        italic: true,
      }),
    ).toBe('italic 700 20px "Scriptify Caveat", cursive');
  });

  it('measures proportional widths across font sizes and letter spacing', () => {
    const ctx = createMockMeasureContext();
    const small = measureTextWidth(ctx, 'Hello!', '14px sans-serif', 0);
    const large = measureTextWidth(ctx, 'Hello!', '28px sans-serif', 0);
    expect(large).toBeGreaterThan(small);

    const spaced = measureTextWidth(ctx, 'Hello!', '14px sans-serif', 2);
    expect(spaced).toBeCloseTo(small + 5 * 2, 5);
  });

  it('returns ascent and descent metrics', () => {
    const ctx = createMockMeasureContext();
    const metrics = measureTextMetrics(ctx, 'Testing', '20px sans-serif', 20, 0);
    expect(metrics.width).toBeGreaterThan(0);
    expect(metrics.ascent).toBeGreaterThan(0);
    expect(metrics.descent).toBeGreaterThan(0);
  });
});
