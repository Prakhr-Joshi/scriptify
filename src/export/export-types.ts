export type ExportFormat = 'png' | 'jpg' | 'pdf';

export type ExportResolution = 'standard' | 'high';

export type ExportPageScope = 'current' | 'all';

export const EXPORT_DPI_MAP: Record<ExportResolution, number> = {
  standard: 150,
  high: 300,
};

export interface ExportOptions {
  format: ExportFormat;
  resolution: ExportResolution;
  scope: ExportPageScope;
  currentPageNumber: number;
  jpgQuality?: number;
}

export interface ExportProgress {
  currentPage: number;
  totalPages: number;
  stage: 'preparing' | 'rendering' | 'encoding' | 'saving';
}

export interface ExportResult {
  filenames: string[];
  pageCount: number;
  pixelWidth: number;
  pixelHeight: number;
  dpi: number;
  warnings: string[];
}
