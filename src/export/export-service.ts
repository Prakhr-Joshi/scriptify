import { ensureFontReadyForCanvas } from '../engine/font-utils';
import { paginateDocument } from '../engine/pagination';
import type { PaginatedPage } from '../engine/pagination-types';
import type { DocumentSettings, HandwritingFontRecord, ScriptifyDocument } from '../types/document';
import { buildExportFilename, triggerBlobDownload } from './download-utils';
import {
  EXPORT_DPI_MAP,
  type ExportOptions,
  type ExportProgress,
  type ExportResult,
} from './export-types';
import { renderPageToImageBlob } from './image-exporter';
import { renderPagesToPdfBlob } from './pdf-exporter';

export interface ExportDocumentInput {
  document: ScriptifyDocument;
  font: HandwritingFontRecord;
  settings: DocumentSettings;
  options: ExportOptions;
  onProgress?: (progress: ExportProgress) => void;
}

export async function exportDocument({
  document: doc,
  font,
  settings,
  options,
  onProgress,
}: ExportDocumentInput): Promise<ExportResult> {
  if (typeof window === 'undefined' || typeof window.document === 'undefined') {
    throw new Error('Export requires a browser environment.');
  }

  const dpi = EXPORT_DPI_MAP[options.resolution] ?? 150;

  onProgress?.({
    currentPage: 0,
    totalPages: 1,
    stage: 'preparing',
  });

  const fontCheck = await ensureFontReadyForCanvas(font);
  const usedFallbackFont = !fontCheck.loaded;

  const measureCanvas = window.document.createElement('canvas');
  let pages: PaginatedPage[] = [];
  let warnings: string[] = [];

  try {
    const measureCtx = measureCanvas.getContext('2d');
    if (!measureCtx) {
      throw new Error('2D Canvas context is unavailable for export.');
    }

    const pagination = paginateDocument(measureCtx, doc, font, settings);
    pages = pagination.pages;
    warnings = [...pagination.warnings];
    if (fontCheck.warning) {
      warnings.unshift(fontCheck.warning);
    }
  } finally {
    measureCanvas.width = 0;
    measureCanvas.height = 0;
  }

  if (options.format === 'pdf') {
    const pdfResult = await renderPagesToPdfBlob(
      pages,
      font,
      settings,
      usedFallbackFont,
      dpi,
      onProgress,
    );

    const filename = buildExportFilename(doc.title, 'pdf');
    triggerBlobDownload(pdfResult.blob, filename);

    return {
      filenames: [filename],
      pageCount: pages.length,
      pixelWidth: pdfResult.pixelWidth,
      pixelHeight: pdfResult.pixelHeight,
      dpi,
      warnings,
    };
  }

  // PNG or JPG export (either current page or all pages)
  const targetPages =
    options.scope === 'current'
      ? [
          pages[
            Math.min(Math.max(1, options.currentPageNumber), pages.length) - 1
          ],
        ]
      : pages;

  const filenames: string[] = [];
  let lastPixelWidth = 0;
  let lastPixelHeight = 0;

  for (let i = 0; i < targetPages.length; i += 1) {
    const page = targetPages[i];
    onProgress?.({
      currentPage: i + 1,
      totalPages: targetPages.length,
      stage: 'rendering',
    });

    const rendered = await renderPageToImageBlob(
      page,
      font,
      settings,
      usedFallbackFont,
      options.format,
      dpi,
      options.jpgQuality ?? 0.92,
    );

    lastPixelWidth = rendered.pixelWidth;
    lastPixelHeight = rendered.pixelHeight;

    onProgress?.({
      currentPage: i + 1,
      totalPages: targetPages.length,
      stage: 'saving',
    });

    const filename = buildExportFilename(
      doc.title,
      options.format,
      page.pageNumber,
      pages.length,
    );
    triggerBlobDownload(rendered.blob, filename);
    filenames.push(filename);

    if (i < targetPages.length - 1) {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 120);
      });
    }
  }

  return {
    filenames,
    pageCount: targetPages.length,
    pixelWidth: lastPixelWidth,
    pixelHeight: lastPixelHeight,
    dpi,
    warnings,
  };
}
