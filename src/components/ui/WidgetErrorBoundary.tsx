import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  title: string;
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class WidgetErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Error is contained inside this widget so the rest of the workspace stays usable.
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="widget-error-state" role="alert">
          <AlertTriangle size={18} />
          <p>{this.props.title} is temporarily unavailable.</p>
          <button type="button" className="btn btn-sm" onClick={this.handleReset}>
            <RotateCcw size={12} /> Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
