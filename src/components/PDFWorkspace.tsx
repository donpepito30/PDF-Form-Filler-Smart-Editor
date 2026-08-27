/**
 * Interactive PDF Workspace
 * High-resolution canvas rendering, Smart Overlay text detection, AcroForm inline layer, and live color sampling
 */

import React, { useRef, useEffect, useState, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  ToolMode, 
  SmartOverlay, 
  AcroFormField, 
  ExtractedTextItem, 
  PDFFontFamily, 
  PDFPageInfo 
} from '../types/pdf';
import { OverlayItem } from './OverlayItem';
import { renderPageToCanvas, extractPageTextContent, cancelCanvasRender } from '../utils/pdfEngine';
import { samplePointColor, sampleRegionBackgroundColor, rgbToHex } from '../utils/colorSampler';
import { screenToPdfPoints } from '../utils/coordinateTransform';
import { Sparkles, Pipette, Check, Loader2 } from 'lucide-react';

interface PDFWorkspaceProps {
  pdfJsDoc: pdfjsLib.PDFDocumentProxy | null;
  currentPageIndex: number;
  scale: number;
  pageInfo?: PDFPageInfo;
  toolMode: ToolMode;
  overlays: SmartOverlay[];
  acroFields: AcroFormField[];
  selectedOverlayId: string | null;
  activeFontFamily: PDFFontFamily;
  activeFontSize: number;
  activeTextColor: string;
  activeBgColor: string;
  onSelectOverlay: (id: string | null) => void;
  onAddOverlay: (overlay: SmartOverlay) => void;
  onUpdateOverlay: (overlay: SmartOverlay) => void;
  onDeleteOverlay: (id: string) => void;
  onDuplicateOverlay: (id: string) => void;
  onUpdateAcroField: (name: string, value: string | boolean | string[]) => void;
  onColorSampled: (hex: string) => void;
  onSwitchToSelectMode: () => void;
  onOpenRichTextEditor?: (overlay: SmartOverlay) => void;
}

