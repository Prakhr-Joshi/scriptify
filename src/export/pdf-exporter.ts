import { jsPDF } from 'jspdf';
import { drawPaginatedPageToCanvas } from '../engine/canvas-renderer';
import type { PaginatedPage } from '../engine/pagination-types';
import type { DocumentSettings, HandwritingFontRecord } from '../types/document';
import type { ExportProgress } from './export-types';
import { calculateExportRenderScale } from './image-exporter';

export interface RenderedPdfResult {
  blob: Blob;
  pixelWidth: number;
  pixelHeight: number;
}

/**
 * Generates a multi-page PDF locally in the browser using jsPDF,
 * rendering each page sequentially at the requested DPI and releasing
 * temporary Canvas memory after each page.
 */
export async function renderPagesToPdfBlob(
  pages: PaginatedPage[],
  font: HandwritingFontRecord,
  settings: DocumentSettings,
  usedFallbackFont: boolean,
  dpi: number,
  onProgress?: (progress: ExportProgress) => void,
): Promise<RenderedPdfResult> {
  if (typeof document === 'undefined') {
    throw new Error('Document API is unavailable for PDF export.');
  }

  if (pages.length === 0) {
    throw new Error('Cannot generate a PDF with zero pages.');
  }

  const firstDims = pages[0].pageDimensions;
  const pdf = new jsPDF({
    orientation: settings.orientation,
    unit: 'mm',
    format: [firstDims.widthMm, firstDims.heightMm],
    compress: true,
  });

  const renderScale = calculateExportRenderScale(dpi);
  let lastPixelWidth = 0;
  let lastPixelHeight = 0;

  for (let i = 0; i < pages.length; i += 1) {
    const page = pages[i];
    const dims = page.pageDimensions;

    onProgress?.({
      currentPage: i + 1,
      totalPages: pages.length,
      stage: 'rendering',
    });

    if (i > 0) {
      pdf.addPage([dims.widthMm, dims.heightMm], settings.orientation);
    }

    const canvas = document.createElement('canvas');
    try {
      const drawResult = drawPaginatedPageToCanvas(canvas, {
        page,
        font,
        settings,
        renderScale,
        usedFallbackFont,
      });

      lastPixelWidth = drawResult.backingWidthPx;
      lastPixelHeight = drawResult.backingHeightPx;

      onProgress?.({
        currentPage: i + 1,
        totalPages: pages.length,
        stage: 'encoding',
      });

      const imageDataUrl = canvas.toDataURL('image/png');
      pdf.addImage(imageDataUrl, 'PNG', 0, 0, dims.widthMm, dims.heightMm, undefined, 'FAST');
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }

    // Yield briefly between pages to keep the UI responsive
    if (i < pages.length - 1) {
      await new Promise<void>((resolve) => {
        globalThis.setTimeout(resolve, 0);
      });
    }
  }

  onProgress?.({
    currentPage: pages.length,
    totalPages: pages.length,
    stage: 'saving',
  });

  const blob = pdf.output('blob');
  return {
    blob,
    pixelWidth: lastPixelWidth,
    pixelHeight: lastPixelHeight,
  };
}
