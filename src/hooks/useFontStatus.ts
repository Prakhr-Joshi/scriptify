import { useSyncExternalStore } from 'react';
import {
  getFontLoadError,
  getFontLoadStatus,
  subscribeFontLoader,
} from '../fonts/font-loader';
import type { FontLoadStatus } from '../types/document';

export function useFontStatus(fontId: string): {
  status: FontLoadStatus;
  error: string | undefined;
} {
  const status = useSyncExternalStore(
    subscribeFontLoader,
    () => getFontLoadStatus(fontId),
    () => 'idle' as FontLoadStatus,
  );

  const error = getFontLoadError(fontId);

  return { status, error };
}
