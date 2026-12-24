import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Beklenmeyen bir görüntüleme hatası oluştu.',
    };
  }

  componentDidCatch(_error: Error): void {
    // Error captured cleanly by UI fallback
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.hash = '';
    window.location.reload();
  };

  handleResetData = (): void => {
    try {
      localStorage.removeItem('muallim_defteri_portal_v1');
    } catch {
      // ignore
    }
    this.handleReload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E2E6EC] rounded-xl p-8 text-center">
            <h1 className="font-display text-2xl font-semibold text-[#111827] mb-3">
              Sayfa Yeniden Başlatılmalı
            </h1>
            <p className="text-sm text-[#4B5563] leading-relaxed mb-6">
              Görünüm yüklenirken geçici bir sorun oluştu. Aşağıdaki düğmelerle portalı
              güvenli biçimde yeniden açabilirsiniz.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E293B] hover:bg-[#0F172A] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                Sayfayı Yenile
              </button>
              <button
                type="button"
                onClick={this.handleResetData}
                className="px-4 py-2 text-sm font-medium text-[#374151] bg-white border border-[#E2E6EC] hover:bg-[#F6F7F9] rounded-lg transition-colors whitespace-nowrap"
              >
                Varsayılan Verilere Dön
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
