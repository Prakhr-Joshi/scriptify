import type { DocumentSettings, HandwritingFontRecord } from '../types/document';
import { buildCanvasFontString, ensureFontReadyForCanvas } from './font-utils';
import { paginateDocument } from './pagination';
import type { PaginatedPage } from './pagination-types';
import { drawPaperBackground } from './paper-renderer';
import type { CanvasRenderResult, PositionedWord, RenderEngineInput } from './types';

function drawWordText(
  ctx: CanvasRenderingContext2D,
  word: PositionedWord,
  baselineY: number,
): void {
  const y = baselineY + word.yOffsetPx;

  if (Math.abs(word.letterSpacingPx) < 0.05 || word.text.length <= 1) {
    ctx.fillText(word.text, word.x, y);
    return;
  }

  let charX = word.x;
  for (const ch of word.text) {
    ctx.fillText(ch, charX, y);
    charX += ctx.measureText(ch).width + word.letterSpacingPx;
  }
}

export interface RenderPaginatedPageOptions {
  page: PaginatedPage;
  font: HandwritingFontRecord;
  settings: DocumentSettings;
  renderScale?: number;
  usedFallbackFont: boolean;
}

export interface PaginatedCanvasDrawResult {
  backingWidthPx: number;
  backingHeightPx: number;
  fontUsed: string;
}

/**
 * Draws a single pre-paginated page onto an HTMLCanvasElement.
 * Shared by both the multi-page PreviewPanel and future Phase 6 exporters.
 */
export function drawPaginatedPageToCanvas(
  canvas: HTMLCanvasElement,
  options: RenderPaginatedPageOptions,
): PaginatedCanvasDrawResult {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D Canvas context is unavailable in this browser.');
  }

  const { page, font, settings, usedFallbackFont } = options;
  const renderScale = Math.max(1, Math.min(4, options.renderScale ?? 1));
  const { pageDimensions } = page;

  const backingWidthPx = Math.round(pageDimensions.widthPx * renderScale);
  const backingHeightPx = Math.round(pageDimensions.heightPx * renderScale);

  if (canvas.width !== backingWidthPx || canvas.height !== backingHeightPx) {
    canvas.width = backingWidthPx;
    canvas.height = backingHeightPx;
  }

  ctx.save();
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);

  // 1. Draw programmatic paper background
  drawPaperBackground(ctx, pageDimensions, settings);

  const inkColor = settings.inkColor || '#1e3a8a';
  const fontFamily = usedFallbackFont ? font.fallbackFamily : font.fontFamily;
  const fallbackFamily = font.fallbackFamily;

  // 2. Draw optional header
  if (settings.showHeader) {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.72;
    ctx.font = buildCanvasFontString({
      fontFamily,
      fallbackFamily,
      fontSizePx: 12,
    });
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(
      settings.headerText || 'Header',
      pageDimensions.contentX,
      pageDimensions.headerY,
    );
    ctx.restore();
  }

  // 3. Draw optional footer and accurate page number
  if (settings.showFooter || settings.showPageNumbers) {
    ctx.save();
    ctx.fillStyle = inkColor;
    ctx.globalAlpha = 0.72;
    ctx.font = buildCanvasFontString({
      fontFamily,
      fallbackFamily,
      fontSizePx: 12,
    });
    ctx.textBaseline = 'alphabetic';

    if (settings.showFooter && settings.footerText) {
      ctx.fillText(settings.footerText, pageDimensions.contentX, pageDimensions.footerY);
    }

    if (settings.showPageNumbers) {
      const pageLabel =
        page.totalPages > 1
          ? `Page ${page.pageNumber} of ${page.totalPages}`
          : `Page ${page.pageNumber}`;
      const labelW = ctx.measureText(pageLabel).width;
      ctx.fillText(
        pageLabel,
        pageDimensions.widthPx - pageDimensions.marginPx - labelW,
        pageDimensions.footerY,
      );
    }
    ctx.restore();
  }

  // 4. Draw all lines assigned to this page
  ctx.fillStyle = inkColor;
  ctx.strokeStyle = inkColor;
  ctx.textBaseline = 'alphabetic';

  for (const line of page.lines) {
    ctx.save();
    if (line.lineRotationRad !== 0) {
      ctx.translate(pageDimensions.contentX, line.baselineY);
      ctx.rotate(line.lineRotationRad);
      ctx.translate(-pageDimensions.contentX, -line.baselineY);
    }

    if (line.listPrefix && line.listPrefixX !== undefined) {
      ctx.font = buildCanvasFontString({
        fontFamily,
        fallbackFamily,
        fontSizePx: settings.fontSizePx,
      });
      ctx.fillText(line.listPrefix, line.listPrefixX, line.baselineY);
    }

    for (const word of line.words) {
      ctx.font = buildCanvasFontString({
        fontFamily,
        fallbackFamily,
        fontSizePx: word.fontSizePx,
        bold: word.bold,
        italic: word.italic,
      });

      drawWordText(ctx, word, line.baselineY);

      if (word.underline) {
        const underlineY = line.baselineY + word.yOffsetPx + Math.max(2, word.fontSizePx * 0.12);
        ctx.lineWidth = Math.max(1, word.fontSizePx * 0.06);
        ctx.beginPath();
        ctx.moveTo(word.x, underlineY);
        ctx.lineTo(word.x + word.width, underlineY);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  ctx.restore();

  return {
    backingWidthPx,
    backingHeightPx,
    fontUsed: fontFamily,
  };
}

/**
 * Renders the first page of a ScriptifyDocument onto an HTMLCanvasElement.
 * Preserved for single-page callers and Phase 4 compatibility.
 */
export async function renderPageToCanvas(
  canvas: HTMLCanvasElement,
  input: RenderEngineInput,
): Promise<CanvasRenderResult> {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D Canvas context is unavailable in this browser.');
  }

  const fontCheck = await ensureFontReadyForCanvas(input.font);
  const usedFallbackFont = !fontCheck.loaded;
  const pagination = paginateDocument(ctx, input.document, input.font, input.settings);
  const firstPage = pagination.pages[0];

  const warnings = [...pagination.warnings];
  if (fontCheck.warning) {
    warnings.unshift(fontCheck.warning);
  }

  const drawResult = drawPaginatedPageToCanvas(canvas, {
    page: firstPage,
    font: input.font,
    settings: input.settings,
    renderScale: input.renderScale,
    usedFallbackFont,
  });

  return {
    layout: {
      pageDimensions: pagination.pageDimensions,
      blocks: [],
      lines: firstPage.lines,
      overflow: firstPage.overflow,
      warnings,
    },
    fontUsed: drawResult.fontUsed,
    usedFallbackFont,
    warnings,
    backingWidthPx: drawResult.backingWidthPx,
    backingHeightPx: drawResult.backingHeightPx,
  };
}
