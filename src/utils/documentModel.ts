import type { JSONContent } from '@tiptap/core';
import type { ScriptifyBlock, ScriptifyDocument, TextRun } from '../types/document';
import { computeTextStats, type TextStats } from './textStats';

function extractRunsFromInlineNodes(nodes?: JSONContent[]): TextRun[] {
  if (!nodes || nodes.length === 0) return [];

  const runs: TextRun[] = [];

  for (const node of nodes) {
    if (node.type === 'hardBreak') {
      runs.push({ text: '\n' });
      continue;
    }

    if (node.type === 'text' && typeof node.text === 'string') {
      const marks = node.marks ?? [];
      const bold = marks.some((m) => m.type === 'bold');
      const italic = marks.some((m) => m.type === 'italic');
      const underline = marks.some((m) => m.type === 'underline');

      const run: TextRun = { text: node.text };
      if (bold) run.bold = true;
      if (italic) run.italic = true;
      if (underline) run.underline = true;

      runs.push(run);
    }
  }

  return runs;
}

function extractListItemRuns(listItem: JSONContent): TextRun[] {
  const children = listItem.content ?? [];
  const runs: TextRun[] = [];

  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (i > 0) {
      runs.push({ text: '\n' });
    }
    runs.push(...extractRunsFromInlineNodes(child.content));
  }

  return runs;
}

/**
 * Converts TipTap's ProseMirror JSON into Scriptify's editor-agnostic document model.
 * The resulting ScriptifyDocument is consumed by the Preview, future Canvas Engine (Phase 4),
 * Pagination (Phase 5), and PDF Exporter (Phase 6).
 */
export function tiptapJsonToDocumentBlocks(json: JSONContent | null | undefined): ScriptifyBlock[] {
  if (!json || !Array.isArray(json.content)) {
    return [{ type: 'paragraph', runs: [] }];
  }

  const blocks: ScriptifyBlock[] = [];

  for (const node of json.content) {
    if (node.type === 'paragraph') {
      blocks.push({
        type: 'paragraph',
        runs: extractRunsFromInlineNodes(node.content),
      });
    } else if (node.type === 'heading') {
      const rawLevel = typeof node.attrs?.level === 'number' ? node.attrs.level : 1;
      const level: 1 | 2 = rawLevel === 2 ? 2 : 1;
      blocks.push({
        type: 'heading',
        level,
        runs: extractRunsFromInlineNodes(node.content),
      });
    } else if (node.type === 'orderedList') {
      const items = (node.content ?? [])
        .filter((item) => item.type === 'listItem')
        .map(extractListItemRuns);
      blocks.push({
        type: 'ordered-list',
        items,
      });
    } else if (node.type === 'bulletList') {
      const items = (node.content ?? [])
        .filter((item) => item.type === 'listItem')
        .map(extractListItemRuns);
      blocks.push({
        type: 'unordered-list',
        items,
      });
    }
  }

  return blocks.length > 0 ? blocks : [{ type: 'paragraph', runs: [] }];
}

function runsToTiptapNodes(runs: TextRun[]): JSONContent[] {
  const nodes: JSONContent[] = [];

  for (const run of runs) {
    if (!run.text) continue;

    const parts = run.text.split('\n');
    for (let i = 0; i < parts.length; i += 1) {
      if (i > 0) {
        nodes.push({ type: 'hardBreak' });
      }
      const part = parts[i];
      if (!part) continue;

      const marks: { type: string }[] = [];
      if (run.bold) marks.push({ type: 'bold' });
      if (run.italic) marks.push({ type: 'italic' });
      if (run.underline) marks.push({ type: 'underline' });

      nodes.push(marks.length > 0 ? { type: 'text', text: part, marks } : { type: 'text', text: part });
    }
  }

  return nodes;
}

/**
 * Converts Scriptify's decoupled document blocks back into TipTap JSONContent
 * when restoring a persisted draft from IndexedDB.
 */
