import React, { Component, type ReactNode } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex flex-col items-center justify-center h-screen bg-background text-foreground gap-4 p-8">
          <div className="p-3 border border-destructive/30 bg-destructive/5">
            <AlertTriangle className="w-8 h-8 text-destructive" />
          </div>
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider">Something went wrong</h2>
          <p className="text-xs font-mono text-muted-foreground max-w-md text-center">
            {this.state.error?.message || "An unexpected error occurred"}
          </p>
          <button
            onClick={() => {
              this.setState({ hasError: false, error: null });
              window.location.reload();
            }}
            className="flex items-center gap-2 px-4 py-2 bg-foreground text-background text-xs font-mono font-bold uppercase hover:bg-foreground/90 transition-colors"
            data-testid="button-error-reload"
          >
            <RefreshCw className="w-3 h-3" />
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
