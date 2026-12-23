export interface TextMetricsInfo {
  width: number;
  ascent: number;
  descent: number;
}

/**
 * Measures proportional text width using CanvasRenderingContext2D.measureText(),
 * accounting for custom letter spacing between characters.
 */
export function measureTextWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontString: string,
  letterSpacingPx: number,
): number {
  if (!text) return 0;

  ctx.font = fontString;
  const baseWidth = ctx.measureText(text).width;

  if (letterSpacingPx !== 0 && text.length > 1) {
    return Math.max(0, baseWidth + (text.length - 1) * letterSpacingPx);
  }

  return baseWidth;
}

export function measureTextMetrics(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontString: string,
  fontSizePx: number,
  letterSpacingPx: number,
): TextMetricsInfo {
  ctx.font = fontString;
  const metrics = ctx.measureText(text || 'Mg');
  const width = measureTextWidth(ctx, text, fontString, letterSpacingPx);

  const ascent =
    typeof metrics.actualBoundingBoxAscent === 'number' && metrics.actualBoundingBoxAscent > 0
      ? metrics.actualBoundingBoxAscent
      : fontSizePx * 0.78;
  const descent =
    typeof metrics.actualBoundingBoxDescent === 'number' && metrics.actualBoundingBoxDescent > 0
      ? metrics.actualBoundingBoxDescent
      : fontSizePx * 0.22;

  return { width, ascent, descent };
}
