import { Component, type ErrorInfo, type ReactNode } from 'react';
import { WarningCircle } from '@phosphor-icons/react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Lỗi không xác định khi hiển thị trang.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[Stringbound] Route render error:', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="mx-auto my-8 max-w-xl space-y-4 rounded-2xl border border-[var(--status-danger)]/40 bg-[var(--bg-surface)] p-6 text-center shadow-sm"
      >
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--status-danger-soft)] text-[var(--status-danger)]">
          <WarningCircle size={26} weight="fill" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
            Rất tiếc, trang này gặp sự cố hiển thị
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Dữ liệu luyện tập của bạn trong IndexedDB vẫn được bảo toàn nguyên vẹn.
          </p>
          {this.state.errorMessage && (
            <p className="font-mono-num pt-1 text-xs text-[var(--status-danger)]">
              {this.state.errorMessage}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={this.handleReset}
            className="min-h-11 cursor-pointer rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
          >
            Thử hiển thị lại
          </button>
          <button
            type="button"
            onClick={() => window.location.assign('/')}
            className="min-h-11 cursor-pointer rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-bold text-[var(--accent-on-primary)] hover:bg-[var(--accent-primary-hover)]"
          >
            Tải lại ứng dụng
          </button>
        </div>
      </div>
    );
  }
}
