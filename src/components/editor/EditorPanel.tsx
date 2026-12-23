import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlertCircle,
  Bold,
  CheckCircle2,
  Eraser,
  FilePlus,
  FilePlus2,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Pilcrow,
  Redo2,
  RefreshCw,
  TextSelect,
  Underline as UnderlineIcon,
  Undo2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SaveStatus, ScriptifyBlock, ScriptifyDocument } from '../../types/document';
import {
  computeDocumentStats,
  documentBlocksToTiptapJson,
  isDocumentEmpty,
  tiptapJsonToDocumentBlocks,
} from '../../utils/documentModel';
import { sanitizePastedHtml } from '../../utils/pasteSanitizer';

interface EditorPanelProps {
  document: ScriptifyDocument;
  editorSyncVersion: number;
  saveStatus: SaveStatus;
  lastSavedAt: number | null;
  saveError: string | null;
  restoredFromStorage: boolean;
  onTitleChange: (title: string) => void;
  onBlocksChange: (blocks: ScriptifyBlock[]) => void;
  onNewDocument: () => void;
  onClearDocument: () => void;
  onLoadSample: () => void;
  onRetrySave: () => void;
}

function formatSavedTime(timestamp: number | null): string {
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function EditorPanel({
  document,
  editorSyncVersion,
  saveStatus,
  lastSavedAt,
  saveError,
  restoredFromStorage,
  onTitleChange,
  onBlocksChange,
  onNewDocument,
  onClearDocument,
  onLoadSample,
  onRetrySave,
}: EditorPanelProps) {
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  // Force toolbar re-render on selection/transaction changes so active & undo/redo states stay accurate
  const [, setSelectionTick] = useState(0);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
        blockquote: false,
        codeBlock: false,
        horizontalRule: false,
        code: false,
        strike: false,
        link: false,
      }),
    ],
    content: documentBlocksToTiptapJson(document.blocks),
    editorProps: {
      attributes: {
        'aria-label': 'Document text editor',
        class: 'text-slate-800 dark:text-slate-100',
      },
      transformPastedHTML: (html) => sanitizePastedHtml(html),
    },
    onUpdate: ({ editor: currentEditor }) => {
      const blocks = tiptapJsonToDocumentBlocks(currentEditor.getJSON());
      onBlocksChange(blocks);
      setSelectionTick((t) => t + 1);
    },
    onSelectionUpdate: () => {
      setSelectionTick((t) => t + 1);
    },
    onTransaction: () => {
      setSelectionTick((t) => t + 1);
    },
  });

  // Sync external document replacements (IndexedDB restore, New Document, Clear, Load Sample)
  useEffect(() => {
    if (!editor || editorSyncVersion === 0) return;
    editor.commands.setContent(documentBlocksToTiptapJson(document.blocks), { emitUpdate: false });
  }, [editor, editorSyncVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = computeDocumentStats(document);
  const docEmpty = isDocumentEmpty(document.blocks);

  const toolbarBtnClass = (active: boolean) =>
    `inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-40 ${
      active
        ? 'bg-[#ffdbd0] text-[#752305] dark:bg-[#9f4122]/40 dark:text-[#ffb59e]'
        : 'text-[#56423c] hover:bg-[#ede8dd] hover:text-[#1d1c15] dark:text-[#d5c8c1] dark:hover:bg-[#333029] dark:hover:text-white'
    }`;

  return (
    <section
      aria-label="Text Editor"
      className="flex h-full flex-col rounded-3xl border border-[#ddc0b8]/70 bg-white/90 shadow-[0_8px_32px_rgba(159,65,34,0.04)] backdrop-blur-md dark:border-[#4b3e37] dark:bg-[#231f19]/90"
    >
      {/* Document Title Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ddc0b8]/50 px-4 py-3 dark:border-[#4b3e37]">
        <div className="min-w-0 flex-1">
          <label htmlFor="doc-title-input" className="sr-only">
            Document Title
          </label>
          <input
            id="doc-title-input"
            type="text"
            value={document.title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Untitled Document"
            className="w-full rounded-full bg-transparent px-2.5 py-1 text-sm font-bold text-[#1d1c15] placeholder:text-[#89726b] focus:bg-[#f9f3e8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:text-[#f6f0e5] dark:focus:bg-[#2c2720]"
          />
        </div>

        <div className="flex items-center gap-1.5">
          {restoredFromStorage && (
            <span className="hidden rounded-full bg-[#d6ed7a]/60 px-2.5 py-0.5 text-[11px] font-semibold text-[#3f4c00] sm:inline dark:bg-[#3f4c00]/50 dark:text-[#d6ed7a]">
              Draft restored
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setConfirmClearOpen(false);
              onNewDocument();
            }}
            title="Start a new blank document"
            className="inline-flex items-center gap-1 rounded-full border border-[#ddc0b8]/80 bg-[#f9f3e8] px-3 py-1.5 text-xs font-semibold text-[#1d1c15] transition-colors hover:bg-[#ffdbd0]/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5] dark:hover:bg-[#3b342b]"
          >
            <FilePlus className="h-3.5 w-3.5 text-[#9f4122]" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>
      </div>

      {/* Formatting & Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ddc0b8]/50 bg-[#f9f3e8]/80 px-3.5 py-2 dark:border-[#4b3e37] dark:bg-[#1c1813]/80">
        <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Text formatting">
          {/* History */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().undo()}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className={toolbarBtnClass(false)}
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().redo()}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className={toolbarBtnClass(false)}
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          {/* Inline Marks */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('bold') ?? false}
            title="Bold (Ctrl+B)"
            aria-label="Bold"
            className={toolbarBtnClass(editor?.isActive('bold') ?? false)}
          >
            <Bold className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('italic') ?? false}
            title="Italic (Ctrl+I)"
            aria-label="Italic"
            className={toolbarBtnClass(editor?.isActive('italic') ?? false)}
          >
            <Italic className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('underline') ?? false}
            title="Underline (Ctrl+U)"
            aria-label="Underline"
            className={toolbarBtnClass(editor?.isActive('underline') ?? false)}
          >
            <UnderlineIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          {/* Block Types */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().setParagraph().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('paragraph') ?? false}
            title="Paragraph"
            aria-label="Paragraph"
            className={toolbarBtnClass(editor?.isActive('paragraph') ?? false)}
          >
            <Pilcrow className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('heading', { level: 1 }) ?? false}
            title="Heading 1"
            aria-label="Heading 1"
            className={toolbarBtnClass(editor?.isActive('heading', { level: 1 }) ?? false)}
          >
            <Heading1 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('heading', { level: 2 }) ?? false}
            title="Heading 2"
            aria-label="Heading 2"
            className={toolbarBtnClass(editor?.isActive('heading', { level: 2 }) ?? false)}
          >
            <Heading2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <span className="mx-1 h-4 w-px bg-slate-300 dark:bg-slate-700" aria-hidden="true" />

          {/* Lists & Select All */}
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('bulletList') ?? false}
            title="Bullet List"
            aria-label="Bullet List"
            className={toolbarBtnClass(editor?.isActive('bulletList') ?? false)}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            disabled={!editor}
            aria-pressed={editor?.isActive('orderedList') ?? false}
            title="Ordered List"
            aria-label="Ordered List"
            className={toolbarBtnClass(editor?.isActive('orderedList') ?? false)}
          >
            <ListOrdered className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => editor?.chain().focus().selectAll().run()}
            disabled={!editor || docEmpty}
            title="Select All (Ctrl+A)"
            aria-label="Select All"
            className={toolbarBtnClass(false)}
          >
            <TextSelect className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setConfirmClearOpen(false);
              onLoadSample();
            }}
            className="inline-flex items-center gap-1 rounded-full border border-[#ddc0b8]/80 bg-white px-2.5 py-1 text-xs font-medium text-[#56423c] transition-colors hover:bg-[#f3ede2] hover:text-[#1d1c15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1] dark:hover:bg-[#3b342b]"
          >
            <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
            Sample
          </button>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            disabled={docEmpty}
            className="inline-flex items-center gap-1 rounded-full border border-[#ddc0b8]/80 bg-white px-2.5 py-1 text-xs font-medium text-[#56423c] transition-colors hover:bg-[#ffdad6]/70 hover:text-[#93000a] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-45 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1] dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
          >
            <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
            Clear
          </button>
        </div>
      </div>

      {/* Clear Confirmation Banner */}
      {confirmClearOpen && (
        <div
          role="alertdialog"
          aria-label="Confirm clear document"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <span className="font-medium">Clear all text from this document?</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onClearDocument();
                setConfirmClearOpen(false);
              }}
              className="rounded-md bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
            >
              Confirm Clear
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearOpen(false)}
              className="rounded-md border border-rose-300 bg-white px-2.5 py-1 font-medium text-rose-800 hover:bg-rose-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Rich Text Editor Area */}
      <div className="panel-scroll scriptify-editor relative flex-1 overflow-y-auto p-3.5">
        <EditorContent editor={editor} />
      </div>

      {/* Status Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#ddc0b8]/50 px-4 py-2.5 text-xs text-[#56423c] dark:border-[#4b3e37] dark:text-[#c7b9b2]">
        <div className="flex items-center gap-3">
          <span>
            <strong className="font-semibold text-[#1d1c15] dark:text-[#f6f0e5]">{stats.words}</strong> words
          </span>
          <span>
            <strong className="font-semibold text-[#1d1c15] dark:text-[#f6f0e5]">{stats.characters}</strong> chars
          </span>
          <span>
            <strong className="font-semibold text-[#1d1c15] dark:text-[#f6f0e5]">{stats.paragraphs}</strong> blocks
          </span>
        </div>

        {/* IndexedDB Save Status */}
        <div className="flex items-center gap-1.5 text-[11px]" aria-live="polite">
          {saveStatus === 'saving' && (
            <span className="inline-flex items-center gap-1 text-[#56423c] dark:text-[#c7b9b2]">
              <Loader2 className="h-3 w-3 animate-spin text-[#9f4122]" aria-hidden="true" />
              Saving...
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#d6ed7a]/50 px-2 py-0.5 font-medium text-[#3f4c00] dark:bg-[#3f4c00]/40 dark:text-[#d6ed7a]">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              Saved{lastSavedAt ? ` • ${formatSavedTime(lastSavedAt)}` : ''}
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400">
              <AlertCircle className="h-3 w-3" aria-hidden="true" />
              <span title={saveError ?? 'Save failed'}>Save failed</span>
              <button
                type="button"
                onClick={onRetrySave}
                className="inline-flex items-center gap-0.5 rounded border border-rose-300 px-1.5 py-0.5 text-[10px] font-semibold hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950"
              >
                <RefreshCw className="h-2.5 w-2.5" aria-hidden="true" />
                Retry
              </button>
            </span>
          )}
          {saveStatus === 'idle' && (
            <span className="text-slate-400 dark:text-slate-500">Local draft ready</span>
          )}
        </div>
      </div>
    </section>
  );
}