export const PDFWorkspace: React.FC<PDFWorkspaceProps> = ({
  pdfJsDoc,
  currentPageIndex,
  scale,
  pageInfo,
  toolMode,
  overlays,
  acroFields,
  selectedOverlayId,
  activeFontFamily,
  activeFontSize,
  activeTextColor,
  activeBgColor,
  onSelectOverlay,
  onAddOverlay,
  onUpdateOverlay,
  onDeleteOverlay,
  onDuplicateOverlay,
  onUpdateAcroField,
  onColorSampled,
  onSwitchToSelectMode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  
  const [isRendering, setIsRendering] = useState(false);
  const [extractedTexts, setExtractedTexts] = useState<ExtractedTextItem[]>([]);
  const [hoveredTextItem, setHoveredTextItem] = useState<ExtractedTextItem | null>(null);
  
  // Drawing drag state
  const [isDrawingRect, setIsDrawingRect] = useState(false);
  const [dragStartPos, setDragStartPos] = useState<{ x: number; y: number } | null>(null);
  const [currentDragPos, setCurrentDragPos] = useState<{ x: number; y: number } | null>(null);

  // Live Eyedropper hover preview
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [hoverColorHex, setHoverColorHex] = useState<string | null>(null);

  const totalPages = pdfJsDoc?.numPages || 1;
  const safePageIndex = Math.max(0, Math.min(currentPageIndex, totalPages - 1));
  const currentPageNumber = safePageIndex + 1;

  // Render Page on Canvas
  const renderCurrentPage = useCallback(async () => {
    if (!pdfJsDoc || !canvasRef.current) return;
    if (currentPageNumber < 1 || currentPageNumber > pdfJsDoc.numPages) return;
    setIsRendering(true);

    try {
      await renderPageToCanvas(pdfJsDoc, currentPageNumber, canvasRef.current, scale);
      
      // Extract text content for Smart Replace
      const textItems = await extractPageTextContent(pdfJsDoc, currentPageNumber);
      setExtractedTexts(textItems);
    } catch (err: any) {
      if (err?.name !== 'RenderingCancelledException' && !err?.message?.includes('cancelled') && !err?.message?.includes('Cancelling')) {
        console.error('Error rendering PDF page:', err);
      }
    } finally {
      setIsRendering(false);
    }
  }, [pdfJsDoc, currentPageNumber, scale]);

  useEffect(() => {
    renderCurrentPage();
    return () => {
      if (canvasRef.current) {
        cancelCanvasRender(canvasRef.current);
      }
    };
  }, [renderCurrentPage]);

  // Page Dimensions
  const pageWidth = pageInfo?.width || 595;
  const pageHeight = pageInfo?.height || 842;
  const screenPageWidth = pageWidth * scale;
  const screenPageHeight = pageHeight * scale;

  // Filter overlays and acroFields for current page
  const currentPageOverlays = overlays.filter(o => o.pageIndex === currentPageIndex);
  const currentPageAcroFields = acroFields.filter(f => f.pageIndex === currentPageIndex && f.rect);

  // Handle Canvas Mouse Move for Eyedropper & Tooltips
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
      setCursorPos({ x: e.clientX, y: e.clientY });

      if (toolMode === 'eyedropper' || toolMode === 'smart-replace') {
        const sample = samplePointColor(canvasRef.current, x, y);
        setHoverColorHex(sample.hex);
      }
    } else {
      setCursorPos(null);
      setHoverColorHex(null);
    }

    if (isDrawingRect && dragStartPos) {
      setCurrentDragPos({ x, y });
    }
  };

  // Handle Workspace Mouse Down (Drawing or Placing)
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clickScreenX = e.clientX - rect.left;
    const clickScreenY = e.clientY - rect.top;

    // Check if clicked inside page canvas
    if (
      clickScreenX < 0 ||
      clickScreenX > rect.width ||
      clickScreenY < 0 ||
      clickScreenY > rect.height
    ) {
      onSelectOverlay(null);
      return;
    }

    // EYEDROPPER MODE
    if (toolMode === 'eyedropper') {
      const sample = samplePointColor(canvasRef.current, clickScreenX, clickScreenY);
      onColorSampled(sample.hex);
      onSwitchToSelectMode();
      return;
    }

    // CHECKMARK MODE
    if (toolMode === 'checkmark') {
      const pdfPt = screenToPdfPoints(clickScreenX, clickScreenY, scale);
      const newOverlay: SmartOverlay = {
        id: `chk-${Date.now()}`,
        pageIndex: currentPageIndex,
        x: Math.round(pdfPt.x - 8),
        y: Math.round(pdfPt.y - 8),
        width: 16,
        height: 16,
        type: 'checkmark',
        text: '✓',
        fontFamily: 'Helvetica-Bold',
        fontSize: 14,
        textColor: activeTextColor,
        textAlign: 'center',
        lineHeight: 1.2,
        backgroundColor: activeBgColor || '#ffffff',
        backgroundOpacity: 1,
        padding: 0,
        isChecked: true,
        checkmarkStyle: 'check',
      };
      onAddOverlay(newOverlay);
      onSwitchToSelectMode();
      return;
    }

    // WHITEOUT, TEXT, OR RICH-TEXT DRAG CREATION
    if (toolMode === 'whiteout' || toolMode === 'text' || toolMode === 'rich-text') {
      setIsDrawingRect(true);
      setDragStartPos({ x: clickScreenX, y: clickScreenY });
      setCurrentDragPos({ x: clickScreenX, y: clickScreenY });
      onSelectOverlay(null);
      return;
    }

    // SELECT MODE: Clicked background deselects
    if (toolMode === 'select') {
      onSelectOverlay(null);
    }
  };

  // Handle Mouse Up to finish drawing Box
  const handleMouseUp = () => {
    if (!isDrawingRect || !dragStartPos || !currentDragPos || !canvasRef.current) {
      setIsDrawingRect(false);
      setDragStartPos(null);
      setCurrentDragPos(null);
      return;
    }

    const startPt = screenToPdfPoints(dragStartPos.x, dragStartPos.y, scale);
    const endPt = screenToPdfPoints(currentDragPos.x, currentDragPos.y, scale);

    const minX = Math.min(startPt.x, endPt.x);
    const minY = Math.min(startPt.y, endPt.y);
    let w = Math.abs(endPt.x - startPt.x);
    let h = Math.abs(endPt.y - startPt.y);

    // If it was just a quick click without dragging, assign default size
    if (w < 10 || h < 10) {
      if (toolMode === 'text') {
        w = 140;
        h = 24;
      } else if (toolMode === 'rich-text') {
        w = 180;
        h = 60;
      } else {
        w = 100;
        h = 30;
      }
    }

    // Sample background color under the drawn rectangle
    const screenMinX = Math.min(dragStartPos.x, currentDragPos.x);
    const screenMinY = Math.min(dragStartPos.y, currentDragPos.y);
    const sampledColor = sampleRegionBackgroundColor(canvasRef.current, screenMinX, screenMinY, w * scale, h * scale);

    const isRichText = toolMode === 'rich-text';
    const newOverlay: SmartOverlay = {
      id: `ovl-${Date.now()}`,
      pageIndex: currentPageIndex,
      x: Math.round(minX),
      y: Math.round(minY),
      width: Math.round(w),
      height: Math.round(h),
      type: isRichText ? 'rich-text' : toolMode === 'text' ? 'text' : 'whiteout',
      text: isRichText ? 'Texto Enriquecido' : toolMode === 'text' ? 'Nuevo Texto' : '',
      fontFamily: activeFontFamily,
      fontSize: activeFontSize,
      textColor: activeTextColor,
      textAlign: 'left',
      lineHeight: 1.2,
      backgroundColor: sampledColor.hex || activeBgColor || '#ffffff',
      backgroundOpacity: 1,
      padding: 2,
      lineSpacing: 1.2,
      content: isRichText ? {
        blocks: [
          {
            id: `block-${Date.now()}-0`,
            type: 'paragraph',
            text: 'Párrafo de texto enriquecido...',
            marks: [{ color: activeTextColor || '#000000' }]
          }
        ]
      } : undefined,
    };

    onAddOverlay(newOverlay);
    if (isRichText && onOpenRichTextEditor) {
      onOpenRichTextEditor(newOverlay);
    }
    setIsDrawingRect(false);
    setDragStartPos(null);
    setCurrentDragPos(null);
    onSwitchToSelectMode();
  };

  // METHOD 1: Smart Replace clicked on existing extracted text
  const handleSmartReplaceText = (item: ExtractedTextItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!canvasRef.current) return;

    // Sample the exact background color around the text
    const sample = sampleRegionBackgroundColor(
      canvasRef.current,
      item.x * scale,
      item.y * scale,
      item.width * scale,
      item.height * scale
    );

    const newOverlay: SmartOverlay = {
      id: `smart-rep-${Date.now()}`,
      pageIndex: currentPageIndex,
      x: Math.round(item.x),
      y: Math.round(item.y),
      width: Math.round(item.width + 4),
      height: Math.round(item.height + 2),
      type: 'smart-replace',
      originalText: item.text,
      text: item.text,
      fontFamily: activeFontFamily,
      fontSize: Math.max(8, item.fontSize || activeFontSize),
      textColor: activeTextColor,
      textAlign: 'left',
      lineHeight: 1.2,
      backgroundColor: sample.hex || '#ffffff',
      backgroundOpacity: 1,
      padding: 2,
    };

    onAddOverlay(newOverlay);
    onSwitchToSelectMode();
  };

  return (
    <div
      id="pdf-workspace-viewport"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      className={`relative flex-1 overflow-auto bg-slate-200/60 p-8 flex items-center justify-center min-h-0 select-none ${
        toolMode === 'eyedropper' ? 'cursor-crosshair' :
        toolMode === 'smart-replace' ? 'cursor-pointer' :
        toolMode === 'whiteout' || toolMode === 'text' ? 'cursor-crosshair' :
        'cursor-default'
      }`}
    >
      {/* Floating Status Badge (Professional Polish) */}
      <div className="absolute bottom-4 right-4 bg-slate-900 text-white flex items-center px-3.5 py-2 rounded-lg shadow-xl gap-2.5 text-[10px] font-semibold tracking-wide border border-slate-700/80 z-30 select-none">
        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        <span>100% Client-Side • Smart Engine</span>
      </div>

      {/* Floating Eyedropper Magnifier / Color Preview */}
      {toolMode === 'eyedropper' && cursorPos && hoverColorHex && (
        <div
          id="eyedropper-live-tooltip"
          className="fixed pointer-events-none z-50 flex items-center gap-2 bg-slate-900/95 text-white px-2.5 py-1.5 rounded-lg shadow-xl border border-slate-700 text-xs font-mono"
          style={{
            left: `${cursorPos.x + 16}px`,
            top: `${cursorPos.y + 16}px`,
          }}
        >
          <div
            className="w-4 h-4 rounded-full border border-white/60 shadow-xs"
            style={{ backgroundColor: hoverColorHex }}
          />
          <span>{hoverColorHex.toUpperCase()}</span>
          <span className="text-[10px] text-slate-400 font-sans">Clic para muestrear</span>
        </div>
      )}

      {/* PDF Page Container with Paper Shadow */}
      <div
        id={`pdf-page-container-${currentPageNumber}`}
        className="relative bg-white shadow-2xl rounded-xs ring-1 ring-slate-900/10 transition-all"
        style={{
          width: `${screenPageWidth}px`,
          height: `${screenPageHeight}px`,
        }}
      >
        {/* Render Canvas */}
        <canvas
          id={`pdf-render-canvas-p${currentPageNumber}`}
          ref={canvasRef}
          className="absolute inset-0 block pointer-events-none"
        />

        {/* Loading Overlay */}
        {isRendering && (
          <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex items-center justify-center z-40">
            <div className="flex items-center gap-2 text-slate-600 font-medium text-xs bg-white px-3 py-2 rounded-lg shadow-md border border-slate-200">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              <span>Procesando página {currentPageNumber}...</span>
            </div>
          </div>
        )}

        {/* METHOD 1: Smart Text Extraction Layer (Visible when in smart-replace mode) */}
        {toolMode === 'smart-replace' && (
          <div id="smart-text-detection-layer" className="absolute inset-0 z-20 pointer-events-auto">
            {extractedTexts.map((item) => {
              const isHovered = hoveredTextItem?.id === item.id;
              return (
                <div
                  key={item.id}
                  id={`detected-text-${item.id}`}
                  onMouseEnter={() => setHoveredTextItem(item)}
                  onMouseLeave={() => setHoveredTextItem(null)}
                  onClick={(e) => handleSmartReplaceText(item, e)}
                  title={`Clic para editar: "${item.text}"`}
                  className={`absolute transition-all cursor-pointer rounded-xs ${
                    isHovered
                      ? 'bg-amber-400/25 ring-2 ring-amber-500 shadow-xs z-30'
                      : 'hover:bg-amber-400/20 ring-1 ring-amber-400/40'
                  }`}
                  style={{
                    left: `${item.x * scale - 2}px`,
                    top: `${item.y * scale - 2}px`,
                    width: `${item.width * scale + 4}px`,
                    height: `${item.height * scale + 4}px`,
                  }}
                >
                  {isHovered && (
                    <div className="absolute -top-7 left-0 bg-slate-900 text-white text-[11px] font-sans px-2 py-0.5 rounded shadow-lg whitespace-nowrap z-50 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-400" />
                      <span>Reemplazar con Parche</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* METHOD 2: Interactive AcroForm Fields Overlay Layer */}
        <div id="acroform-interactive-overlay-layer" className="absolute inset-0 z-10 pointer-events-auto">
          {currentPageAcroFields.map((field) => {
            if (!field.rect) return null;
            const fx = field.rect.x * scale;
            const fy = field.rect.y * scale;
            const fw = field.rect.width * scale;
            const fh = field.rect.height * scale;

            if (field.type === 'checkbox') {
              return (
                <div
                  key={field.name}
                  id={`acro-checkbox-${field.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateAcroField(field.name, !field.value);
                  }}
                  className="absolute cursor-pointer flex items-center justify-center bg-blue-50/30 hover:bg-blue-100/50 border border-blue-400/50 rounded-xs transition-colors"
                  style={{ left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px` }}
                  title={`Campo AcroForm: ${field.name}`}
                >
                  {field.value && <Check className="w-full h-full p-0.5 text-blue-800 stroke-[3]" />}
                </div>
              );
            }

            if (field.type === 'dropdown' && field.options) {
              return (
                <select
                  key={field.name}
                  id={`acro-dropdown-${field.name}`}
                  value={String(field.value || '')}
                  onChange={(e) => onUpdateAcroField(field.name, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bg-blue-50/40 hover:bg-blue-50/80 focus:bg-white border border-blue-300 focus:border-indigo-500 rounded-xs text-xs px-1 text-slate-800 outline-none transition-colors"
                  style={{ left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px` }}
                  title={`Campo AcroForm: ${field.name}`}
                >
                  {field.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              );
            }

            if (field.isMultiline) {
              return (
                <textarea
                  key={field.name}
                  id={`acro-textarea-${field.name}`}
                  value={String(field.value || '')}
                  onChange={(e) => onUpdateAcroField(field.name, e.target.value)}
                  onClick={(e) => e.stopPropagation()}
                  placeholder={field.name}
                  className="absolute bg-blue-50/30 hover:bg-blue-50/70 focus:bg-white border border-blue-300 focus:border-indigo-500 rounded-xs text-xs p-1 text-slate-800 outline-none resize-none transition-colors"
                  style={{ left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px` }}
                  title={`Campo AcroForm: ${field.name}`}
                />
              );
            }

            // Default Text Field
            return (
              <input
                key={field.name}
                id={`acro-input-${field.name}`}
                type="text"
                value={String(field.value || '')}
                onChange={(e) => onUpdateAcroField(field.name, e.target.value)}
                onClick={(e) => e.stopPropagation()}
                placeholder={field.name}
                className="absolute bg-blue-50/30 hover:bg-blue-50/70 focus:bg-white border border-blue-300 focus:border-indigo-500 rounded-xs text-xs px-1.5 text-slate-800 outline-none transition-colors"
                style={{ left: `${fx}px`, top: `${fy}px`, width: `${fw}px`, height: `${fh}px` }}
                title={`Campo AcroForm: ${field.name}`}
              />
            );
          })}
        </div>

        {/* Smart Overlays Layer */}
        {currentPageOverlays.map((overlay) => (
          <OverlayItem
            key={overlay.id}
            overlay={overlay}
            scale={scale}
            isSelected={selectedOverlayId === overlay.id}
            onSelect={() => onSelectOverlay(overlay.id)}
            onUpdate={onUpdateOverlay}
            onDelete={() => onDeleteOverlay(overlay.id)}
            onDuplicate={() => onDuplicateOverlay(overlay.id)}
            onOpenRichTextEditor={onOpenRichTextEditor}
            pageWidth={pageWidth}
            pageHeight={pageHeight}
          />
        ))}

        {/* Live Dragging Preview Box */}
        {isDrawingRect && dragStartPos && currentDragPos && (
          <div
            id="drag-creation-preview-box"
            className="absolute border-2 border-dashed border-indigo-500 bg-indigo-500/20 pointer-events-none z-40 rounded-xs"
            style={{
              left: `${Math.min(dragStartPos.x, currentDragPos.x)}px`,
              top: `${Math.min(dragStartPos.y, currentDragPos.y)}px`,
              width: `${Math.abs(currentDragPos.x - dragStartPos.x)}px`,
              height: `${Math.abs(currentDragPos.y - dragStartPos.y)}px`,
            }}
          />
        )}

      </div>
    </div>
  );
};
