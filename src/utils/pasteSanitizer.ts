const BLOCKED_TAGS = new Set([
  'SCRIPT',
  'STYLE',
  'IFRAME',
  'OBJECT',
  'EMBED',
  'APPLET',
  'SVG',
  'MATH',
  'LINK',
  'META',
  'BASE',
  'FORM',
  'INPUT',
  'BUTTON',
  'TEXTAREA',
  'SELECT',
]);

const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'H1',
  'H2',
  'H3',
  'H4',
  'UL',
  'OL',
  'LI',
]);

function sanitizeNode(node: Node, doc: Document): Node | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return doc.createTextNode(node.textContent ?? '');
  }

  if (node.nodeType !== Node.ELEMENT_NODE) {
    return null;
  }

  const el = node as Element;
  const tag = el.tagName.toUpperCase();

  if (BLOCKED_TAGS.has(tag)) {
    return null;
  }

  // Normalize H3/H4 to H2 so headings stay consistent with Scriptify's schema
  const normalizedTag = tag === 'H3' || tag === 'H4' ? 'H2' : tag;

  if (ALLOWED_TAGS.has(normalizedTag)) {
    const cleanEl = doc.createElement(normalizedTag.toLowerCase());
    for (const child of Array.from(el.childNodes)) {
      const cleanChild = sanitizeNode(child, doc);
      if (cleanChild) {
        cleanEl.appendChild(cleanChild);
      }
    }
    return cleanEl;
  }

  // For other safe container tags (div, span, a, blockquote, etc.), unwrap children
  const fragment = doc.createDocumentFragment();
  for (const child of Array.from(el.childNodes)) {
    const cleanChild = sanitizeNode(child, doc);
    if (cleanChild) {
      fragment.appendChild(cleanChild);
    }
  }
  return fragment;
}

/**
 * Sanitizes pasted HTML before TipTap/ProseMirror parses it:
 * - Removes scripts, styles, iframes, SVGs, forms, and executable elements
 * - Strips all inline styles, event handlers, classes, and external attributes
 * - Preserves basic formatting (bold, italic, underline), headings, paragraphs, and lists
 */
export function sanitizePastedHtml(rawHtml: string): string {
  if (!rawHtml.trim()) return '';

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const parsed = parser.parseFromString(rawHtml, 'text/html');
    const cleanDoc = parsed.implementation.createHTMLDocument('');
    const container = cleanDoc.createElement('div');

    for (const child of Array.from(parsed.body.childNodes)) {
      const cleanChild = sanitizeNode(child, cleanDoc);
      if (cleanChild) {
        container.appendChild(cleanChild);
      }
    }

    return container.innerHTML;
  }

  // Fallback for non-DOM environments: strip all tags except text
  return rawHtml
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '');
}
