import type {
  DocumentSettings,
  HandwritingFontRecord,
  ScriptifyDocument,
  TextRun,
} from '../types/document';
import { buildCanvasFontString, detectUnsupportedCharacters } from './font-utils';
import { measureTextWidth } from './text-measurement';
import {
  MM_TO_PX,
  PAGE_DIMENSIONS_MM,
  type LayoutBlock,
  type LayoutLine,
  type LogicalPageDimensions,
  type PageLayoutResult,
  type PositionedWord,
} from './types';
import { computeLineVariation, computeWordVariation, createSeededRng } from './variation';

interface InlineToken {
  text: string;
  isSpace: boolean;
  isNewline: boolean;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

const layoutCache = new Map<string, PageLayoutResult>();
const MAX_LAYOUT_CACHE_SIZE = 20;

export function clearLayoutCache(): void {
  layoutCache.clear();
}

export function getLogicalPageDimensions(settings: DocumentSettings): LogicalPageDimensions {
  const base = PAGE_DIMENSIONS_MM[settings.pageSize] ?? PAGE_DIMENSIONS_MM.A4;
  const widthMm = settings.orientation === 'landscape' ? base.heightMm : base.widthMm;
  const heightMm = settings.orientation === 'landscape' ? base.widthMm : base.heightMm;

  const widthPx = Math.round(widthMm * MM_TO_PX);
  const heightPx = Math.round(heightMm * MM_TO_PX);

  const safeMarginMm = Math.max(4, Math.min(45, Number.isFinite(settings.marginMm) ? settings.marginMm : 18));
  const safePaddingMm = Math.max(0, Math.min(30, Number.isFinite(settings.paddingMm) ? settings.paddingMm : 8));

  const marginPx = Math.round(safeMarginMm * MM_TO_PX);
  const paddingPx = Math.round(safePaddingMm * MM_TO_PX);

  const headerReserve = settings.showHeader ? 24 : 0;
  const footerReserve = settings.showFooter || settings.showPageNumbers ? 26 : 0;

  const rawInsetX = marginPx + paddingPx;
  const contentX = Math.min(rawInsetX, Math.floor((widthPx - 80) / 2));
  const contentY = Math.min(marginPx + paddingPx + headerReserve, Math.floor((heightPx - 100) / 2));

  const contentWidth = Math.max(80, widthPx - contentX * 2);
  const contentHeight = Math.max(
    80,
    heightPx - contentY - (marginPx + paddingPx + footerReserve),
  );

  return {
    widthMm,
    heightMm,
    widthPx,
    heightPx,
    marginPx,
    paddingPx,
    contentX,
    contentY,
    contentWidth,
    contentHeight,
    headerY: Math.max(16, marginPx + 4),
    footerY: Math.min(heightPx - 14, heightPx - marginPx),
  };
}

function tokenizeRuns(runs: TextRun[]): InlineToken[] {
  const tokens: InlineToken[] = [];

  for (const run of runs) {
    if (!run.text) continue;
    const segments = run.text.split(/(\n|[ \t]+)/);

    for (const seg of segments) {
      if (!seg) continue;
      if (seg === '\n') {
        tokens.push({
          text: '\n',
          isSpace: false,
          isNewline: true,
          bold: Boolean(run.bold),
          italic: Boolean(run.italic),
          underline: Boolean(run.underline),
        });
      } else if (/^[ \t]+$/.test(seg)) {
        tokens.push({
          text: seg.replace(/\t/g, '  '),
          isSpace: true,
          isNewline: false,
          bold: Boolean(run.bold),
          italic: Boolean(run.italic),
          underline: Boolean(run.underline),
        });
      } else {
        tokens.push({
          text: seg,
          isSpace: false,
          isNewline: false,
          bold: Boolean(run.bold),
          italic: Boolean(run.italic),
          underline: Boolean(run.underline),
        });
      }
    }
  }

  return tokens;
}

function splitLongWordToFit(
  ctx: CanvasRenderingContext2D,
  token: InlineToken,
  fontStr: string,
  letterSpacingPx: number,
  maxWidth: number,
): string[] {
  const chunks: string[] = [];
  let current = '';

  for (const ch of token.text) {
    const candidate = current + ch;
    const width = measureTextWidth(ctx, candidate, fontStr, letterSpacingPx);
    if (width > maxWidth && current.length > 0) {
      chunks.push(current);
      current = ch;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }
  return chunks;
}

export function layoutDocumentForSinglePage(
  ctx: CanvasRenderingContext2D,
  doc: ScriptifyDocument,
  font: HandwritingFontRecord,
  settings: DocumentSettings,
): PageLayoutResult {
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

  const cached = layoutCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const pageDimensions = getLogicalPageDimensions(settings);
  const rng = createSeededRng(settings.variationSeed);
  const warnings: string[] = [];

  const unsupportedChars = detectUnsupportedCharacters(doc);
  if (unsupportedChars.length > 0) {
    warnings.push(
      `Some characters (${unsupportedChars.join(' ')}) may use a fallback font outside the Latin subset.`,
    );
  }

  const baseFontSize = Math.max(10, Math.min(48, settings.fontSizePx || 18));
  const lineSpacing = Math.max(1.0, Math.min(3.0, settings.lineSpacing || 1.6));
  const letterSpacingPx = Number.isFinite(settings.letterSpacingPx) ? settings.letterSpacingPx : 0;
  const wordSpacingPx = Number.isFinite(settings.wordSpacingPx) ? settings.wordSpacingPx : 0;

  const layoutBlocks: LayoutBlock[] = [];
  const allLines: LayoutLine[] = [];

  let cursorY = pageDimensions.contentY;
  let globalLineIndex = 0;

  const layoutParagraphLike = (
    runs: TextRun[],
    options: {
      fontSizePx: number;
      forceBold: boolean;
      indentPx: number;
      listPrefix?: string;
      isHeading?: boolean;
      headingLevel?: 1 | 2;
    },
  ): LayoutLine[] => {
    const lines: LayoutLine[] = [];
    const tokens = tokenizeRuns(runs);
    const lineHeight = Math.round(options.fontSizePx * lineSpacing);
    const availableWidth = Math.max(40, pageDimensions.contentWidth - options.indentPx);
    const baseStartX = pageDimensions.contentX + options.indentPx;

    interface PendingWord {
      text: string;
      width: number;
      bold: boolean;
      italic: boolean;
      underline: boolean;
    }

    let currentWords: PendingWord[] = [];
    let currentWidth = 0;
    let pendingSpaceWidth = 0;
    let isFirstLineOfItem = true;

    const flushLine = () => {
      const lineVar = computeLineVariation(rng, settings.naturalVariation);
      let alignOffset = 0;

      if (settings.textAlign === 'center') {
        alignOffset = Math.max(0, (availableWidth - currentWidth) / 2);
      } else if (settings.textAlign === 'right') {
        alignOffset = Math.max(0, availableWidth - currentWidth);
      }

      const positionedWords: PositionedWord[] = [];
      let wordX = baseStartX + alignOffset + lineVar.xShiftPx;

      for (let i = 0; i < currentWords.length; i += 1) {
        const w = currentWords[i];
        const wordVar = computeWordVariation(rng, settings.naturalVariation);

        if (i > 0) {
          const spaceFont = buildCanvasFontString({
            fontFamily: font.fontFamily,
            fallbackFamily: font.fallbackFamily,
            fontSizePx: options.fontSizePx,
            bold: w.bold,
            italic: w.italic,
          });
          const spaceW =
            measureTextWidth(ctx, ' ', spaceFont, letterSpacingPx) +
            wordSpacingPx +
            wordVar.spacingJitterPx;
          wordX += Math.max(2, spaceW);
        }

        positionedWords.push({
          text: w.text,
          x: wordX,
          yOffsetPx: wordVar.yOffsetPx,
          width: w.width,
          bold: w.bold,
          italic: w.italic,
          underline: w.underline,
          fontSizePx: options.fontSizePx,
          letterSpacingPx,
        });

        wordX += w.width;
      }

      const line: LayoutLine = {
        lineIndex: globalLineIndex++,
        y: cursorY,
        baselineY: cursorY + Math.round(options.fontSizePx * 0.85) + lineVar.baselineShiftPx,
        height: lineHeight,
        width: currentWidth,
        lineRotationRad: lineVar.rotationRad,
        baselineShiftPx: lineVar.baselineShiftPx,
        words: positionedWords,
        listPrefix: isFirstLineOfItem ? options.listPrefix : undefined,
        listPrefixX: isFirstLineOfItem && options.listPrefix ? pageDimensions.contentX + 4 : undefined,
        isHeading: options.isHeading,
        headingLevel: options.headingLevel,
      };

      lines.push(line);
      allLines.push(line);
      cursorY += lineHeight;
      currentWords = [];
      currentWidth = 0;
      pendingSpaceWidth = 0;
      isFirstLineOfItem = false;
    };

    for (const token of tokens) {
      if (token.isNewline) {
        flushLine();
        continue;
      }

      const isBold = options.forceBold || token.bold;
      const fontStr = buildCanvasFontString({
        fontFamily: font.fontFamily,
        fallbackFamily: font.fallbackFamily,
        fontSizePx: options.fontSizePx,
        bold: isBold,
        italic: token.italic,
      });

      if (token.isSpace) {
        if (currentWords.length > 0) {
          pendingSpaceWidth =
            measureTextWidth(ctx, token.text, fontStr, letterSpacingPx) + wordSpacingPx;
        }
        continue;
      }

      const wordWidth = measureTextWidth(ctx, token.text, fontStr, letterSpacingPx);

      // If single word is wider than the entire line, split cleanly so it never clips
      if (wordWidth > availableWidth) {
        if (currentWords.length > 0) {
          flushLine();
        }
        const chunks = splitLongWordToFit(ctx, token, fontStr, letterSpacingPx, availableWidth);
        for (let c = 0; c < chunks.length; c += 1) {
          const chunk = chunks[c];
          const chunkW = measureTextWidth(ctx, chunk, fontStr, letterSpacingPx);
          currentWords.push({
            text: chunk,
            width: chunkW,
            bold: isBold,
            italic: token.italic,
            underline: token.underline,
          });
          currentWidth = chunkW;
          if (c < chunks.length - 1) {
            flushLine();
          }
        }
        continue;
      }

      const neededWidth =
        currentWords.length > 0 ? currentWidth + pendingSpaceWidth + wordWidth : wordWidth;

      if (neededWidth > availableWidth && currentWords.length > 0) {
        flushLine();
      }

      const spaceBefore = currentWords.length > 0 ? pendingSpaceWidth : 0;
      currentWords.push({
        text: token.text,
        width: wordWidth,
        bold: isBold,
        italic: token.italic,
        underline: token.underline,
      });
      currentWidth += spaceBefore + wordWidth;
      pendingSpaceWidth = 0;
    }

    if (currentWords.length > 0 || lines.length === 0) {
      flushLine();
    }

    return lines;
  };

  doc.blocks.forEach((block, blockIndex) => {
    const blockStartY = cursorY;
    const blockLines: LayoutLine[] = [];

    if (block.type === 'heading') {
      const scale = block.level === 1 ? 1.4 : 1.2;
      const headingFontSize = Math.round(baseFontSize * scale);
      if (blockIndex > 0) {
        cursorY += Math.round(baseFontSize * 0.35);
      }
      blockLines.push(
        ...layoutParagraphLike(block.runs, {
          fontSizePx: headingFontSize,
          forceBold: true,
          indentPx: 0,
          isHeading: true,
          headingLevel: block.level,
        }),
      );
      cursorY += Math.round(baseFontSize * 0.25);
    } else if (block.type === 'ordered-list' || block.type === 'unordered-list') {
      block.items.forEach((itemRuns, itemIdx) => {
        const prefix = block.type === 'ordered-list' ? `${itemIdx + 1}.` : '•';
        blockLines.push(
          ...layoutParagraphLike(itemRuns, {
            fontSizePx: baseFontSize,
            forceBold: false,
            indentPx: 24,
            listPrefix: prefix,
          }),
        );
      });
      cursorY += Math.round(baseFontSize * 0.35);
    } else {
      blockLines.push(
        ...layoutParagraphLike(block.runs, {
          fontSizePx: baseFontSize,
          forceBold: false,
          indentPx: 0,
        }),
      );
      cursorY += Math.round(baseFontSize * 0.4);
    }

    layoutBlocks.push({
      blockIndex,
      type: block.type,
      x: pageDimensions.contentX,
      y: blockStartY,
      width: pageDimensions.contentWidth,
      height: Math.max(0, cursorY - blockStartY),
      lines: blockLines,
    });
  });

  const maxAllowedY = pageDimensions.contentY + pageDimensions.contentHeight;
  const overflowedLines = allLines.filter((line) => line.y + line.height > maxAllowedY).length;
  const totalRequiredHeightPx = Math.max(0, cursorY - pageDimensions.contentY);

  const result: PageLayoutResult = {
    pageDimensions,
    blocks: layoutBlocks,
    lines: allLines,
    overflow: {
      hasOverflow: overflowedLines > 0,
      overflowedLines,
      totalRequiredHeightPx,
      availableHeightPx: pageDimensions.contentHeight,
    },
    warnings,
  };

  if (layoutCache.size >= MAX_LAYOUT_CACHE_SIZE) {
    const oldestKey = layoutCache.keys().next().value;
    if (oldestKey !== undefined) {
      layoutCache.delete(oldestKey);
    }
  }
  layoutCache.set(cacheKey, result);

  return result;
}
