/**
 * Interactive Overlay Element
 * Handles scaling, dragging, 8-point resizing, inline text editing, and quick action bar
 */

import React, { useState, useRef, useEffect } from 'react';
import { Trash2, Copy, Move, Check, X, Type, Plus, Minus, Palette, Sparkles } from 'lucide-react';
import { SmartOverlay, PDFFontFamily } from '../types/pdf';

interface OverlayItemProps {
  overlay: SmartOverlay;
  scale: number;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (updated: SmartOverlay) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onOpenRichTextEditor?: (overlay: SmartOverlay) => void;
  pageWidth: number;
  pageHeight: number;
}

export const OverlayItem: React.FC<OverlayItemProps> = ({
  overlay,
  scale,
  isSelected,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onOpenRichTextEditor,
  pageWidth,
  pageHeight,
}) => {
  const [isEditingText, setIsEditingText] = useState(false);
  const [editText, setEditText] = useState(overlay.text);
  const isDragging = useRef(false);
  const isResizing = useRef<string | null>(null);
  const startMousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const startOverlayBox = useRef<{ x: number; y: number; width: number; height: number }>({
    x: overlay.x,
    y: overlay.y,
    width: overlay.width,
    height: overlay.height,
  });

  useEffect(() => {
    setEditText(overlay.text);
  }, [overlay.text]);

  // Scaled dimensions on screen
  const screenX = overlay.x * scale;
  const screenY = overlay.y * scale;
  const screenW = overlay.width * scale;
  const screenH = overlay.height * scale;
  const screenPadding = (overlay.padding ?? 2) * scale;

  // Handle Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (isEditingText) return;
    if ((e.target as HTMLElement).dataset.resizeHandle) return;

    e.stopPropagation();
    onSelect();

    isDragging.current = true;
    startMousePos.current = { x: e.clientX, y: e.clientY };
    startOverlayBox.current = {
      x: overlay.x,
      y: overlay.y,
      width: overlay.width,
      height: overlay.height,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isDragging.current) return;
      const dx = (moveEvent.clientX - startMousePos.current.x) / scale;
      const dy = (moveEvent.clientY - startMousePos.current.y) / scale;

      const newX = Math.max(0, Math.min(pageWidth - overlay.width, startOverlayBox.current.x + dx));
      const newY = Math.max(0, Math.min(pageHeight - overlay.height, startOverlayBox.current.y + dy));

      onUpdate({
        ...overlay,
        x: Math.round(newX * 10) / 10,
        y: Math.round(newY * 10) / 10,
      });
    };

    const handleMouseUp = () => {
      isDragging.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Handle Resizing (8 handles)
  const handleResizeStart = (e: React.MouseEvent, handle: string) => {
    e.stopPropagation();
    isResizing.current = handle;
    startMousePos.current = { x: e.clientX, y: e.clientY };
    startOverlayBox.current = {
      x: overlay.x,
      y: overlay.y,
      width: overlay.width,
      height: overlay.height,
    };

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!isResizing.current) return;
      const dx = (moveEvent.clientX - startMousePos.current.x) / scale;
      const dy = (moveEvent.clientY - startMousePos.current.y) / scale;

      let { x, y, width, height } = startOverlayBox.current;

      if (handle.includes('e')) {
        width = Math.max(10, width + dx);
      }
      if (handle.includes('s')) {
        height = Math.max(10, height + dy);
      }
      if (handle.includes('w')) {
        const newW = Math.max(10, width - dx);
        x = x + (width - newW);
        width = newW;
      }
      if (handle.includes('n')) {
        const newH = Math.max(10, height - dy);
        y = y + (height - newH);
        height = newH;
      }

      onUpdate({
        ...overlay,
        x: Math.max(0, Math.round(x * 10) / 10),
        y: Math.max(0, Math.round(y * 10) / 10),
        width: Math.round(width * 10) / 10,
        height: Math.round(height * 10) / 10,
      });
    };

    const handleMouseUp = () => {
      isResizing.current = null;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (overlay.type === 'rich-text' && onOpenRichTextEditor) {
      onOpenRichTextEditor(overlay);
    } else if (overlay.type !== 'signature') {
      setIsEditingText(true);
    }
  };

  const commitTextEdit = () => {
    setIsEditingText(false);
    onUpdate({
      ...overlay,
      text: editText,
    });
  };

  const adjustFontSize = (delta: number) => {
    const newSize = Math.max(6, Math.min(72, (overlay.fontSize || 12) + delta));
    onUpdate({
      ...overlay,
      fontSize: newSize,
    });
  };

  // Font family mapping for CSS
  const getCssFontFamily = (font: PDFFontFamily) => {
    if (font.includes('Times')) return '"Times New Roman", Times, serif';
    if (font.includes('Courier')) return '"Courier New", Courier, monospace';
    return 'Helvetica, Arial, sans-serif';
  };

  return (
    <div
      id={`overlay-item-${overlay.id}`}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      className={`absolute select-none transition-shadow group ${
        isSelected
          ? 'ring-2 ring-indigo-500 ring-offset-1 z-30 shadow-md'
          : 'hover:ring-1 hover:ring-indigo-300 z-20 cursor-move'
      }`}
      style={{
        left: `${screenX - screenPadding}px`,
        top: `${screenY - screenPadding}px`,
        width: `${screenW + screenPadding * 2}px`,
        height: `${screenH + screenPadding * 2}px`,
        backgroundColor: overlay.backgroundColor || '#ffffff',
        opacity: overlay.backgroundOpacity ?? 1,
        padding: `${screenPadding}px`,
        border: overlay.hasBorder ? `${(overlay.borderWidth || 1) * scale}px solid ${overlay.borderColor || '#cbd5e1'}` : undefined,
        borderRadius: '2px',
      }}
    >
      {/* Visual content */}
      <div className="w-full h-full relative flex flex-col justify-center overflow-hidden">
        {overlay.type === 'signature' && overlay.signatureDataUrl ? (
          <img
            src={overlay.signatureDataUrl}
            alt="Firma"
            className="w-full h-full object-contain pointer-events-none"
            referrerPolicy="no-referrer"
          />
        ) : overlay.type === 'checkmark' ? (
          <div
            onClick={() => onUpdate({ ...overlay, isChecked: !overlay.isChecked })}
            className="w-full h-full flex items-center justify-center cursor-pointer font-bold text-slate-800"
            style={{
              fontSize: `${Math.min(screenW, screenH) * 0.85}px`,
              color: overlay.textColor || '#000000',
            }}
          >
            {overlay.isChecked ?? true ? (overlay.checkmarkStyle === 'cross' ? '✕' : '✓') : ''}
          </div>
        ) : overlay.type === 'rich-text' && overlay.content?.blocks ? (
          <div 
            className="w-full h-full overflow-hidden text-left"
            style={{ lineHeight: overlay.lineSpacing || 1.2 }}
          >
            {overlay.content.blocks.map(block => {
              const mark = block.marks[0] || {};
              const style: React.CSSProperties = {
                fontSize: `${(overlay.fontSize || 12) * scale}px`,
                fontWeight: mark.bold ? 'bold' : 'normal',
                fontStyle: mark.italic ? 'italic' : 'normal',
                textDecoration: [
                  mark.underline ? 'underline' : '',
                  mark.strikethrough ? 'line-through' : ''
                ].filter(Boolean).join(' ') || 'none',
                color: mark.color || overlay.textColor || '#000000',
                backgroundColor: mark.backgroundColor || 'transparent',
              };

              if (block.type === 'heading') {
                return (
                  <div key={block.id} style={{ ...style, fontSize: `${(overlay.fontSize || 12) * 1.25 * scale}px` }} className="font-bold border-b border-slate-200">
                    {block.text}
                  </div>
                );
              }
              if (block.type === 'quote') {
                return (
                  <div key={block.id} style={style} className="pl-1.5 border-l-2 border-indigo-500 italic">
                    "{block.text}"
                  </div>
                );
              }
              if (block.type === 'list') {
                return (
                  <div key={block.id} style={style} className="flex items-start gap-1">
                    <span>•</span>
                    <span>{block.text}</span>
                  </div>
                );
              }
              return (
                <div key={block.id} style={style}>
                  {block.text}
                </div>
              );
            })}
          </div>
        ) : isEditingText ? (
          <textarea
            id={`inline-text-edit-${overlay.id}`}
            autoFocus
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            onBlur={commitTextEdit}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                commitTextEdit();
              }
              if (e.key === 'Escape') {
                setIsEditingText(false);
                setEditText(overlay.text);
              }
            }}
            className="w-full h-full resize-none bg-transparent border-0 outline-none p-0 focus:ring-0 leading-tight"
            style={{
              fontSize: `${(overlay.fontSize || 12) * scale}px`,
              fontFamily: getCssFontFamily(overlay.fontFamily || 'Helvetica'),
              color: overlay.textColor || '#000000',
              textAlign: overlay.textAlign || 'left',
              fontWeight: overlay.fontFamily?.includes('Bold') ? 'bold' : 'normal',
              fontStyle: overlay.fontFamily?.includes('Oblique') || overlay.fontFamily?.includes('Italic') ? 'italic' : 'normal',
            }}
          />
        ) : (
          <div
            className="w-full h-full whitespace-pre-wrap break-words leading-tight flex flex-col justify-center"
            style={{
              fontSize: `${(overlay.fontSize || 12) * scale}px`,
              fontFamily: getCssFontFamily(overlay.fontFamily || 'Helvetica'),
              color: overlay.textColor || '#000000',
              textAlign: overlay.textAlign || 'left',
              fontWeight: overlay.fontFamily?.includes('Bold') ? 'bold' : 'normal',
              fontStyle: overlay.fontFamily?.includes('Oblique') || overlay.fontFamily?.includes('Italic') ? 'italic' : 'normal',
            }}
          >
            {overlay.text || (overlay.type === 'whiteout' ? '' : <span className="text-slate-300 italic">Escribe texto...</span>)}
          </div>
        )}
      </div>

      {/* Floating Action Toolbar on Selected */}
      {isSelected && (
        <div
          id={`overlay-floating-toolbar-${overlay.id}`}
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute -top-10 left-0 bg-slate-900 text-white rounded-lg shadow-xl px-2 py-1 flex items-center gap-1.5 z-50 text-xs border border-slate-700 animate-in fade-in zoom-in-95 duration-100"
        >
          {overlay.type === 'rich-text' && onOpenRichTextEditor ? (
            <button
              id={`open-richtext-modal-${overlay.id}`}
              onClick={() => onOpenRichTextEditor(overlay)}
              title="Abrir Editor de Texto Enriquecido"
              className="p-1 hover:bg-indigo-600 rounded text-indigo-300 hover:text-white flex items-center gap-1 font-semibold"
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Editar Enriquecido</span>
            </button>
          ) : overlay.type !== 'signature' && overlay.type !== 'checkmark' && (
            <>
              <button
                id={`font-decrease-${overlay.id}`}
                onClick={() => adjustFontSize(-1)}
                title="Reducir tamaño fuente"
                className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono text-slate-300 px-1">
                {overlay.fontSize || 12}pt
              </span>
              <button
                id={`font-increase-${overlay.id}`}
                onClick={() => adjustFontSize(1)}
                title="Aumentar tamaño fuente"
                className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-3.5 bg-slate-700 mx-0.5" />
              <button
                id={`edit-inline-btn-${overlay.id}`}
                onClick={() => setIsEditingText(true)}
                title="Editar texto"
                className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white"
              >
                <Type className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            id={`duplicate-overlay-btn-${overlay.id}`}
            onClick={onDuplicate}
            title="Duplicar elemento"
            className="p-1 hover:bg-slate-800 rounded text-slate-300 hover:text-white"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          <button
            id={`delete-overlay-btn-${overlay.id}`}
            onClick={onDelete}
            title="Eliminar elemento"
            className="p-1 hover:bg-rose-900/60 rounded text-rose-400 hover:text-rose-200"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 8 Resize Handles */}
      {isSelected && (
        <>
          <div
            data-resize-handle="nw"
            onMouseDown={(e) => handleResizeStart(e, 'nw')}
            className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-nwse-resize z-40"
          />
          <div
            data-resize-handle="n"
            onMouseDown={(e) => handleResizeStart(e, 'n')}
            className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-ns-resize z-40"
          />
          <div
            data-resize-handle="ne"
            onMouseDown={(e) => handleResizeStart(e, 'ne')}
            className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-nesw-resize z-40"
          />
          <div
            data-resize-handle="e"
            onMouseDown={(e) => handleResizeStart(e, 'e')}
            className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-ew-resize z-40"
          />
          <div
            data-resize-handle="se"
            onMouseDown={(e) => handleResizeStart(e, 'se')}
            className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-nwse-resize z-40"
          />
          <div
            data-resize-handle="s"
            onMouseDown={(e) => handleResizeStart(e, 's')}
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-ns-resize z-40"
          />
          <div
            data-resize-handle="sw"
            onMouseDown={(e) => handleResizeStart(e, 'sw')}
            className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-nesw-resize z-40"
          />
          <div
            data-resize-handle="w"
            onMouseDown={(e) => handleResizeStart(e, 'w')}
            className="absolute top-1/2 -left-1.5 -translate-y-1/2 w-3 h-3 bg-white border-2 border-indigo-600 rounded-sm cursor-ew-resize z-40"
          />
        </>
      )}
    </div>
  );
};
