import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something went wrong while communicating with the database.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) message = parsed.error;
    } catch {
      if (error.message) message = error.message;
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application error boundary caught:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-dark-surface-container-lowest text-dark-on-surface flex items-center justify-center p-gutter-lg">
          <div className="max-w-md w-full bg-metallic-grey border-2 border-leather-brown rounded-md p-gutter-xl shadow-[6px_6px_0px_#0B4F2E] flex flex-col gap-gutter-md text-center">
            <div className="mx-auto w-12 h-12 rounded-sm bg-leather-brown text-on-leather-brown flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h1 className="font-headline text-headline-md uppercase">
              Database Error
            </h1>
            <p className="font-body text-body-md text-dark-on-surface-variant break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mx-auto inline-flex items-center gap-gutter-sm bg-emerald-bright text-on-emerald-bright border-2 border-dark-surface-container-lowest px-gutter-lg py-gutter-sm rounded-sm font-label text-label-md uppercase cursor-pointer"
            >
              <RotateCw className="w-4 h-4" aria-hidden="true" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
