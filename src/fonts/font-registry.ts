import type { FontCategory, HandwritingFontRecord } from '../types/document';
import { HANDWRITING_FONTS } from './font-metadata';

const VALID_CATEGORIES = new Set<Exclude<FontCategory, 'All'>>([
  'Cursive',
  'Print',
  'Neat',
  'Casual',
  'Rounded',
  'Decorative',
  'Formal',
]);

export interface FontValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateFontRegistry(fonts: HandwritingFontRecord[]): FontValidationResult {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const seenPaths = new Set<string>();
  const seenFamilies = new Set<string>();

  for (const font of fonts) {
    if (!font.id.trim()) {
      errors.push('Font entry is missing a unique id.');
    } else if (seenIds.has(font.id)) {
      errors.push(`Duplicate font id detected: "${font.id}".`);
    } else {
      seenIds.add(font.id);
    }

    if (!font.displayName.trim()) {
      errors.push(`Font "${font.id}" is missing displayName.`);
    }

    if (!font.fontFamily.trim()) {
      errors.push(`Font "${font.id}" is missing fontFamily.`);
    } else if (seenFamilies.has(font.fontFamily)) {
      errors.push(`Duplicate fontFamily "${font.fontFamily}" on font "${font.id}".`);
    } else {
      seenFamilies.add(font.fontFamily);
    }

    if (!font.assetPath.trim()) {
      errors.push(`Font "${font.id}" is missing assetPath.`);
    } else if (seenPaths.has(font.assetPath)) {
      errors.push(`Duplicate font assetPath "${font.assetPath}" detected on "${font.id}".`);
    } else {
      seenPaths.add(font.assetPath);
    }

    if (!VALID_CATEGORIES.has(font.category)) {
      errors.push(`Font "${font.id}" has invalid category "${String(font.category)}".`);
    }

    if (!font.licenseName.trim() || !font.licenseUrl.trim() || !font.source.trim()) {
      errors.push(`Font "${font.id}" is missing required licence or source metadata.`);
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function getAllFonts(): HandwritingFontRecord[] {
  return HANDWRITING_FONTS;
}

export function getFontById(id: string): HandwritingFontRecord {
  return HANDWRITING_FONTS.find((f) => f.id === id) ?? HANDWRITING_FONTS[0];
}

export function getFontCssStack(font: HandwritingFontRecord): string {
  return `"${font.fontFamily}", ${font.fallbackFamily}`;
}
