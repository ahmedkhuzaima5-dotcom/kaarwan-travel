import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
  readonly sectionName: string;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[Kaarwan:${this.props.sectionName}]`, error, info.componentStack);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div role="alert" className="mx-auto my-12 max-w-md rounded-3xl border border-slate-900/10 bg-white p-8 text-center shadow-sm">
          <h3 className="font-luxury text-2xl font-semibold text-[#0B1220]">
            {this.props.sectionName} paused
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Reload this section to continue planning your journey.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0B1220] px-6 text-sm font-semibold text-white"
          >
            <RefreshCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reload Section</span>
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
