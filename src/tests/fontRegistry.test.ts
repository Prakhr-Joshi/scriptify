import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getAllFonts,
  getFontById,
  getFontCssStack,
  validateFontRegistry,
} from '../fonts/font-registry';
import type { HandwritingFontRecord } from '../types/document';

describe('fontRegistry', () => {
  it('contains 100+ unique, valid handwriting fonts with real local WOFF2 files and licences', () => {
    const fonts = getAllFonts();
    expect(fonts.length).toBeGreaterThanOrEqual(100);
    expect(fonts).toHaveLength(117);

    const validation = validateFontRegistry(fonts);
    expect(validation.errors).toEqual([]);
    expect(validation.valid).toBe(true);

    // Preserve all 20 original Phase 3 font IDs
    const original20 = [
      'caveat',
      'dancing-script',
      'pacifico',
      'patrick-hand',
      'indie-flower',
      'shadows-into-light',
      'kalam',
      'amatic-sc',
      'satisfy',
      'sacramento',
      'great-vibes',
      'permanent-marker',
      'architects-daughter',
      'gloria-hallelujah',
      'coming-soon',
      'homemade-apple',
      'nothing-you-could-do',
      'reenie-beanie',
      'rock-salt',
      'handlee',
    ];
    const ids = new Set(fonts.map((f) => f.id));
    for (const id of original20) {
      expect(ids.has(id), `Original font ID missing: ${id}`).toBe(true);
    }

    for (const font of fonts) {
      const diskPath = path.join(process.cwd(), 'public', font.assetPath.replace(/^\//, ''));
      expect(fs.existsSync(diskPath), `Missing font asset: ${diskPath}`).toBe(true);
      const licensePath = path.join(path.dirname(diskPath), 'LICENSE');
      expect(fs.existsSync(licensePath), `Missing LICENSE file: ${licensePath}`).toBe(true);
    }
  });

  it('detects duplicate IDs, duplicate asset paths, and missing licence metadata', () => {
    const base: HandwritingFontRecord = {
      id: 'font-a',
      displayName: 'Font A',
      fontFamily: 'Scriptify Font A',
      fallbackFamily: 'cursive',
      assetPath: '/fonts/a.woff2',
      category: 'Cursive',
      licenseName: 'SIL OFL 1.1',
      licenseUrl: 'https://scripts.sil.org/OFL',
      source: 'Google Fonts',
      attribution: 'Author',
      characterCoverage: 'Latin',
      previewSample: 'Sample',
      fileSizeBytes: 1000,
      available: true,
    };

    const duplicateId = validateFontRegistry([
      base,
      { ...base, fontFamily: 'Scriptify Font B', assetPath: '/fonts/b.woff2' },
    ]);
    expect(duplicateId.valid).toBe(false);
    expect(duplicateId.errors.some((e) => e.includes('Duplicate font id'))).toBe(true);

    const duplicateAsset = validateFontRegistry([
      base,
      { ...base, id: 'font-b', fontFamily: 'Scriptify Font B' },
    ]);
    expect(duplicateAsset.valid).toBe(false);
    expect(duplicateAsset.errors.some((e) => e.includes('Duplicate font assetPath'))).toBe(true);

    const missingLicense = validateFontRegistry([{ ...base, licenseName: '', source: '' }]);
    expect(missingLicense.valid).toBe(false);
    expect(missingLicense.errors.some((e) => e.includes('missing required licence'))).toBe(true);
  });

  it('resolves fonts by ID with fallback and builds CSS font stack', () => {
    const caveat = getFontById('caveat');
    expect(caveat.id).toBe('caveat');
    expect(getFontCssStack(caveat)).toBe('"Scriptify Caveat", cursive, sans-serif');

    const fallback = getFontById('non-existent-id');
    expect(fallback.id).toBe('caveat');
  });
});
