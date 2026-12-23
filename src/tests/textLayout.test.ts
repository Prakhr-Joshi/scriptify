import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearLayoutCache,
  getLogicalPageDimensions,
  layoutDocumentForSinglePage,
} from '../engine/text-layout';
import { getFontById } from '../fonts/font-registry';
import { DEFAULT_DOCUMENT_SETTINGS } from '../store/defaultSettings';
import type { ScriptifyDocument } from '../types/document';

function createMockLayoutContext() {
  let fontSize = 18;
  const ctx = {
    _font: '',
    set font(val: string) {
      this._font = val;
      const match = /(\d+(?:\.\d+)?)px/.exec(val);
      if (match) fontSize = Number(match[1]);
    },
    get font() {
      return this._font;
    },
    measureText: vi.fn((text: string) => ({
      width: text.length * fontSize * 0.55,
    })),
  };
  return ctx as unknown as CanvasRenderingContext2D;
}

describe('text-layout', () => {
  beforeEach(() => {
    clearLayoutCache();
  });

  it('computes accurate physical A4 and US Letter dimensions in portrait and landscape', () => {
    const a4Portrait = getLogicalPageDimensions({
      ...DEFAULT_DOCUMENT_SETTINGS,
      pageSize: 'A4',
      orientation: 'portrait',
    });
    const a4Landscape = getLogicalPageDimensions({
      ...DEFAULT_DOCUMENT_SETTINGS,
      pageSize: 'A4',
      orientation: 'landscape',
    });
    expect(a4Portrait.widthMm).toBe(210);
    expect(a4Portrait.heightMm).toBe(297);
    expect(a4Landscape.widthMm).toBe(297);
    expect(a4Landscape.heightMm).toBe(210);
    expect(a4Landscape.widthPx).toBe(a4Portrait.heightPx);

    const letter = getLogicalPageDimensions({
      ...DEFAULT_DOCUMENT_SETTINGS,
      pageSize: 'US_LETTER',
      orientation: 'portrait',
    });
    expect(letter.widthMm).toBe(215.9);
    expect(letter.heightMm).toBe(279.4);
  });

  it('wraps words, preserves headings, lists, and inline runs without dropping words', () => {
    const ctx = createMockLayoutContext();
    const font = getFontById('caveat');
    const doc: ScriptifyDocument = {
      id: 'layout-doc-1',
      title: 'Test',
      updatedAt: 1,
      blocks: [
        { type: 'heading', level: 1, runs: [{ text: 'Project Plan' }] },
        {
          type: 'paragraph',
          runs: [
            { text: 'This is a ' },
            { text: 'bold', bold: true },
            { text: ' and ' },
            { text: 'italic', italic: true },
            { text: ' paragraph with enough words to wrap across multiple lines cleanly.' },
          ],
        },
        {
          type: 'ordered-list',
          items: [[{ text: 'First item' }], [{ text: 'Second item' }]],
        },
        {
          type: 'unordered-list',
          items: [[{ text: 'Bullet one' }]],
        },
      ],
    };

    const layout = layoutDocumentForSinglePage(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(layout.blocks).toHaveLength(4);
    expect(layout.lines.length).toBeGreaterThanOrEqual(4);

    const allWords = layout.lines.flatMap((l) => l.words.map((w) => w.text));
    expect(allWords).toContain('Project');
    expect(allWords).toContain('bold');
    expect(allWords).toContain('italic');
    expect(allWords).toContain('cleanly.');
    expect(layout.lines.some((l) => l.listPrefix === '1.')).toBe(true);
    expect(layout.lines.some((l) => l.listPrefix === '•')).toBe(true);
  });

  it('reports explicit overflow info when content exceeds single-page height', () => {
    const ctx = createMockLayoutContext();
    const font = getFontById('patrick-hand');
    const longText = Array.from({ length: 80 }, (_, i) => `Line ${i + 1} with sample words.`).join(
      '\n',
    );
    const doc: ScriptifyDocument = {
      id: 'overflow-doc',
      title: 'Long',
      updatedAt: 2,
      blocks: [{ type: 'paragraph', runs: [{ text: longText }] }],
    };

    const layout = layoutDocumentForSinglePage(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(layout.overflow.hasOverflow).toBe(true);
    expect(layout.overflow.overflowedLines).toBeGreaterThan(0);
    expect(layout.overflow.totalRequiredHeightPx).toBeGreaterThan(
      layout.overflow.availableHeightPx,
    );
  });
});
