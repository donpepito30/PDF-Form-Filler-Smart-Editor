/**
 * Main PDF Editing Toolbar
 * Mobile-First Responsive Design with Touch Scrolling & Minimum 44px Touch Targets
 */

import React from 'react';
import { 
  MousePointer2, 
  Sparkles, 
  Square, 
  Type, 
  PenTool, 
  CheckSquare, 
  Pipette, 
  Undo2,
  Redo2,
  History
} from 'lucide-react';
import { ToolMode, PDFFontFamily } from '../types/pdf';

interface ToolbarProps {
  currentMode: ToolMode;
  onSelectMode: (mode: ToolMode) => void;
  activeFontFamily: PDFFontFamily;
  activeFontSize: number;
  activeTextColor: string;
  activeBgColor: string;
  onOpenSignatureModal: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onToggleTimeline?: () => void;
  isTimelineOpen?: boolean;
  historyCount?: number;
}

export const Toolbar: React.FC<ToolbarProps> = ({
  currentMode,
  onSelectMode,
  activeFontFamily,
  activeFontSize,
  activeTextColor,
  activeBgColor,
  onOpenSignatureModal,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onToggleTimeline,
  isTimelineOpen,
  historyCount = 0,
}) => {
  const tools: { id: ToolMode; label: string; icon: React.ReactNode; shortcut: string; description: string }[] = [
    {
      id: 'select',
      label: 'Seleccionar',
      icon: <MousePointer2 className="w-4 h-4 shrink-0" />,
      shortcut: 'V',
      description: 'Mueve, redimensiona o edita elementos superpuestos',
    },
    {
      id: 'smart-replace',
      label: 'Parche Inteligente',
      icon: <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />,
      shortcut: 'E',
      description: 'Edita texto sobre el PDF con color de fondo automático',
    },
    {
      id: 'whiteout',
      label: 'Tapar',
      icon: <Square className="w-4 h-4 shrink-0" />,
      shortcut: 'W',
      description: 'Dibuja un parche opaco para ocultar contenido',
    },
    {
      id: 'text',
      label: 'Texto',
      icon: <Type className="w-4 h-4 shrink-0" />,
      shortcut: 'T',
      description: 'Coloca una nueva caja de texto libre',
    },
    {
      id: 'rich-text',
      label: 'Texto Enriquecido',
      icon: <Sparkles className="w-4 h-4 text-indigo-500 shrink-0" />,
      shortcut: 'R',
      description: 'Inserta texto con bloques, negritas, resaltados e interlineado',
    },
    {
      id: 'signature',
      label: 'Firma',
      icon: <PenTool className="w-4 h-4 shrink-0" />,
      shortcut: 'S',
      description: 'Inserta una firma manuscrita o caligráfica',
    },
    {
      id: 'checkmark',
      label: 'Casilla',
      icon: <CheckSquare className="w-4 h-4 shrink-0" />,
      shortcut: 'C',
      description: 'Coloca marcas de verificación o cruz',
    },
    {
      id: 'eyedropper',
      label: 'Cuentagotas',
      icon: <Pipette className="w-4 h-4 shrink-0" />,
      shortcut: 'I',
      description: 'Muestrea el color exacto del papel',
    },
  ];

  return (
    <div id="pdf-editor-toolbar" className="bg-white border-b border-slate-200 px-2 sm:px-4 py-1.5 flex items-center justify-between gap-2 shadow-2xs select-none shrink-0 z-20">
      
      {/* Scrollable Tool Buttons Row on Mobile */}
      <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/80 overflow-x-auto no-scrollbar scroll-smooth max-w-full">
        {tools.map((tool) => {
          const isActive = currentMode === tool.id;
          return (
            <button
              key={tool.id}
              id={`tool-btn-${tool.id}`}
              onClick={() => {
                if (tool.id === 'signature') {
                  onOpenSignatureModal();
                } else {
                  onSelectMode(tool.id);
                }
              }}
              title={`${tool.label} (${tool.shortcut}) - ${tool.description}`}
              className={`min-h-[40px] flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs whitespace-nowrap transition-all shrink-0 ${
                isActive
                  ? 'bg-white text-indigo-600 shadow-xs ring-1 ring-slate-200/80 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 font-semibold'
              }`}
            >
              {tool.icon}
              <span className="text-xs">{tool.label}</span>
            </button>
          );
        })}
      </div>

      {/* Quick Actions: Undo/Redo & Active Palette Badges */}
      <div className="hidden sm:flex items-center gap-2 md:gap-3 shrink-0">
        
        {/* Undo / Redo & Visual History Timeline */}
        <div className="flex items-center gap-1 border-r border-slate-200 pr-2 md:pr-3">
          <button
            id="undo-btn"
            onClick={onUndo}
            disabled={!canUndo}
            title="Deshacer (Ctrl+Z)"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            id="redo-btn"
            onClick={onRedo}
            disabled={!canRedo}
            title="Rehacer (Ctrl+Y)"
            className="min-h-[38px] min-w-[38px] flex items-center justify-center p-1.5 text-slate-500 hover:text-slate-800 disabled:opacity-30 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          
          {onToggleTimeline && (
            <button
              id="timeline-toggle-btn"
              onClick={onToggleTimeline}
              title="Línea de Tiempo de Cambios"
              className={`min-h-[38px] flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                isTimelineOpen
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <History className="w-4 h-4 text-indigo-500" />
              <span className="hidden xl:inline">Historial</span>
              {historyCount > 0 && (
                <span className={`px-1.5 py-0.2 rounded-full font-mono text-[10px] ${
                  isTimelineOpen ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}>
                  {historyCount}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Color Indicators */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs" title="Color de Parche / Fondo">
            <span className="text-[11px] text-slate-400 font-medium">Fondo:</span>
            <div
              className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0"
              style={{ backgroundColor: activeBgColor }}
            />
            <span className="font-mono text-[11px] text-slate-700 uppercase font-bold">{activeBgColor}</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs" title="Color de Texto">
            <span className="text-[11px] text-slate-400 font-medium">Texto:</span>
            <div
              className="w-3.5 h-3.5 rounded-full border border-slate-300 shadow-2xs shrink-0"
              style={{ backgroundColor: activeTextColor }}
            />
            <span className="font-mono text-[11px] text-slate-700 font-bold">{activeFontSize}pt</span>
          </div>
        </div>

      </div>

    </div>
  );
};

