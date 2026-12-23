import { getFontLoadStatus, loadFont } from '../fonts/font-loader';
import type { HandwritingFontRecord, ScriptifyDocument } from '../types/document';

export interface FontStyleParams {
  fontFamily: string;
  fallbackFamily: string;
  fontSizePx: number;
  bold?: boolean;
  italic?: boolean;
}

export function buildCanvasFontString({
  fontFamily,
  fallbackFamily,
  fontSizePx,
  bold = false,
  italic = false,
}: FontStyleParams): string {
  const style = italic ? 'italic' : 'normal';
  const weight = bold ? '700' : '400';
  return `${style} ${weight} ${fontSizePx}px "${fontFamily}", ${fallbackFamily}`;
}

export async function ensureFontReadyForCanvas(
  font: HandwritingFontRecord,
): Promise<{ loaded: boolean; warning?: string }> {
  const result = await loadFont(font);
  if (result.status === 'loaded') {
    if (typeof document !== 'undefined' && document.fonts && typeof document.fonts.check === 'function') {
      const checkFont = `16px "${font.fontFamily}"`;
      if (!document.fonts.check(checkFont)) {
        try {
          await document.fonts.ready;
        } catch {
          // Ignore fonts.ready rejection and proceed with fallback check
        }
      }
    }
    return { loaded: true };
  }

  return {
    loaded: false,
    warning: result.error ?? `Font "${font.displayName}" failed to load; using fallback font.`,
  };
}

export function isFontLoadedSync(font: HandwritingFontRecord): boolean {
  return getFontLoadStatus(font.id) === 'loaded';
}

/**
 * Checks whether the document contains characters outside Basic Latin / Latin-1 /
 * common typography punctuation, since bundled WOFF2 fonts cover the Latin subset.
 */
export function detectUnsupportedCharacters(doc: ScriptifyDocument): string[] {
  const unsupported = new Set<string>();

  const scanText = (text: string) => {
    for (const ch of text) {
      const code = ch.codePointAt(0) ?? 0;
      if (code === 10 || code === 13 || code === 9) continue;
      const inLatin =
        (code >= 0x0020 && code <= 0x024f) ||
        (code >= 0x2000 && code <= 0x206f);
      if (!inLatin) {
        unsupported.add(ch);
      }
    }
  };

  for (const block of doc.blocks) {
    if (block.type === 'paragraph' || block.type === 'heading') {
      for (const run of block.runs) {
        scanText(run.text);
      }
    } else {
      for (const item of block.items) {
        for (const run of item) {
          scanText(run.text);
        }
      }
    }
  }

  return Array.from(unsupported).slice(0, 8);
}
