/**
 * PDF Form Filler & Smart Editor
 * Main Application Component
 * 100% Client-Side PDF Form Filling (AcroForm) & High-Fidelity Smart Overlay (Whiteout + Text)
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import { 
  ToolMode, 
  SmartOverlay, 
  AcroFormField, 
  PDFPageInfo, 
  PDFFontFamily, 
  TextAlign 
} from './types/pdf';
import { 
  loadPdfJsDocument, 
  getDocumentPagesInfo, 
  extractAcroFormFields, 
  generateEditedPdf, 
  downloadPdfFile,
  normalizePdfBytes
} from './utils/pdfEngine';
import { 
  saveStoredPdf, 
  getStoredPdf, 
  clearStoredPdf 
} from './utils/pdfStorage';
import { 
  createSampleAcroFormPdf, 
  createSampleFlatInvoicePdf, 
  createSampleCertificatePdf 
} from './utils/samplePdfs';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { PDFWorkspace } from './components/PDFWorkspace';
import { Sidebar } from './components/Sidebar';
import { SignatureModal } from './components/SignatureModal';
import { DownloadModal } from './components/DownloadModal';
import { RichTextEditorModal } from './components/RichTextEditor';
import { HistoryTimeline, HistoryStep } from './components/HistoryTimeline';
import { 
  FileUp, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  FileText, 
  Loader2, 
  AlertCircle,
  SlidersHorizontal,
  Download,
  Eye
} from 'lucide-react';

export default function App() {
  // Document State
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [fileName, setFileName] = useState<string>('formulario_oficial.pdf');
  const [pdfJsDoc, setPdfJsDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [pagesInfo, setPagesInfo] = useState<PDFPageInfo[]>([]);
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [scale, setScale] = useState<number>(1.2);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingText, setLoadingText] = useState<string>('Inicializando visor PDF...');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Method 2: AcroForms State
  const [hasAcroForm, setHasAcroForm] = useState<boolean>(false);
  const [acroFields, setAcroFields] = useState<AcroFormField[]>([]);

  // Method 1: Smart Overlays State
  const [overlays, setOverlays] = useState<SmartOverlay[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  // Active Tool & Style Defaults
  const [toolMode, setToolMode] = useState<ToolMode>('select');
  const [activeFontFamily, setActiveFontFamily] = useState<PDFFontFamily>('Helvetica');
  const [activeFontSize, setActiveFontSize] = useState<number>(12);
  const [activeTextColor, setActiveTextColor] = useState<string>('#0f172a');
  const [activeBgColor, setActiveBgColor] = useState<string>('#ffffff');
  const [activePadding, setActivePadding] = useState<number>(2);
  const [activeTextAlign, setActiveTextAlign] = useState<TextAlign>('left');

  // Modals
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);
  const [richTextModalOverlay, setRichTextModalOverlay] = useState<SmartOverlay | null>(null);

  // Trackers & Guards
  const loadCounterRef = useRef<number>(0);
  const hasUserLoadedRef = useRef<boolean>(false);
  const initialLoadExecutedRef = useRef<boolean>(false);
  const fallbackFileInputRef = useRef<HTMLInputElement | null>(null);

  // Visual History Timeline State
  const historyIndexRef = useRef<number>(-1);
  const [historySteps, setHistorySteps] = useState<HistoryStep[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [isTimelineOpen, setIsTimelineOpen] = useState<boolean>(true);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const pushHistory = useCallback((
    newOverlays: SmartOverlay[], 
    newFields: AcroFormField[],
    action: HistoryStep['action'] = 'edited_overlay',
    description: string = 'Modificó documento'
  ) => {
    const newStep: HistoryStep = {
      id: `step-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      action,
      description,
      timestamp: new Date(),
      overlaysCount: newOverlays.length,
      acroFieldsCount: newFields.length,
      overlays: JSON.parse(JSON.stringify(newOverlays)),
      acroFields: JSON.parse(JSON.stringify(newFields)),
    };

    setHistorySteps((prev) => {
      const nextSteps = prev.slice(0, historyIndexRef.current + 1);
      nextSteps.push(newStep);
      if (nextSteps.length > 40) nextSteps.shift();
      historyIndexRef.current = nextSteps.length - 1;
      setHistoryIndex(historyIndexRef.current);
      setCanUndo(historyIndexRef.current > 0);
      setCanRedo(false);
      return nextSteps;
    });
  }, []);

  const handleJumpToHistoryStep = useCallback((targetIndex: number) => {
    setHistorySteps((prev) => {
      if (targetIndex >= 0 && targetIndex < prev.length) {
        historyIndexRef.current = targetIndex;
        setHistoryIndex(targetIndex);
        const targetStep = prev[targetIndex];
        setOverlays(JSON.parse(JSON.stringify(targetStep.overlays)));
        setAcroFields(JSON.parse(JSON.stringify(targetStep.acroFields)));
        setCanUndo(targetIndex > 0);
        setCanRedo(targetIndex < prev.length - 1);
      }
      return prev;
    });
  }, []);

  const handleUndo = useCallback(() => {
    if (historyIndexRef.current > 0) {
      handleJumpToHistoryStep(historyIndexRef.current - 1);
    }
  }, [handleJumpToHistoryStep]);

  const handleRedo = useCallback(() => {
    setHistorySteps((prev) => {
      if (historyIndexRef.current < prev.length - 1) {
        handleJumpToHistoryStep(historyIndexRef.current + 1);
      }
      return prev;
    });
  }, [handleJumpToHistoryStep]);

  // Active PDF.js document proxy ref for safe destruction outside setState
  const activePdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  // Core PDF loader function with strict monotonic load ID protection and persistence
  const loadPdfBytes = useCallback(async (
    bytes: Uint8Array, 
    name: string,
    restoredFields?: AcroFormField[],
    restoredOverlays?: SmartOverlay[],
    persistToStorage: boolean = true
  ) => {
    const thisLoadId = ++loadCounterRef.current;
    setIsLoading(true);
    setLoadingText(`Cargando documento "${name}"...`);
    setErrorMessage(null);

    try {
      const cleanBytes = normalizePdfBytes(bytes);
      if (cleanBytes.length === 0) {
        throw new Error('El archivo está vacío o no contiene datos válidos.');
      }

      // Safely destroy previous document proxy before loading new one
      if (activePdfDocRef.current) {
        try {
          (activePdfDocRef.current as any).destroy?.();
        } catch {
          // ignore
        }
        activePdfDocRef.current = null;
      }

      // 1. Load PDF.js proxy
      const jsDoc = await loadPdfJsDocument(cleanBytes);
      if (loadCounterRef.current !== thisLoadId) {
        try { (jsDoc as any).destroy?.(); } catch { /* ignore */ }
        return;
      }

      const pInfo = await getDocumentPagesInfo(jsDoc);
      if (loadCounterRef.current !== thisLoadId) {
        try { (jsDoc as any).destroy?.(); } catch { /* ignore */ }
        return;
      }

      // 2. Extract AcroForms with pdf-lib safely (graceful fallback to flat mode if fields extraction fails)
      let fields: AcroFormField[] = [];
      if (restoredFields && restoredFields.length > 0) {
        fields = restoredFields;
      } else {
        try {
          fields = await extractAcroFormFields(cleanBytes);
        } catch (fErr) {
          console.warn('Advertencia de extracción AcroForm (modo plano):', fErr);
          fields = [];
        }
      }

      if (loadCounterRef.current !== thisLoadId) {
        try { (jsDoc as any).destroy?.(); } catch { /* ignore */ }
        return;
      }

      const isAcro = fields.length > 0;
      const initialOverlays = restoredOverlays || [];

      activePdfDocRef.current = jsDoc;
      setFileBytes(cleanBytes);
      setFileName(name);
      setPdfJsDoc(jsDoc);
      setPagesInfo(pInfo);
      setCurrentPageIndex(0);
      setHasAcroForm(isAcro);
      setAcroFields(fields);
      setOverlays(initialOverlays);
      setSelectedOverlayId(null);

      // Initialize history
      historyIndexRef.current = -1;
      setHistorySteps([]);
      pushHistory(initialOverlays, fields, 'loaded_document', `Documento "${name}" cargado`);

      // Default mode: if AcroForm, 'select'; if flat, 'smart-replace'
      setToolMode(isAcro ? 'select' : 'smart-replace');

      // Persist to IndexedDB safely
      if (persistToStorage) {
        saveStoredPdf(cleanBytes, name, fields, initialOverlays);
      }
    } catch (err: any) {
      if (loadCounterRef.current !== thisLoadId) return;
      console.error('Error loading PDF document:', err);
      setErrorMessage(
        err?.message && !err.message.includes('PDFDocument')
          ? err.message
          : 'No se pudo procesar el archivo PDF. Verifica que sea un formato PDF estándar y no esté protegido por contraseña.'
      );
    } finally {
      if (loadCounterRef.current === thisLoadId) {
        setIsLoading(false);
      }
    }
  }, []);

  // Initialize document on app startup (checks IndexedDB first, falls back to sample)
  useEffect(() => {
    if (initialLoadExecutedRef.current) return;
    initialLoadExecutedRef.current = true;

    const initApp = async () => {
      try {
        // Check for existing saved document in IndexedDB
        const stored = await getStoredPdf();

        // If user already initiated an explicit document upload, do not overwrite with stored or sample
        if (hasUserLoadedRef.current || loadCounterRef.current > 0) {
          return;
        }

        if (stored && stored.bytes && stored.bytes.length > 0) {
          hasUserLoadedRef.current = true;
          await loadPdfBytes(
            stored.bytes, 
            stored.fileName, 
            stored.acroFields, 
            stored.overlays, 
            false
          );
          return;
        }

        // Otherwise (first launch), generate the official sample template
        const sampleBytes = await createSampleAcroFormPdf();
        if (!hasUserLoadedRef.current && loadCounterRef.current === 0) {
          await loadPdfBytes(sampleBytes, 'solicitud_empleo_oficial.pdf', undefined, undefined, true);
        }
      } catch (e) {
        console.error('Failed to load initial document:', e);
        setIsLoading(false);
      }
    };
    initApp();
  }, [loadPdfBytes]);

  // Auto-sync document edits to IndexedDB
  useEffect(() => {
    if (!fileBytes || isLoading) return;

    const timer = setTimeout(() => {
      saveStoredPdf(fileBytes, fileName, acroFields, overlays);
    }, 400);

    return () => clearTimeout(timer);
  }, [fileBytes, fileName, acroFields, overlays, isLoading]);

  // Load Sample Template Handlers
  const handleLoadSample = useCallback(async (type: 'acroform' | 'invoice' | 'certificate') => {
    hasUserLoadedRef.current = true;
    try {
      let bytes: Uint8Array;
      let name: string;

      if (type === 'acroform') {
        bytes = await createSampleAcroFormPdf();
        name = 'solicitud_empleo_oficial.pdf';
      } else if (type === 'invoice') {
        bytes = await createSampleFlatInvoicePdf();
        name = 'factura_comercial_2026.pdf';
      } else {
        bytes = await createSampleCertificatePdf();
        name = 'certificado_excelencia.pdf';
      }

      await loadPdfBytes(bytes, name, undefined, undefined, true);
    } catch (err) {
      console.error('Error loading sample PDF:', err);
    }
  }, [loadPdfBytes]);

  // Upload Custom File with robust validation & Magic Byte inspection
  const handleFileUpload = useCallback(async (file: File) => {
    if (!file) return;

    hasUserLoadedRef.current = true;
    setErrorMessage(null);

    // Verify format via extension or MIME type
    const isExtensionPdf = file.name.toLowerCase().endsWith('.pdf');
    const isMimePdf = file.type === 'application/pdf' || file.type.includes('pdf');

    try {
      const arrayBuffer = await file.arrayBuffer();
      const rawBytes = new Uint8Array(arrayBuffer);
      const bytes = normalizePdfBytes(rawBytes);

      // Check PDF header signature: %PDF (0x25, 0x50, 0x44, 0x46)
      const hasPdfHeader = bytes.length >= 4 &&
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46;

      if (!isExtensionPdf && !isMimePdf && !hasPdfHeader) {
        setErrorMessage('El archivo seleccionado no parece ser un documento PDF válido.');
        return;
      }

      // File size validation (50 MB)
      const MAX_FILE_SIZE = 50 * 1024 * 1024;
      if (bytes.length > MAX_FILE_SIZE) {
        setErrorMessage('El archivo es demasiado grande. Por favor, sube un PDF menor a 50 MB.');
        return;
      }

      await loadPdfBytes(bytes, file.name, undefined, undefined, true);
    } catch (err: any) {
      console.error('Error reading uploaded file buffer:', err);
      setErrorMessage(
        err?.message || 
        'No se pudo leer el contenido del archivo subido. Verifica que sea un PDF válido.'
      );
    }
  }, [loadPdfBytes]);

  // Global Drag & Drop Management
  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      dragCounter++;
      if (e.dataTransfer?.types?.includes('Files')) {
        setIsDraggingFile(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = 'copy';
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        setIsDraggingFile(false);
      }
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      dragCounter = 0;
      setIsDraggingFile(false);

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        await handleFileUpload(file);
      }
    };

    window.addEventListener('dragenter', handleDragEnter);
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('dragleave', handleDragLeave);
    window.addEventListener('drop', handleDrop);

    return () => {
      window.removeEventListener('dragenter', handleDragEnter);
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('dragleave', handleDragLeave);
      window.removeEventListener('drop', handleDrop);
    };
  }, [handleFileUpload]);

  // AcroForm Field Value Update
  const handleUpdateAcroField = (name: string, value: string | boolean | string[]) => {
    setAcroFields((prev) => {
      const updated = prev.map((f) => (f.name === name ? { ...f, value } : f));
      pushHistory(overlays, updated, 'edited_form', `Formulario: "${name}"`);
      return updated;
    });
  };

  // Overlays Management
  const handleAddOverlay = (newOverlay: SmartOverlay) => {
    let action: HistoryStep['action'] = 'added_text';
    let description = 'Añadió caja de texto';

    if (newOverlay.type === 'whiteout') {
      action = 'added_whiteout';
      description = 'Añadió parche de borrado';
    } else if (newOverlay.type === 'signature') {
      action = 'added_signature';
      description = 'Añadió firma manuscrita';
    } else if (newOverlay.type === 'checkmark') {
      action = 'added_checkmark';
      description = 'Añadió casilla de verificación';
    } else if (newOverlay.text) {
      description = `Texto: "${newOverlay.text.slice(0, 16)}${newOverlay.text.length > 16 ? '...' : ''}"`;
    }

    setOverlays((prev) => {
      const updated = [...prev, newOverlay];
      pushHistory(updated, acroFields, action, description);
      return updated;
    });
    setSelectedOverlayId(newOverlay.id);
  };

  const handleUpdateOverlay = (updatedOverlay: SmartOverlay) => {
    setOverlays((prev) => {
      const updated = prev.map((o) => (o.id === updatedOverlay.id ? updatedOverlay : o));
      pushHistory(updated, acroFields, 'edited_overlay', 'Modificó propiedades de elemento');
      return updated;
    });
  };

  const handleUpdateSelectedOverlay = (partial: Partial<SmartOverlay>) => {
    if (!selectedOverlayId) return;

    let action: HistoryStep['action'] = 'edited_overlay';
    let description = 'Modificó propiedades';

    if (partial.backgroundColor || partial.textColor) {
      action = 'color_changed';
      description = 'Cambió color del parche';
    } else if (partial.text !== undefined) {
      description = `Editó texto: "${partial.text.slice(0, 16)}"`;
    }

    setOverlays((prev) => {
      const updated = prev.map((o) => (o.id === selectedOverlayId ? { ...o, ...partial } : o));
      pushHistory(updated, acroFields, action, description);
      return updated;
    });
  };

  const handleDeleteOverlay = (id: string) => {
    const target = overlays.find((o) => o.id === id);
    const label = target?.type === 'whiteout' ? 'parche' : target?.type === 'signature' ? 'firma' : 'elemento';
    setOverlays((prev) => {
      const updated = prev.filter((o) => o.id !== id);
      pushHistory(updated, acroFields, 'deleted_overlay', `Eliminó ${label}`);
      return updated;
    });
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const handleDuplicateOverlay = (id: string) => {
    const target = overlays.find((o) => o.id === id);
    if (!target) return;
    const duplicated: SmartOverlay = {
      ...target,
      id: `ovl-${Date.now()}`,
      x: target.x + 15,
      y: target.y + 15,
    };
    
    setOverlays((prev) => {
      const updated = [...prev, duplicated];
      pushHistory(updated, acroFields, 'duplicate_overlay', 'Duplicó elemento');
      return updated;
    });
    setSelectedOverlayId(duplicated.id);
  };

  // Signature Placement Handler
  const handleSaveSignature = (dataUrl: string) => {
    const page = pagesInfo[currentPageIndex];
    const pw = page?.width || 595;
    const ph = page?.height || 842;

    const newSignatureOverlay: SmartOverlay = {
      id: `sig-${Date.now()}`,
      pageIndex: currentPageIndex,
      x: Math.round(pw * 0.3),
      y: Math.round(ph * 0.7),
      width: 160,
      height: 60,
      type: 'signature',
      text: '',
      fontFamily: 'Helvetica',
      fontSize: 12,
      textColor: '#000000',
      textAlign: 'center',
      lineHeight: 1.2,
      backgroundColor: 'transparent',
      backgroundOpacity: 0,
      padding: 0,
      signatureDataUrl: dataUrl,
    };

    handleAddOverlay(newSignatureOverlay);
    setToolMode('select');
  };

  // Quick Insert Buttons
  const handleAddQuickText = () => {
    const page = pagesInfo[currentPageIndex];
    const pw = page?.width || 595;
    const ph = page?.height || 842;

    const newTextOverlay: SmartOverlay = {
      id: `text-${Date.now()}`,
      pageIndex: currentPageIndex,
      x: Math.round(pw * 0.35),
      y: Math.round(ph * 0.4),
      width: 180,
      height: 28,
      type: 'text',
      text: 'Texto añadido',
      fontFamily: activeFontFamily,
      fontSize: activeFontSize,
      textColor: activeTextColor,
      textAlign: activeTextAlign,
      lineHeight: 1.2,
      backgroundColor: activeBgColor,
      backgroundOpacity: 1,
      padding: activePadding,
    };

    handleAddOverlay(newTextOverlay);
    setToolMode('select');
  };

  const handleAddQuickWhiteout = () => {
    const page = pagesInfo[currentPageIndex];
    const pw = page?.width || 595;
    const ph = page?.height || 842;

    const newPatch: SmartOverlay = {
      id: `patch-${Date.now()}`,
      pageIndex: currentPageIndex,
      x: Math.round(pw * 0.35),
      y: Math.round(ph * 0.4),
      width: 140,
      height: 35,
      type: 'whiteout',
      text: '',
      fontFamily: activeFontFamily,
      fontSize: activeFontSize,
      textColor: activeTextColor,
      textAlign: 'left',
      lineHeight: 1.2,
      backgroundColor: activeBgColor,
      backgroundOpacity: 1,
      padding: 0,
    };

    handleAddOverlay(newPatch);
    setToolMode('select');
  };

  // Final PDF Export & Download
  const handleConfirmDownload = async (options: { fileName: string; flatten: boolean }) => {
    if (!fileBytes) return;
    const editedBytes = await generateEditedPdf(fileBytes, acroFields, overlays, {
      fileName: options.fileName,
      flatten: options.flatten,
      burnOverlays: true,
    });
    downloadPdfFile(editedBytes, options.fileName);
  };

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        handleRedo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedOverlayId) {
          e.preventDefault();
          handleDeleteOverlay(selectedOverlayId);
        }
      } else if (e.key === 'Escape') {
        setSelectedOverlayId(null);
        setToolMode('select');
      } else if (e.key.toLowerCase() === 'v') {
        setToolMode('select');
      } else if (e.key.toLowerCase() === 'e') {
        setToolMode('smart-replace');
      } else if (e.key.toLowerCase() === 'w') {
        setToolMode('whiteout');
      } else if (e.key.toLowerCase() === 't') {
        setToolMode('text');
      } else if (e.key.toLowerCase() === 's') {
        setIsSignatureModalOpen(true);
      } else if (e.key.toLowerCase() === 'c') {
        setToolMode('checkmark');
      } else if (e.key.toLowerCase() === 'i') {
        setToolMode('eyedropper');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedOverlayId, handleUndo, handleRedo]);

  const selectedOverlay = overlays.find((o) => o.id === selectedOverlayId) || null;

  return (
    <div id="pdf-editor-root" className="flex flex-col h-screen w-screen bg-slate-100 font-sans text-slate-900 overflow-hidden pb-14 lg:pb-0 relative">
      
      {/* Top Header */}
      <Header
        fileName={fileName}
        currentPageIndex={currentPageIndex}
        numPages={pagesInfo.length || 1}
        scale={scale}
        hasFile={!!fileBytes}
        onPageChange={(idx) => {
          setCurrentPageIndex(idx);
          setSelectedOverlayId(null);
        }}
        onZoomChange={setScale}
        onFileUpload={handleFileUpload}
        onLoadSample={handleLoadSample}
        onOpenDownloadModal={() => setIsDownloadModalOpen(true)}
      />

      {/* Main Editing Toolbar */}
      <Toolbar
        currentMode={toolMode}
        onSelectMode={(mode) => {
          setToolMode(mode);
          if (mode !== 'select') setSelectedOverlayId(null);
        }}
        activeFontFamily={activeFontFamily}
        activeFontSize={activeFontSize}
        activeTextColor={activeTextColor}
        activeBgColor={activeBgColor}
        onOpenSignatureModal={() => setIsSignatureModalOpen(true)}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleTimeline={() => setIsTimelineOpen(!isTimelineOpen)}
        isTimelineOpen={isTimelineOpen}
        historyCount={historySteps.length}
      />

      {/* Visual Undo / Redo Timeline Bar */}
      {isTimelineOpen && historySteps.length > 0 && (
        <HistoryTimeline
          steps={historySteps}
          currentIndex={historyIndex}
          onStepClick={handleJumpToHistoryStep}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={canUndo}
          canRedo={canRedo}
        />
      )}

      {/* Center Layout: Workspace + Sidebar */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        
        {/* Workspace Canvas Area */}
        <main className="flex-1 flex flex-col min-w-0 h-full relative overflow-hidden bg-slate-200">
          {isLoading ? (
            <div id="workspace-loading-state" className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="text-sm font-medium">{loadingText}</p>
            </div>
          ) : errorMessage ? (
            <div id="workspace-error-state" className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-800">Error al procesar PDF</h3>
              <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5">{errorMessage}</p>
              
              <div className="flex items-center gap-3">
                <button
                  id="error-upload-another-btn"
                  onClick={() => fallbackFileInputRef.current?.click()}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-2"
                >
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Seleccionar otro archivo PDF</span>
                </button>
                <button
                  id="error-load-sample-btn"
                  onClick={() => handleLoadSample('acroform')}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 shadow-2xs transition-colors"
                >
                  Cargar Formulario de Prueba
                </button>
              </div>

              <input
                ref={fallbackFileInputRef}
                type="file"
                accept=".pdf,application/pdf,application/x-pdf"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileUpload(f);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          ) : (
            <PDFWorkspace
              pdfJsDoc={pdfJsDoc}
              currentPageIndex={currentPageIndex}
              scale={scale}
              pageInfo={pagesInfo[currentPageIndex]}
              toolMode={toolMode}
              overlays={overlays}
              acroFields={acroFields}
              selectedOverlayId={selectedOverlayId}
              activeFontFamily={activeFontFamily}
              activeFontSize={activeFontSize}
              activeTextColor={activeTextColor}
              activeBgColor={activeBgColor}
              onSelectOverlay={setSelectedOverlayId}
              onAddOverlay={handleAddOverlay}
              onUpdateOverlay={handleUpdateOverlay}
              onDeleteOverlay={handleDeleteOverlay}
              onDuplicateOverlay={handleDuplicateOverlay}
              onUpdateAcroField={handleUpdateAcroField}
              onColorSampled={(hex) => {
                setActiveBgColor(hex);
                if (selectedOverlayId) handleUpdateSelectedOverlay({ backgroundColor: hex });
              }}
              onSwitchToSelectMode={() => setToolMode('select')}
              onOpenRichTextEditor={(ovl) => setRichTextModalOverlay(ovl)}
            />
          )}
        </main>

        {/* Right Sidebar Component */}
        <Sidebar
          hasAcroForm={hasAcroForm}
          acroFields={acroFields}
          overlays={overlays}
          selectedOverlay={selectedOverlay}
          currentPageIndex={currentPageIndex}
          pdfJsDoc={pdfJsDoc}
          pagesInfo={pagesInfo}
          activeFontFamily={activeFontFamily}
          activeFontSize={activeFontSize}
          activeTextColor={activeTextColor}
          activeBgColor={activeBgColor}
          activePadding={activePadding}
          activeTextAlign={activeTextAlign}
          isOpenOnMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          onUpdateAcroField={handleUpdateAcroField}
          onJumpToPage={(idx) => {
            setCurrentPageIndex(idx);
            setSelectedOverlayId(null);
          }}
          onChangeFontFamily={setActiveFontFamily}
          onChangeFontSize={setActiveFontSize}
          onChangeTextColor={setActiveTextColor}
          onChangeBgColor={setActiveBgColor}
          onChangePadding={setActivePadding}
          onChangeTextAlign={setActiveTextAlign}
          onUpdateSelectedOverlay={handleUpdateSelectedOverlay}
          onDeleteOverlay={handleDeleteOverlay}
          onSelectOverlay={setSelectedOverlayId}
          onDuplicateOverlay={handleDuplicateOverlay}
          onOpenSignatureModal={() => setIsSignatureModalOpen(true)}
          onTriggerEyedropper={() => setToolMode('eyedropper')}
          onAddQuickText={handleAddQuickText}
          onAddQuickWhiteout={handleAddQuickWhiteout}
        />

      </div>

      {/* Fixed Bottom Navigation Bar for Mobile (< 1024px) with >=44px Touch Targets */}
      <nav id="mobile-bottom-nav" className="lg:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-40 px-3 py-1 flex items-center justify-around shadow-lg">
        <button
          id="mobile-nav-canvas-btn"
          onClick={() => setIsMobileSidebarOpen(false)}
          className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 px-3 rounded-xl transition-colors ${
            !isMobileSidebarOpen ? 'text-indigo-600 font-bold' : 'text-slate-500 font-medium'
          }`}
        >
          <Eye className="w-5 h-5" />
          <span className="text-[10px]">Visor PDF</span>
        </button>

        <button
          id="mobile-nav-sidebar-btn"
          onClick={() => setIsMobileSidebarOpen(true)}
          className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 px-3 rounded-xl transition-colors relative ${
            isMobileSidebarOpen ? 'text-indigo-600 font-bold' : 'text-slate-500 font-medium'
          }`}
        >
          <SlidersHorizontal className="w-5 h-5" />
          <span className="text-[10px]">Formularios</span>
          {(hasAcroForm || overlays.length > 0) && (
            <span className="absolute top-1 right-3 w-2 h-2 bg-indigo-600 rounded-full" />
          )}
        </button>

        <button
          id="mobile-nav-download-btn"
          onClick={() => setIsDownloadModalOpen(true)}
          disabled={!fileBytes}
          className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center gap-0.5 px-3 rounded-xl text-indigo-600 font-bold active:bg-indigo-50 disabled:opacity-30"
        >
          <Download className="w-5 h-5" />
          <span className="text-[10px]">Descargar</span>
        </button>
      </nav>

      {/* Global Drag & Drop Overlay */}
      {isDraggingFile && (
        <div
          id="global-drag-drop-overlay"
          className="fixed inset-0 z-50 bg-indigo-950/70 backdrop-blur-xs flex items-center justify-center p-8 pointer-events-none transition-all"
        >
          <div className="bg-white rounded-2xl p-10 max-w-md w-full border-2 border-dashed border-indigo-500 shadow-2xl flex flex-col items-center justify-center text-center gap-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-inner">
              <FileUp className="w-8 h-8 animate-bounce" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Suelta tu archivo PDF aquí</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Se cargará de inmediato para que puedas rellenar formularios o editar su contenido.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
              Compatible con AcroForms y PDFs Planos
            </span>
          </div>
        </div>
      )}

      {/* Signature Modal */}
      <SignatureModal
        isOpen={isSignatureModalOpen}
        onClose={() => setIsSignatureModalOpen(false)}
        onSaveSignature={handleSaveSignature}
      />

      {/* Download / Export Modal */}
      <DownloadModal
        isOpen={isDownloadModalOpen}
        onClose={() => setIsDownloadModalOpen(false)}
        fileName={fileName}
        acroFields={acroFields}
        overlays={overlays}
        numPages={pagesInfo.length}
        onConfirmDownload={handleConfirmDownload}
      />

    </div>
  );
}
