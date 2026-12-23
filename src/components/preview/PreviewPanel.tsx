import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileImage,
  FileText,
  Loader2,
  Maximize2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { drawPaginatedPageToCanvas } from '../../engine/canvas-renderer';
import { ensureFontReadyForCanvas } from '../../engine/font-utils';
import { paginateDocument } from '../../engine/pagination';
import type { PaginatedPage, PaginationResult } from '../../engine/pagination-types';
import { getLogicalPageDimensions } from '../../engine/text-layout';
import type {
  ExportFormat,
  ExportPageScope,
  ExportProgress,
  ExportResolution,
} from '../../export/export-types';
import { useFontStatus } from '../../hooks/useFontStatus';
import type {
  DocumentSettings,
  HandwritingFontRecord,
  PreviewZoomMode,
  ScriptifyDocument,
} from '../../types/document';
import { isDocumentEmpty } from '../../utils/documentModel';

interface PreviewPanelProps {
  document: ScriptifyDocument;
  settings: DocumentSettings;
  activeFont: HandwritingFontRecord;
}

interface PageCanvasProps {
  page: PaginatedPage;
  font: HandwritingFontRecord;
  settings: DocumentSettings;
  usedFallbackFont: boolean;
  displayWidthPx: number;
  displayHeightPx: number;
  isEmptyDocument: boolean;
  viewportRef: RefObject<HTMLDivElement | null>;
  onRenderError: (message: string | null) => void;
}

function PageCanvas({
  page,
  font,
  settings,
  usedFallbackFont,
  displayWidthPx,
  displayHeightPx,
  isEmptyDocument,
  viewportRef,
  onRenderError,
}: PageCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isNearViewport, setIsNearViewport] = useState(page.pageNumber <= 2);

  // Virtualize Canvas backing stores so large documents (20-50+ pages) only
  // allocate GPU/RAM for pages near the scroll viewport.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setIsNearViewport(entry.isIntersecting);
        }
      },
      {
        root: viewportRef.current,
        rootMargin: '600px 0px',
      },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [viewportRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!isNearViewport) {
      if (canvas.width !== 0 || canvas.height !== 0) {
        canvas.width = 0;
        canvas.height = 0;
      }
      return;
    }

    const rafId = window.requestAnimationFrame(() => {
      try {
        const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;
        drawPaginatedPageToCanvas(canvas, {
          page,
          font,
          settings,
          renderScale: dpr,
          usedFallbackFont,
        });
        onRenderError(null);
      } catch (err) {
        onRenderError(err instanceof Error ? err.message : 'Unable to render page.');
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [isNearViewport, page, font, settings, usedFallbackFont, onRenderError]);

  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative shrink-0 overflow-hidden rounded-sm bg-white shadow-md ring-1 ring-slate-300/80 dark:ring-slate-700"
      style={{
        width: `${displayWidthPx}px`,
        height: `${displayHeightPx}px`,
      }}
    >
      <canvas
        ref={canvasRef}
        aria-label={`Page ${page.pageNumber} of ${page.totalPages} using ${font.displayName}`}
        style={{
          width: `${displayWidthPx}px`,
          height: `${displayHeightPx}px`,
          display: 'block',
        }}
      />

      {isEmptyDocument && page.pageNumber === 1 && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <p className="rounded-lg bg-white/85 px-4 py-2 text-sm font-medium text-slate-600 shadow-2xs backdrop-blur-xs">
            Empty Document — start typing in the editor to render handwriting.
          </p>
        </div>
      )}
    </div>
  );
}

