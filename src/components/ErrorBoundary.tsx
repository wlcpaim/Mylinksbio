import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary capturou um erro:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6 text-zinc-100">
          <div className="max-w-md w-full bg-[#18181b] border border-zinc-800 rounded-2xl p-8 text-center shadow-2xl">
            <div className="w-12 h-12 bg-red-500/10 text-red-500 rounded-xl flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold mb-2">Ops! Algo deu errado</h2>
            <p className="text-zinc-400 text-sm mb-6">
              {this.state.error?.message || 'Ocorreu um erro inesperado na aplicação.'}
            </p>
            <button
              onClick={() => window.location.href = '/'}
              className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-xl transition flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" /> Voltar ao início
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}