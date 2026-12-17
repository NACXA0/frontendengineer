import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  region: string;
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/** Keeps a rail/panel crash from blanking the whole Desktop shell (Onlook RegionErrorBoundary). */
export class RegionErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(`[fe-desktop:${this.props.region}]`, error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div
          className="ds-error-region"
          data-testid={`ds-error-${this.props.region}`}
          role="alert"
        >
          <strong>{this.props.region} failed</strong>
          <pre>{this.state.error.message}</pre>
          <button
            type="button"
            className="ds-btn"
            onClick={() => this.setState({ error: null })}
          >
            Retry
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
