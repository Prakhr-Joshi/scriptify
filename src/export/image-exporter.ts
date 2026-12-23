import { drawPaginatedPageToCanvas } from '../engine/canvas-renderer';
import type { PaginatedPage } from '../engine/pagination-types';
import type { DocumentSettings, HandwritingFontRecord } from '../types/document';
import { getExportMimeType } from './download-utils';

export interface RenderedImageBlob {
  blob: Blob;
  pixelWidth: number;
  pixelHeight: number;
}

export function calculateExportRenderScale(dpi: number): number {
  const safeDpi = Math.max(72, Math.min(300, dpi));
  // Engine logical coordinates use 96 DPI (MM_TO_PX = 96 / 25.4)
  return safeDpi / 96;
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    if (typeof canvas.toBlob !== 'function') {
      reject(new Error('Canvas toBlob() API is not supported in this browser.'));
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Failed to encode ${mimeType} image.`));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
}

/**
 * Renders a single paginated page to a PNG or JPEG Blob at the requested DPI,
 * cleaning up the temporary Canvas immediately afterwards.
 */
export async function renderPageToImageBlob(
  page: PaginatedPage,
  font: HandwritingFontRecord,
  settings: DocumentSettings,
  usedFallbackFont: boolean,
  format: 'png' | 'jpg',
  dpi: number,
  jpgQuality = 0.92,
): Promise<RenderedImageBlob> {
  if (typeof document === 'undefined') {
    throw new Error('Document API is unavailable for Canvas export.');
  }

  const canvas = document.createElement('canvas');
  const renderScale = calculateExportRenderScale(dpi);

  try {
    const drawResult = drawPaginatedPageToCanvas(canvas, {
      page,
      font,
      settings,
      renderScale,
      usedFallbackFont,
    });

    const mimeType = getExportMimeType(format);
    const quality = format === 'jpg' ? Math.max(0.5, Math.min(1, jpgQuality)) : undefined;
    const blob = await canvasToBlobAsync(canvas, mimeType, quality);

    return {
      blob,
      pixelWidth: drawResult.backingWidthPx,
      pixelHeight: drawResult.backingHeightPx,
    };
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}
