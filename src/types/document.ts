export type NavSection = 'home' | 'editor' | 'fonts' | 'about';

export type PaperType =
  | 'plain-white'
  | 'ruled-notebook'
  | 'college-ruled'
  | 'wide-ruled'
  | 'grid-paper'
  | 'dotted-paper'
  | 'yellow-notepad'
  | 'custom-solid'
  | 'ivory-paper'
  | 'vintage-paper'
  | 'recycled-paper'
  | 'cotton-paper'
  | 'legal-ruled'
  | 'engineering-grid'
  | 'soft-pink-stationery'
  | 'light-blue-stationery'
  | 'cream-dotted'
  | 'notebook-red-margin'
  | 'light-grey-paper';

export type InkPreset = 'blue' | 'black' | 'dark-blue' | 'red' | 'custom';

export type PageSize = 'A4' | 'US_LETTER';

export type PageOrientation = 'portrait' | 'landscape';

export type TextAlignment = 'left' | 'center' | 'right';

export type FontCategory =
  | 'All'
  | 'Cursive'
  | 'Print'
  | 'Neat'
  | 'Casual'
  | 'Rounded'
  | 'Decorative'
  | 'Formal';

export interface HandwritingFontRecord {
  id: string;
  displayName: string;
  fontFamily: string;
  fallbackFamily: string;
  assetPath: string;
  category: Exclude<FontCategory, 'All'>;
  licenseName: string;
  licenseUrl: string;
  source: string;
  attribution: string;
  characterCoverage: string;
  previewSample: string;
  fileSizeBytes: number;
  available: boolean;
}

export type FontLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface DocumentSettings {
  fontId: string;
  fontSizePx: number;
  lineSpacing: number;
  letterSpacingPx: number;
  wordSpacingPx: number;
  inkPreset: InkPreset;
  inkColor: string;
  textAlign: TextAlignment;
  paperType: PaperType;
  customPaperColor: string;
  pageSize: PageSize;
  orientation: PageOrientation;
  marginMm: number;
  paddingMm: number;
  showHeader: boolean;
  headerText: string;
  showFooter: boolean;
  footerText: string;
  showPageNumbers: boolean;
  naturalVariation: boolean;
  variationSeed: number;
}

export type PreviewZoomMode = 'fit-width' | 'fit-page' | 'custom';

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

export type ScriptifyBlock =
  | {
      type: 'paragraph';
      runs: TextRun[];
    }
  | {
      type: 'heading';
      level: 1 | 2;
      runs: TextRun[];
    }
  | {
      type: 'ordered-list';
      items: TextRun[][];
    }
  | {
      type: 'unordered-list';
      items: TextRun[][];
    };

export interface ScriptifyDocument {
  id: string;
  title: string;
  blocks: ScriptifyBlock[];
  updatedAt: number;
}

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