export function documentBlocksToTiptapJson(blocks: ScriptifyBlock[]): JSONContent {
  const content: JSONContent[] = blocks.map((block) => {
    switch (block.type) {
      case 'paragraph': {
        const inline = runsToTiptapNodes(block.runs);
        return inline.length > 0 ? { type: 'paragraph', content: inline } : { type: 'paragraph' };
      }
      case 'heading': {
        const inline = runsToTiptapNodes(block.runs);
        return {
          type: 'heading',
          attrs: { level: block.level },
          ...(inline.length > 0 ? { content: inline } : {}),
        };
      }
      case 'ordered-list':
        return {
          type: 'orderedList',
          content: block.items.map((itemRuns) => {
            const inline = runsToTiptapNodes(itemRuns);
            return {
              type: 'listItem',
              content: [inline.length > 0 ? { type: 'paragraph', content: inline } : { type: 'paragraph' }],
            };
          }),
        };
      case 'unordered-list':
        return {
          type: 'bulletList',
          content: block.items.map((itemRuns) => {
            const inline = runsToTiptapNodes(itemRuns);
            return {
              type: 'listItem',
              content: [inline.length > 0 ? { type: 'paragraph', content: inline } : { type: 'paragraph' }],
            };
          }),
        };
    }
  });

  return {
    type: 'doc',
    content: content.length > 0 ? content : [{ type: 'paragraph' }],
  };
}

/**
 * Converts plain text (such as initial sample content) into ScriptifyBlocks.
 */
export function plainTextToDocumentBlocks(text: string): ScriptifyBlock[] {
  const trimmed = text.trim();
  if (!trimmed) {
    return [{ type: 'paragraph', runs: [] }];
  }

  const rawParagraphs = text.split(/\n\s*\n/);
  const blocks: ScriptifyBlock[] = [];

  for (const para of rawParagraphs) {
    const lines = para.split('\n');
    const isBulletList = lines.every((line) => line.trim().startsWith('- '));

    if (isBulletList && lines.length > 0) {
      blocks.push({
        type: 'unordered-list',
        items: lines.map((line) => [{ text: line.trim().slice(2) }]),
      });
    } else {
      blocks.push({
        type: 'paragraph',
        runs: [{ text: para }],
      });
    }
  }

  return blocks.length > 0 ? blocks : [{ type: 'paragraph', runs: [] }];
}

export function documentBlocksToPlainText(blocks: ScriptifyBlock[]): string {
  return blocks
    .map((block) => {
      if (block.type === 'paragraph' || block.type === 'heading') {
        return block.runs.map((r) => r.text).join('');
      }
      if (block.type === 'ordered-list') {
        return block.items
          .map((runs, idx) => `${idx + 1}. ${runs.map((r) => r.text).join('')}`)
          .join('\n');
      }
      return block.items.map((runs) => `- ${runs.map((r) => r.text).join('')}`).join('\n');
    })
    .join('\n\n');
}

export function computeDocumentStats(doc: ScriptifyDocument): TextStats {
  const plain = documentBlocksToPlainText(doc.blocks);
  const base = computeTextStats(plain);
  const nonEmptyBlocks = doc.blocks.filter((b) => {
    if (b.type === 'paragraph' || b.type === 'heading') {
      return b.runs.some((r) => r.text.trim().length > 0);
    }
    return b.items.some((item) => item.some((r) => r.text.trim().length > 0));
  }).length;

  return {
    ...base,
    paragraphs: nonEmptyBlocks,
  };
}

export function isDocumentEmpty(blocks: ScriptifyBlock[]): boolean {
  return blocks.every((block) => {
    if (block.type === 'paragraph' || block.type === 'heading') {
      return block.runs.every((r) => r.text.trim().length === 0);
    }
    return block.items.every((item) => item.every((r) => r.text.trim().length === 0));
  });
}
