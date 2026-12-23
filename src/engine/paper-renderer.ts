import type { DocumentSettings, PaperType } from '../types/document';
import type { LogicalPageDimensions } from './types';
import { createSeededRng } from './variation';

export type PaperTextureKind = 'grain' | 'vintage' | 'recycled' | 'cotton';

export interface PaperPatternMetrics {
  backgroundColor: string;
  lineSpacingPx: number;
  lineColor?: string;
  marginLineX?: number;
  marginLineColor?: string;
  doubleMargin?: boolean;
  gridSizePx?: number;
  majorGridEvery?: number;
  majorGridColor?: string;
  dotSpacingPx?: number;
  textureKind?: PaperTextureKind;
  vignetteColor?: string;
}

const textureTileCache = new Map<string, HTMLCanvasElement>();

export function clearPaperTextureCache(): void {
  for (const tile of textureTileCache.values()) {
    tile.width = 0;
    tile.height = 0;
  }
  textureTileCache.clear();
}

function getOrCreateTextureTile(kind: PaperTextureKind): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const cached = textureTileCache.get(kind);
  if (cached) return cached;

  const tile = document.createElement('canvas');
  tile.width = 128;
  tile.height = 128;
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  const seedMap: Record<PaperTextureKind, number> = {
    grain: 101,
    cotton: 202,
    vintage: 303,
    recycled: 404,
  };
  const rng = createSeededRng(seedMap[kind]);

  // Subtle deterministic paper grain
  const speckCount = kind === 'recycled' ? 280 : kind === 'vintage' ? 220 : 140;
  for (let i = 0; i < speckCount; i += 1) {
    const x = Math.floor(rng() * 128);
    const y = Math.floor(rng() * 128);
    const alpha = kind === 'vintage' ? 0.035 : kind === 'recycled' ? 0.045 : 0.02;
    tctx.fillStyle = rng() > 0.5 ? `rgba(120, 95, 70, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
    tctx.fillRect(x, y, 1, 1);
  }

  // Subtle short paper fibres for recycled and cotton papers
  if (kind === 'recycled' || kind === 'cotton') {
    const fibreCount = kind === 'recycled' ? 28 : 16;
    tctx.lineWidth = 0.7;
    for (let i = 0; i < fibreCount; i += 1) {
      const x1 = rng() * 124;
      const y1 = rng() * 124;
      const angle = rng() * Math.PI * 2;
      const len = 3 + rng() * 5;
      tctx.strokeStyle =
        kind === 'recycled'
          ? 'rgba(110, 92, 72, 0.07)'
          : 'rgba(160, 145, 130, 0.045)';
      tctx.beginPath();
      tctx.moveTo(x1, y1);
      tctx.lineTo(x1 + Math.cos(angle) * len, y1 + Math.sin(angle) * len);
      tctx.stroke();
    }
  }

  textureTileCache.set(kind, tile);
  return tile;
}

export function getPaperPatternMetrics(
  paperType: PaperType,
  customPaperColor: string,
  pageDimensions: LogicalPageDimensions,
): PaperPatternMetrics {
  const defaultMarginX = Math.max(44, Math.min(pageDimensions.marginPx, 68));

  switch (paperType) {
    case 'plain-white':
      return { backgroundColor: '#ffffff', lineSpacingPx: 0 };
    case 'ruled-notebook':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 28,
        lineColor: '#cbd5e1',
        marginLineX: defaultMarginX,
        marginLineColor: '#fca5a5',
      };
    case 'college-ruled':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 22,
        lineColor: '#cbd5e1',
        marginLineX: Math.max(38, Math.min(pageDimensions.marginPx, 60)),
        marginLineColor: '#fca5a5',
      };
    case 'wide-ruled':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 34,
        lineColor: '#cbd5e1',
        marginLineX: Math.max(48, Math.min(pageDimensions.marginPx, 74)),
        marginLineColor: '#fca5a5',
      };
    case 'notebook-red-margin':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 26,
        lineColor: '#bfdbfe',
        marginLineX: defaultMarginX,
        marginLineColor: '#ef4444',
        doubleMargin: true,
      };
    case 'legal-ruled':
      return {
        backgroundColor: '#fef9c3',
        lineSpacingPx: 26,
        lineColor: '#93c5fd',
        marginLineX: defaultMarginX,
        marginLineColor: '#ef4444',
        doubleMargin: true,
        textureKind: 'grain',
      };
    case 'grid-paper':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 0,
        gridSizePx: 20,
        lineColor: '#e2e8f0',
      };
    case 'engineering-grid':
      return {
        backgroundColor: '#f3f9f2',
        lineSpacingPx: 0,
        gridSizePx: 12,
        lineColor: '#d1e7d2',
        majorGridEvery: 5,
        majorGridColor: '#9bc79e',
      };
    case 'dotted-paper':
      return {
        backgroundColor: '#ffffff',
        lineSpacingPx: 0,
        dotSpacingPx: 18,
        lineColor: '#94a3b8',
      };
    case 'cream-dotted':
      return {
        backgroundColor: '#fbf6ea',
        lineSpacingPx: 0,
        dotSpacingPx: 18,
        lineColor: '#b5a895',
        textureKind: 'grain',
      };
    case 'yellow-notepad':
      return {
        backgroundColor: '#fef9c3',
        lineSpacingPx: 28,
        lineColor: '#eab308',
        marginLineX: defaultMarginX,
        marginLineColor: '#f87171',
      };
    case 'ivory-paper':
      return {
        backgroundColor: '#fdfaf0',
        lineSpacingPx: 0,
        textureKind: 'grain',
      };
    case 'cotton-paper':
      return {
        backgroundColor: '#fbf9f5',
        lineSpacingPx: 0,
        textureKind: 'cotton',
      };
    case 'vintage-paper':
      return {
        backgroundColor: '#f3e7cf',
        lineSpacingPx: 0,
        textureKind: 'vintage',
        vignetteColor: 'rgba(138, 98, 52, 0.14)',
      };
    case 'recycled-paper':
      return {
        backgroundColor: '#ece7dd',
        lineSpacingPx: 0,
        textureKind: 'recycled',
      };
    case 'soft-pink-stationery':
      return {
        backgroundColor: '#fdf2f4',
        lineSpacingPx: 28,
        lineColor: '#fbcfe8',
        marginLineX: defaultMarginX,
        marginLineColor: '#f472b6',
        textureKind: 'grain',
      };
    case 'light-blue-stationery':
      return {
        backgroundColor: '#f0f7ff',
        lineSpacingPx: 28,
        lineColor: '#bae6fd',
        marginLineX: defaultMarginX,
        marginLineColor: '#60a5fa',
        textureKind: 'grain',
      };
    case 'light-grey-paper':
      return {
        backgroundColor: '#f1f5f9',
        lineSpacingPx: 0,
        textureKind: 'grain',
      };
    case 'custom-solid':
      return {
        backgroundColor: customPaperColor || '#ffffff',
        lineSpacingPx: 0,
      };
  }
}

export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  pageDimensions: LogicalPageDimensions,
  settings: DocumentSettings,
): void {
  const { widthPx, heightPx } = pageDimensions;
  const metrics = getPaperPatternMetrics(
    settings.paperType,
    settings.customPaperColor,
    pageDimensions,
  );

  ctx.save();
  ctx.fillStyle = metrics.backgroundColor;
  ctx.fillRect(0, 0, widthPx, heightPx);

  // Subtle deterministic paper grain/fibre texture (cached tile)
  if (metrics.textureKind && typeof ctx.createPattern === 'function') {
    const tile = getOrCreateTextureTile(metrics.textureKind);
    if (tile) {
      const pattern = ctx.createPattern(tile, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, widthPx, heightPx);
      }
    }
  }

  // Subtle aged vignette for vintage paper
  if (metrics.vignetteColor && typeof ctx.createRadialGradient === 'function') {
    const cx = widthPx / 2;
    const cy = heightPx / 2;
    const outerRadius = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerRadius * 0.45, cx, cy, outerRadius);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, metrics.vignetteColor);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, widthPx, heightPx);
  }

  // Horizontal ruled lines
  if (metrics.lineSpacingPx > 0 && metrics.lineColor) {
    ctx.strokeStyle = metrics.lineColor;
    ctx.lineWidth = 1;
    const startY = Math.max(24, pageDimensions.marginPx);
    ctx.beginPath();
    for (let y = startY; y < heightPx - 16; y += metrics.lineSpacingPx) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(widthPx, y + 0.5);
    }
    ctx.stroke();
  }

  // Vertical margin line(s)
  if (metrics.marginLineX && metrics.marginLineColor) {
    ctx.strokeStyle = metrics.marginLineColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(metrics.marginLineX + 0.5, 0);
    ctx.lineTo(metrics.marginLineX + 0.5, heightPx);
    if (metrics.doubleMargin) {
      ctx.moveTo(metrics.marginLineX + 4.5, 0);
      ctx.lineTo(metrics.marginLineX + 4.5, heightPx);
    }
    ctx.stroke();
  }

  // Square & Engineering grids
  if (metrics.gridSizePx && metrics.lineColor) {
    const step = metrics.gridSizePx;
    ctx.strokeStyle = metrics.lineColor;
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    for (let x = step; x < widthPx; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, heightPx);
    }
    for (let y = step; y < heightPx; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(widthPx, y + 0.5);
    }
    ctx.stroke();

    if (metrics.majorGridEvery && metrics.majorGridColor) {
      const majorStep = step * metrics.majorGridEvery;
      ctx.strokeStyle = metrics.majorGridColor;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      for (let x = majorStep; x < widthPx; x += majorStep) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, heightPx);
      }
      for (let y = majorStep; y < heightPx; y += majorStep) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(widthPx, y + 0.5);
      }
      ctx.stroke();
    }
  }

  // Dot matrix papers
  if (metrics.dotSpacingPx && metrics.lineColor) {
    ctx.fillStyle = metrics.lineColor;
    const step = metrics.dotSpacingPx;
    for (let y = step; y < heightPx - step / 2; y += step) {
      for (let x = step; x < widthPx - step / 2; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}
