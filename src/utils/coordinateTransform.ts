/**
 * Coordinate Transformation Utilities for PDF.js and PDF-lib
 * Bridges screen pixels, viewport scales, and PDF point coordinates (72 DPI)
 */

export interface BoundingBox {
  x: number; // PDF points from top-left
  y: number; // PDF points from top-left
  width: number;
  height: number;
}

/**
 * Converts screen canvas pixels (event coords relative to canvas) to PDF points (Top-Left origin)
 */
export function screenToPdfPoints(
  screenX: number,
  screenY: number,
  scale: number
): { x: number; y: number } {
  return {
    x: screenX / scale,
    y: screenY / scale,
  };
}

/**
 * Converts PDF points (Top-Left origin) to screen canvas pixels
 */
export function pdfPointsToScreen(
  pdfX: number,
  pdfY: number,
  scale: number
): { x: number; y: number } {
  return {
    x: pdfX * scale,
    y: pdfY * scale,
  };
}

/**
 * Converts PDF.js bottom-left coordinate system to Top-Left origin PDF points
 */
export function pdfBottomLeftToTopLeft(
  blX: number,
  blY: number,
  width: number,
  height: number,
  pageHeight: number
): BoundingBox {
  return {
    x: blX,
    y: pageHeight - (blY + height),
    width,
    height,
  };
}

/**
 * Converts Top-Left origin PDF points to pdf-lib bottom-left coordinate system for drawing
 */
export function topLeftToPdfLibCoords(
  box: BoundingBox,
  pageHeight: number
): {
  rectX: number;
  rectY: number;
  rectWidth: number;
  rectHeight: number;
  textBaselineY: number;
} {
  const rectX = box.x;
  const rectY = pageHeight - (box.y + box.height);
  const rectWidth = box.width;
  const rectHeight = box.height;

  // Approximate baseline from top-left
  const textBaselineY = pageHeight - box.y;

  return {
    rectX,
    rectY,
    rectWidth,
    rectHeight,
    textBaselineY,
  };
}

/**
 * Clamps coordinates to stay within page boundaries
 */
export function clampBoxToPage(
  box: BoundingBox,
  pageWidth: number,
  pageHeight: number
): BoundingBox {
  const x = Math.max(0, Math.min(pageWidth - 5, box.x));
  const y = Math.max(0, Math.min(pageHeight - 5, box.y));
  const width = Math.max(5, Math.min(pageWidth - x, box.width));
  const height = Math.max(5, Math.min(pageHeight - y, box.height));

  return { x, y, width, height };
}
