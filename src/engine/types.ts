import type { DocumentSettings, HandwritingFontRecord, ScriptifyDocument } from '../types/document';

/**
 * Standard CSS/logical pixels per inch (96 DPI) converted to millimeters.
 * 1 mm = 96 / 25.4 px ≈ 3.7795275591 logical px.
 */
export const MM_TO_PX = 96 / 25.4;

export const PAGE_DIMENSIONS_MM = {
  A4: { widthMm: 210, heightMm: 297 },
  US_LETTER: { widthMm: 215.9, heightMm: 279.4 },
} as const;

export interface LogicalPageDimensions {
  widthMm: number;
  heightMm: number;
  widthPx: number;
  heightPx: number;
  marginPx: number;
  paddingPx: number;
  contentX: number;
  contentY: number;
  contentWidth: number;
  contentHeight: number;
  headerY: number;
  footerY: number;
}

export interface PositionedWord {
  text: string;
  x: number;
  yOffsetPx: number;
  width: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  fontSizePx: number;
  letterSpacingPx: number;
}

export interface LayoutLine {
  lineIndex: number;
  y: number;
  baselineY: number;
  height: number;
  width: number;
  lineRotationRad: number;
  baselineShiftPx: number;
  words: PositionedWord[];
  listPrefix?: string;
  listPrefixX?: number;
  isHeading?: boolean;
  headingLevel?: 1 | 2;
}

export interface LayoutBlock {
  blockIndex: number;
  type: 'paragraph' | 'heading' | 'ordered-list' | 'unordered-list';
  x: number;
  y: number;
  width: number;
  height: number;
  lines: LayoutLine[];
}

export interface OverflowInfo {
  hasOverflow: boolean;
  overflowedLines: number;
  totalRequiredHeightPx: number;
  availableHeightPx: number;
}

export interface PageLayoutResult {
  pageDimensions: LogicalPageDimensions;
  blocks: LayoutBlock[];
  lines: LayoutLine[];
  overflow: OverflowInfo;
  warnings: string[];
}

export interface RenderEngineInput {
  document: ScriptifyDocument;
  font: HandwritingFontRecord;
  settings: DocumentSettings;
  renderScale?: number;
}

export interface CanvasRenderResult {
  layout: PageLayoutResult;
  fontUsed: string;
  usedFallbackFont: boolean;
  warnings: string[];
  backingWidthPx: number;
  backingHeightPx: number;
}
