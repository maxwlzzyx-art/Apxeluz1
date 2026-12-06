import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('React ErrorBoundary caught an unhandled error:', error, errorInfo);
  }

  public handleReload = () => {
    if (this.props.onReset) {
      this.props.onReset();
      this.setState({ hasError: false, error: null });
    } else {
      window.location.reload();
    }
  };

  public handleGoHome = () => {
    window.location.href = '/';
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="w-full min-h-[50vh] flex items-center justify-center p-4 animate-fadeIn">
          <div className="max-w-lg w-full p-6 sm:p-8 rounded-[28px] liquid-glass text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFE4E6] dark:bg-[#3A141D] border border-[#F43F5E]/30 dark:border-[#FB7185]/35 flex items-center justify-center text-[#BE123C] dark:text-[#FDA4AF] shadow-sm">
              <AlertTriangle className="w-7 h-7" />
            </div>
            <h2 className="heading-font text-xl font-bold text-[#0C212C] dark:text-[#ECF4F8] text-3d-subtle">
              {this.props.fallbackTitle || 'Interface Render Error'}
            </h2>
            <p className="text-xs sm:text-sm text-[#365261] dark:text-[#A9C0CD] leading-relaxed">
              An unexpected error occurred while rendering this section. Your database and account are safe.
            </p>
            {this.state.error?.message && (
              <div className="p-3 rounded-xl recessed-well text-left overflow-x-auto text-[11px] font-mono text-[#BE123C] dark:text-[#FDA4AF]">
                {this.state.error.message}
              </div>
            )}
            <div className="pt-2 flex flex-col sm:flex-row gap-2.5 justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl liquid-glass-button text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Reload Interface</span>
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl liquid-glass-button-secondary text-[#0C212C] dark:text-[#ECF4F8] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
