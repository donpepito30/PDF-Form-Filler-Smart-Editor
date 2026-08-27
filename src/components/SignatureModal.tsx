/**
 * Signature Creation Modal
 * Supports drawing with smooth canvas strokes and typing with signature typography
 */

import React, { useState, useRef, useEffect } from 'react';
import { Pen, Type, Trash2, Check, X, Sparkles } from 'lucide-react';

interface SignatureModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveSignature: (dataUrl: string) => void;
}

export const SignatureModal: React.FC<SignatureModalProps> = ({
  isOpen,
  onClose,
  onSaveSignature,
}) => {
  const [activeTab, setActiveTab] = useState<'draw' | 'type'>('draw');
  const [typedName, setTypedName] = useState('Alejandro Ramirez');
  const [signatureColor, setSignatureColor] = useState('#0f172a');
  const [selectedFont, setSelectedFont] = useState<'font-serif' | 'font-cursive'>('font-cursive');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef<{ x: number; y: number } | null>(null);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (isOpen && activeTab === 'draw' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = signatureColor;
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
    }
  }, [isOpen, activeTab, signatureColor]);

  if (!isOpen) return null;

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const x = clientX - rect.left;
    const y = clientY - rect.top;

    isDrawing.current = true;
    lastPoint.current = { x, y };
    setHasDrawn(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current || !canvasRef.current || !lastPoint.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const currentX = clientX - rect.left;
    const currentY = clientY - rect.top;

    ctx.beginPath();
    ctx.moveTo(lastPoint.current.x, lastPoint.current.y);
    ctx.lineTo(currentX, currentY);
    ctx.stroke();

    lastPoint.current = { x: currentX, y: currentY };
  };

  const stopDrawing = () => {
    isDrawing.current = false;
    lastPoint.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const handleSave = () => {
    if (activeTab === 'draw') {
      const canvas = canvasRef.current;
      if (!canvas || !hasDrawn) return;
      const dataUrl = canvas.toDataURL('image/png');
      onSaveSignature(dataUrl);
      onClose();
    } else {
      // Generate canvas from typed text
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 400;
      tempCanvas.height = 160;
      const ctx = tempCanvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
      ctx.fillStyle = signatureColor;
      ctx.font = selectedFont === 'font-cursive' 
        ? 'italic 38px "Brush Script MT", "Caveat", "Dancing Script", cursive' 
        : 'italic 34px "Georgia", "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(typedName, 200, 80);

      // Add a subtle flourish underline
      ctx.beginPath();
      ctx.moveTo(70, 115);
      ctx.quadraticCurveTo(200, 130, 330, 110);
      ctx.strokeStyle = signatureColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const dataUrl = tempCanvas.toDataURL('image/png');
      onSaveSignature(dataUrl);
      onClose();
    }
  };

  return (
    <div id="signature-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div id="signature-modal-container" className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <Pen className="w-5 h-5 text-indigo-600" />
            <h3 className="text-base font-semibold text-slate-800">Crear o Insertar Firma</h3>
          </div>
          <button
            id="close-signature-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 bg-slate-100/70 p-1.5 mx-6 mt-4 rounded-lg">
          <button
            id="tab-draw-signature"
            onClick={() => setActiveTab('draw')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'draw'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Pen className="w-4 h-4" />
            Dibujar a Mano
          </button>
          <button
            id="tab-type-signature"
            onClick={() => setActiveTab('type')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition-all ${
              activeTab === 'type'
                ? 'bg-white text-indigo-600 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Type className="w-4 h-4" />
            Escribir Nombre
          </button>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-4">
          {activeTab === 'draw' ? (
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-medium text-slate-500">Dibuja tu firma con el ratón o lápiz táctil:</span>
                <button
                  id="clear-canvas-btn"
                  onClick={clearCanvas}
                  className="flex items-center gap-1 text-xs text-rose-600 hover:text-rose-700 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Limpiar trazo
                </button>
              </div>

              <div className="relative border-2 border-dashed border-slate-300 rounded-lg bg-slate-50/50 hover:border-slate-400 transition-colors">
                <canvas
                  id="signature-pad-canvas"
                  ref={canvasRef}
                  width={440}
                  height={160}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="w-full h-40 cursor-crosshair touch-none"
                />
                {!hasDrawn && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-slate-400 text-sm">
                    Firma aquí
                  </div>
                )}
                {/* Baseline Guide Line */}
                <div className="absolute bottom-6 left-8 right-8 border-b border-slate-200 pointer-events-none"></div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nombre o Iniciales:</label>
                <input
                  id="typed-signature-input"
                  type="text"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  placeholder="Escribe tu nombre completo..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-2">Estilo Caligráfico:</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    id="font-style-cursive-btn"
                    onClick={() => setSelectedFont('font-cursive')}
                    className={`p-4 border rounded-lg text-center transition-all ${
                      selectedFont === 'font-cursive'
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl italic font-serif text-slate-800 block truncate" style={{ fontFamily: '"Brush Script MT", "Caveat", cursive' }}>
                      {typedName || 'Firma de ejemplo'}
                    </span>
                    <span className="text-xs text-slate-400 mt-1 block">Estilo Caligrafía</span>
                  </button>

                  <button
                    id="font-style-serif-btn"
                    onClick={() => setSelectedFont('font-serif')}
                    className={`p-4 border rounded-lg text-center transition-all ${
                      selectedFont === 'font-serif'
                        ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-500/20'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <span className="text-xl italic font-serif text-slate-800 block truncate">
                      {typedName || 'Firma de ejemplo'}
                    </span>
                    <span className="text-xs text-slate-400 mt-1 block">Estilo Formal</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Color Selection */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-medium text-slate-600">Color de Tinta:</span>
            <div className="flex items-center gap-2">
              {[
                { label: 'Negro', color: '#0f172a' },
                { label: 'Azul Marino', color: '#1e3a8a' },
                { label: 'Azul Clásico', color: '#2563eb' },
              ].map(({ label, color }) => (
                <button
                  key={color}
                  onClick={() => setSignatureColor(color)}
                  className={`w-6 h-6 rounded-full border transition-all ${
                    signatureColor === color ? 'ring-2 ring-indigo-500 ring-offset-2 scale-110' : 'opacity-70 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: color }}
                  title={label}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50">
          <button
            id="cancel-signature-btn"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-200/50 rounded-lg transition-colors"
          >
            Cancelar
          </button>
          <button
            id="save-signature-btn"
            onClick={handleSave}
            disabled={activeTab === 'draw' ? !hasDrawn : !typedName.trim()}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors"
          >
            <Check className="w-4 h-4" />
            Colocar Firma en PDF
          </button>
        </div>

      </div>
    </div>
  );
};
