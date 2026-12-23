import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getFontLoadError,
  getFontLoadStatus,
  loadFont,
  resetFontLoaderCache,
} from '../fonts/font-loader';
import type { HandwritingFontRecord } from '../types/document';

const sampleFont: HandwritingFontRecord = {
  id: 'caveat',
  displayName: 'Caveat',
  fontFamily: 'Scriptify Caveat',
  fallbackFamily: 'cursive, sans-serif',
  assetPath: '/fonts/handwriting/caveat/caveat-latin-400-normal.woff2',
  category: 'Casual',
  licenseName: 'SIL OFL 1.1',
  licenseUrl: 'https://scripts.sil.org/OFL',
  source: 'Google Fonts (@fontsource/caveat)',
  attribution: 'Pablo Impallari',
  characterCoverage: 'Latin',
  previewSample: 'Sample',
  fileSizeBytes: 48836,
  available: true,
};

describe('fontLoader', () => {
  beforeEach(() => {
    resetFontLoaderCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads a font via FontFace API and caches subsequent calls', async () => {
    const loadSpy = vi.fn().mockResolvedValue({ family: sampleFont.fontFamily });
    const addSpy = vi.fn();

    vi.stubGlobal(
      'FontFace',
      vi.fn(function () {
        return { load: loadSpy };
      }),
    );
    vi.stubGlobal('document', { fonts: { add: addSpy } });

    const first = await loadFont(sampleFont);
    expect(first).toEqual({ fontId: 'caveat', status: 'loaded' });
    expect(getFontLoadStatus('caveat')).toBe('loaded');
    expect(loadSpy).toHaveBeenCalledTimes(1);
    expect(addSpy).toHaveBeenCalledTimes(1);

    const second = await loadFont(sampleFont);
    expect(second).toEqual({ fontId: 'caveat', status: 'loaded' });
    expect(loadSpy).toHaveBeenCalledTimes(1);
  });

  it('handles FontFace load failure gracefully', async () => {
    vi.stubGlobal(
      'FontFace',
      vi.fn(function () {
        return { load: vi.fn().mockRejectedValue(new Error('Network error')) };
      }),
    );
    vi.stubGlobal('document', { fonts: { add: vi.fn() } });

    const result = await loadFont(sampleFont);
    expect(result.status).toBe('error');
    expect(result.error).toBe('Network error');
    expect(getFontLoadStatus('caveat')).toBe('error');
    expect(getFontLoadError('caveat')).toBe('Network error');
  });

  it('reports error immediately for unavailable fonts', async () => {
    const result = await loadFont({ ...sampleFont, available: false });
    expect(result.status).toBe('error');
    expect(getFontLoadStatus('caveat')).toBe('error');
  });
});
