import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { clearAllDrafts, loadActiveDraft, saveDraft } from '../store/documentDb';
import type { ScriptifyDocument } from '../types/document';

describe('documentDb (IndexedDB persistence)', () => {
  beforeEach(async () => {
    await clearAllDrafts();
  });

  it('returns null when no draft has been saved', async () => {
    const loaded = await loadActiveDraft();
    expect(loaded).toBeNull();
  });

  it('saves and restores a formatted document draft', async () => {
    const draft: ScriptifyDocument = {
      id: 'draft-test-1',
      title: 'Chemistry Notes',
      updatedAt: 1700000000000,
      blocks: [
        { type: 'heading', level: 1, runs: [{ text: 'Chapter 1' }] },
        {
          type: 'paragraph',
          runs: [
            { text: 'Important ', bold: true },
            { text: 'formula', italic: true, underline: true },
          ],
        },
      ],
    };

    const savedTimestamp = await saveDraft(draft);
    expect(savedTimestamp).toBe(1700000000000);

    const restored = await loadActiveDraft();
    expect(restored).toEqual(draft);
  });

  it('switches active draft when a new document is saved', async () => {
    await saveDraft({
      id: 'draft-1',
      title: 'First',
      updatedAt: 100,
      blocks: [{ type: 'paragraph', runs: [{ text: 'One' }] }],
    });

    await saveDraft({
      id: 'draft-2',
      title: 'Second',
      updatedAt: 200,
      blocks: [{ type: 'paragraph', runs: [{ text: 'Two' }] }],
    });

    const restored = await loadActiveDraft();
    expect(restored?.id).toBe('draft-2');
    expect(restored?.title).toBe('Second');
  });
});
