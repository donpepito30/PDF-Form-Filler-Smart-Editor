/**
 * Export and Download Modal for Final Edited PDF
 */

import React, { useState } from 'react';
import { Download, FileText, CheckCircle2, ShieldCheck, Layers, X, Loader2, Sparkles } from 'lucide-react';
import { AcroFormField, SmartOverlay } from '../types/pdf';

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileName: string;
  acroFields: AcroFormField[];
  overlays: SmartOverlay[];
  numPages: number;
  onConfirmDownload: (options: { fileName: string; flatten: boolean }) => Promise<void>;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  isOpen,
  onClose,
  fileName,
  acroFields,
  overlays,
  numPages,
  onConfirmDownload,
}) => {
  const [outputName, setOutputName] = useState(() => {
    const clean = fileName.replace(/\.pdf$/i, '');
    return `${clean}_editado.pdf`;
  });
  const [flattenForm, setFlattenForm] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  if (!isOpen) return null;

  const handleDownload = async () => {
    setIsExporting(true);
    try {
      await onConfirmDownload({
        fileName: outputName.endsWith('.pdf') ? outputName : `${outputName}.pdf`,
        flatten: flattenForm,
      });
      onClose();
    } catch (err) {
      console.error('Error generating PDF:', err);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div id="download-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div id="download-modal-container" className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Download className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-800">Exportar y Descargar PDF</h3>
          </div>
          <button
            id="close-download-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          
          {/* Summary Box */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 space-y-2">
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Resumen de Cambios Aplicados</h4>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="bg-white p-2.5 rounded-md border border-slate-200 text-center">
                <span className="block text-lg font-bold text-slate-800">{acroFields.length}</span>
                <span className="text-[11px] text-slate-500">Campos AcroForm</span>
              </div>
              <div className="bg-white p-2.5 rounded-md border border-slate-200 text-center">
                <span className="block text-lg font-bold text-indigo-600">{overlays.length}</span>
                <span className="text-[11px] text-slate-500">Parches / Textos</span>
              </div>
              <div className="bg-white p-2.5 rounded-md border border-slate-200 text-center">
                <span className="block text-lg font-bold text-slate-800">{numPages}</span>
                <span className="text-[11px] text-slate-500">Páginas Totales</span>
              </div>
            </div>
          </div>

          {/* Filename Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Nombre del Archivo de Salida:</label>
            <div className="relative">
              <input
                id="export-filename-input"
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium text-slate-800"
              />
              <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3 pt-1">
            <h4 className="text-xs font-semibold text-slate-700">Opciones de Formato y Seguridad</h4>
            
            <label className="flex items-start gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50/70 cursor-pointer transition-colors">
              <input
                id="flatten-form-checkbox"
                type="checkbox"
                checked={flattenForm}
                onChange={(e) => setFlattenForm(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <div className="flex-1 text-xs">
                <span className="font-semibold text-slate-800 block">Aplanar formulario (Flatten PDF)</span>
                <span className="text-slate-500 leading-relaxed block mt-0.5">
                  Convierte todos los campos interactivos en gráficos estáticos no modificables. Ideal para firmas oficiales, facturas o contratos finales.
                </span>
              </div>
            </label>
          </div>

          {/* Privacy Guarantee */}
          <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200/80 rounded-lg text-xs text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span><strong>100% Procesamiento Local:</strong> Tus datos y documentos nunca salen de tu dispositivo ni se envían a la nube.</span>
          </div>

        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            id="cancel-download-btn"
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200/50 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            id="confirm-download-btn"
            onClick={handleDownload}
            disabled={isExporting || !outputName.trim()}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generando PDF...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Descargar Documento
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
