"use client";

import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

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
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Unexpected interface error.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("[Roomside ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-4">
        <div className="w-full max-w-md rounded-3xl border border-border-hairline bg-surface p-7 text-center shadow-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-ink">
            Something interrupted this view
          </h2>
          <p className="mt-1.5 text-sm text-ink-secondary">
            حدث خطأ غير متوقع في الواجهة. بياناتك آمنة تماماً — اضغط لإعادة التحميل.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-xl border border-red-200 bg-red-50/70 px-3 py-2 font-mono text-xs text-red-800">
              {this.state.message.slice(0, 160)}
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: "" });
              if (typeof window !== "undefined") window.location.reload();
            }}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-clinical-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-clinical-900"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reload Roomside · إعادة التحميل</span>
          </button>
        </div>
      </div>
    );
  }
}