export function PreviewPanel({ document, settings, activeFont }: PreviewPanelProps) {
  const measureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [zoomPercent, setZoomPercent] = useState(100);
  const [zoomMode, setZoomMode] = useState<PreviewZoomMode>('fit-width');
  const [viewportSize, setViewportSize] = useState({ width: 520, height: 680 });
  const [currentPage, setCurrentPage] = useState(1);

  const [isPaginating, setIsPaginating] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [pagination, setPagination] = useState<PaginationResult | null>(null);
  const [usedFallbackFont, setUsedFallbackFont] = useState(false);
  const [fontWarning, setFontWarning] = useState<string | null>(null);

  // Export state
  const [exportResolution, setExportResolution] = useState<ExportResolution>('high');
  const [exportScope, setExportScope] = useState<ExportPageScope>('current');
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [exportFeedback, setExportFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const { status: fontStatus } = useFontStatus(activeFont.id);
  const pageDims = useMemo(() => getLogicalPageDimensions(settings), [settings]);
  const empty = isDocumentEmpty(document.blocks);

  // Measure preview viewport so Fit Width / Fit Page adapt to desktop and mobile
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setViewportSize({
          width: Math.max(220, entry.contentRect.width - 32),
          height: Math.max(260, entry.contentRect.height - 64),
        });
      }
    });

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Clean up offscreen measurement canvas on unmount
  useEffect(() => {
    return () => {
      if (measureCanvasRef.current) {
        measureCanvasRef.current.width = 0;
        measureCanvasRef.current.height = 0;
        measureCanvasRef.current = null;
      }
    };
  }, []);

  // Compute pagination whenever document, font, or settings change
  useEffect(() => {
    let cancelled = false;
    let rafId = 0;

    const timerId = window.setTimeout(() => {
      rafId = window.requestAnimationFrame(() => {
        setIsPaginating(true);
        setRenderError(null);

        ensureFontReadyForCanvas(activeFont)
          .then((fontCheck) => {
            if (cancelled) return;

            if (!measureCanvasRef.current && typeof window !== 'undefined') {
              measureCanvasRef.current = window.document.createElement('canvas');
            }
            const ctx = measureCanvasRef.current?.getContext('2d');
            if (!ctx) {
              throw new Error('2D Canvas context is unavailable in this browser.');
            }

            const result = paginateDocument(ctx, document, activeFont, settings);
            if (cancelled) return;

            setUsedFallbackFont(!fontCheck.loaded);
            setFontWarning(fontCheck.warning ?? null);
            setPagination(result);
            setCurrentPage((prev) => Math.min(Math.max(1, prev), result.pageCount));
          })
          .catch((err) => {
            if (cancelled) return;
            setRenderError(
              err instanceof Error ? err.message : 'Unable to paginate document preview.',
            );
          })
          .finally(() => {
            if (!cancelled) {
              setIsPaginating(false);
            }
          });
      });
    }, 60);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [document, activeFont, settings]);

  const totalPages = pagination?.pageCount ?? 1;
  const clampedCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const navigateToPage = (targetPage: number) => {
    const validPage = Math.min(Math.max(1, targetPage), totalPages);
    setCurrentPage(validPage);
    const el = pageRefs.current[validPage - 1];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleViewportScroll = () => {
    const viewport = viewportRef.current;
    if (!viewport || totalPages <= 1) return;

    const viewportTop = viewport.getBoundingClientRect().top;
    let closestPage = 1;
    let closestDistance = Infinity;

    for (let i = 0; i < totalPages; i += 1) {
      const pageEl = pageRefs.current[i];
      if (!pageEl) continue;
      const distance = Math.abs(pageEl.getBoundingClientRect().top - viewportTop - 20);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestPage = i + 1;
      }
    }

    if (closestPage !== clampedCurrentPage) {
      setCurrentPage(closestPage);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (isExporting) return;
    setIsExporting(true);
    setExportFeedback(null);
    setExportProgress({ currentPage: 0, totalPages, stage: 'preparing' });

    try {
      const { exportDocument } = await import('../../export/export-service');
      const result = await exportDocument({
        document,
        font: activeFont,
        settings,
        options: {
          format,
          resolution: exportResolution,
          scope: format === 'pdf' ? 'all' : exportScope,
          currentPageNumber: clampedCurrentPage,
        },
        onProgress: setExportProgress,
      });

      const fileSummary =
        result.filenames.length === 1
          ? result.filenames[0]
          : `${result.filenames.length} ${format.toUpperCase()} files`;

      setExportFeedback({
        type: 'success',
        message: `Downloaded ${fileSummary} (${result.pixelWidth} × ${result.pixelHeight} px at ${result.dpi} DPI).`,
      });
    } catch (err) {
      setExportFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : `Failed to export ${format.toUpperCase()}.`,
      });
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  // Compute CSS display scale while keeping logical page geometry intact
  const displayScale = useMemo(() => {
    if (zoomMode === 'fit-width') {
      return Math.min(1.15, Math.max(0.28, viewportSize.width / pageDims.widthPx));
    }
    if (zoomMode === 'fit-page') {
      const scaleW = viewportSize.width / pageDims.widthPx;
      const scaleH = viewportSize.height / pageDims.heightPx;
      return Math.min(1.15, Math.max(0.25, Math.min(scaleW, scaleH)));
    }
    return zoomPercent / 100;
  }, [zoomMode, zoomPercent, viewportSize, pageDims.widthPx, pageDims.heightPx]);

  const displayWidthPx = Math.round(pageDims.widthPx * displayScale);
  const displayHeightPx = Math.round(pageDims.heightPx * displayScale);

  const handleZoomOut = () => {
    setZoomMode('custom');
    setZoomPercent(() => Math.max(40, Math.round(displayScale * 100) - 10));
  };

  const handleZoomIn = () => {
    setZoomMode('custom');
    setZoomPercent(() => Math.min(150, Math.round(displayScale * 100) + 10));
  };

  const warnings = useMemo(() => {
    const list: string[] = [];
    if (fontWarning) list.push(fontWarning);
    if (pagination?.warnings) list.push(...pagination.warnings);
    return list;
  }, [fontWarning, pagination]);

  return (
    <section
      aria-label="Document Preview"
      className="flex h-full flex-col rounded-3xl border border-[#ddc0b8]/70 bg-white/90 shadow-[0_8px_32px_rgba(159,65,34,0.04)] backdrop-blur-md dark:border-[#4b3e37] dark:bg-[#231f19]/90"
    >
      {/* Preview Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ddc0b8]/50 px-4 py-2.5 dark:border-[#4b3e37]">
        {/* Page Navigation */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={clampedCurrentPage <= 1}
            onClick={() => navigateToPage(clampedCurrentPage - 1)}
            aria-label="Previous page"
            title="Previous page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ddc0b8]/80 bg-white text-[#56423c] transition-colors hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            aria-live="polite"
            className="min-w-[82px] px-1 text-center text-xs font-semibold text-[#56423c] dark:text-[#d5c8c1]"
          >
            Page {clampedCurrentPage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={clampedCurrentPage >= totalPages}
            onClick={() => navigateToPage(clampedCurrentPage + 1)}
            aria-label="Next page"
            title="Next page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ddc0b8]/80 bg-white text-[#56423c] transition-colors hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="min-w-[44px] text-center font-mono text-xs text-[#56423c] dark:text-[#d5c8c1]">
            {Math.round(displayScale * 100)}%
          </span>
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#ddc0b8]/80 bg-white text-[#56423c] hover:bg-[#f3ede2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#d5c8c1]"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoomMode('fit-width')}
            className={`ml-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
              zoomMode === 'fit-width'
                ? 'bg-[#ffdbd0] text-[#752305] dark:bg-[#9f4122]/40 dark:text-[#ffb59e]'
                : 'text-[#56423c] hover:bg-[#f3ede2] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
            }`}
          >
            Fit Width
          </button>
          <button
            type="button"
            onClick={() => setZoomMode('fit-page')}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] ${
              zoomMode === 'fit-page'
                ? 'bg-[#ffdbd0] text-[#752305] dark:bg-[#9f4122]/40 dark:text-[#ffb59e]'
                : 'text-[#56423c] hover:bg-[#f3ede2] dark:text-[#d5c8c1] dark:hover:bg-[#333029]'
            }`}
          >
            <Maximize2 className="h-3 w-3" aria-hidden="true" />
            Fit Page
          </button>
        </div>

        {/* Export Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor="export-dpi-select" className="sr-only">
            Export Resolution
          </label>
          <select
            id="export-dpi-select"
            value={exportResolution}
            disabled={isExporting}
            onChange={(e) => setExportResolution(e.target.value as ExportResolution)}
            title="Export Resolution"
            className="h-7 rounded-full border border-[#ddc0b8]/80 bg-[#f9f3e8] px-2 text-[11px] font-semibold text-[#1d1c15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:opacity-50 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
          >
            <option value="standard">150 DPI</option>
            <option value="high">300 DPI</option>
          </select>

          {totalPages > 1 && (
            <>
              <label htmlFor="export-scope-select" className="sr-only">
                Image Export Scope
              </label>
              <select
                id="export-scope-select"
                value={exportScope}
                disabled={isExporting}
                onChange={(e) => setExportScope(e.target.value as ExportPageScope)}
                title="Page scope for PNG/JPG image exports"
                className="h-7 rounded-full border border-[#ddc0b8]/80 bg-[#f9f3e8] px-2 text-[11px] font-semibold text-[#1d1c15] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:opacity-50 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
              >
                <option value="current">Page {clampedCurrentPage}</option>
                <option value="all">All Pages</option>
              </select>
            </>
          )}

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport('png')}
            title="Export PNG image"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[#ddc0b8]/80 bg-white px-2.5 text-xs font-semibold text-[#1d1c15] transition-colors hover:bg-[#ffdbd0]/60 hover:text-[#752305] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
          >
            <FileImage className="h-3.5 w-3.5" aria-hidden="true" />
            PNG
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport('jpg')}
            title="Export JPG image"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[#ddc0b8]/80 bg-white px-2.5 text-xs font-semibold text-[#1d1c15] transition-colors hover:bg-[#ffdbd0]/60 hover:text-[#752305] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#4b3e37] dark:bg-[#2c2720] dark:text-[#f6f0e5]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            JPG
          </button>

          <button
            type="button"
            disabled={isExporting}
            onClick={() => void handleExport('pdf')}
            title="Export all pages as PDF"
            className="inline-flex h-7 items-center gap-1 rounded-full bg-gradient-to-r from-[#9f4122] to-[#ff8a65] px-3 text-xs font-semibold text-white shadow-xs transition-transform hover:-translate-y-0.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9f4122] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </button>
        </div>
      </div>

      {/* Export Progress & Feedback Bar */}
      {(isExporting || exportFeedback) && (
        <div
          aria-live="polite"
          className={`flex items-center justify-between gap-2 border-b px-3.5 py-2 text-xs ${
            exportFeedback?.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200'
              : exportFeedback?.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200'
                : 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {isExporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {exportProgress && exportProgress.currentPage > 0
                    ? `Exporting page ${exportProgress.currentPage} of ${exportProgress.totalPages} (${exportProgress.stage})...`
                    : 'Preparing export...'}
                </span>
              </>
            ) : exportFeedback?.type === 'success' ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{exportFeedback.message}</span>
              </>
            ) : (
              <>
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{exportFeedback?.message}</span>
              </>
            )}
          </div>

          {!isExporting && exportFeedback && (
            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              aria-label="Dismiss export status"
              className="rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Preview Canvas Viewport */}
      <div
        ref={viewportRef}
        onScroll={handleViewportScroll}
        className="panel-scroll horizon-dot-grid flex flex-1 flex-col items-center overflow-auto bg-[#f3ede2]/70 p-4 sm:p-5 dark:bg-[#1a1712]"
      >
        {(fontStatus === 'loading' || isPaginating) && (
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs dark:bg-slate-800 dark:text-slate-300">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" aria-hidden="true" />
            {fontStatus === 'loading'
              ? `Loading ${activeFont.displayName}...`
              : 'Updating pages...'}
          </div>
        )}

        {renderError && (
          <div
            role="alert"
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:ring-rose-800"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{renderError}</span>
          </div>
        )}

        {warnings.map((warning, idx) => (
          <div
            key={idx}
            role="status"
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:ring-amber-800"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{warning}</span>
          </div>
        ))}

        {/* Multi-Page Stack */}
        <div className="flex flex-col items-center gap-6">
          {(pagination?.pages ?? []).map((page, index) => (
            <div
              key={page.pageNumber}
              ref={(el) => {
                pageRefs.current[index] = el;
              }}
              className="flex flex-col items-center"
            >
              <PageCanvas
                page={page}
                font={activeFont}
                settings={settings}
                usedFallbackFont={usedFallbackFont}
                displayWidthPx={displayWidthPx}
                displayHeightPx={displayHeightPx}
                isEmptyDocument={empty}
                viewportRef={viewportRef}
                onRenderError={setRenderError}
              />
              {totalPages > 1 && (
                <span className="mt-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  Page {page.pageNumber} of {page.totalPages}
                </span>
              )}
            </div>
          ))}
        </div>

        <p className="mt-4 text-center text-[11px] text-slate-500 dark:text-slate-400">
          Canvas Engine • {totalPages} {totalPages === 1 ? 'page' : 'pages'} • {pageDims.widthMm} ×{' '}
          {pageDims.heightMm} mm ({settings.pageSize.replace('_', ' ')} {settings.orientation}) •
          Font: {activeFont.displayName}
        </p>
      </div>
    </section>
  );
}
