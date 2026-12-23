import type { DocumentSettings, HandwritingFontRecord, ScriptifyDocument } from '../types/document';
import type { PaginatedPage, PaginationResult } from './pagination-types';
import { layoutDocumentForSinglePage } from './text-layout';
import type { LayoutBlock, LayoutLine } from './types';

const paginationCache = new Map<string, PaginationResult>();
const MAX_PAGINATION_CACHE_SIZE = 20;

export function clearPaginationCache(): void {
  paginationCache.clear();
}

function getInterBlockSpacingPx(block: LayoutBlock, baseFontSizePx: number): number {
  if (block.type === 'heading') {
    return Math.round(baseFontSizePx * 0.25);
  }
  if (block.type === 'ordered-list' || block.type === 'unordered-list') {
    return Math.round(baseFontSizePx * 0.35);
  }
  return Math.round(baseFontSizePx * 0.4);
}

function rebaseLineToY(line: LayoutLine, targetY: number): LayoutLine {
  const baselineOffset = line.baselineY - line.y;
  return {
    ...line,
    y: targetY,
    baselineY: targetY + baselineOffset,
  };
}

/**
 * Distributes a ScriptifyDocument across one or more physical pages using
 * the shared text-measurement and layout engine.
 *
 * Guarantees:
 * - Preserves all text, formatting, headings, and lists in exact order.
 * - Avoids orphaned headings at the bottom of a page when practical.
 * - Prevents infinite loops if a single line is taller than an empty page.
 */
export function paginateDocument(
  ctx: CanvasRenderingContext2D,
  doc: ScriptifyDocument,
  font: HandwritingFontRecord,
  settings: DocumentSettings,
): PaginationResult {
  const cacheKey = JSON.stringify({
    id: doc.id,
    updatedAt: doc.updatedAt,
    fontId: font.id,
    fontSizePx: settings.fontSizePx,
    lineSpacing: settings.lineSpacing,
    letterSpacingPx: settings.letterSpacingPx,
    wordSpacingPx: settings.wordSpacingPx,
    textAlign: settings.textAlign,
    pageSize: settings.pageSize,
    orientation: settings.orientation,
    marginMm: settings.marginMm,
    paddingMm: settings.paddingMm,
    showHeader: settings.showHeader,
    showFooter: settings.showFooter,
    showPageNumbers: settings.showPageNumbers,
    naturalVariation: settings.naturalVariation,
    variationSeed: settings.variationSeed,
  });

  const cached = paginationCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const singleLayout = layoutDocumentForSinglePage(ctx, doc, font, settings);
  const { pageDimensions, blocks } = singleLayout;
  const warnings = [...singleLayout.warnings];
  const baseFontSize = Math.max(10, Math.min(48, settings.fontSizePx || 18));

  const maxY = pageDimensions.contentY + pageDimensions.contentHeight;
  const rawPages: { lines: LayoutLine[]; unfitLines: number; maxUsedY: number }[] = [];

  let currentPageLines: LayoutLine[] = [];
  let currentUnfitLines = 0;
  let cursorY = pageDimensions.contentY;
  let hasUnfitContent = false;

  const commitCurrentPage = () => {
    rawPages.push({
      lines: currentPageLines,
      unfitLines: currentUnfitLines,
      maxUsedY: cursorY,
    });
    currentPageLines = [];
    currentUnfitLines = 0;
    cursorY = pageDimensions.contentY;
  };

  for (let bIdx = 0; bIdx < blocks.length; bIdx += 1) {
    const block = blocks[bIdx];
    if (block.lines.length === 0) continue;

    // Add pre-heading spacing if not at the top of a page
    if (block.type === 'heading' && currentPageLines.length > 0) {
      cursorY += Math.round(baseFontSize * 0.35);
    }

    // Avoid orphaned headings at the bottom of a page when there is a following block
    if (block.type === 'heading' && currentPageLines.length > 0 && bIdx + 1 < blocks.length) {
      const headingHeight = block.lines.reduce((sum, l) => sum + l.height, 0);
      const nextBlock = blocks[bIdx + 1];
      const nextFirstLineHeight = nextBlock.lines[0]?.height ?? 0;
      const neededForHeadingAndFirstLine =
        headingHeight + Math.round(baseFontSize * 0.25) + nextFirstLineHeight;

      if (cursorY + neededForHeadingAndFirstLine > maxY) {
        commitCurrentPage();
      }
    }

    for (const line of block.lines) {
      if (cursorY + line.height > maxY) {
        if (currentPageLines.length > 0) {
          commitCurrentPage();
        }
      }

      // Check again on a fresh/current page: if even a single line exceeds contentHeight
      if (cursorY + line.height > maxY) {
        hasUnfitContent = true;
        currentUnfitLines += 1;
      }

      currentPageLines.push(rebaseLineToY(line, cursorY));
      cursorY += line.height;
    }

    // Inter-block spacing if we still have room on the current page
    const trailingSpace = getInterBlockSpacingPx(block, baseFontSize);
    if (currentPageLines.length > 0 && cursorY + trailingSpace <= maxY) {
      cursorY += trailingSpace;
    }
  }

  if (currentPageLines.length > 0 || rawPages.length === 0) {
    commitCurrentPage();
  }

  if (hasUnfitContent) {
    warnings.push(
      'Some content exceeds the printable height of a single page (try a smaller font size or smaller margins).',
    );
  }

  const totalPages = rawPages.length;
  const pages: PaginatedPage[] = rawPages.map((raw, idx) => {
    const requiredHeight = Math.max(0, raw.maxUsedY - pageDimensions.contentY);
    return {
      pageNumber: idx + 1,
      totalPages,
      pageDimensions,
      lines: raw.lines,
      overflow: {
        hasOverflow: raw.unfitLines > 0,
        overflowedLines: raw.unfitLines,
        totalRequiredHeightPx: requiredHeight,
        availableHeightPx: pageDimensions.contentHeight,
      },
    };
  });

  const result: PaginationResult = {
    pageCount: totalPages,
    pages,
    pageDimensions,
    warnings,
    hasUnfitContent,
  };

  if (paginationCache.size >= MAX_PAGINATION_CACHE_SIZE) {
    const oldestKey = paginationCache.keys().next().value;
    if (oldestKey !== undefined) {
      paginationCache.delete(oldestKey);
    }
  }
  paginationCache.set(cacheKey, result);

  return result;
}
