/**
 * PDF Engine: High-performance Client-Side PDF Processing
 * Implements Mozilla PDF.js for rendering/text extraction
 * and PDF-lib for AcroForm manipulation, smart whiteout overlays, and binary export
 */

import * as pdfjsLib from 'pdfjs-dist';
// @ts-expect-error Vite URL import for web worker
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { 
  PDFDocument, 
  rgb, 
  StandardFonts, 
  PDFTextField, 
  PDFCheckBox, 
  PDFRadioGroup, 
  PDFDropdown, 
  PDFOptionList,
  PDFDict,
} from 'pdf-lib';
import { 
  AcroFormField, 
  AcroFormFieldType, 
  ExtractedTextItem, 
  PDFPageInfo, 
  SmartOverlay, 
  ExportOptions, 
  PDFFontFamily 
} from '../types/pdf';
import { hexToPdfRgb } from './colorSampler';
import { topLeftToPdfLibCoords } from './coordinateTransform';

// Configure PDF.js worker with local same-origin Vite asset
try {
  if (typeof window !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;
  }
} catch (e) {
  console.warn('PDF.js worker setup fallback:', e);
}

/**
 * Normalizes Uint8Array / ArrayBuffer, creates an isolated zero-offset buffer copy,
 * checks for detached buffers, and detects & aligns the %PDF- header signature.
 */
export function normalizePdfBytes(data: Uint8Array | ArrayBuffer): Uint8Array {
  if (!data) {
    return new Uint8Array(0);
  }

  let uint8: Uint8Array;
  if (data instanceof Uint8Array) {
    if (!data.buffer || data.buffer.byteLength === 0 || (data.buffer as any).detached) {
      return new Uint8Array(0);
    }
    // Always create a clean isolated slice copy to guarantee memory independence
    uint8 = new Uint8Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
  } else {
    if (data.byteLength === 0 || (data as any).detached) {
      return new Uint8Array(0);
    }
    uint8 = new Uint8Array(data.slice(0));
  }

  // Detect and align %PDF- header (0x25, 0x50, 0x44, 0x46)
  if (uint8.length >= 4) {
    let headerOffset = -1;
    for (let i = 0; i < Math.min(uint8.length - 4, 2048); i++) {
      if (
        uint8[i] === 0x25 && // %
        uint8[i + 1] === 0x50 && // P
        uint8[i + 2] === 0x44 && // D
        uint8[i + 3] === 0x46    // F
      ) {
        headerOffset = i;
        break;
      }
    }

    if (headerOffset > 0) {
      uint8 = new Uint8Array(uint8.buffer.slice(headerOffset));
    }
  }

  return uint8;
}

/**
 * Loads a PDF document using PDF.js for rendering and inspection.
 * Uses a dedicated memory clone so PDF.js worker transfer does NOT detach the caller's ArrayBuffer.
 */
