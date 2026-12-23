import type { ExportFormat } from './export-types';

export function sanitizeFilenameBase(title: string): string {
  const cleaned = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'scriptify-document';
}

export function buildExportFilename(
  title: string,
  format: ExportFormat,
  pageNumber?: number,
  totalPages?: number,
): string {
  const base = sanitizeFilenameBase(title);
  if (format === 'pdf') {
    return `${base}.pdf`;
  }
  const ext = format === 'jpg' ? 'jpg' : 'png';
  if (pageNumber !== undefined && totalPages !== undefined && totalPages > 1) {
    return `${base}-page-${pageNumber}-of-${totalPages}.${ext}`;
  }
  if (pageNumber !== undefined) {
    return `${base}-page-${pageNumber}.${ext}`;
  }
  return `${base}.${ext}`;
}

export function getExportMimeType(format: 'png' | 'jpg'): string {
  return format === 'jpg' ? 'image/jpeg' : 'image/png';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    throw new Error('Browser download APIs are unavailable.');
  }

  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';

  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    // Delay revocation slightly so the browser finishes initiating the download
    globalThis.setTimeout(() => {
      URL.revokeObjectURL(objectUrl);
    }, 1000);
  }
}
