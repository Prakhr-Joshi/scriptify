import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_SAMPLE_TEXT } from '../store/defaultSettings';
import { loadActiveDraft, saveDraft } from '../store/documentDb';
import type { SaveStatus, ScriptifyBlock, ScriptifyDocument } from '../types/document';
import { plainTextToDocumentBlocks } from '../utils/documentModel';

const AUTOSAVE_DELAY_MS = 600;

function createInitialSampleDocument(): ScriptifyDocument {
  return {
    id: 'draft-default',
    title: 'Welcome Notes',
    blocks: plainTextToDocumentBlocks(DEFAULT_SAMPLE_TEXT),
    updatedAt: Date.now(),
  };
}

export function createBlankDocument(): ScriptifyDocument {
  return {
    id: `draft-${Date.now()}`,
    title: 'Untitled Document',
    blocks: [{ type: 'paragraph', runs: [] }],
    updatedAt: Date.now(),
  };
}

export function useDocumentPersistence() {
  const [document, setDocument] = useState<ScriptifyDocument>(createInitialSampleDocument);
  const [isHydrated, setIsHydrated] = useState(false);
  const [restoredFromStorage, setRestoredFromStorage] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Incremented when replacing the whole document (restore, new doc, clear, load sample)
  // so TipTap knows to sync external content.
  const [editorSyncVersion, setEditorSyncVersion] = useState(0);

  const debounceRef = useRef<number | null>(null);
  const latestDocRef = useRef<ScriptifyDocument>(document);

  useEffect(() => {
    latestDocRef.current = document;
  }, [document]);

  useEffect(() => {
    let cancelled = false;

    loadActiveDraft()
      .then((draft) => {
        if (cancelled) return;
        if (draft) {
          setDocument(draft);
          setLastSavedAt(draft.updatedAt);
          setSaveStatus('saved');
          setRestoredFromStorage(true);
          setEditorSyncVersion((v) => v + 1);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setSaveStatus('error');
        setSaveError(err instanceof Error ? err.message : 'Unable to restore previous draft.');
      })
      .finally(() => {
        if (!cancelled) {
          setIsHydrated(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const persistNow = useCallback(async (docToSave: ScriptifyDocument) => {
    setSaveStatus('saving');
    setSaveError(null);
    try {
      const savedAt = await saveDraft(docToSave);
      setLastSavedAt(savedAt);
      setSaveStatus('saved');
    } catch (err) {
      setSaveStatus('error');
      setSaveError(err instanceof Error ? err.message : 'Failed to save draft locally.');
    }
  }, []);

  const scheduleAutoSave = useCallback(
    (nextDoc: ScriptifyDocument) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
      setSaveStatus('saving');
      setSaveError(null);

      debounceRef.current = window.setTimeout(() => {
        debounceRef.current = null;
        void persistNow(nextDoc);
      }, AUTOSAVE_DELAY_MS);
    },
    [persistNow],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, []);

  const updateTitle = useCallback(
    (title: string) => {
      const nextDoc: ScriptifyDocument = {
        ...latestDocRef.current,
        title,
        updatedAt: Date.now(),
      };
      setDocument(nextDoc);
      if (isHydrated) {
        scheduleAutoSave(nextDoc);
      }
    },
    [isHydrated, scheduleAutoSave],
  );

  const updateBlocks = useCallback(
    (blocks: ScriptifyBlock[]) => {
      const nextDoc: ScriptifyDocument = {
        ...latestDocRef.current,
        blocks,
        updatedAt: Date.now(),
      };
      setDocument(nextDoc);
      if (isHydrated) {
        scheduleAutoSave(nextDoc);
      }
    },
    [isHydrated, scheduleAutoSave],
  );

  const replaceDocument = useCallback(
    (nextDoc: ScriptifyDocument) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      setDocument(nextDoc);
      setEditorSyncVersion((v) => v + 1);
      if (isHydrated) {
        void persistNow(nextDoc);
      }
    },
    [isHydrated, persistNow],
  );

  const startNewDocument = useCallback(() => {
    replaceDocument(createBlankDocument());
  }, [replaceDocument]);

  const clearCurrentDocument = useCallback(() => {
    replaceDocument({
      ...latestDocRef.current,
      blocks: [{ type: 'paragraph', runs: [] }],
      updatedAt: Date.now(),
    });
  }, [replaceDocument]);

  const loadSampleDocument = useCallback(() => {
    replaceDocument({
      ...latestDocRef.current,
      title: 'Welcome Notes',
      blocks: plainTextToDocumentBlocks(DEFAULT_SAMPLE_TEXT),
      updatedAt: Date.now(),
    });
  }, [replaceDocument]);

  const retrySave = useCallback(() => {
    void persistNow(latestDocRef.current);
  }, [persistNow]);

  return {
    document,
    isHydrated,
    restoredFromStorage,
    saveStatus,
    lastSavedAt,
    saveError,
    editorSyncVersion,
    updateTitle,
    updateBlocks,
    startNewDocument,
    clearCurrentDocument,
    loadSampleDocument,
    retrySave,
  };
}
