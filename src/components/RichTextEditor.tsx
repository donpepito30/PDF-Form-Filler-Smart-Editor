/**
 * Rich Text Editor Modal & Overlay Component
 * Supports block-level formatting (paragraph, heading, list, quote),
 * inline mark formatting (bold, italic, underline, strikethrough, text color, highlight color),
 * line spacing controls, and live interactive rendering.
 */

import React, { useState } from 'react';
import { 
  Bold, 
  Italic, 
  Underline, 
  Strikethrough, 
  Type, 
  Heading1, 
  List, 
  Quote, 
  Palette, 
  Highlighter, 
  Plus, 
  Trash2, 
  MoveUp, 
  MoveDown, 
  Check, 
  X, 
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Sliders
} from 'lucide-react';
import { SmartOverlay, RichTextOverlay, RichTextContent, RichTextBlock, RichTextMark } from '../types/pdf';

interface RichTextEditorModalProps {
  overlay: SmartOverlay;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedContent: RichTextContent, lineSpacing: number) => void;
}

const COLOR_PRESETS = [
  '#000000', '#334155', '#475569', '#dc2626', 
  '#d97706', '#059669', '#2563eb', '#7c3aed', '#db2777'
];

const HIGHLIGHT_PRESETS = [
  'transparent', '#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#e2e8f0'
];

