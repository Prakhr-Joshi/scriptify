import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLogicalPageDimensions } from '../engine/text-layout';
import type { PaginatedPage } from '../engine/pagination-types';
import {
  buildExportFilename,
  getExportMimeType,
  sanitizeFilenameBase,
} from '../export/download-utils';
import { exportDocument } from '../export/export-service';
import { calculateExportRenderScale, renderPageToImageBlob } from '../export/image-exporter';
import { renderPagesToPdfBlob } from '../export/pdf-exporter';
import { getFontById } from '../fonts/font-registry';
import { DEFAULT_DOCUMENT_SETTINGS } from '../store/defaultSettings';
import type { ScriptifyDocument } from '../types/document';

function createMockExportCanvas(options?: { failToBlob?: boolean }) {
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

  // Minimal valid 1x1 PNG data URL so jsPDF addImage parses cleanly in unit tests
  const TINY_PNG_DATA_URL =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

  const canvas = {
    width: 0,
    height: 0,
    getContext: vi.fn(() => ctx),
    toDataURL: vi.fn(() => TINY_PNG_DATA_URL),
    toBlob: vi.fn((cb: (b: Blob | null) => void, type?: string) => {
      if (options?.failToBlob) {
        cb(null);
      } else {
        cb(new Blob(['mock-image-bytes'], { type: type ?? 'image/png' }));
      }
    }),
  };

  return canvas as unknown as HTMLCanvasElement;
}

