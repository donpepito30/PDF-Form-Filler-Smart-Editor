/**
 * METHOD 1 Sidebar Panel: Smart Overlay & Whiteout Patch Controls
 * Typography settings, high-fidelity color sampling, extracted text search & replace list, and overlay management
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Type, 
  Pipette, 
  Square, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Trash2, 
  Copy, 
  PenTool, 
  CheckSquare, 
  Search,
  Eye,
  Sliders,
  Layers,
  Settings2
} from 'lucide-react';
import { 
  SmartOverlay, 
  PDFFontFamily, 
  TextAlign, 
  ExtractedTextItem 
} from '../types/pdf';
import { PAPER_COLOR_PRESETS } from '../utils/colorSampler';
import { AdvancedPropertiesPanel } from './AdvancedPropertiesPanel';

interface SmartOverlayPanelProps {
  selectedOverlay: SmartOverlay | null;
  overlays: SmartOverlay[];
  currentPageIndex: number;
  activeFontFamily: PDFFontFamily;
  activeFontSize: number;
  activeTextColor: string;
  activeBgColor: string;
  activePadding: number;
  activeTextAlign: TextAlign;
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

export const SmartOverlayPanel: React.FC<SmartOverlayPanelProps> = ({
  selectedOverlay,
  overlays,
  currentPageIndex,
  activeFontFamily,
  activeFontSize,
  activeTextColor,
  activeBgColor,
  activePadding,
  activeTextAlign,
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
  const [activeSubTab, setActiveSubTab] = useState<'advanced' | 'style' | 'layers'>('advanced');

  // Auto-switch to advanced properties tab when an overlay is selected
  useEffect(() => {
    if (selectedOverlay) {
      setActiveSubTab('advanced');
    }
  }, [selectedOverlay?.id]);

  const currentPageOverlays = overlays.filter(o => o.pageIndex === currentPageIndex);

  // Target either the selected overlay or global active values
  const currentFont = selectedOverlay?.fontFamily || activeFontFamily;
  const currentSize = selectedOverlay?.fontSize || activeFontSize;
  const currentTextColor = selectedOverlay?.textColor || activeTextColor;
  const currentBgColor = selectedOverlay?.backgroundColor || activeBgColor;
  const currentPadding = selectedOverlay?.padding ?? activePadding;
  const currentAlign = selectedOverlay?.textAlign || activeTextAlign;

  const fontOptions: { id: PDFFontFamily; label: string }[] = [
    { id: 'Helvetica', label: 'Helvetica / Arial (Estándar)' },
    { id: 'Helvetica-Bold', label: 'Helvetica Negrita (Bold)' },
    { id: 'Helvetica-Oblique', label: 'Helvetica Cursiva (Italic)' },
    { id: 'Times-Roman', label: 'Times Roman (Serif)' },
    { id: 'Times-Bold', label: 'Times Roman Negrita (Bold)' },
    { id: 'Times-Italic', label: 'Times Roman Cursiva (Italic)' },
    { id: 'Courier', label: 'Courier (Monoespaciada)' },
    { id: 'Courier-Bold', label: 'Courier Negrita (Bold)' },
  ];

  const textColorSwatches = [
    '#000000',
    '#1e293b',
    '#334155',
    '#2563eb',
    '#1d4ed8',
    '#dc2626',
    '#16a34a',
    '#d97706',
    '#7c3aed',
  ];

  return (
    <div id="smart-overlay-panel-container" className="flex flex-col h-full bg-white select-none">
      
      {/* Sub Tabs */}
      <div className="flex border-b border-slate-200 bg-slate-50/80 p-1.5 gap-1">
        <button
          id="subtab-advanced-btn"
          onClick={() => setActiveSubTab('advanced')}
          className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-all ${
            activeSubTab === 'advanced'
              ? 'bg-white text-indigo-600 shadow-2xs border border-slate-200 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Settings2 className="w-3.5 h-3.5" />
          <span>Propiedades</span>
          {selectedOverlay && (
            <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse shrink-0" />
          )}
        </button>

        <button
          id="subtab-style-btn"
          onClick={() => setActiveSubTab('style')}
          className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-all ${
            activeSubTab === 'style'
              ? 'bg-white text-indigo-600 shadow-2xs border border-slate-200 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Defaults</span>
        </button>

        <button
          id="subtab-layers-btn"
          onClick={() => setActiveSubTab('layers')}
          className={`flex-1 py-1.5 px-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-1 transition-all ${
            activeSubTab === 'layers'
              ? 'bg-white text-indigo-600 shadow-2xs border border-slate-200 font-bold'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Capas ({currentPageOverlays.length})</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
        {activeSubTab === 'advanced' ? (
          <AdvancedPropertiesPanel
            selectedOverlay={selectedOverlay}
            onUpdate={onUpdateSelectedOverlay}
            onDelete={onDeleteOverlay}
            onDuplicate={onDuplicateOverlay}
            onDeselect={() => onSelectOverlay(null)}
          />
        ) : activeSubTab === 'style' ? (
          <>
            {/* Context Badge if Overlay Selected */}
            {selectedOverlay ? (
              <div className="flex items-center justify-between p-2.5 bg-indigo-50/70 border border-indigo-200/80 rounded-lg text-xs">
                <span className="font-semibold text-indigo-900">
                  Modificando Elemento Seleccionado
                </span>
                <button
                  id="deselect-overlay-btn"
                  onClick={() => onSelectOverlay(null)}
                  className="text-[11px] text-indigo-600 hover:underline"
                >
                  Deseleccionar
                </button>
              </div>
            ) : (
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-500">
                Ajusta las propiedades por defecto para nuevas inserciones o parches.
              </div>
            )}

            {/* Typography Section */}
            <div className="space-y-3">
              <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-indigo-600" />
                Fuente y Tipografía
              </h4>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Familia de Fuente:</label>
                <select
                  id="font-family-select"
                  value={currentFont}
                  onChange={(e) => {
                    const val = e.target.value as PDFFontFamily;
                    onChangeFontFamily(val);
                    if (selectedOverlay) onUpdateSelectedOverlay({ fontFamily: val });
                  }}
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {fontOptions.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Font Size & Alignment */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Tamaño:</label>
                  <div className="flex items-center gap-2">
                    <input
                      id="font-size-number-input"
                      type="number"
                      min={6}
                      max={72}
                      value={currentSize}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 12;
                        onChangeFontSize(val);
                        if (selectedOverlay) onUpdateSelectedOverlay({ fontSize: val });
                      }}
                      className="w-full px-2 py-1 bg-white border border-slate-300 rounded-md text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">pt</span>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">Alineación:</label>
                  <div className="flex items-center border border-slate-300 rounded-md bg-white p-0.5">
                    {[
                      { id: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                      { id: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                      { id: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                    ].map((align) => (
                      <button
                        key={align.id}
                        onClick={() => {
                          onChangeTextAlign(align.id as TextAlign);
                          if (selectedOverlay) onUpdateSelectedOverlay({ textAlign: align.id as TextAlign });
                        }}
                        className={`flex-1 py-1 flex items-center justify-center rounded text-slate-600 hover:text-slate-900 transition-colors ${
                          currentAlign === align.id ? 'bg-indigo-100 text-indigo-700 font-bold' : ''
                        }`}
                      >
                        {align.icon}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Text Color */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Color del Texto:</label>
                <div className="flex items-center gap-2">
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {textColorSwatches.map((color) => (
                      <button
                        key={color}
                        onClick={() => {
                          onChangeTextColor(color);
                          if (selectedOverlay) onUpdateSelectedOverlay({ textColor: color });
                        }}
                        className={`w-5 h-5 rounded-full border transition-all ${
                          currentTextColor === color
                            ? 'ring-2 ring-indigo-500 ring-offset-1 scale-110'
                            : 'border-slate-300 hover:scale-105'
                        }`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                  <input
                    type="color"
                    value={currentTextColor}
                    onChange={(e) => {
                      onChangeTextColor(e.target.value);
                      if (selectedOverlay) onUpdateSelectedOverlay({ textColor: e.target.value });
                    }}
                    className="w-7 h-7 p-0 border border-slate-300 rounded cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Square className="w-3.5 h-3.5 text-indigo-600" />
                  Color de Parche Blanco (Fondo)
                </h4>
                <button
                  id="trigger-eyedropper-btn"
                  onClick={onTriggerEyedropper}
                  className="flex items-center gap-1 text-[11px] text-indigo-600 hover:text-indigo-800 font-medium hover:underline"
                >
                  <Pipette className="w-3 h-3" />
                  Muestrear con Cuentagotas
                </button>
              </div>

              {/* Active Patch Color Display */}
              <div className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg">
                <div
                  className="w-8 h-8 rounded border border-slate-300 shadow-2xs shrink-0"
                  style={{ backgroundColor: currentBgColor }}
                />
                <div className="flex-1">
                  <span className="block text-[11px] font-mono font-semibold text-slate-800 uppercase">
                    {currentBgColor}
                  </span>
                  <span className="text-[10px] text-slate-500">Color de papel muestreado</span>
                </div>
                <input
                  type="color"
                  value={currentBgColor}
                  onChange={(e) => {
                    onChangeBgColor(e.target.value);
                    if (selectedOverlay) onUpdateSelectedOverlay({ backgroundColor: e.target.value });
                  }}
                  className="w-7 h-7 p-0 border border-slate-300 rounded cursor-pointer"
                />
              </div>

              {/* Paper Presets */}
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1.5">Paleta de Tonos de Papel:</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {PAPER_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      onClick={() => {
                        onChangeBgColor(preset.hex);
                        if (selectedOverlay) onUpdateSelectedOverlay({ backgroundColor: preset.hex });
                      }}
                      className={`p-1.5 border rounded-md text-left flex items-center gap-2 transition-all ${
                        currentBgColor.toLowerCase() === preset.hex.toLowerCase()
                          ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500/20'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <div className="overflow-hidden">
                        <span className="block text-[11px] font-medium text-slate-700 truncate">{preset.name}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Padding Slider */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-[11px] font-medium text-slate-500">Margen de Seguridad (Padding):</label>
                  <span className="text-[11px] font-mono text-slate-700">{currentPadding} pt</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={currentPadding}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onChangePadding(val);
                    if (selectedOverlay) onUpdateSelectedOverlay({ padding: val });
                  }}
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* Quick Actions */}
            <div className="border-t border-slate-200 pt-4 space-y-2.5">
              <h4 className="text-xs font-bold text-slate-800">Acciones Rápidas</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  id="add-quick-text-btn"
                  onClick={onAddQuickText}
                  className="p-2 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <Type className="w-3.5 h-3.5 text-indigo-600" />
                  Insertar Texto
                </button>
                <button
                  id="add-quick-whiteout-btn"
                  onClick={onAddQuickWhiteout}
                  className="p-2 border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 rounded-lg text-xs font-semibold text-slate-700 flex items-center justify-center gap-2 shadow-2xs transition-colors"
                >
                  <Square className="w-3.5 h-3.5 text-slate-600" />
                  Crear Parche
                </button>
              </div>
              <button
                id="create-signature-sidebar-btn"
                onClick={onOpenSignatureModal}
                className="w-full p-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
              >
                <PenTool className="w-3.5 h-3.5 text-amber-300" />
                Diseñar / Insertar Firma
              </button>
            </div>
          </>
        ) : (
          /* Elements List on Current Page */
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">
                Página {currentPageIndex + 1} ({currentPageOverlays.length} elementos)
              </span>
            </div>

            {currentPageOverlays.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No hay elementos superpuestos en esta página.
              </div>
            ) : (
              <div className="space-y-2">
                {currentPageOverlays.map((overlay, idx) => {
                  const isSelected = selectedOverlay?.id === overlay.id;

                  return (
                    <div
                      key={overlay.id}
                      id={`sidebar-overlay-item-${overlay.id}`}
                      onClick={() => onSelectOverlay(overlay.id)}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer flex items-center justify-between gap-2 transition-all ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        {overlay.type === 'signature' ? (
                          <PenTool className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        ) : overlay.type === 'checkmark' ? (
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        ) : overlay.type === 'whiteout' ? (
                          <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <Type className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        )}
                        <span className="font-medium text-slate-800 truncate">
                          {overlay.text || (overlay.type === 'whiteout' ? 'Parche Blanco' : 'Firma')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDuplicateOverlay(overlay.id);
                          }}
                          title="Duplicar"
                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteOverlay(overlay.id);
                          }}
                          title="Eliminar"
                          className="p-1 hover:bg-rose-50 rounded text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
};