export const RichTextEditorModal: React.FC<RichTextEditorModalProps> = ({
  overlay,
  isOpen,
  onClose,
  onSave,
}) => {
  // Initialize blocks from overlay or create default block structure
  const initialContent: RichTextContent = (overlay.content && overlay.content.blocks && overlay.content.blocks.length > 0)
    ? overlay.content
    : {
        blocks: [
          {
            id: `block-${Date.now()}-0`,
            type: 'paragraph',
            text: overlay.text || 'Texto inicial enriquecido...',
            marks: [
              {
                bold: overlay.isBold,
                italic: overlay.isItalic,
                color: overlay.textColor || '#000000',
              }
            ]
          }
        ]
      };

  const [blocks, setBlocks] = useState<RichTextBlock[]>(initialContent.blocks);
  const [lineSpacing, setLineSpacing] = useState<number>(overlay.lineSpacing || 1.2);
  const [activeBlockId, setActiveBlockId] = useState<string>(initialContent.blocks[0]?.id || '');

  if (!isOpen) return null;

  const activeBlock = blocks.find(b => b.id === activeBlockId) || blocks[0];

  const handleUpdateActiveBlock = (updater: (block: RichTextBlock) => RichTextBlock) => {
    setBlocks(prev => prev.map(b => b.id === activeBlockId ? updater(b) : b));
  };

  const toggleMark = (markKey: 'bold' | 'italic' | 'underline' | 'strikethrough') => {
    if (!activeBlock) return;
    handleUpdateActiveBlock(block => {
      const currentMarks = block.marks[0] || {};
      const newMarks: RichTextMark = {
        ...currentMarks,
        [markKey]: !currentMarks[markKey],
      };
      return {
        ...block,
        marks: [newMarks],
      };
    });
  };

  const setBlockColor = (color: string) => {
    if (!activeBlock) return;
    handleUpdateActiveBlock(block => {
      const currentMarks = block.marks[0] || {};
      return {
        ...block,
        marks: [{ ...currentMarks, color }],
      };
    });
  };

  const setBlockHighlight = (backgroundColor: string) => {
    if (!activeBlock) return;
    handleUpdateActiveBlock(block => {
      const currentMarks = block.marks[0] || {};
      return {
        ...block,
        marks: [{ ...currentMarks, backgroundColor: backgroundColor === 'transparent' ? undefined : backgroundColor }],
      };
    });
  };

  const setBlockType = (type: RichTextBlock['type']) => {
    if (!activeBlock) return;
    handleUpdateActiveBlock(block => ({ ...block, type }));
  };

  const handleAddBlock = () => {
    const newBlock: RichTextBlock = {
      id: `block-${Date.now()}-${blocks.length}`,
      type: 'paragraph',
      text: 'Nuevo párrafo...',
      marks: [{ color: overlay.textColor || '#000000' }],
    };
    setBlocks(prev => [...prev, newBlock]);
    setActiveBlockId(newBlock.id);
  };

  const handleDeleteBlock = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (blocks.length <= 1) return; // Keep at least one block
    const newBlocks = blocks.filter(b => b.id !== id);
    setBlocks(newBlocks);
    if (activeBlockId === id) {
      setActiveBlockId(newBlocks[0].id);
    }
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down', e: React.MouseEvent) => {
    e.stopPropagation();
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const nextBlocks = [...blocks];
    const temp = nextBlocks[index];
    nextBlocks[index] = nextBlocks[targetIndex];
    nextBlocks[targetIndex] = temp;
    setBlocks(nextBlocks);
  };

  const handleSave = () => {
    onSave({ blocks }, lineSpacing);
    onClose();
  };

  // Helper for rendering block styled text
  const renderBlockPreview = (block: RichTextBlock) => {
    const mark = block.marks[0] || {};
    const style: React.CSSProperties = {
      fontWeight: mark.bold ? 'bold' : 'normal',
      fontStyle: mark.italic ? 'italic' : 'normal',
      textDecoration: [
        mark.underline ? 'underline' : '',
        mark.strikethrough ? 'line-through' : ''
      ].filter(Boolean).join(' ') || 'none',
      color: mark.color || '#000000',
      backgroundColor: mark.backgroundColor || 'transparent',
      lineHeight: lineSpacing,
    };

    switch (block.type) {
      case 'heading':
        return (
          <h3 style={style} className="text-lg font-bold my-1 border-b border-slate-200 pb-1">
            {block.text || <span className="text-slate-300 italic">Título vacío...</span>}
          </h3>
        );
      case 'quote':
        return (
          <blockquote style={style} className="pl-3 border-l-4 border-indigo-500 italic my-1 bg-slate-50 py-1 pr-2 rounded-r">
            "{block.text || <span className="text-slate-300 italic">Cita vacía...</span>}"
          </blockquote>
        );
      case 'list':
        return (
          <div style={style} className="flex items-start gap-2 my-1 pl-2">
            <span className="text-indigo-600 font-bold">•</span>
            <span>{block.text || <span className="text-slate-300 italic">Item de lista...</span>}</span>
          </div>
        );
      case 'paragraph':
      default:
        return (
          <p style={style} className="my-1">
            {block.text || <span className="text-slate-300 italic">Párrafo vacío...</span>}
          </p>
        );
    }
  };

  const activeMarks = activeBlock?.marks[0] || {};

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div 
        id="rich-text-editor-modal"
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl flex flex-col max-h-[90vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Editor de Texto Enriquecido</h3>
              <p className="text-xs text-slate-500">Formatos por bloque, resaltados, marcas y espaciado</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="p-3 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center gap-2">
          
          {/* Block Type Selector */}
          <div className="flex bg-white rounded-lg p-0.5 border border-slate-200 shadow-2xs">
            <button
              onClick={() => setBlockType('paragraph')}
              title="Párrafo"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-colors ${
                activeBlock?.type === 'paragraph' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Párrafo</span>
            </button>
            <button
              onClick={() => setBlockType('heading')}
              title="Título"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-colors ${
                activeBlock?.type === 'heading' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Heading1 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Título</span>
            </button>
            <button
              onClick={() => setBlockType('list')}
              title="Lista"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-colors ${
                activeBlock?.type === 'list' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lista</span>
            </button>
            <button
              onClick={() => setBlockType('quote')}
              title="Cita"
              className={`p-1.5 rounded-md text-xs flex items-center gap-1 font-medium transition-colors ${
                activeBlock?.type === 'quote' ? 'bg-indigo-600 text-white font-bold' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Quote className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cita</span>
            </button>
          </div>

          <div className="w-px h-5 bg-slate-300" />

          {/* Inline Formatting Marks */}
          <div className="flex bg-white rounded-lg p-0.5 border border-slate-200 shadow-2xs">
            <button
              onClick={() => toggleMark('bold')}
              title="Negrita"
              className={`p-1.5 rounded-md text-xs transition-colors ${
                activeMarks.bold ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleMark('italic')}
              title="Cursiva"
              className={`p-1.5 rounded-md text-xs transition-colors ${
                activeMarks.italic ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleMark('underline')}
              title="Subrayado"
              className={`p-1.5 rounded-md text-xs transition-colors ${
                activeMarks.underline ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Underline className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleMark('strikethrough')}
              title="Tachado"
              className={`p-1.5 rounded-md text-xs transition-colors ${
                activeMarks.strikethrough ? 'bg-indigo-100 text-indigo-700 font-bold' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Strikethrough className="w-4 h-4" />
            </button>
          </div>

          <div className="w-px h-5 bg-slate-300" />

          {/* Color & Highlight Swatches */}
          <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
            <Palette className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <div className="flex items-center gap-1">
              {COLOR_PRESETS.slice(0, 5).map(c => (
                <button
                  key={c}
                  onClick={() => setBlockColor(c)}
                  className={`w-4 h-4 rounded-full border border-slate-300 transition-transform ${
                    activeMarks.color === c ? 'scale-125 ring-2 ring-indigo-500' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: c }}
                  title={`Color: ${c}`}
                />
              ))}
              <input
                type="color"
                value={activeMarks.color || '#000000'}
                onChange={(e) => setBlockColor(e.target.value)}
                className="w-5 h-5 rounded cursor-pointer border-0 p-0"
                title="Color personalizado"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white px-2 py-1 rounded-lg border border-slate-200 shadow-2xs">
            <Highlighter className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <div className="flex items-center gap-1">
              {HIGHLIGHT_PRESETS.slice(0, 5).map(h => (
                <button
                  key={h}
                  onClick={() => setBlockHighlight(h)}
                  className={`w-4 h-4 rounded border border-slate-300 transition-transform ${
                    activeMarks.backgroundColor === h ? 'scale-125 ring-2 ring-amber-500' : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: h === 'transparent' ? '#ffffff' : h }}
                  title={h === 'transparent' ? 'Sin resaltar' : `Resaltado: ${h}`}
                />
              ))}
            </div>
          </div>

          {/* Line Spacing */}
          <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded-lg border border-slate-200 shadow-2xs ml-auto">
            <Sliders className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span className="text-xs font-medium text-slate-600">Interlineado:</span>
            <select
              value={lineSpacing}
              onChange={(e) => setLineSpacing(parseFloat(e.target.value))}
              className="text-xs font-mono border-0 bg-transparent text-indigo-600 font-bold focus:ring-0 p-0 cursor-pointer"
            >
              <option value={1.0}>1.0</option>
              <option value={1.2}>1.2</option>
              <option value={1.5}>1.5</option>
              <option value={1.8}>1.8</option>
              <option value={2.0}>2.0</option>
            </select>
          </div>

        </div>

        {/* Content Body */}
        <div className="p-4 overflow-y-auto flex-1 space-y-4 bg-slate-50/50">
          
          {/* Blocks List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Bloques de Contenido ({blocks.length})
              </span>
              <button
                onClick={handleAddBlock}
                className="flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg border border-indigo-200 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Añadir Bloque</span>
              </button>
            </div>

            {blocks.map((block, index) => {
              const isActive = block.id === activeBlockId;
              return (
                <div
                  key={block.id}
                  onClick={() => setActiveBlockId(block.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white border-indigo-500 ring-2 ring-indigo-200 shadow-md'
                      : 'bg-white/80 border-slate-200 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                        #{index + 1} {block.type}
                      </span>
                      {isActive && (
                        <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded-full font-bold">
                          Editando
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleMoveBlock(index, 'up', e)}
                        disabled={index === 0}
                        title="Mover arriba"
                        className="p-1 rounded text-slate-400 hover:text-slate-600 disabled:opacity-30"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleMoveBlock(index, 'down', e)}
                        disabled={index === blocks.length - 1}
                        title="Mover abajo"
                        className="p-1 rounded text-slate-400 hover:text-slate-600 disabled:opacity-30"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteBlock(block.id, e)}
                        disabled={blocks.length <= 1}
                        title="Eliminar bloque"
                        className="p-1 rounded text-rose-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Editable Input for Block Text */}
                  <textarea
                    value={block.text}
                    onChange={(e) => {
                      const val = e.target.value;
                      setBlocks(prev => prev.map(b => b.id === block.id ? { ...b, text: val } : b));
                    }}
                    placeholder="Escribe el texto de este bloque..."
                    rows={2}
                    className="w-full text-sm p-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y font-sans"
                  />
                </div>
              );
            })}
          </div>

          {/* Live Rendered Document Preview */}
          <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-inner space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Vista Previa Renderizada en Documento
            </span>
            <div className="p-3 bg-white border border-dashed border-slate-200 rounded-lg min-h-[100px]">
              {blocks.map(b => (
                <React.Fragment key={b.id}>
                  {renderBlockPreview(b)}
                </React.Fragment>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-mono">
            {blocks.length} bloque(s) • Interlineado: {lineSpacing}x
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-200 transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md transition-all flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Guardar Texto Enriquecido</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
