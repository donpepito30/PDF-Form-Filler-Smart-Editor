import React, { ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, FileText } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error in React component tree:', error, errorInfo);
  }

  private handleReset = () => {
    try {
      localStorage.clear();
      indexedDB.deleteDatabase('pdf_editor_db');
    } catch {
      // ignore
    }
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div id="react-error-boundary-screen" className="min-h-screen w-screen bg-slate-100 flex items-center justify-center p-6 font-sans">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full border border-slate-200 shadow-xl flex flex-col items-center text-center gap-4">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shadow-inner">
              <AlertTriangle className="w-7 h-7" />
            </div>
            
            <div>
              <h2 className="text-lg font-bold text-slate-900">Se produjo un error inesperado</h2>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Ocurrió un problema al renderizar la interfaz. Puedes reiniciar la aplicación para recuperar el estado de trabajo.
              </p>
            </div>

            {this.state.error?.message && (
              <div className="w-full bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px] font-mono text-slate-700 text-left overflow-x-auto max-h-24">
                {this.state.error.message}
              </div>
            )}

            <div className="flex items-center gap-3 w-full mt-2">
              <button
                onClick={() => (this as any).setState({ hasError: false, error: null })}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reintentar</span>
              </button>
              <button
                onClick={this.handleReset}
                className="flex-1 py-2.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-200 shadow-2xs transition-colors flex items-center justify-center gap-2"
              >
                <FileText className="w-3.5 h-3.5 text-slate-500" />
                <span>Restablecer Todo</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
