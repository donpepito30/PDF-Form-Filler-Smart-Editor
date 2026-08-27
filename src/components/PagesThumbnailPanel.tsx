/**
 * Pages Overview and Miniature Thumbnails Panel
 */

import React, { useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFPageInfo } from '../types/pdf';
import { FileText } from 'lucide-react';
import { renderPageToCanvas, cancelCanvasRender } from '../utils/pdfEngine';

interface PagesThumbnailPanelProps {
  pdfJsDoc: pdfjsLib.PDFDocumentProxy | null;
  pagesInfo: PDFPageInfo[];
  currentPageIndex: number;
  onSelectPage: (pageIndex: number) => void;
}

export const PagesThumbnailPanel: React.FC<PagesThumbnailPanelProps> = ({
  pdfJsDoc,
  pagesInfo,
  currentPageIndex,
  onSelectPage,
}) => {
  return (
    <div id="pages-thumbnail-panel" className="flex flex-col h-full bg-white select-none">
      <div className="p-4 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-semibold text-slate-800">Páginas del Documento</span>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {pagesInfo.length} {pagesInfo.length === 1 ? 'página' : 'páginas'}
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {pagesInfo.map((page, idx) => {
          const isCurrent = idx === currentPageIndex;

          return (
            <div
              key={page.pageIndex}
              id={`thumbnail-card-page-${idx + 1}`}
              onClick={() => onSelectPage(idx)}
              className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col items-center gap-2 group ${
                isCurrent
                  ? 'border-indigo-600 bg-indigo-50/30 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'border-slate-200 bg-slate-50/50 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {/* Thumbnail Mini-Card */}
              <div className="relative w-36 h-48 bg-white border border-slate-300 rounded shadow-xs overflow-hidden flex items-center justify-center">
                <ThumbnailCanvas
                  pdfJsDoc={pdfJsDoc}
                  pageNumber={idx + 1}
                />
              </div>

              {/* Page Number Label */}
              <div className="flex items-center justify-between w-full px-2">
                <span className={`text-xs font-medium ${isCurrent ? 'text-indigo-600 font-bold' : 'text-slate-600'}`}>
                  Página {idx + 1}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {Math.round(page.width)} × {Math.round(page.height)} pt
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const ThumbnailCanvas: React.FC<{ pdfJsDoc: pdfjsLib.PDFDocumentProxy | null; pageNumber: number }> = ({
  pdfJsDoc,
  pageNumber,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!pdfJsDoc || !canvasRef.current) return;
    if (pageNumber < 1 || pageNumber > pdfJsDoc.numPages) return;
    const canvas = canvasRef.current;

    renderPageToCanvas(pdfJsDoc, pageNumber, canvas, 0.22).catch((err: any) => {
      if (err?.name !== 'RenderingCancelledException' && !err?.message?.includes('cancelled') && !err?.message?.includes('Cancelling')) {
        console.warn('Error rendering page thumbnail:', err);
      }
    });

    return () => {
      cancelCanvasRender(canvas);
    };
  }, [pdfJsDoc, pageNumber]);

  return <canvas ref={canvasRef} className="max-w-full max-h-full block object-contain pointer-events-none" />;
};
