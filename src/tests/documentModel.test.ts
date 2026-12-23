import { describe, expect, it } from 'vitest';
import type { ScriptifyDocument } from '../types/document';
import {
  computeDocumentStats,
  documentBlocksToPlainText,
  documentBlocksToTiptapJson,
  isDocumentEmpty,
  plainTextToDocumentBlocks,
  tiptapJsonToDocumentBlocks,
} from '../utils/documentModel';

describe('documentModel', () => {
  it('converts TipTap JSON to ScriptifyBlocks and back while preserving formatting', () => {
    const tiptapJson = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'Study Notes' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Normal ' },
            { type: 'text', text: 'Bold', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' ' },
            { type: 'text', text: 'Italic', marks: [{ type: 'italic' }] },
            { type: 'text', text: ' ' },
            { type: 'text', text: 'Underlined', marks: [{ type: 'underline' }] },
          ],
        },
        {
          type: 'orderedList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First step' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Second step' }] }],
            },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Bullet item' }] }],
            },
          ],
        },
      ],
    };

    const blocks = tiptapJsonToDocumentBlocks(tiptapJson);
    expect(blocks).toHaveLength(4);
    expect(blocks[0]).toEqual({ type: 'heading', level: 1, runs: [{ text: 'Study Notes' }] });
    expect(blocks[1]).toEqual({
      type: 'paragraph',
      runs: [
        { text: 'Normal ' },
        { text: 'Bold', bold: true },
        { text: ' ' },
        { text: 'Italic', italic: true },
        { text: ' ' },
        { text: 'Underlined', underline: true },
      ],
    });
    expect(blocks[2]).toEqual({
      type: 'ordered-list',
      items: [[{ text: 'First step' }], [{ text: 'Second step' }]],
    });
    expect(blocks[3]).toEqual({
      type: 'unordered-list',
      items: [[{ text: 'Bullet item' }]],
    });

    const roundTripped = documentBlocksToTiptapJson(blocks);
    expect(tiptapJsonToDocumentBlocks(roundTripped)).toEqual(blocks);
  });

  it('computes accurate word, character, and block stats', () => {
    const doc: ScriptifyDocument = {
      id: 'doc-1',
      title: 'Test',
      updatedAt: 1000,
      blocks: plainTextToDocumentBlocks('Hello world\n\nSecond paragraph here'),
    };

    const stats = computeDocumentStats(doc);
    expect(stats.words).toBe(5);
    expect(stats.paragraphs).toBe(2);
    expect(documentBlocksToPlainText(doc.blocks)).toContain('Hello world');
    expect(isDocumentEmpty(doc.blocks)).toBe(false);
  });

  it('detects empty documents accurately', () => {
    expect(isDocumentEmpty([{ type: 'paragraph', runs: [] }])).toBe(true);
    expect(isDocumentEmpty([{ type: 'paragraph', runs: [{ text: '   ' }] }])).toBe(true);
    expect(isDocumentEmpty([{ type: 'paragraph', runs: [{ text: 'Hi' }] }])).toBe(false);
  });
});
