import type { ScriptifyDocument } from '../types/document';

const DB_NAME = 'scriptify-db';
const DB_VERSION = 1;
const DOCUMENTS_STORE = 'documents';
const META_STORE = 'meta';
const ACTIVE_DRAFT_KEY = 'activeDraftId';

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === 'undefined') {
    throw new Error('IndexedDB is not available in this environment.');
  }
  return indexedDB;
}

export function openScriptifyDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const factory = getIndexedDbFactory();
    const request = factory.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DOCUMENTS_STORE)) {
        db.createObjectStore(DOCUMENTS_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
  });
}

/**
 * Persists a draft document and marks it as the active draft.
 * Resolves only after the IndexedDB transaction completes.
 */
export async function saveDraft(doc: ScriptifyDocument): Promise<number> {
  const db = await openScriptifyDb();
  try {
    return await new Promise<number>((resolve, reject) => {
      const tx = db.transaction([DOCUMENTS_STORE, META_STORE], 'readwrite');
      const docsStore = tx.objectStore(DOCUMENTS_STORE);
      const metaStore = tx.objectStore(META_STORE);

      const record: ScriptifyDocument = {
        ...doc,
        updatedAt: doc.updatedAt || Date.now(),
      };

      docsStore.put(record);
      metaStore.put({ key: ACTIVE_DRAFT_KEY, value: record.id });

      tx.oncomplete = () => resolve(record.updatedAt);
      tx.onerror = () => reject(tx.error ?? new Error('Failed to save draft to IndexedDB.'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB save transaction was aborted.'));
    });
  } finally {
    db.close();
  }
}

/**
 * Loads the most recently active draft from IndexedDB, or null if none exists.
 */
export async function loadActiveDraft(): Promise<ScriptifyDocument | null> {
  const db = await openScriptifyDb();
  try {
    return await new Promise<ScriptifyDocument | null>((resolve, reject) => {
      const tx = db.transaction([DOCUMENTS_STORE, META_STORE], 'readonly');
      const metaStore = tx.objectStore(META_STORE);
      const docsStore = tx.objectStore(DOCUMENTS_STORE);

      const metaReq = metaStore.get(ACTIVE_DRAFT_KEY);
      let loadedDoc: ScriptifyDocument | null = null;

      metaReq.onsuccess = () => {
        const activeId = (metaReq.result as { key: string; value: string } | undefined)?.value;
        if (!activeId) {
          return;
        }
        const docReq = docsStore.get(activeId);
        docReq.onsuccess = () => {
          const result = docReq.result as ScriptifyDocument | undefined;
          loadedDoc = result ?? null;
        };
      };

      tx.oncomplete = () => resolve(loadedDoc);
      tx.onerror = () => reject(tx.error ?? new Error('Failed to load draft from IndexedDB.'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB load transaction was aborted.'));
    });
  } finally {
    db.close();
  }
}

export async function clearAllDrafts(): Promise<void> {
  const db = await openScriptifyDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([DOCUMENTS_STORE, META_STORE], 'readwrite');
      tx.objectStore(DOCUMENTS_STORE).clear();
      tx.objectStore(META_STORE).clear();

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Failed to clear drafts from IndexedDB.'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB clear transaction was aborted.'));
    });
  } finally {
    db.close();
  }
}
