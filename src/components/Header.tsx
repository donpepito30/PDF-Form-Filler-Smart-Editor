/**
 * Application Header
 * PDF file loader, sample templates, page navigator, zoom controls, and export CTA
 * Mobile-First Responsive Design with Touch Targets & Collapsible Controls
 */

import React, { useRef, useState } from 'react';
import { 
  FileUp, 
  Download, 
  ChevronLeft, 
  ChevronRight, 
  ZoomIn, 
  ZoomOut, 
  Sparkles, 
  ShieldCheck, 
  FileText, 
  ChevronDown,
  Menu,
  X
} from 'lucide-react';

interface HeaderProps {
  fileName: string;
  currentPageIndex: number;
  numPages: number;
  scale: number;
  hasFile: boolean;
  onPageChange: (pageIndex: number) => void;
  onZoomChange: (scale: number) => void;
  onFileUpload: (file: File) => void;
  onLoadSample: (sampleType: 'acroform' | 'invoice' | 'certificate') => void;
  onOpenDownloadModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  fileName,
  currentPageIndex,
  numPages,
  scale,
  hasFile,
  onPageChange,
  onZoomChange,
  onFileUpload,
  onLoadSample,
  onOpenDownloadModal,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showSampleDropdown, setShowSampleDropdown] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
    }
    e.target.value = '';
  };

  return (
    <header id="app-main-header" className="bg-white text-slate-900 border-b border-slate-200 shadow-2xs select-none shrink-0 z-30">
      {/* Container with max-width on large desktop screens */}
      <div className="w-full max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center justify-between gap-2 sm:gap-3">
        
        {/* Brand Logo & File Title */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs shrink-0">
            <FileText className="w-5 h-5 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <h1 className="text-xs sm:text-sm md:text-base font-bold tracking-tight text-slate-900 truncate">
                PDF Form Filler & Smart Editor
              </h1>
              <span className="hidden md:flex bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px] font-semibold px-2 py-0.5 rounded-full items-center gap-1 shrink-0">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                100% Client-Side
              </span>
            </div>
            <span className="text-[11px] sm:text-xs text-slate-500 font-medium block truncate max-w-[140px] xs:max-w-[180px] sm:max-w-xs md:max-w-sm">
              {fileName || 'Sin archivo cargado'}
            </span>
          </div>
        </div>

        {/* Desktop Controls (Visible >= 1024px lg breakpoint) */}
        <div className="hidden lg:flex items-center gap-3">
          
          {/* Upload & Sample Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              id="upload-pdf-btn"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 shadow-2xs transition-colors"
            >
              <FileUp className="w-4 h-4 text-indigo-600" />
              <span>Cargar PDF</span>
            </button>
            <input
              id="pdf-file-input"
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf,application/x-pdf"
              onChange={handleFileChange}
              className="hidden"
            />

            {/* Sample Templates Dropdown */}
            <div className="relative">
              <button
                id="sample-templates-dropdown-btn"
                onClick={() => setShowSampleDropdown(!showSampleDropdown)}
                className="min-h-[40px] flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200 shadow-2xs transition-colors"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Muestras</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {showSampleDropdown && (
                <div
                  id="sample-templates-menu"
                  className="absolute right-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50 text-xs text-slate-800 animate-in fade-in zoom-in-95 duration-100"
                >
                  <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    Cargar Documento de Prueba
                  </div>
                  
                  <button
                    id="load-sample-acroform-btn"
                    onClick={() => {
                      onLoadSample('acroform');
                      setShowSampleDropdown(false);
                    }}
                    className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
                  >
                    <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-800 block">Formulario Oficial (AcroForm)</span>
                      <span className="text-[10px] text-slate-500 block">Campos nativos, listas, checkboxes</span>
                    </div>
                  </button>

                  <button
                    id="load-sample-invoice-btn"
                    onClick={() => {
                      onLoadSample('invoice');
                      setShowSampleDropdown(false);
                    }}
                    className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
                  >
                    <div className="w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-800 block">Factura Comercial (Plano)</span>
                      <span className="text-[10px] text-slate-500 block">Editar importes y texto con Smart Parche</span>
                    </div>
                  </button>

                  <button
                    id="load-sample-certificate-btn"
                    onClick={() => {
                      onLoadSample('certificate');
                      setShowSampleDropdown(false);
                    }}
                    className="w-full px-3 py-2.5 text-left hover:bg-slate-50 flex items-start gap-2.5 transition-colors"
                  >
                    <div className="w-2 h-2 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <div>
                      <span className="font-semibold text-slate-800 block">Certificado de Logro</span>
                      <span className="text-[10px] text-slate-500 block">Reemplazar nombres y estampar firmas</span>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center: Page Selector & Zoom */}
          {hasFile && (
            <div className="flex items-center gap-2">
              
              {/* Page Navigation */}
              <div className="flex items-center gap-1 bg-slate-100/90 px-2 py-1 rounded-lg border border-slate-200/80 text-xs">
                <button
                  id="prev-page-btn"
                  onClick={() => onPageChange(Math.max(0, currentPageIndex - 1))}
                  disabled={currentPageIndex <= 0}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-white/60 transition-colors"
                  title="Página Anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <span className="font-medium text-slate-600 px-1 text-xs whitespace-nowrap">
                  Pág <strong className="text-slate-900 font-mono">{currentPageIndex + 1}</strong> / <span className="font-mono">{numPages}</span>
                </span>

                <button
                  id="next-page-btn"
                  onClick={() => onPageChange(Math.min(numPages - 1, currentPageIndex + 1))}
                  disabled={currentPageIndex >= numPages - 1}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30 rounded hover:bg-white/60 transition-colors"
                  title="Página Siguiente"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1 bg-slate-100/90 px-2 py-1 rounded-lg border border-slate-200/80 text-xs">
                <button
                  id="zoom-out-btn"
                  onClick={() => onZoomChange(Math.max(0.4, Math.round((scale - 0.15) * 100) / 100))}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-white/60 transition-colors"
                  title="Reducir Zoom"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>

                <span className="font-mono text-slate-700 font-semibold px-1 text-xs">
                  {Math.round(scale * 100)}%
                </span>

                <button
                  id="zoom-in-btn"
                  onClick={() => onZoomChange(Math.min(3.0, Math.round((scale + 0.15) * 100) / 100))}
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center p-1 text-slate-500 hover:text-slate-900 rounded hover:bg-white/60 transition-colors"
                  title="Aumentar Zoom"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                <button
                  id="zoom-reset-btn"
                  onClick={() => onZoomChange(1.0)}
                  className="px-2 py-1 text-[11px] text-slate-600 font-semibold hover:text-slate-900 hover:bg-white/80 rounded transition-colors"
                  title="Restablecer a 100%"
                >
                  100%
                </button>
              </div>

            </div>
          )}

          {/* Primary Download CTA */}
          <button
            id="main-download-pdf-btn"
            onClick={onOpenDownloadModal}
            disabled={!hasFile}
            className="min-h-[40px] flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-98 shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Descargar PDF</span>
          </button>
        </div>

        {/* Mobile & Tablet Top Right Quick Actions + Hamburger Toggle (< 1024px) */}
        <div className="flex lg:hidden items-center gap-1.5">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[44px] min-w-[44px] px-3 py-2 bg-indigo-50 text-indigo-700 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border border-indigo-200"
            title="Cargar PDF"
          >
            <FileUp className="w-4 h-4" />
            <span className="hidden xs:inline">Cargar</span>
          </button>

          <button
            id="mobile-download-btn-header"
            onClick={onOpenDownloadModal}
            disabled={!hasFile}
            className="min-h-[44px] min-w-[44px] px-3 py-2 bg-indigo-600 text-white disabled:opacity-40 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs"
            title="Descargar PDF"
          >
            <Download className="w-4 h-4" />
            <span className="hidden xs:inline">Descargar</span>
          </button>

          <button
            id="mobile-menu-toggle-btn"
            onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 text-slate-700 hover:bg-slate-100 rounded-xl border border-slate-200"
            aria-label="Abrir menú"
          >
            {isMobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

      </div>

      {/* Mobile Menu Collapse Drawer (< 1024px) */}
      {isMobileNavOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-slate-50 px-4 py-3 space-y-3 animate-in slide-in-from-top-2 duration-150">
          
          {/* Mobile Page Navigation & Zoom Row */}
          {hasFile && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white rounded-xl border border-slate-200 shadow-2xs">
              
              {/* Page Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onPageChange(Math.max(0, currentPageIndex - 1))}
                  disabled={currentPageIndex <= 0}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-700 disabled:opacity-30 rounded-lg hover:bg-slate-100"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs font-semibold text-slate-800 px-1">
                  Pág {currentPageIndex + 1} de {numPages}
                </span>
                <button
                  onClick={() => onPageChange(Math.min(numPages - 1, currentPageIndex + 1))}
                  disabled={currentPageIndex >= numPages - 1}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-700 disabled:opacity-30 rounded-lg hover:bg-slate-100"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onZoomChange(Math.max(0.4, Math.round((scale - 0.15) * 100) / 100))}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <ZoomOut className="w-5 h-5" />
                </button>
                <span className="font-mono text-xs font-bold text-slate-800 px-1">
                  {Math.round(scale * 100)}%
                </span>
                <button
                  onClick={() => onZoomChange(Math.min(3.0, Math.round((scale + 0.15) * 100) / 100))}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-700 rounded-lg hover:bg-slate-100"
                >
                  <ZoomIn className="w-5 h-5" />
                </button>
              </div>

            </div>
          )}

          {/* Mobile Sample Documents List */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">
              Plantillas de Muestra
            </div>
            <div className="divide-y divide-slate-100">
              <button
                onClick={() => {
                  onLoadSample('acroform');
                  setIsMobileNavOpen(false);
                }}
                className="w-full min-h-[44px] px-3 py-2.5 text-left text-xs font-semibold text-slate-800 flex items-center justify-between hover:bg-slate-50"
              >
                <span>Formulario Oficial AcroForm</span>
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
              </button>
              <button
                onClick={() => {
                  onLoadSample('invoice');
                  setIsMobileNavOpen(false);
                }}
                className="w-full min-h-[44px] px-3 py-2.5 text-left text-xs font-semibold text-slate-800 flex items-center justify-between hover:bg-slate-50"
              >
                <span>Factura Comercial (Plano)</span>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
              </button>
              <button
                onClick={() => {
                  onLoadSample('certificate');
                  setIsMobileNavOpen(false);
                }}
                className="w-full min-h-[44px] px-3 py-2.5 text-left text-xs font-semibold text-slate-800 flex items-center justify-between hover:bg-slate-50"
              >
                <span>Certificado de Logro</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </button>
            </div>
          </div>

        </div>
      )}
    </header>
  );
};

