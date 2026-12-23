import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearPaginationCache, paginateDocument } from '../engine/pagination';
import { clearLayoutCache } from '../engine/text-layout';
import { getFontById } from '../fonts/font-registry';
import { DEFAULT_DOCUMENT_SETTINGS } from '../store/defaultSettings';
import type { ScriptifyDocument } from '../types/document';

function createMockPaginationContext() {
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

describe('pagination', () => {
  beforeEach(() => {
    clearLayoutCache();
    clearPaginationCache();
  });

  it('handles empty documents with 1 clean page', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('caveat');
    const doc: ScriptifyDocument = {
      id: 'empty',
      title: 'Empty',
      updatedAt: 1,
      blocks: [{ type: 'paragraph', runs: [] }],
    };

    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(result.pageCount).toBe(1);
    expect(result.pages).toHaveLength(1);
    expect(result.pages[0].pageNumber).toBe(1);
    expect(result.pages[0].totalPages).toBe(1);
    expect(result.hasUnfitContent).toBe(false);
  });

  it('handles single-page documents accurately', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('patrick-hand');
    const doc: ScriptifyDocument = {
      id: 'single',
      title: 'Short',
      updatedAt: 2,
      blocks: [{ type: 'paragraph', runs: [{ text: 'A brief note on one page.' }] }],
    };

    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(result.pageCount).toBe(1);
    expect(result.pages[0].lines.flatMap((l) => l.words.map((w) => w.text))).toEqual([
      'A',
      'brief',
      'note',
      'on',
      'one',
      'page.',
    ]);
  });

  it('splits two-page and multi-page documents without losing or duplicating words', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('caveat');
    const words = Array.from({ length: 420 }, (_, i) => `word${i + 1}`);
    const doc: ScriptifyDocument = {
      id: 'multi',
      title: 'Multi-page',
      updatedAt: 3,
      blocks: [
        {
          type: 'paragraph',
          runs: [{ text: words.join(' '), bold: true, italic: true, underline: true }],
        },
      ],
    };

    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);

    // Verify exact page numbering
    result.pages.forEach((page, idx) => {
      expect(page.pageNumber).toBe(idx + 1);
      expect(page.totalPages).toBe(result.pageCount);
      // Verify formatting preserved on every word
      for (const line of page.lines) {
        for (const w of line.words) {
          expect(w.bold).toBe(true);
          expect(w.italic).toBe(true);
          expect(w.underline).toBe(true);
        }
      }
    });

    // Reconstruct all words across all pages and verify exact order & count
    const reconstructed = result.pages.flatMap((p) =>
      p.lines.flatMap((l) => l.words.map((w) => w.text)),
    );
    expect(reconstructed).toEqual(words);
  });

  it('splits long lists across multiple pages while keeping list prefixes attached', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('kalam');
    const items = Array.from({ length: 55 }, (_, i) => [
      { text: `Checklist item number ${i + 1} with enough detail to fill lines.` },
    ]);

    const doc: ScriptifyDocument = {
      id: 'long-list',
      title: 'List',
      updatedAt: 4,
      blocks: [{ type: 'ordered-list', items }],
    };

    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);

    const prefixes = result.pages
      .flatMap((p) => p.lines)
      .map((l) => l.listPrefix)
      .filter(Boolean);
    expect(prefixes).toHaveLength(55);
    expect(prefixes[0]).toBe('1.');
    expect(prefixes[54]).toBe('55.');
  });

  it('avoids leaving a heading orphaned at the bottom of a page when practical', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('architects-daughter');
    // Fill almost all of page 1 so a heading alone might fit, but heading + body cannot
    const fillerLines = Array.from({ length: 30 }, (_, i) => `Line ${i + 1} filler text.`);
    const doc: ScriptifyDocument = {
      id: 'heading-orphan',
      title: 'Headings',
      updatedAt: 5,
      blocks: [
        { type: 'paragraph', runs: [{ text: fillerLines.join('\n') }] },
        { type: 'heading', level: 1, runs: [{ text: 'Section Two' }] },
        { type: 'paragraph', runs: [{ text: 'Body under section two.' }] },
      ],
    };

    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    expect(result.pageCount).toBeGreaterThanOrEqual(2);

    // The heading "Section Two" and its following line should both appear on page 2
    const page2Words = result.pages[1].lines.flatMap((l) => l.words.map((w) => w.text));
    expect(page2Words).toContain('Section');
    expect(page2Words).toContain('Body');
  });

  it('handles content taller than an empty page without infinite loops', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('caveat');
    const doc: ScriptifyDocument = {
      id: 'unfit',
      title: 'Giant',
      updatedAt: 6,
      blocks: [{ type: 'heading', level: 1, runs: [{ text: 'Huge' }] }],
    };

    // Extreme settings: H1 at 48px (67px * 3.0 = 201px) on landscape US Letter with max margins
    const result = paginateDocument(ctx, doc, font, {
      ...DEFAULT_DOCUMENT_SETTINGS,
      pageSize: 'US_LETTER',
      orientation: 'landscape',
      marginMm: 45,
      paddingMm: 30,
      fontSizePx: 48,
      lineSpacing: 3.0,
      showHeader: true,
      showFooter: true,
    });

    expect(result.pageCount).toBe(1);
    expect(result.hasUnfitContent).toBe(true);
    expect(result.warnings.some((w) => w.includes('exceeds the printable height'))).toBe(true);
  });

  it('produces deterministic pagination for identical inputs and seed', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('dancing-script');
    const doc: ScriptifyDocument = {
      id: 'det-doc',
      title: 'Deterministic',
      updatedAt: 7,
      blocks: [
        {
          type: 'paragraph',
          runs: [{ text: Array.from({ length: 180 }, (_, i) => `item${i}`).join(' ') }],
        },
      ],
    };

    const settings = {
      ...DEFAULT_DOCUMENT_SETTINGS,
      naturalVariation: true,
      variationSeed: 777,
    };

    const first = paginateDocument(ctx, doc, font, settings);
    clearPaginationCache();
    clearLayoutCache();
    const second = paginateDocument(ctx, doc, font, settings);

    expect(first).toEqual(second);
  });

  it('paginates large 20+ page documents quickly without dropping words', () => {
    const ctx = createMockPaginationContext();
    const font = getFontById('caveat');
    const words = Array.from({ length: 4200 }, (_, i) => `w${i + 1}`);
    const doc: ScriptifyDocument = {
      id: 'large-20p',
      title: 'Large Document',
      updatedAt: 8,
      blocks: [{ type: 'paragraph', runs: [{ text: words.join(' ') }] }],
    };

    const start = performance.now();
    const result = paginateDocument(ctx, doc, font, DEFAULT_DOCUMENT_SETTINGS);
    const elapsedMs = performance.now() - start;

    expect(result.pageCount).toBeGreaterThanOrEqual(15);
    expect(elapsedMs).toBeLessThan(1000);

    const reconstructed = result.pages.flatMap((p) =>
      p.lines.flatMap((l) => l.words.map((w) => w.text)),
    );
    expect(reconstructed).toEqual(words);
  });
});