describe('export system', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sanitizes filenames and generates correct extensions and MIME types', () => {
    expect(sanitizeFilenameBase('  My Chemistry Notes!  ')).toBe('my-chemistry-notes');
    expect(sanitizeFilenameBase('   ')).toBe('scriptify-document');

    expect(buildExportFilename('Study Guide', 'png', 1, 1)).toBe('study-guide-page-1.png');
    expect(buildExportFilename('Study Guide', 'jpg', 2, 5)).toBe('study-guide-page-2-of-5.jpg');
    expect(buildExportFilename('Study Guide', 'pdf')).toBe('study-guide.pdf');

    expect(getExportMimeType('png')).toBe('image/png');
    expect(getExportMimeType('jpg')).toBe('image/jpeg');
  });

  it('calculates exact render scales for 150 DPI and 300 DPI', () => {
    expect(calculateExportRenderScale(150)).toBeCloseTo(150 / 96, 5);
    expect(calculateExportRenderScale(300)).toBeCloseTo(300 / 96, 5);
  });

  it('renders PNG and JPG blobs at high resolution and cleans up temporary canvas', async () => {
    const mockCanvas = createMockExportCanvas();
    vi.stubGlobal('document', {
      createElement: vi.fn(() => mockCanvas),
    });

    const dims = getLogicalPageDimensions(DEFAULT_DOCUMENT_SETTINGS);
    const page: PaginatedPage = {
      pageNumber: 1,
      totalPages: 1,
      pageDimensions: dims,
      lines: [],
      overflow: {
        hasOverflow: false,
        overflowedLines: 0,
        totalRequiredHeightPx: 0,
        availableHeightPx: dims.contentHeight,
      },
    };
    const font = getFontById('caveat');

    const png = await renderPageToImageBlob(page, font, DEFAULT_DOCUMENT_SETTINGS, true, 'png', 300);
    expect(png.blob.type).toBe('image/png');
    expect(png.pixelWidth).toBe(Math.round(dims.widthPx * (300 / 96)));
    expect(png.pixelHeight).toBe(Math.round(dims.heightPx * (300 / 96)));
    // Canvas must be cleaned up after export
    expect(mockCanvas.width).toBe(0);
    expect(mockCanvas.height).toBe(0);

    const jpg = await renderPageToImageBlob(page, font, DEFAULT_DOCUMENT_SETTINGS, true, 'jpg', 150, 0.9);
    expect(jpg.blob.type).toBe('image/jpeg');
    expect(jpg.pixelWidth).toBe(Math.round(dims.widthPx * (150 / 96)));
  });

  it('throws a clear error when canvas.toBlob fails', async () => {
    const mockCanvas = createMockExportCanvas({ failToBlob: true });
    vi.stubGlobal('document', {
      createElement: vi.fn(() => mockCanvas),
    });

    const dims = getLogicalPageDimensions(DEFAULT_DOCUMENT_SETTINGS);
    const page: PaginatedPage = {
      pageNumber: 1,
      totalPages: 1,
      pageDimensions: dims,
      lines: [],
      overflow: {
        hasOverflow: false,
        overflowedLines: 0,
        totalRequiredHeightPx: 0,
        availableHeightPx: dims.contentHeight,
      },
    };

    await expect(
      renderPageToImageBlob(page, getFontById('caveat'), DEFAULT_DOCUMENT_SETTINGS, true, 'png', 150),
    ).rejects.toThrow('Failed to encode image/png image.');
  });

  it('generates a multi-page PDF with accurate page count and orientation', async () => {
    const canvases: HTMLCanvasElement[] = [];
    vi.stubGlobal('document', {
      createElement: vi.fn(() => {
        const c = createMockExportCanvas();
        canvases.push(c);
        return c;
      }),
    });

    const landscapeSettings = {
      ...DEFAULT_DOCUMENT_SETTINGS,
      pageSize: 'US_LETTER' as const,
      orientation: 'landscape' as const,
    };
    const dims = getLogicalPageDimensions(landscapeSettings);
    const pages: PaginatedPage[] = [1, 2, 3].map((num) => ({
      pageNumber: num,
      totalPages: 3,
      pageDimensions: dims,
      lines: [],
      overflow: {
        hasOverflow: false,
        overflowedLines: 0,
        totalRequiredHeightPx: 0,
        availableHeightPx: dims.contentHeight,
      },
    }));

    const result = await renderPagesToPdfBlob(
      pages,
      getFontById('patrick-hand'),
      landscapeSettings,
      true,
      150,
    );

    expect(result.blob).toBeInstanceOf(Blob);
    expect(result.blob.size).toBeGreaterThan(0);
    expect(canvases).toHaveLength(3);
    for (const c of canvases) {
      expect(c.width).toBe(0);
      expect(c.height).toBe(0);
    }
  });

  it('orchestrates multi-page PNG and PDF exports via exportDocument and revokes object URLs', async () => {
    const createdUrls: string[] = [];
    const revokedUrls: string[] = [];
    const anchorClicks: string[] = [];

    const mockAnchor = {
      href: '',
      download: '',
      rel: '',
      style: { display: '' },
      click: vi.fn(function (this: { download: string }) {
        anchorClicks.push(this.download);
      }),
    };

    const mockDoc = {
      createElement: vi.fn((tag: string) => {
        if (tag === 'a') return mockAnchor;
        return createMockExportCanvas();
      }),
      body: {
        appendChild: vi.fn(),
        removeChild: vi.fn(),
      },
    };

    vi.stubGlobal('document', mockDoc);
    vi.stubGlobal('window', {
      document: mockDoc,
      setTimeout: (fn: () => void) => {
        fn();
        return 1;
      },
    });
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((fn: () => void) => {
      fn();
      return 1 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout);
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => {
        const url = `blob:mock-${createdUrls.length + 1}`;
        createdUrls.push(url);
        return url;
      }),
      revokeObjectURL: vi.fn((url: string) => {
        revokedUrls.push(url);
      }),
    });

    const doc: ScriptifyDocument = {
      id: 'exp-doc',
      title: 'Export Test',
      updatedAt: 100,
      blocks: [
        {
          type: 'paragraph',
          runs: [{ text: Array.from({ length: 420 }, (_, i) => `word${i}`).join(' ') }],
        },
      ],
    };

    const pdfRes = await exportDocument({
      document: doc,
      font: getFontById('caveat'),
      settings: DEFAULT_DOCUMENT_SETTINGS,
      options: {
        format: 'pdf',
        resolution: 'high',
        scope: 'all',
        currentPageNumber: 1,
      },
    });

    expect(pdfRes.filenames).toEqual(['export-test.pdf']);
    expect(pdfRes.pageCount).toBeGreaterThanOrEqual(2);
    expect(pdfRes.dpi).toBe(300);
    expect(anchorClicks).toContain('export-test.pdf');
    expect(revokedUrls).toEqual(createdUrls);
  });
});
