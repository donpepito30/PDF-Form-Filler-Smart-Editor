/**
 * Visual Undo / Redo History Timeline Component
 * Shows a visual sequence of all document editing actions (added text, deleted overlay, form edits, color changes, etc.)
 * Allows single-click time-travel restoration to any previous or future state.
 */

import React from 'react';
import { 
  History, 
  RotateCcw, 
  RotateCw, 
  Plus, 
  Trash2, 
  Edit3, 
  Type, 
  Square, 
  PenTool, 
  CheckSquare, 
  FormInput, 
  FileText, 
  Clock, 
  CheckCircle2, 
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { SmartOverlay, AcroFormField } from '../types/pdf';

export interface HistoryStep {
  id: string;
  action: 'added_text' | 'added_whiteout' | 'added_signature' | 'added_checkmark' | 'edited_overlay' | 'deleted_overlay' | 'edited_form' | 'loaded_document' | 'color_changed' | 'duplicate_overlay';
  description: string;
  timestamp: Date;
  overlaysCount: number;
  acroFieldsCount: number;
  overlays: SmartOverlay[];
  acroFields: AcroFormField[];
}

export interface HistoryTimelineProps {
  steps: HistoryStep[];
  currentIndex: number;
  onStepClick: (index: number) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  isCompact?: boolean;
}

export const getActionIcon = (action: HistoryStep['action']) => {
  switch (action) {
    case 'added_text':
      return <Type className="w-3.5 h-3.5 text-indigo-500" />;
    case 'added_whiteout':
      return <Square className="w-3.5 h-3.5 text-amber-500" />;
    case 'added_signature':
      return <PenTool className="w-3.5 h-3.5 text-emerald-500" />;
    case 'added_checkmark':
      return <CheckSquare className="w-3.5 h-3.5 text-blue-500" />;
    case 'edited_overlay':
    case 'color_changed':
      return <Edit3 className="w-3.5 h-3.5 text-purple-500" />;
    case 'deleted_overlay':
      return <Trash2 className="w-3.5 h-3.5 text-rose-500" />;
    case 'edited_form':
      return <FormInput className="w-3.5 h-3.5 text-cyan-500" />;
    case 'duplicate_overlay':
      return <Sparkles className="w-3.5 h-3.5 text-indigo-400" />;
    case 'loaded_document':
    default:
      return <FileText className="w-3.5 h-3.5 text-slate-500" />;
  }
};

export const HistoryTimelineItem: React.FC<{
  step: HistoryStep;
  index: number;
  isActive: boolean;
  isPast: boolean;
  isFuture: boolean;
  onClick: () => void;
}> = ({ step, index, isActive, isPast, isFuture, onClick }) => {
  const timeFormatted = new Date(step.timestamp).toLocaleTimeString([], { 
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit' 
  });

  return (
    <button
      onClick={onClick}
      title={`Ir al paso ${index + 1}: ${step.description} (${timeFormatted})`}
      className={`group relative flex items-center gap-2 px-3 py-2 rounded-xl text-left transition-all shrink-0 border select-none min-h-[44px] ${
        isActive
          ? 'bg-indigo-600 text-white border-indigo-500 shadow-md ring-2 ring-indigo-300 font-semibold'
          : isFuture
          ? 'bg-slate-50/70 text-slate-400 border-slate-200/60 hover:bg-slate-100 hover:text-slate-600 opacity-60'
          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50 shadow-2xs'
      }`}
    >
      {/* Step Badge */}
      <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 font-mono text-[10px] font-bold ${
        isActive 
          ? 'bg-white/20 text-white' 
          : isFuture 
          ? 'bg-slate-200/60 text-slate-500' 
          : 'bg-indigo-50 text-indigo-600 border border-indigo-100'
      }`}>
        #{index + 1}
      </div>

      {/* Icon */}
      <div className={`shrink-0 p-1 rounded-md ${isActive ? 'bg-white/10' : 'bg-slate-100'}`}>
        {getActionIcon(step.action)}
      </div>

      {/* Description & Time */}
      <div className="flex flex-col min-w-[120px] max-w-[180px]">
        <div className="flex items-center justify-between gap-1">
          <span className={`text-xs truncate ${isActive ? 'font-bold text-white' : 'font-medium text-slate-800'}`}>
            {step.description}
          </span>
          {isActive && (
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          )}
        </div>
        
        <div className="flex items-center justify-between gap-1 text-[10px] mt-0.5">
          <span className={`font-mono ${isActive ? 'text-indigo-100' : 'text-slate-400'}`}>
            {timeFormatted}
          </span>
          <span className={`px-1.5 rounded font-mono ${
            isActive 
              ? 'bg-indigo-700/60 text-indigo-100' 
              : 'bg-slate-100 text-slate-500'
          }`}>
            {step.overlaysCount} elem
          </span>
        </div>
      </div>

      {/* Future redo indicator indicator overlay */}
      {isFuture && (
        <span className="text-[9px] font-mono uppercase bg-slate-200 px-1 rounded text-slate-500 shrink-0">
          Rehacer
        </span>
      )}
    </button>
  );
};

export const HistoryTimeline: React.FC<HistoryTimelineProps> = ({
  steps,
  currentIndex,
  onStepClick,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  isCompact = false,
}) => {
  if (!steps || steps.length === 0) return null;

  const currentStep = steps[currentIndex];

  return (
    <div id="history-timeline-bar" className="bg-slate-900 text-white border-b border-slate-800 shadow-sm shrink-0 z-30 transition-all">
      <div className="px-3 py-2 flex flex-col md:flex-row md:items-center justify-between gap-2 max-w-full overflow-hidden">
        
        {/* Left Status Summary & Controls */}
        <div className="flex items-center justify-between md:justify-start gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <History className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-100">Línea de Tiempo</span>
                <span className="text-[10px] bg-indigo-900/80 text-indigo-200 px-1.5 py-0.5 rounded-full border border-indigo-700 font-mono">
                  {currentIndex + 1} / {steps.length}
                </span>
              </div>
              <span className="text-[10px] text-slate-400 block truncate max-w-[200px]">
                {currentStep ? currentStep.description : 'Estado inicial'}
              </span>
            </div>
          </div>

          {/* Quick Undo / Redo Buttons in Timeline */}
          <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
            <button
              onClick={onUndo}
              disabled={!canUndo}
              title="Deshacer (Ctrl+Z)"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onRedo}
              disabled={!canRedo}
              title="Rehacer (Ctrl+Y)"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent transition-colors min-h-[32px] min-w-[32px] flex items-center justify-center"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Step Cards Row */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 max-w-full">
          {steps.map((step, idx) => (
            <React.Fragment key={step.id}>
              {idx > 0 && (
                <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${
                  idx <= currentIndex ? 'text-indigo-400' : 'text-slate-700'
                }`} />
              )}
              <HistoryTimelineItem
                step={step}
                index={idx}
                isActive={idx === currentIndex}
                isPast={idx < currentIndex}
                isFuture={idx > currentIndex}
                onClick={() => onStepClick(idx)}
              />
            </React.Fragment>
          ))}
        </div>

      </div>
    </div>
  );
};
