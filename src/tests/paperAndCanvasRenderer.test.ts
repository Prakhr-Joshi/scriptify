import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderPageToCanvas } from '../engine/canvas-renderer';
import { drawPaperBackground, getPaperPatternMetrics } from '../engine/paper-renderer';
import { getLogicalPageDimensions } from '../engine/text-layout';
import { getFontById } from '../fonts/font-registry';
import { DEFAULT_DOCUMENT_SETTINGS } from '../store/defaultSettings';
import type { PaperType, ScriptifyDocument } from '../types/document';

function createMockCanvas() {
  const ctx = {
    font: '16px sans-serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    textBaseline: 'alphabetic',
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 9 })),
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
  } as unknown as HTMLCanvasElement;

  return { canvas, ctx };
}

describe('paper-renderer & canvas-renderer', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('supports all 19 paper styles with consistent metrics', () => {
    const dims = getLogicalPageDimensions(DEFAULT_DOCUMENT_SETTINGS);
    const papers: PaperType[] = [
      'plain-white',
      'ruled-notebook',
      'college-ruled',
      'wide-ruled',
      'notebook-red-margin',
      'legal-ruled',
      'grid-paper',
      'engineering-grid',
      'dotted-paper',
      'cream-dotted',
      'yellow-notepad',
      'ivory-paper',
      'cotton-paper',
      'vintage-paper',
      'recycled-paper',
      'soft-pink-stationery',
      'light-blue-stationery',
      'light-grey-paper',
      'custom-solid',
    ];

    const { ctx } = createMockCanvas();

    for (const paperType of papers) {
      const metrics = getPaperPatternMetrics(paperType, '#f0fdf4', dims);
      expect(metrics.backgroundColor).toBeTruthy();

      drawPaperBackground(ctx as unknown as CanvasRenderingContext2D, dims, {
        ...DEFAULT_DOCUMENT_SETTINGS,
        paperType,
        customPaperColor: '#f0fdf4',
      });
    }

    expect(ctx.fillRect).toHaveBeenCalledTimes(papers.length);
  });

  it('renders high-DPI canvas with fallback warning when FontFace is unavailable', async () => {
    const { canvas, ctx } = createMockCanvas();
    const font = getFontById('caveat');
    const doc: ScriptifyDocument = {
      id: 'render-doc',
      title: 'Render Test',
      updatedAt: 10,
      blocks: [
        {
          type: 'paragraph',
          runs: [{ text: 'Hello ', underline: true }, { text: 'Scriptify!' }],
        },
      ],
    };

    const result = await renderPageToCanvas(canvas, {
      document: doc,
      font,
      settings: {
        ...DEFAULT_DOCUMENT_SETTINGS,
        inkColor: '#1e3a8a',
      },
      renderScale: 2,
    });

    expect(result.usedFallbackFont).toBe(true);
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.backingWidthPx).toBe(result.layout.pageDimensions.widthPx * 2);
    expect(result.backingHeightPx).toBe(result.layout.pageDimensions.heightPx * 2);
    expect(ctx.setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(ctx.fillText).toHaveBeenCalled();
  });

  it('renders empty documents cleanly without crashing', async () => {
    const { canvas } = createMockCanvas();
    const font = getFontById('kalam');
    const emptyDoc: ScriptifyDocument = {
      id: 'empty-doc',
      title: 'Empty',
      updatedAt: 11,
      blocks: [{ type: 'paragraph', runs: [] }],
    };

    const result = await renderPageToCanvas(canvas, {
      document: emptyDoc,
      font,
      settings: DEFAULT_DOCUMENT_SETTINGS,
      renderScale: 1,
    });

    expect(result.layout.overflow.hasOverflow).toBe(false);
    expect(result.backingWidthPx).toBeGreaterThan(0);
  });
});
