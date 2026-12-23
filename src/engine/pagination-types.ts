import type { LayoutLine, LogicalPageDimensions, OverflowInfo } from './types';

export interface PaginatedPage {
  pageNumber: number;
  totalPages: number;
  pageDimensions: LogicalPageDimensions;
  lines: LayoutLine[];
  overflow: OverflowInfo;
}

export interface PaginationResult {
  pageCount: number;
  pages: PaginatedPage[];
  pageDimensions: LogicalPageDimensions;
  warnings: string[];
  hasUnfitContent: boolean;
}
