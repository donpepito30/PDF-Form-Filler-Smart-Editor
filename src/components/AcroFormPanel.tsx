/**
 * METHOD 2 Sidebar Panel: AcroForm Detection & Control
 * Lists all interactive fields for fast filling, bulk operations, and JSON export/import
 */

import React, { useState } from 'react';
import { 
  FormInput, 
  Search, 
  Sparkles, 
  Trash2, 
  Download, 
  Upload, 
  CheckCircle2, 
  HelpCircle,
  FileCheck2,
  Lock
} from 'lucide-react';
import { AcroFormField } from '../types/pdf';

interface AcroFormPanelProps {
  acroFields: AcroFormField[];
  hasAcroForm: boolean;
  currentPageIndex: number;
  onUpdateField: (name: string, value: string | boolean | string[]) => void;
  onJumpToPage: (pageIndex: number) => void;
  onSwitchToSmartOverlayTab: () => void;
}

export const AcroFormPanel: React.FC<AcroFormPanelProps> = ({
  acroFields,
  hasAcroForm,
  currentPageIndex,
  onUpdateField,
  onJumpToPage,
  onSwitchToSmartOverlayTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('all');

  const filteredFields = acroFields.filter((field) => {
    const matchesSearch = field.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      String(field.value).toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = filterType === 'all' || field.type === filterType;
    return matchesSearch && matchesType;
  });

  // Autofill realistic sample data into AcroForm fields
  const handleAutofillDemo = () => {
    acroFields.forEach((field) => {
      const name = field.name.toLowerCase();
      if (field.type === 'text') {
        if (name.includes('name') || name.includes('nombre')) onUpdateField(field.name, 'Dra. Valentina Montes');
        else if (name.includes('mail') || name.includes('correo')) onUpdateField(field.name, 'v.montes@empresa.com');
        else if (name.includes('phone') || name.includes('tel')) onUpdateField(field.name, '+34 600 112 233');
        else if (name.includes('dni') || name.includes('doc') || name.includes('id')) onUpdateField(field.name, '48920194-P');
        else if (name.includes('address') || name.includes('dir')) onUpdateField(field.name, 'Paseo de la Castellana 120');
        else if (name.includes('city') || name.includes('ciudad')) onUpdateField(field.name, 'Madrid');
        else if (field.isMultiline) onUpdateField(field.name, 'Información completada automáticamente mediante el sistema de llenado inteligente.');
        else onUpdateField(field.name, 'Dato Verificado');
      } else if (field.type === 'checkbox') {
        onUpdateField(field.name, true);
      }
    });
  };

  // Clear all fields
  const handleClearAll = () => {
    acroFields.forEach((field) => {
      if (field.type === 'checkbox') onUpdateField(field.name, false);
      else if (field.type === 'optionlist') onUpdateField(field.name, []);
      else onUpdateField(field.name, '');
    });
  };

  // Export fields as JSON
  const handleExportJson = () => {
    const data = acroFields.reduce((acc, f) => {
      acc[f.name] = f.value;
      return acc;
    }, {} as Record<string, any>);

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'datos_formulario.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import fields from JSON
  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        Object.entries(json).forEach(([key, val]) => {
          onUpdateField(key, val as any);
        });
      } catch (err) {
        console.error('Error importing JSON:', err);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!hasAcroForm || acroFields.length === 0) {
    return (
      <div id="acroform-empty-state" className="p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-slate-400 shadow-2xs">
          <FormInput className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800">Documento Plano Detectado</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Este PDF no contiene campos AcroForm nativos interactivos. Para modificar o insertar datos en este documento:
          </p>
        </div>
        <button
          id="switch-to-smart-overlay-btn"
          onClick={onSwitchToSmartOverlayTab}
          className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 shadow-xs transition-colors"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          Usar Edición Inteligente (Smart Overlay)
        </button>
      </div>
    );
  }

  return (
    <div id="acroform-panel-container" className="flex flex-col h-full bg-white select-none">
      
      {/* Header Actions */}
      <div className="p-3.5 border-b border-slate-200 space-y-3 bg-slate-50/70">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <FormInput className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-slate-800">Campos AcroForm</span>
            <span className="bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-semibold px-2 py-0.5 rounded-full">
              {acroFields.length}
            </span>
          </div>
          
          <div className="flex items-center gap-1">
            <button
              id="autofill-demo-btn"
              onClick={handleAutofillDemo}
              title="Rellenar campos con datos de prueba"
              className="px-2 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold flex items-center gap-1 shadow-2xs transition-colors"
            >
              <Sparkles className="w-3 h-3 text-amber-500" />
              Autollenar
            </button>
            <button
              id="clear-all-fields-btn"
              onClick={handleClearAll}
              title="Borrar todos los valores"
              className="p-1 hover:bg-slate-100 rounded-md text-slate-400 hover:text-rose-600 border border-transparent hover:border-slate-200 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="relative">
          <input
            id="acroform-search-input"
            type="text"
            placeholder="Buscar campo por nombre o valor..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none placeholder-slate-400 transition-colors"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
        </div>

        {/* JSON Import/Export Actions */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            id="export-json-btn"
            onClick={handleExportJson}
            className="flex-1 py-1 px-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 shadow-2xs transition-colors"
          >
            <Download className="w-3 h-3 text-slate-400" />
            Exportar JSON
          </button>
          <label className="flex-1 py-1 px-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-md text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer shadow-2xs transition-colors">
            <Upload className="w-3 h-3 text-slate-400" />
            Importar JSON
            <input
              id="import-json-file-input"
              type="file"
              accept=".json"
              onChange={handleImportJson}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Fields List */}
      <div id="acroform-fields-list" className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {filteredFields.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            No se encontraron campos que coincidan con la búsqueda.
          </div>
        ) : (
          filteredFields.map((field) => {
            const isCurrentPage = field.pageIndex === currentPageIndex;

            return (
              <div
                key={field.name}
                id={`acro-field-card-${field.name}`}
                className={`p-3 rounded-lg border transition-all ${
                  isCurrentPage
                    ? 'border-indigo-300 bg-indigo-50/20 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300 shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-800 truncate" title={field.name}>
                    {field.name}
                  </label>
                  <button
                    onClick={() => onJumpToPage(field.pageIndex)}
                    className="text-[10px] font-mono text-indigo-700 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-1.5 py-0.5 rounded border border-indigo-200/60 font-semibold transition-colors"
                  >
                    Pág. {field.pageIndex + 1}
                  </button>
                </div>

                {/* Field Control Type */}
                {field.type === 'checkbox' ? (
                  <label className="flex items-center gap-2 cursor-pointer mt-1">
                    <input
                      id={`sidebar-checkbox-${field.name}`}
                      type="checkbox"
                      checked={Boolean(field.value)}
                      onChange={(e) => onUpdateField(field.name, e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
                    />
                    <span className="text-xs text-slate-600 font-medium">
                      {field.value ? 'Marcado (Verificado)' : 'Desmarcado'}
                    </span>
                  </label>
                ) : field.type === 'dropdown' && field.options ? (
                  <select
                    id={`sidebar-dropdown-${field.name}`}
                    value={String(field.value || '')}
                    onChange={(e) => onUpdateField(field.name, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-colors"
                  >
                    {field.options.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'radio' && field.options ? (
                  <div className="space-y-1.5 mt-1">
                    {field.options.map((opt) => (
                      <label key={opt} className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 font-medium">
                        <input
                          type="radio"
                          name={field.name}
                          value={opt}
                          checked={field.value === opt}
                          onChange={() => onUpdateField(field.name, opt)}
                          className="w-3.5 h-3.5 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                ) : field.isMultiline ? (
                  <textarea
                    id={`sidebar-textarea-${field.name}`}
                    rows={3}
                    value={String(field.value || '')}
                    onChange={(e) => onUpdateField(field.name, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none resize-none transition-colors"
                  />
                ) : (
                  <input
                    id={`sidebar-input-${field.name}`}
                    type="text"
                    value={String(field.value || '')}
                    onChange={(e) => onUpdateField(field.name, e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