export async function loadPdfJsDocument(data: Uint8Array | ArrayBuffer): Promise<pdfjsLib.PDFDocumentProxy> {
  const version = pdfjsLib.version || '6.2.108';
  const cleanBytes = normalizePdfBytes(data);

  if (cleanBytes.length === 0) {
    throw new Error('El archivo PDF está vacío o no contiene datos válidos.');
  }

  // Pass a dedicated slice copy to PDF.js so worker transfer doesn't detach cleanBytes
  const workerCopy = new Uint8Array(cleanBytes.slice());

  const loadingTask = pdfjsLib.getDocument({
    data: workerCopy,
    cMapUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/standard_fonts/`,
    useSystemFonts: false,
    verbosity: 0,
  });

  return await loadingTask.promise;
}

/**
 * Retrieves basic page information (dimensions, rotation) for all pages
 */
export async function getDocumentPagesInfo(pdfDoc: pdfjsLib.PDFDocumentProxy): Promise<PDFPageInfo[]> {
  const pagesInfo: PDFPageInfo[] = [];
  for (let i = 1; i <= pdfDoc.numPages; i++) {
    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: 1.0 });
    pagesInfo.push({
      pageIndex: i - 1,
      pageNumber: i,
      width: viewport.width,
      height: viewport.height,
      rotation: viewport.rotation,
    });
  }
  return pagesInfo;
}

interface CanvasRenderState {
  currentTask: pdfjsLib.RenderTask | null;
  latestRenderId: number;
}

const canvasRenderStates = new WeakMap<HTMLCanvasElement, CanvasRenderState>();

function getCanvasRenderState(canvas: HTMLCanvasElement): CanvasRenderState {
  let state = canvasRenderStates.get(canvas);
  if (!state) {
    state = { currentTask: null, latestRenderId: 0 };
    canvasRenderStates.set(canvas, state);
  }
  return state;
}

/**
 * Cancels any ongoing render operation on the given canvas
 */
export function cancelCanvasRender(canvas: HTMLCanvasElement): void {
  const state = canvasRenderStates.get(canvas);
  if (state) {
    state.latestRenderId++;
    if (state.currentTask) {
      try {
        state.currentTask.cancel();
      } catch {
        // ignore cancellation exception
      }
      state.currentTask = null;
    }
  }
}

/**
 * Renders a specific PDF page onto an HTML Canvas with HiDPI support and safe concurrent render cancellation
 */
export async function renderPageToCanvas(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  scale = 1.0
): Promise<{ width: number; height: number }> {
  const state = getCanvasRenderState(canvas);
  const renderId = ++state.latestRenderId;

  // 1. Cancel and wait for any previous render task on this canvas
  if (state.currentTask) {
    try {
      state.currentTask.cancel();
    } catch {
      // ignore
    }
    try {
      await state.currentTask.promise;
    } catch {
      // Expected RenderingCancelledException when cancelled
    }
  }

  // If a newer render request arrived while waiting for cancellation, exit immediately
  if (state.latestRenderId !== renderId) {
    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale });
    return { width: viewport.width, height: viewport.height };
  }

  const page = await pdfDoc.getPage(pageNumber);

  // Check again after asynchronous getPage
  if (state.latestRenderId !== renderId) {
    const viewport = page.getViewport({ scale });
    return { width: viewport.width, height: viewport.height };
  }

  const viewport = page.getViewport({ scale });
  
  // Use device pixel ratio for crisp rendering
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  canvas.style.width = `${Math.floor(viewport.width)}px`;
  canvas.style.height = `${Math.floor(viewport.height)}px`;

  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) throw new Error('Cannot get 2d context for PDF rendering');

  ctx.save();
  ctx.scale(dpr, dpr);

  const renderContext = {
    canvasContext: ctx,
    viewport: viewport,
  };

  // @ts-expect-error pdfjs-dist type compatibility
  const renderTask = page.render(renderContext);
  state.currentTask = renderTask;

  try {
    await renderTask.promise;
  } catch (err: any) {
    if (err?.name === 'RenderingCancelledException' || err?.message?.includes('cancelled') || err?.message?.includes('Cancelling')) {
      // Render was cancelled cleanly; do not throw
      return { width: viewport.width, height: viewport.height };
    }
    throw err;
  } finally {
    if (state.currentTask === renderTask) {
      state.currentTask = null;
    }
    try {
      ctx.restore();
    } catch {
      // ignore
    }
  }

  return {
    width: viewport.width,
    height: viewport.height,
  };
}

/**
 * Extracts text items from a PDF page with bounding boxes in PDF points
 * Enables 1-click text selection and automated whiteout + replace
 */
export async function extractPageTextContent(
  pdfDoc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number
): Promise<ExtractedTextItem[]> {
  const page = await pdfDoc.getPage(pageNumber);
  const viewport = page.getViewport({ scale: 1.0 });
  const textContent = await page.getTextContent();
  const pageHeight = viewport.height;
  const items: ExtractedTextItem[] = [];

  for (let i = 0; i < textContent.items.length; i++) {
    const item = textContent.items[i] as {
      str: string;
      transform: number[];
      width: number;
      height: number;
      fontName?: string;
    };
    
    if (!item.str || item.str.trim() === '') continue;

    // Transform matrix: [scaleX, skewY, skewX, scaleY, transX, transY]
    const [, , , scaleY, transX, transY] = item.transform;
    const fontSize = Math.abs(scaleY) || 12;
    const itemWidth = item.width || (item.str.length * fontSize * 0.55);
    const itemHeight = item.height || fontSize;

    // Convert from PDF bottom-left to top-left coordinate system
    const x = transX;
    const y = pageHeight - (transY + itemHeight);

    items.push({
      id: `text-${pageNumber}-${i}`,
      text: item.str,
      x: Math.max(0, x),
      y: Math.max(0, y),
      width: Math.max(8, itemWidth),
      height: Math.max(fontSize * 0.9, itemHeight),
      fontSize: Math.round(fontSize * 10) / 10,
      fontFamily: item.fontName || 'Helvetica',
      pageIndex: pageNumber - 1,
    });
  }

  return items;
}

/**
 * METHOD 2: Inspects and extracts AcroForm fields from a PDF using pdf-lib
 */
export async function extractAcroFormFields(fileBytes: Uint8Array): Promise<AcroFormField[]> {
  try {
    const cleanBytes = normalizePdfBytes(fileBytes);
    if (cleanBytes.length === 0) {
      return [];
    }

    const pdfDoc = await PDFDocument.load(cleanBytes, { 
      ignoreEncryption: true, 
      updateMetadata: false, 
      capNumbers: true, 
      throwOnInvalidObject: false 
    });

    let form;
    try {
      form = pdfDoc.getForm();
    } catch {
      // Document does not have an AcroForm root dictionary (standard flat PDF)
      return [];
    }

    let fields;
    try {
      fields = form.getFields();
    } catch {
      return [];
    }

    if (!fields || fields.length === 0) {
      return [];
    }

    const result: AcroFormField[] = [];
    const pages = pdfDoc.getPages();

    for (const field of fields) {
      try {
        const name = field.getName();
        let type: AcroFormFieldType = 'unknown';
        let value: string | boolean | string[] = '';
        let options: string[] | undefined;
        let isReadOnly = false;
        let isRequired = false;
        let isMultiline = false;
        let maxLength: number | undefined;

        try { isReadOnly = field.isReadOnly(); } catch { /* ignore */ }
        try { isRequired = field.isRequired(); } catch { /* ignore */ }

        if (field instanceof PDFTextField) {
          type = 'text';
          try { value = field.getText() || ''; } catch { value = ''; }
          try { isMultiline = field.isMultiline(); } catch { isMultiline = false; }
          try { maxLength = field.getMaxLength(); } catch { maxLength = undefined; }
        } else if (field instanceof PDFCheckBox) {
          type = 'checkbox';
          try { value = field.isChecked(); } catch { value = false; }
        } else if (field instanceof PDFRadioGroup) {
          type = 'radio';
          try { value = field.getSelected() || ''; } catch { value = ''; }
          try { options = field.getOptions(); } catch { options = []; }
        } else if (field instanceof PDFDropdown) {
          type = 'dropdown';
          try {
            const selected = field.getSelected();
            value = selected && selected.length > 0 ? selected[0] : '';
          } catch {
            value = '';
          }
          try { options = field.getOptions(); } catch { options = []; }
        } else if (field instanceof PDFOptionList) {
          type = 'optionlist';
          try { value = field.getSelected() || []; } catch { value = []; }
          try { options = field.getOptions(); } catch { options = []; }
        } else {
          type = 'button';
        }

        // Try to determine which page and rect this field belongs to
        let pageIndex = 0;
        let rect: { x: number; y: number; width: number; height: number } | undefined;

        try {
          const widgets = field.acroField.getWidgets();
          if (widgets && widgets.length > 0) {
            const widget = widgets[0];
            const rectArray = widget.getRectangle();
            if (rectArray) {
              // Find which page contains this widget
              const widgetRef = widget.dict;
              for (let pIdx = 0; pIdx < pages.length; pIdx++) {
                const p = pages[pIdx];
                const annots = p.node.Annots();
                if (annots) {
                  for (let aIdx = 0; aIdx < annots.size(); aIdx++) {
                    const annotRef = annots.get(aIdx);
                    if (annotRef === widgetRef || (annotRef instanceof PDFDict && annotRef.toString() === widgetRef.toString())) {
                      pageIndex = pIdx;
                      break;
                    }
                  }
                }
              }

              const targetPage = pages[pageIndex] || pages[0];
              const pageHeight = targetPage ? targetPage.getHeight() : 842;
              const [x1, y1, x2, y2] = [
                rectArray.x,
                rectArray.y,
                rectArray.x + rectArray.width,
                rectArray.y + rectArray.height,
              ];
              const w = Math.abs(x2 - x1);
              const h = Math.abs(y2 - y1);
              const topY = pageHeight - (Math.min(y1, y2) + h);

              rect = {
                x: Math.min(x1, x2),
                y: topY,
                width: w,
                height: h,
              };
            }
          }
        } catch {
          // Ignore rect calculation fallback
        }

        result.push({
          name,
          type,
          value,
          options,
          pageIndex,
          rect,
          isReadOnly,
          isRequired,
          isMultiline,
          maxLength,
        });
      } catch {
        // Ignore single field parsing issues
      }
    }

    return result;
  } catch {
    // Normal flat PDF without AcroForm dictionaries
    return [];
  }
}

/**
 * Maps standard font name to pdf-lib StandardFonts
 */
function getStandardFontName(fontFamily: PDFFontFamily): StandardFonts {
  switch (fontFamily) {
    case 'Helvetica-Bold': return StandardFonts.HelveticaBold;
    case 'Helvetica-Oblique': return StandardFonts.HelveticaOblique;
    case 'Times-Roman': return StandardFonts.TimesRoman;
    case 'Times-Bold': return StandardFonts.TimesRomanBold;
    case 'Times-Italic': return StandardFonts.TimesRomanItalic;
    case 'Courier': return StandardFonts.Courier;
    case 'Courier-Bold': return StandardFonts.CourierBold;
    case 'Courier-Oblique': return StandardFonts.CourierOblique;
    case 'Helvetica':
    default:
      return StandardFonts.Helvetica;
  }
}

/**
 * Generates and saves the final edited PDF with:
 * 1. Updated AcroForm binary values
 * 2. High-fidelity whiteout patches & smart text overlays
 * 3. Flattening option
 */
export async function generateEditedPdf(
  fileBytes: Uint8Array,
  acroFields: AcroFormField[],
  overlays: SmartOverlay[],
  options: ExportOptions
): Promise<Uint8Array> {
  const cleanBytes = normalizePdfBytes(fileBytes);
  const pdfDoc = await PDFDocument.load(cleanBytes, { 
    ignoreEncryption: true, 
    updateMetadata: false, 
    capNumbers: true, 
    throwOnInvalidObject: false 
  });
  
  let form = null;
  try {
    form = pdfDoc.getForm();
  } catch {
    form = null;
  }

  const pages = pdfDoc.getPages();

  // 1. UPDATE ACROFORM FIELDS
  if (form && acroFields.length > 0) {
    for (const f of acroFields) {
      try {
        const field = form.getFieldMaybe(f.name);
        if (!field) continue;

        if (field instanceof PDFTextField && typeof f.value === 'string') {
          field.setText(f.value);
        } else if (field instanceof PDFCheckBox && typeof f.value === 'boolean') {
          if (f.value) field.check();
          else field.uncheck();
        } else if (field instanceof PDFRadioGroup && typeof f.value === 'string' && f.value) {
          field.select(f.value);
        } else if (field instanceof PDFDropdown && typeof f.value === 'string' && f.value) {
          field.select(f.value);
        } else if (field instanceof PDFOptionList && Array.isArray(f.value)) {
          for (const v of f.value) {
            field.select(v);
          }
        }
      } catch (e) {
        console.warn(`Error updating field "${f.name}":`, e);
      }
    }
  }

  // 2. EMBED STANDARD FONTS
  const fontCache: { [key: string]: any } = {};
  const getFont = async (fontName: PDFFontFamily) => {
    const stdFont = getStandardFontName(fontName);
    if (!fontCache[stdFont]) {
      fontCache[stdFont] = await pdfDoc.embedFont(stdFont);
    }
    return fontCache[stdFont];
  }

  // 3. PROCESS SMART OVERLAYS AND WHITEOUT PATCHES
  for (const overlay of overlays) {
    const pageIdx = overlay.pageIndex;
    if (pageIdx < 0 || pageIdx >= pages.length) continue;

    const page = pages[pageIdx];
    const pageHeight = page.getHeight();

    const padding = overlay.padding ?? 2;
    const patchX = Math.max(0, overlay.x - padding);
    const patchY = Math.max(0, overlay.y - padding);
    const patchW = overlay.width + padding * 2;
    const patchH = overlay.height + padding * 2;

    const { rectX, rectY, rectWidth, rectHeight } = topLeftToPdfLibCoords(
      { x: patchX, y: patchY, width: patchW, height: patchH },
      pageHeight
    );

    // DRAW WHITEOUT / BACKGROUND PATCH
    const bgOpacity = overlay.backgroundOpacity ?? 1.0;
    if (bgOpacity > 0 && overlay.backgroundColor) {
      const bgRgb = hexToPdfRgb(overlay.backgroundColor);
      page.drawRectangle({
        x: rectX,
        y: rectY,
        width: rectWidth,
        height: rectHeight,
        color: rgb(bgRgb.r, bgRgb.g, bgRgb.b),
        opacity: bgOpacity,
      });
    }

    // DRAW BORDER IF DEFINED
    if (overlay.hasBorder && overlay.borderColor && overlay.borderWidth) {
      const borderRgb = hexToPdfRgb(overlay.borderColor);
      page.drawRectangle({
        x: rectX,
        y: rectY,
        width: rectWidth,
        height: rectHeight,
        borderColor: rgb(borderRgb.r, borderRgb.g, borderRgb.b),
        borderWidth: overlay.borderWidth,
      });
    }

    // HANDLE SIGNATURE OVERLAYS
    if (overlay.type === 'signature' && overlay.signatureDataUrl) {
      try {
        const cleanBase64 = overlay.signatureDataUrl.split(',')[1] || overlay.signatureDataUrl;
        const imageBytes = Uint8Array.from(atob(cleanBase64), c => c.charCodeAt(0));
        let image;
        if (overlay.signatureDataUrl.includes('image/jpeg') || overlay.signatureDataUrl.includes('image/jpg')) {
          image = await pdfDoc.embedJpg(imageBytes);
        } else {
          image = await pdfDoc.embedPng(imageBytes);
        }
        page.drawImage(image, {
          x: rectX + padding,
          y: rectY + padding,
          width: overlay.width,
          height: overlay.height,
        });
      } catch (err) {
        console.warn('Error embedding signature image into PDF:', err);
      }
      continue;
    }

    // HANDLE CHECKMARK OVERLAYS
    if (overlay.type === 'checkmark') {
      const isChecked = overlay.isChecked ?? true;
      if (isChecked) {
        const checkFont = await getFont('Helvetica-Bold');
        const checkColor = hexToPdfRgb(overlay.textColor || '#000000');
        const size = Math.min(overlay.width, overlay.height) * 0.85;
        const symbol = overlay.checkmarkStyle === 'cross' ? 'X' : '✓';
        page.drawText(symbol, {
          x: rectX + (overlay.width - size) / 2,
          y: rectY + (overlay.height - size) / 2 + size * 0.15,
          size: size,
          font: checkFont,
          color: rgb(checkColor.r, checkColor.g, checkColor.b),
        });
      }
      continue;
    }

    // HANDLE RICH TEXT OVERLAYS
    if (overlay.type === 'rich-text' && overlay.content?.blocks) {
      const defaultFontSize = overlay.fontSize || 12;
      const lineSpacing = overlay.lineSpacing || 1.2;
      let currentLineY = rectY + rectHeight - padding - (defaultFontSize * 0.95);

      for (const block of overlay.content.blocks) {
        if (!block.text) continue;
        const mark = block.marks[0] || {};
        
        let blockFontFamily: PDFFontFamily = overlay.fontFamily || 'Helvetica';
        if (mark.bold && mark.italic) {
          blockFontFamily = 'Helvetica-Oblique';
        } else if (mark.bold || block.type === 'heading') {
          blockFontFamily = 'Helvetica-Bold';
        } else if (mark.italic || block.type === 'quote') {
          blockFontFamily = 'Helvetica-Oblique';
        }

        const font = await getFont(blockFontFamily);
        const colorHex = mark.color || overlay.textColor || '#000000';
        const colorRgb = hexToPdfRgb(colorHex);
        
        let blockFontSize = defaultFontSize;
        let prefixText = '';

        if (block.type === 'heading') {
          blockFontSize = Math.round(defaultFontSize * 1.25);
        } else if (block.type === 'quote') {
          prefixText = '"';
        } else if (block.type === 'list') {
          prefixText = '• ';
        }

        const textToDraw = prefixText ? `${prefixText}${block.text}${block.type === 'quote' ? '"' : ''}` : block.text;
        const blockLineHeight = blockFontSize * lineSpacing;

        page.drawText(textToDraw, {
          x: rectX + padding,
          y: currentLineY,
          size: blockFontSize,
          font: font,
          color: rgb(colorRgb.r, colorRgb.g, colorRgb.b),
        });

        currentLineY -= blockLineHeight;
      }
      continue;
    }

    // DRAW TEXT (For 'text', 'smart-replace', 'date', etc.)
    if (overlay.text && overlay.text.trim() !== '') {
      const font = await getFont(overlay.fontFamily || 'Helvetica');
      const textColor = hexToPdfRgb(overlay.textColor || '#000000');
      const fontSize = overlay.fontSize || 12;
      const lineHeight = overlay.lineHeight ? overlay.lineHeight * fontSize : fontSize * 1.2;

      // Handle multi-line text splitting
      const lines = overlay.text.split('\n');
      
      for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
        const lineText = lines[lineIdx];
        if (!lineText) continue;

        let textX = rectX + padding;
        const textY = rectY + rectHeight - padding - (fontSize * 0.95) - (lineIdx * lineHeight);

        // Alignment calculations
        if (overlay.textAlign === 'center' || overlay.textAlign === 'right') {
          const textWidth = font.widthOfTextAtSize(lineText, fontSize);
          if (overlay.textAlign === 'center') {
            textX = rectX + (rectWidth - textWidth) / 2;
          } else if (overlay.textAlign === 'right') {
            textX = rectX + rectWidth - padding - textWidth;
          }
        }

        page.drawText(lineText, {
          x: textX,
          y: textY,
          size: fontSize,
          font: font,
          color: rgb(textColor.r, textColor.g, textColor.b),
        });
      }
    }
  }

  // 4. FLATTEN ACROFORMS IF REQUESTED
  if (options.flatten && form) {
    try {
      form.flatten();
    } catch (e) {
      console.warn('Could not flatten AcroForm:', e);
    }
  }

  return await pdfDoc.save();
}

/**
 * Triggers a browser download of the generated PDF
 */
export function downloadPdfFile(bytes: Uint8Array, fileName: string) {
  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
