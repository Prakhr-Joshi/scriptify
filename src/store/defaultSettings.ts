import type { DocumentSettings, InkPreset, PaperType } from '../types/document';

export const DEFAULT_SAMPLE_TEXT = `Welcome to Scriptify — Text to Handwriting Studio.

Start typing or paste your notes here to preview how your document will look on paper. You can customize the ink colour, paper style, spacing, and page layout in the panel beside the editor.

Tips for great-looking pages:
- Choose Ruled Notebook or Dotted Paper for study notes.
- Adjust line spacing and font size to match your paper lines.
- Everything runs locally in your browser for complete privacy.`;

export const INK_COLOR_MAP: Record<Exclude<InkPreset, 'custom'>, string> = {
  blue: '#1d4ed8',
  black: '#1e293b',
  'dark-blue': '#1e3a8a',
  red: '#b91c1c',
};

export const PAPER_LABELS: Record<PaperType, string> = {
  'plain-white': 'Plain White',
  'ruled-notebook': 'Ruled Notebook',
  'college-ruled': 'College Ruled',
  'wide-ruled': 'Wide Ruled',
  'notebook-red-margin': 'Notebook (Red Margin)',
  'legal-ruled': 'Legal Ruled',
  'grid-paper': 'Grid Paper',
  'engineering-grid': 'Engineering Grid',
  'dotted-paper': 'Dotted Paper',
  'cream-dotted': 'Cream Dotted',
  'yellow-notepad': 'Yellow Notepad',
  'ivory-paper': 'Ivory Paper',
  'cotton-paper': 'Cotton Paper',
  'vintage-paper': 'Vintage Paper',
  'recycled-paper': 'Recycled Paper',
  'soft-pink-stationery': 'Soft Pink Stationery',
  'light-blue-stationery': 'Light Blue Stationery',
  'light-grey-paper': 'Light Grey Paper',
  'custom-solid': 'Custom Solid Colour',
};

export const DEFAULT_DOCUMENT_SETTINGS: DocumentSettings = {
  fontId: 'caveat',
  fontSizePx: 18,
  lineSpacing: 1.6,
  letterSpacingPx: 0.2,
  wordSpacingPx: 2,
  inkPreset: 'dark-blue',
  inkColor: '#1e3a8a',
  textAlign: 'left',
  paperType: 'ruled-notebook',
  customPaperColor: '#fffbeb',
  pageSize: 'A4',
  orientation: 'portrait',
  marginMm: 18,
  paddingMm: 8,
  showHeader: false,
  headerText: 'My Notes',
  showFooter: false,
  footerText: 'Scriptify Studio',
  showPageNumbers: true,
  naturalVariation: false,
  variationSeed: 42,
};
