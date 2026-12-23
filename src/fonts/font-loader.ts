import type { FontLoadStatus, HandwritingFontRecord } from '../types/document';

export interface FontLoadResult {
  fontId: string;
  status: FontLoadStatus;
  error?: string;
}

const statusCache = new Map<string, FontLoadStatus>();
const errorCache = new Map<string, string>();
const inFlightLoads = new Map<string, Promise<FontLoadResult>>();
const listeners = new Set<() => void>();

function notifyListeners(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeFontLoader(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getFontLoadStatus(fontId: string): FontLoadStatus {
  return statusCache.get(fontId) ?? 'idle';
}

export function getFontLoadError(fontId: string): string | undefined {
  return errorCache.get(fontId);
}

export function resetFontLoaderCache(): void {
  statusCache.clear();
  errorCache.clear();
  inFlightLoads.clear();
  notifyListeners();
}

/**
 * Loads a single handwriting font on demand using the browser FontFace API.
 * Caches successful loads and deduplicates concurrent requests.
 */
export async function loadFont(font: HandwritingFontRecord): Promise<FontLoadResult> {
  if (!font.available) {
    const message = `Font "${font.displayName}" is marked unavailable.`;
    statusCache.set(font.id, 'error');
    errorCache.set(font.id, message);
    notifyListeners();
    return { fontId: font.id, status: 'error', error: message };
  }

  const cachedStatus = statusCache.get(font.id);
  if (cachedStatus === 'loaded') {
    return { fontId: font.id, status: 'loaded' };
  }

  const existingPromise = inFlightLoads.get(font.id);
  if (existingPromise) {
    return existingPromise;
  }

  if (typeof FontFace === 'undefined' || typeof document === 'undefined' || !document.fonts) {
    const message = 'FontFace API is not supported in this environment.';
    statusCache.set(font.id, 'error');
    errorCache.set(font.id, message);
    notifyListeners();
    return { fontId: font.id, status: 'error', error: message };
  }

  statusCache.set(font.id, 'loading');
  errorCache.delete(font.id);
  notifyListeners();

  const loadPromise = (async (): Promise<FontLoadResult> => {
    try {
      const baseUrl = import.meta.env?.BASE_URL ?? '/';
      const resolvedUrl = font.assetPath.startsWith('/')
        ? `${baseUrl.replace(/\/$/, '')}${font.assetPath}`
        : `${baseUrl}${font.assetPath}`;
      const fontFace = new FontFace(
        font.fontFamily,
        `url("${resolvedUrl}") format("woff2")`,
        { style: 'normal', weight: '400', display: 'swap' },
      );

      const loadedFace = await fontFace.load();
      document.fonts.add(loadedFace);

      statusCache.set(font.id, 'loaded');
      errorCache.delete(font.id);
      notifyListeners();
      return { fontId: font.id, status: 'loaded' };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : `Failed to load font "${font.displayName}".`;
      statusCache.set(font.id, 'error');
      errorCache.set(font.id, message);
      notifyListeners();
      return { fontId: font.id, status: 'error', error: message };
    } finally {
      inFlightLoads.delete(font.id);
    }
  })();

  inFlightLoads.set(font.id, loadPromise);
  return loadPromise;
}
