/**
 * Color Sampling and Pixel Extraction Utility for 2D Canvas
 * Implements high-fidelity background color detection for seamless whiteout overlays
 */

import { ColorSample } from '../types/pdf';

/**
 * Converts RGB numbers (0-255) to Hex string #RRGGBB
 */
export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Converts Hex string #RRGGBB or #RGB to RGB numbers (0-255)
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleanHex = hex.replace('#', '').trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  if (cleanHex.length !== 6) {
    return { r: 255, g: 255, b: 255 };
  }
  const r = parseInt(cleanHex.substring(0, 2), 16) || 0;
  const g = parseInt(cleanHex.substring(2, 4), 16) || 0;
  const b = parseInt(cleanHex.substring(4, 6), 16) || 0;
  return { r, g, b };
}

/**
 * Converts Hex to 0-1 range for pdf-lib rgb()
 */
export function hexToPdfRgb(hex: string): { r: number; g: number; b: number } {
  const { r, g, b } = hexToRgb(hex);
  return {
    r: r / 255,
    g: g / 255,
    b: b / 255,
  };
}

/**
 * Calculates luminance (0 to 1) of an RGB color
 */
export function getLuminance(r: number, g: number, b: number): number {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Samples a single point on a canvas
 */
export function samplePointColor(
  canvas: HTMLCanvasElement,
  x: number,
  y: number
): ColorSample {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 1 };
  }

  const px = Math.max(0, Math.min(canvas.width - 1, Math.floor(x)));
  const py = Math.max(0, Math.min(canvas.height - 1, Math.floor(y)));

  try {
    const pixel = ctx.getImageData(px, py, 1, 1).data;
    const r = pixel[0];
    const g = pixel[1];
    const b = pixel[2];
    const a = pixel[3] / 255;

    // Blend with white if transparent
    const finalR = Math.round(r * a + 255 * (1 - a));
    const finalG = Math.round(g * a + 255 * (1 - a));
    const finalB = Math.round(b * a + 255 * (1 - a));

    const hex = rgbToHex(finalR, finalG, finalB);
    const isWhite = finalR > 248 && finalG > 248 && finalB > 248;

    return {
      hex,
      rgb: { r: finalR, g: finalG, b: finalB },
      isWhite,
      confidence: 1,
    };
  } catch (err) {
    console.warn('Error reading pixel data from canvas:', err);
    return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 0 };
  }
}

/**
 * Samples the background color around a bounding box (Smart Background Extraction)
 * Samples the perimeter/corners of the box to avoid dark text and capture paper tone
 */
export function sampleRegionBackgroundColor(
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  width: number,
  height: number,
  margin = 4
): ColorSample {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 1 };
  }

  // Expand sampling area slightly around the text box
  const startX = Math.max(0, Math.floor(x - margin));
  const startY = Math.max(0, Math.floor(y - margin));
  const sampleW = Math.min(canvas.width - startX, Math.ceil(width + margin * 2));
  const sampleH = Math.min(canvas.height - startY, Math.ceil(height + margin * 2));

  if (sampleW <= 0 || sampleH <= 0) {
    return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 1 };
  }

  try {
    const imgData = ctx.getImageData(startX, startY, sampleW, sampleH);
    const data = imgData.data;
    
    // We collect background candidate pixels (focusing on perimeter or highest luminance)
    const samples: { r: number; g: number; b: number; lum: number }[] = [];

    // Sample along the 4 edges of the box (top, bottom, left, right)
    for (let px = 0; px < sampleW; px += 2) {
      // Top edge
      addPixelSample(data, sampleW, px, 0, samples);
      // Bottom edge
      addPixelSample(data, sampleW, px, sampleH - 1, samples);
    }

    for (let py = 0; py < sampleH; py += 2) {
      // Left edge
      addPixelSample(data, sampleW, 0, py, samples);
      // Right edge
      addPixelSample(data, sampleW, sampleW - 1, py, samples);
    }

    // Also sample 4 corners
    addPixelSample(data, sampleW, 0, 0, samples);
    addPixelSample(data, sampleW, sampleW - 1, 0, samples);
    addPixelSample(data, sampleW, 0, sampleH - 1, samples);
    addPixelSample(data, sampleW, sampleW - 1, sampleH - 1, samples);

    if (samples.length === 0) {
      return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 1 };
    }

    // Sort by luminance descending: background is almost always lighter than ink text
    samples.sort((a, b) => b.lum - a.lum);

    // Take top 60% brightest pixels to avoid any dark stroke hit on the boundary
    const topCount = Math.max(1, Math.floor(samples.length * 0.6));
    const topSamples = samples.slice(0, topCount);

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;

    for (const s of topSamples) {
      sumR += s.r;
      sumG += s.g;
      sumB += s.b;
    }

    const avgR = Math.round(sumR / topCount);
    const avgG = Math.round(sumG / topCount);
    const avgB = Math.round(sumB / topCount);

    const hex = rgbToHex(avgR, avgG, avgB);
    const isWhite = avgR > 248 && avgG > 248 && avgB > 248;

    return {
      hex,
      rgb: { r: avgR, g: avgG, b: avgB },
      isWhite,
      confidence: 0.95,
    };
  } catch (err) {
    console.warn('Could not extract background color from region:', err);
    return { hex: '#ffffff', rgb: { r: 255, g: 255, b: 255 }, isWhite: true, confidence: 0.5 };
  }
}

function addPixelSample(
  data: Uint8ClampedArray,
  width: number,
  x: number,
  y: number,
  samples: { r: number; g: number; b: number; lum: number }[]
) {
  const index = (y * width + x) * 4;
  if (index >= 0 && index < data.length) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const a = data[index + 3] / 255;
    
    // Alpha blending with white paper
    const finalR = Math.round(r * a + 255 * (1 - a));
    const finalG = Math.round(g * a + 255 * (1 - a));
    const finalB = Math.round(b * a + 255 * (1 - a));
    const lum = getLuminance(finalR, finalG, finalB);

    samples.push({ r: finalR, g: finalG, b: finalB, lum });
  }
}

/**
 * Standard palette presets for quick paper selection
 */
export const PAPER_COLOR_PRESETS = [
  { name: 'Blanco Puro', hex: '#FFFFFF', description: 'Papel blanco estándar' },
  { name: 'Blanco Cálido / Hueso', hex: '#FAF9F6', description: 'Papel con tono cálido' },
  { name: 'Marfil / Crema', hex: '#FDFBF7', description: 'Papel marfil sutil' },
  { name: 'Papel Reciclado / Crema', hex: '#F5F2EB', description: 'Documentos escaneados o papel natural' },
  { name: 'Gris Claro', hex: '#F3F4F6', description: 'Encabezados o tablas con fondo sombreado' },
  { name: 'Amarillo Nota', hex: '#FEF9C3', description: 'Resaltador o notas post-it' },
  { name: 'Azul Pálido', hex: '#EFF6FF', description: 'Fondos de contratos y sellos' },
];
