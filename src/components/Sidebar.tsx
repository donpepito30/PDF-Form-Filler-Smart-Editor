/**
 * Main Sidebar Container
 * Mobile-First Responsive Sidebar with Slide-Over Sheet support on mobile/tablet
 * and docked fixed column layout on Desktop (> 1024px)
 */

import React, { useState } from 'react';
import { FormInput, Sparkles, Layers, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AcroFormPanel } from './AcroFormPanel';
import { SmartOverlayPanel } from './SmartOverlayPanel';
import { PagesThumbnailPanel } from './PagesThumbnailPanel';
import { 
  AcroFormField, 
  SmartOverlay, 
  PDFFontFamily, 
  TextAlign, 
  PDFPageInfo 
} from '../types/pdf';
import * as pdfjsLib from 'pdfjs-dist';

interface SidebarProps {
  hasAcroForm: boolean;
  acroFields: AcroFormField[];
  overlays: SmartOverlay[];
  selectedOverlay: SmartOverlay | null;
  currentPageIndex: number;
  pdfJsDoc: pdfjsLib.PDFDocumentProxy | null;
  pagesInfo: PDFPageInfo[];
  activeFontFamily: PDFFontFamily;
  activeFontSize: number;
  activeTextColor: string;
  activeBgColor: string;
  activePadding: number;
  activeTextAlign: TextAlign;
  isOpenOnMobile?: boolean;
  onCloseMobile?: () => void;
  onUpdateAcroField: (name: string, value: string | boolean | string[]) => void;
  onJumpToPage: (pageIndex: number) => void;
  onChangeFontFamily: (font: PDFFontFamily) => void;
  onChangeFontSize: (size: number) => void;
  onChangeTextColor: (color: string) => void;
  onChangeBgColor: (color: string) => void;
  onChangePadding: (padding: number) => void;
  onChangeTextAlign: (align: TextAlign) => void;
  onUpdateSelectedOverlay: (updated: Partial<SmartOverlay>) => void;
  onDeleteOverlay: (id: string) => void;
  onSelectOverlay: (id: string | null) => void;
  onDuplicateOverlay: (id: string) => void;
  onOpenSignatureModal: () => void;
  onTriggerEyedropper: () => void;
  onAddQuickText: () => void;
  onAddQuickWhiteout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  hasAcroForm,
  acroFields,
  overlays,
  selectedOverlay,
  currentPageIndex,
  pdfJsDoc,
  pagesInfo,
  activeFontFamily,
  activeFontSize,
  activeTextColor,
  activeBgColor,
  activePadding,
  activeTextAlign,
  isOpenOnMobile = false,
  onCloseMobile,
  onUpdateAcroField,
  onJumpToPage,
  onChangeFontFamily,
  onChangeFontSize,
  onChangeTextColor,
  onChangeBgColor,
  onChangePadding,
  onChangeTextAlign,
  onUpdateSelectedOverlay,
  onDeleteOverlay,
  onSelectOverlay,
  onDuplicateOverlay,
  onOpenSignatureModal,
  onTriggerEyedropper,
  onAddQuickText,
  onAddQuickWhiteout,
}) => {
  const [activeTab, setActiveTab] = useState<'acroform' | 'overlay' | 'pages'>(() => {
    return hasAcroForm && acroFields.length > 0 ? 'acroform' : 'overlay';
  });
  const [isCollapsed, setIsCollapsed] = useState(false);

  // If collapsed on desktop, show mini sidebar toggle
  if (isCollapsed) {
    return (
      <div id="sidebar-collapsed-bar" className="hidden lg:flex w-12 bg-white border-l border-slate-200 flex-col items-center py-3 gap-4 select-none shrink-0 z-20">
        <button
          id="expand-sidebar-btn"
          onClick={() => setIsCollapsed(false)}
          title="Expandir barra lateral"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex flex-col gap-2">
          <button
            onClick={() => {
              setIsCollapsed(false);
              setActiveTab('acroform');
            }}
            title="Formularios AcroForm"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl transition-colors ${
              activeTab === 'acroform' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <FormInput className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              setIsCollapsed(false);
              setActiveTab('overlay');
            }}
            title="Smart Overlay & Tipografía"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl transition-colors ${
              activeTab === 'overlay' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Sparkles className="w-5 h-5" />
          </button>

          <button
            onClick={() => {
              setIsCollapsed(false);
              setActiveTab('pages');
            }}
            title="Páginas del Documento"
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center p-2 rounded-xl transition-colors ${
              activeTab === 'pages' ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Layers className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  const sidebarContent = (
    <aside
      id="pdf-editor-sidebar"
      className="w-full lg:w-80 xl:w-96 bg-white border-l border-slate-200 flex flex-col h-full shrink-0 shadow-xs select-none"
    >
      {/* Top Header & Tab Navigation */}
      <div className="border-b border-slate-200 bg-slate-50/90 p-2 flex items-center justify-between gap-1">
        
        <div className="flex items-center gap-1 flex-1">
          {/* Tab 1: AcroForm */}
          <button
            id="tab-acroform-btn"
            onClick={() => setActiveTab('acroform')}
            className={`flex-1 min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'acroform'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <FormInput className="w-4 h-4" />
            <span>Formularios</span>
            {hasAcroForm && (
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            )}
          </button>

          {/* Tab 2: Smart Overlay */}
          <button
            id="tab-overlay-btn"
            onClick={() => setActiveTab('overlay')}
            className={`flex-1 min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
              activeTab === 'overlay'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-500" />
            <span>Parches</span>
            {overlays.length > 0 && (
              <span className="bg-indigo-100 text-indigo-700 text-[10px] px-1.5 rounded-full font-mono">
                {overlays.length}
              </span>
            )}
          </button>

          {/* Tab 3: Pages */}
          <button
            id="tab-pages-btn"
            onClick={() => setActiveTab('pages')}
            className={`min-h-[44px] py-2 px-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-all ${
              activeTab === 'pages'
                ? 'bg-white text-indigo-600 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span className="hidden xs:inline">Págs</span>
          </button>
        </div>

        {/* Collapse Button on Desktop or Close on Mobile */}
        <button
          id="collapse-sidebar-btn"
          onClick={() => {
            if (onCloseMobile) onCloseMobile();
            else setIsCollapsed(true);
          }}
          title="Cerrar panel lateral"
          className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-xl transition-colors"
        >
          {onCloseMobile ? <X className="w-5 h-5 text-slate-700" /> : <ChevronRight className="w-5 h-5" />}
        </button>
      </div>

      {/* Tab Panels */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {activeTab === 'acroform' && (
          <AcroFormPanel
            acroFields={acroFields}
            hasAcroForm={hasAcroForm}
            currentPageIndex={currentPageIndex}
            onUpdateField={onUpdateAcroField}
            onJumpToPage={(idx) => {
              onJumpToPage(idx);
              if (onCloseMobile) onCloseMobile();
            }}
            onSwitchToSmartOverlayTab={() => setActiveTab('overlay')}
          />
        )}

        {activeTab === 'overlay' && (
          <SmartOverlayPanel
            selectedOverlay={selectedOverlay}
            overlays={overlays}
            currentPageIndex={currentPageIndex}
            activeFontFamily={activeFontFamily}
            activeFontSize={activeFontSize}
            activeTextColor={activeTextColor}
            activeBgColor={activeBgColor}
            activePadding={activePadding}
            activeTextAlign={activeTextAlign}
            onChangeFontFamily={onChangeFontFamily}
            onChangeFontSize={onChangeFontSize}
            onChangeTextColor={onChangeTextColor}
            onChangeBgColor={onChangeBgColor}
            onChangePadding={onChangePadding}
            onChangeTextAlign={onChangeTextAlign}
            onUpdateSelectedOverlay={onUpdateSelectedOverlay}
            onDeleteOverlay={onDeleteOverlay}
            onSelectOverlay={onSelectOverlay}
            onDuplicateOverlay={onDuplicateOverlay}
            onOpenSignatureModal={onOpenSignatureModal}
            onTriggerEyedropper={onTriggerEyedropper}
            onAddQuickText={onAddQuickText}
            onAddQuickWhiteout={onAddQuickWhiteout}
          />
        )}

        {activeTab === 'pages' && (
          <PagesThumbnailPanel
            pdfJsDoc={pdfJsDoc}
            pagesInfo={pagesInfo}
            currentPageIndex={currentPageIndex}
            onSelectPage={(idx) => {
              onJumpToPage(idx);
              if (onCloseMobile) onCloseMobile();
            }}
          />
        )}
      </div>

      {/* Completion Progress Footer */}
      <div id="sidebar-completion-footer" className="p-3.5 bg-slate-50 border-t border-slate-200 shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5 font-medium">
          <span>{hasAcroForm ? 'Progreso de formulario' : 'Edición y parches'}</span>
          <span className="font-mono text-slate-700 font-semibold">
            {hasAcroForm
              ? `${Math.round((acroFields.filter(f => Boolean(f.value)).length / Math.max(1, acroFields.length)) * 100)}%`
              : `${overlays.length} cambios`}
          </span>
        </div>
        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-300"
            style={{
              width: hasAcroForm
                ? `${Math.round((acroFields.filter(f => Boolean(f.value)).length / Math.max(1, acroFields.length)) * 100)}%`
                : overlays.length > 0 ? '100%' : '0%'
            }}
          />
        </div>
      </div>
    </aside>
  );

  // Render slide-over drawer on mobile or standard docked component on desktop
  return (
    <>
      {/* Desktop View (Visible >= 1024px) */}
      <div className="hidden lg:block h-full">
        {sidebarContent}
      </div>

      {/* Mobile/Tablet Slide-Over Sheet (< 1024px) */}
      {isOpenOnMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-2xs animate-in fade-in duration-200">
          <div className="w-full max-w-md h-full bg-white shadow-2xl animate-in slide-in-from-right duration-200 flex flex-col">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};

