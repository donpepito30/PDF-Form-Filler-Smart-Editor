/**
 * Advanced Properties Panel for Smart Overlays
 * Includes category grouping, live real-time visual preview, visual undo/redo history, 
 * geometry nudging, typography controls, background & border styling, and quick style recipes.
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Move, 
  Type, 
  Square, 
  Paintbrush, 
  Sparkles, 
  Undo2, 
  Redo2, 
  CheckSquare, 
  ChevronDown, 
  ChevronUp, 
  Eye, 
  Sliders, 
  Trash2, 
  Copy, 
  X,
  Palette,
  Maximize2,
  Minimize2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  RotateCcw
} from 'lucide-react';
import { SmartOverlay, PDFFontFamily, TextAlign } from '../types/pdf';
import { PAPER_COLOR_PRESETS } from '../utils/colorSampler';

export interface PropertyItem {
  label: string;
  type: 'text' | 'number' | 'color' | 'select' | 'checkbox';
  value: any;
  options?: Array<{ label: string; value: any }>;
  onChange: (value: any) => void;
  icon?: React.ReactNode;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  suffix?: string;
}

export interface PropertyGroupProps {
  title: string;
  icon?: React.ReactNode;
  properties: PropertyItem[];
  isCollapsible?: boolean;
  defaultOpen?: boolean;
}

export const PropertyGroup: React.FC<PropertyGroupProps> = ({
  title,
  icon,
  properties,
  isCollapsible = true,
  defaultOpen = true,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs transition-all">
      {/* Group Header */}
      <button
        onClick={() => isCollapsible && setIsOpen(!isOpen)}
        className={`w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-800 bg-slate-50/80 hover:bg-slate-100/80 transition-colors ${
          isOpen ? 'border-b border-slate-200' : ''
        }`}
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-indigo-600">{icon}</span>}
          <span>{title}</span>
        </div>
        {isCollapsible && (
          <span className="text-slate-400">
            {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </span>
        )}
      </button>

      {/* Group Body */}
      {isOpen && (
        <div className="p-3 space-y-3 bg-white">
          {properties.map((prop, idx) => (
            <div key={`${prop.label}-${idx}`} className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-600">
                <span className="flex items-center gap-1">
                  {prop.icon && <span className="text-slate-400">{prop.icon}</span>}
                  {prop.label}
                </span>
                {prop.type === 'number' && prop.suffix && (
                  <span className="font-mono text-[10px] text-slate-400">{prop.value} {prop.suffix}</span>
                )}
              </div>

              {/* Render by type */}
              {prop.type === 'text' && (
                <input
                  type="text"
                  value={prop.value ?? ''}
                  onChange={(e) => prop.onChange(e.target.value)}
                  placeholder={prop.placeholder}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-all"
                />
              )}

              {prop.type === 'number' && (
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={prop.min}
                    max={prop.max}
                    step={prop.step || 1}
                    value={prop.value ?? 0}
                    onChange={(e) => prop.onChange(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  {prop.min !== undefined && prop.max !== undefined && (
                    <input
                      type="range"
                      min={prop.min}
                      max={prop.max}
                      step={prop.step || 1}
                      value={prop.value ?? prop.min}
                      onChange={(e) => prop.onChange(Number(e.target.value))}
                      className="w-1/2 accent-indigo-600 cursor-pointer"
                    />
                  )}
                </div>
              )}

              {prop.type === 'color' && (
                <div className="flex items-center gap-2">
                  <div
                    className="w-7 h-7 rounded-lg border border-slate-300 shadow-2xs shrink-0"
                    style={{ backgroundColor: prop.value || '#ffffff' }}
                  />
                  <input
                    type="text"
                    value={prop.value || '#ffffff'}
                    onChange={(e) => prop.onChange(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-800 uppercase focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                  <input
                    type="color"
                    value={prop.value || '#ffffff'}
                    onChange={(e) => prop.onChange(e.target.value)}
                    className="w-8 h-8 p-0 border border-slate-300 rounded-lg cursor-pointer shrink-0"
                  />
                </div>
              )}

              {prop.type === 'select' && (
                <select
                  value={prop.value}
                  onChange={(e) => prop.onChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {prop.options?.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {prop.type === 'checkbox' && (
                <label className="flex items-center gap-2 cursor-pointer pt-0.5 select-none">
                  <input
                    type="checkbox"
                    checked={!!prop.value}
                    onChange={(e) => prop.onChange(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-xs text-slate-700 font-medium">Habilitado</span>
                </label>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface AdvancedPropertiesPanelProps {
  selectedOverlay: SmartOverlay | null;
  onUpdate: (partial: Partial<SmartOverlay>) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onDeselect?: () => void;
}

export const AdvancedPropertiesPanel: React.FC<AdvancedPropertiesPanelProps> = ({
  selectedOverlay,
  onUpdate,
  onDelete,
  onDuplicate,
  onDeselect,
}) => {
  // Visual Undo / Redo history state local to property panel
  const [history, setHistory] = useState<Partial<SmartOverlay>[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [previewZoom, setPreviewZoom] = useState<boolean>(false);

  // Initialize history stack on overlay change
  const currentOverlayId = selectedOverlay?.id;
  useEffect(() => {
    if (selectedOverlay) {
      setHistory([selectedOverlay]);
      setHistoryIndex(0);
    } else {
      setHistory([]);
      setHistoryIndex(-1);
    }
  }, [currentOverlayId]);

  // Wrapper around onUpdate that pushes to history
  const handlePropertyChange = (partial: Partial<SmartOverlay>) => {
    if (!selectedOverlay) return;
    onUpdate(partial);

    const updatedState = { ...selectedOverlay, ...partial };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(updatedState);
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      onUpdate(prev);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      onUpdate(next);
    }
  };

  if (!selectedOverlay) {
    return (
      <div className="p-6 text-center space-y-3 bg-slate-50 border border-slate-200 rounded-xl my-4">
        <div className="w-10 h-10 rounded-full bg-slate-200 text-slate-500 flex items-center justify-center mx-auto">
          <Sliders className="w-5 h-5" />
        </div>
        <div>
          <h4 className="text-xs font-bold text-slate-800">Sin elemento seleccionado</h4>
          <p className="text-[11px] text-slate-500 mt-1 max-w-xs mx-auto">
            Haz clic en cualquier parche de texto, parche blanco o marca en el documento PDF para abrir sus propiedades avanzadas en tiempo real.
          </p>
        </div>
      </div>
    );
  }

  const fontOptions: { label: string; value: PDFFontFamily }[] = [
    { label: 'Helvetica / Arial', value: 'Helvetica' },
    { label: 'Helvetica Negrita', value: 'Helvetica-Bold' },
    { label: 'Helvetica Cursiva', value: 'Helvetica-Oblique' },
    { label: 'Times Roman', value: 'Times-Roman' },
    { label: 'Times Negrita', value: 'Times-Bold' },
    { label: 'Times Cursiva', value: 'Times-Italic' },
    { label: 'Courier Mono', value: 'Courier' },
    { label: 'Courier Negrita', value: 'Courier-Bold' },
  ];

  const quickColorSwatches = [
    '#000000', '#1e293b', '#2563eb', '#dc2626', '#16a34a', '#d97706', '#ffffff', '#f8fafc', '#fffbeb'
  ];

  return (
    <div id="advanced-properties-panel" className="space-y-4 select-none pb-4">
      
      {/* Header bar with Element Title & Action Controls */}
      <div className="bg-slate-900 text-white p-3 rounded-xl flex items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-500/30 text-indigo-300 border border-indigo-400/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold capitalize truncate">
                {selectedOverlay.type === 'whiteout' ? 'Parche Blanco' : selectedOverlay.type === 'signature' ? 'Firma Stamp' : 'Texto Superpuesto'}
              </span>
              <span className="text-[10px] font-mono text-indigo-300 bg-indigo-900/60 px-1.5 rounded border border-indigo-700">
                Pág {selectedOverlay.pageIndex + 1}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 block font-mono truncate max-w-[150px]">
              ID: {selectedOverlay.id.slice(0, 8)}
            </span>
          </div>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1 shrink-0">
          {onDuplicate && (
            <button
              onClick={() => onDuplicate(selectedOverlay.id)}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-300 hover:text-white transition-colors"
              title="Duplicar elemento"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => onDelete(selectedOverlay.id)}
              className="p-1.5 hover:bg-rose-950/80 rounded-lg text-rose-300 hover:text-rose-100 transition-colors"
              title="Eliminar elemento"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onDeselect && (
            <button
              onClick={onDeselect}
              className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
              title="Cerrar propiedades"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Visual Undo / Redo Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-700">
        <div className="flex items-center gap-1">
          <button
            onClick={handleUndo}
            disabled={historyIndex <= 0}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-slate-700 hover:bg-slate-50 transition-colors font-medium text-[11px]"
            title="Deshacer cambio de propiedad"
          >
            <Undo2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Deshacer</span>
          </button>
          <button
            onClick={handleRedo}
            disabled={historyIndex >= history.length - 1}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 disabled:opacity-40 text-slate-700 hover:bg-slate-50 transition-colors font-medium text-[11px]"
            title="Rehacer cambio de propiedad"
          >
            <Redo2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>Rehacer</span>
          </button>
        </div>
        <span className="text-[10px] font-mono text-slate-500 font-semibold">
          Historial {historyIndex + 1}/{history.length}
        </span>
      </div>

      {/* Real-time Live Interactive Preview Box */}
      <div className="bg-slate-900 rounded-xl p-3 text-white border border-slate-800 space-y-2 relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-indigo-300 flex items-center gap-1.5">
            <Eye className="w-3.5 h-3.5" />
            Vista Previa en Tiempo Real
          </span>
          <button
            onClick={() => setPreviewZoom(!previewZoom)}
            className="text-[10px] text-slate-400 hover:text-white flex items-center gap-1 bg-slate-800 px-2 py-0.5 rounded"
          >
            {previewZoom ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{previewZoom ? 'Normal' : 'Ampliar'}</span>
          </button>
        </div>

        {/* Scaled Preview Canvas Card */}
        <div className={`w-full transition-all duration-200 rounded-lg p-3 border flex items-center justify-center relative overflow-hidden min-h-[70px] ${
          previewZoom ? 'h-36' : 'h-24'
        }`}
          style={{
            backgroundColor: '#f1f5f9',
            backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
            backgroundSize: '12px 12px'
          }}
        >
          <div
            className="max-w-full overflow-hidden transition-all duration-75 shadow-md flex items-center"
            style={{
              backgroundColor: selectedOverlay.backgroundColor || '#ffffff',
              opacity: selectedOverlay.backgroundOpacity ?? 1.0,
              padding: `${(selectedOverlay.padding ?? 2)}px`,
              border: selectedOverlay.hasBorder ? `${selectedOverlay.borderWidth || 1}px solid ${selectedOverlay.borderColor || '#475569'}` : 'none',
              borderRadius: '3px',
              fontFamily: selectedOverlay.fontFamily || 'Helvetica',
              fontSize: `${Math.min(24, Math.max(10, selectedOverlay.fontSize || 12))}px`,
              color: selectedOverlay.textColor || '#000000',
              fontWeight: selectedOverlay.isBold ? 'bold' : 'normal',
              fontStyle: selectedOverlay.isItalic ? 'italic' : 'normal',
              textAlign: selectedOverlay.textAlign || 'left',
            }}
          >
            {selectedOverlay.type === 'signature' && selectedOverlay.signatureDataUrl ? (
              <img src={selectedOverlay.signatureDataUrl} alt="Firma" className="max-h-16 object-contain" />
            ) : selectedOverlay.type === 'checkmark' ? (
              <span className="text-xl font-bold">
                {selectedOverlay.checkmarkStyle === 'cross' ? '✕' : selectedOverlay.checkmarkStyle === 'bullet' ? '•' : '✓'}
              </span>
            ) : (
              <span className="w-full break-words">
                {selectedOverlay.text || selectedOverlay.originalText || '(Texto vacío)'}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Preset Recipe Buttons */}
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-600 block flex items-center gap-1">
          <Palette className="w-3.5 h-3.5 text-indigo-600" />
          Estilos Rápidos Predefinidos:
        </span>
        <div className="grid grid-cols-2 xs:grid-cols-3 gap-1.5">
          <button
            onClick={() => handlePropertyChange({ backgroundColor: '#ffffff', textColor: '#000000', hasBorder: false, padding: 2 })}
            className="px-2 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 transition-colors shadow-2xs"
          >
            📄 Papel Blanco
          </button>
          <button
            onClick={() => handlePropertyChange({ backgroundColor: '#fffbeb', textColor: '#1e293b', hasBorder: false, padding: 2 })}
            className="px-2 py-1.5 bg-amber-50 hover:bg-amber-100/60 border border-amber-200 rounded-lg text-[11px] font-semibold text-amber-900 transition-colors shadow-2xs"
          >
            📜 Crema Recibo
          </button>
          <button
            onClick={() => handlePropertyChange({ backgroundColor: '#eff6ff', textColor: '#1d4ed8', hasBorder: true, borderColor: '#93c5fd', borderWidth: 1 })}
            className="px-2 py-1.5 bg-blue-50 hover:bg-blue-100/60 border border-blue-200 rounded-lg text-[11px] font-semibold text-blue-900 transition-colors shadow-2xs"
          >
            💙 Azul Nota
          </button>
        </div>
      </div>

      {/* 1. Posición y Geometría */}
      <PropertyGroup
        title="Posición y Geometría (PDF pt)"
        icon={<Move className="w-4 h-4" />}
        properties={[
          {
            label: 'Coordenada X',
            type: 'number',
            value: Math.round(selectedOverlay.x),
            suffix: 'pt',
            onChange: (val) => handlePropertyChange({ x: Number(val) }),
          },
          {
            label: 'Coordenada Y',
            type: 'number',
            value: Math.round(selectedOverlay.y),
            suffix: 'pt',
            onChange: (val) => handlePropertyChange({ y: Number(val) }),
          },
          {
            label: 'Ancho (Width)',
            type: 'number',
            value: Math.round(selectedOverlay.width),
            suffix: 'pt',
            min: 10,
            max: 800,
            onChange: (val) => handlePropertyChange({ width: Number(val) }),
          },
          {
            label: 'Alto (Height)',
            type: 'number',
            value: Math.round(selectedOverlay.height),
            suffix: 'pt',
            min: 10,
            max: 800,
            onChange: (val) => handlePropertyChange({ height: Number(val) }),
          },
        ]}
      />

      {/* Fast Nudge Buttons */}
      <div className="flex items-center gap-1 text-[11px] text-slate-500 bg-slate-50 p-2 rounded-xl border border-slate-200 justify-between">
        <span className="font-semibold text-slate-700">Ajuste Fino:</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => handlePropertyChange({ width: selectedOverlay.width + 10 })}
            className="px-2 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 font-mono font-bold text-slate-800"
          >
            +10 Ancho
          </button>
          <button
            onClick={() => handlePropertyChange({ height: selectedOverlay.height + 5 })}
            className="px-2 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 font-mono font-bold text-slate-800"
          >
            +5 Alto
          </button>
        </div>
      </div>

      {/* 2. Tipografía y Contenido */}
      <PropertyGroup
        title="Tipografía y Texto"
        icon={<Type className="w-4 h-4" />}
        properties={[
          {
            label: 'Texto Contenido',
            type: 'text',
            value: selectedOverlay.text,
            placeholder: 'Escribe el texto superpuesto...',
            onChange: (val) => handlePropertyChange({ text: val }),
          },
          {
            label: 'Familia de Fuente',
            type: 'select',
            value: selectedOverlay.fontFamily || 'Helvetica',
            options: fontOptions,
            onChange: (val) => handlePropertyChange({ fontFamily: val as PDFFontFamily }),
          },
          {
            label: 'Tamaño de Fuente',
            type: 'number',
            value: selectedOverlay.fontSize || 12,
            min: 6,
            max: 96,
            suffix: 'pt',
            onChange: (val) => handlePropertyChange({ fontSize: Number(val) }),
          },
          {
            label: 'Color del Texto',
            type: 'color',
            value: selectedOverlay.textColor || '#000000',
            onChange: (val) => handlePropertyChange({ textColor: val }),
          },
          {
            label: 'Alineación de Texto',
            type: 'select',
            value: selectedOverlay.textAlign || 'left',
            options: [
              { label: 'Izquierda', value: 'left' },
              { label: 'Centro', value: 'center' },
              { label: 'Derecha', value: 'right' },
            ],
            onChange: (val) => handlePropertyChange({ textAlign: val as TextAlign }),
          },
        ]}
      />

      {/* Font Style Toggles (Bold / Italic) */}
      <div className="flex items-center gap-2 p-2 bg-white border border-slate-200 rounded-xl">
        <span className="text-xs font-medium text-slate-600 mr-2">Estilos:</span>
        <button
          onClick={() => handlePropertyChange({ isBold: !selectedOverlay.isBold })}
          className={`flex-1 py-1 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-all ${
            selectedOverlay.isBold ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
          <span>Negrita</span>
        </button>
        <button
          onClick={() => handlePropertyChange({ isItalic: !selectedOverlay.isItalic })}
          className={`flex-1 py-1 px-2.5 rounded-lg text-xs font-semibold italic flex items-center justify-center gap-1 transition-all ${
            selectedOverlay.isItalic ? 'bg-indigo-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <Italic className="w-3.5 h-3.5" />
          <span>Cursiva</span>
        </button>
      </div>

      {/* Quick Color Swatches Row */}
      <div className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1.5">
        <span className="text-[11px] font-medium text-slate-500 block">Paleta Rápida de Texto:</span>
        <div className="flex flex-wrap gap-1.5">
          {quickColorSwatches.map((swatch) => (
            <button
              key={swatch}
              onClick={() => handlePropertyChange({ textColor: swatch })}
              className={`w-6 h-6 rounded-full border transition-all ${
                selectedOverlay.textColor?.toLowerCase() === swatch.toLowerCase()
                  ? 'ring-2 ring-indigo-500 ring-offset-1 scale-110'
                  : 'border-slate-300 hover:scale-105'
              }`}
              style={{ backgroundColor: swatch }}
            />
          ))}
        </div>
      </div>

      {/* 3. Relleno y Fondo */}
      <PropertyGroup
        title="Relleno y Fondo (Parche)"
        icon={<Square className="w-4 h-4" />}
        properties={[
          {
            label: 'Color de Fondo (Whiteout)',
            type: 'color',
            value: selectedOverlay.backgroundColor || '#ffffff',
            onChange: (val) => handlePropertyChange({ backgroundColor: val }),
          },
          {
            label: 'Opacidad del Fondo',
            type: 'number',
            value: selectedOverlay.backgroundOpacity ?? 1.0,
            min: 0,
            max: 1,
            step: 0.05,
            suffix: '%',
            onChange: (val) => handlePropertyChange({ backgroundOpacity: Number(val) }),
          },
          {
            label: 'Margen de Seguridad (Padding)',
            type: 'number',
            value: selectedOverlay.padding ?? 2,
            min: 0,
            max: 15,
            suffix: 'pt',
            onChange: (val) => handlePropertyChange({ padding: Number(val) }),
          },
        ]}
      />

      {/* Paper Color Presets */}
      <div className="p-2.5 bg-white border border-slate-200 rounded-xl space-y-1.5">
        <span className="text-[11px] font-medium text-slate-500 block">Muestreo de Papel de Fondo:</span>
        <div className="grid grid-cols-2 gap-1.5">
          {PAPER_COLOR_PRESETS.map((preset) => (
            <button
              key={preset.hex}
              onClick={() => handlePropertyChange({ backgroundColor: preset.hex })}
              className={`p-1.5 border rounded-lg text-left flex items-center gap-2 transition-all ${
                selectedOverlay.backgroundColor?.toLowerCase() === preset.hex.toLowerCase()
                  ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-500/20'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div
                className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs shrink-0"
                style={{ backgroundColor: preset.hex }}
              />
              <span className="text-[11px] font-semibold text-slate-700 truncate">{preset.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Borde y Estilo */}
      <PropertyGroup
        title="Borde y Estructura"
        icon={<Paintbrush className="w-4 h-4" />}
        properties={[
          {
            label: 'Mostrar Borde',
            type: 'checkbox',
            value: !!selectedOverlay.hasBorder,
            onChange: (val) => handlePropertyChange({ hasBorder: Boolean(val) }),
          },
          {
            label: 'Color de Borde',
            type: 'color',
            value: selectedOverlay.borderColor || '#000000',
            onChange: (val) => handlePropertyChange({ borderColor: val }),
          },
          {
            label: 'Grosor de Borde',
            type: 'number',
            value: selectedOverlay.borderWidth || 1,
            min: 1,
            max: 10,
            suffix: 'px',
            onChange: (val) => handlePropertyChange({ borderWidth: Number(val) }),
          },
        ]}
      />

      {/* 5. Estilo de Casilla (Checkmark / Symbol) */}
      {selectedOverlay.type === 'checkmark' && (
        <PropertyGroup
          title="Casilla de Verificación / Marca"
          icon={<CheckSquare className="w-4 h-4" />}
          properties={[
            {
              label: 'Estado Marcado',
              type: 'checkbox',
              value: !!selectedOverlay.isChecked,
              onChange: (val) => handlePropertyChange({ isChecked: Boolean(val) }),
            },
            {
              label: 'Símbolo de Marca',
              type: 'select',
              value: selectedOverlay.checkmarkStyle || 'check',
              options: [
                { label: '✓ Marca de Verificación (Check)', value: 'check' },
                { label: '✕ Cruz de Selección (Cross)', value: 'cross' },
                { label: '• Viñeta (Bullet)', value: 'bullet' },
                { label: '▪ Punto / Bloque (Dot)', value: 'dot' },
              ],
              onChange: (val) => handlePropertyChange({ checkmarkStyle: val }),
            },
          ]}
        />
      )}

    </div>
  );
};
