/**
 * ErrorBoundary — React 错误边界兜底
 *
 * 捕获渲染期间的意外错误，展示友好错误界面而非白屏。
 */

import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export default class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-8">
          <div className="max-w-md w-full rounded-lg border border-status-fail-border bg-status-fail-bg p-6 text-center space-y-4">
            <div className="flex justify-center">
              <AlertCircle className="w-10 h-10 text-status-fail-fg" />
            </div>
            <h2 className="text-base font-semibold text-status-fail-fg">
              页面发生意外错误
            </h2>
            <p className="text-sm text-status-fail-fg/80">
              {this.state.error?.message || "未知错误"}
            </p>
            <Button variant="outline" onClick={this.handleReset}>
              重试
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
