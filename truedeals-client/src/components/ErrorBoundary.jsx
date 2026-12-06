import { Component } from 'react';

// Catches unexpected errors so they show a message instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Page error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
          <img src="/logo.png" alt="Trendorafind" className="h-12 w-auto" />
          <h1 className="text-lg font-semibold text-neutral-900">Something went wrong</h1>
          <p className="max-w-sm text-sm text-neutral-600">Please reload the page. Your cart is saved.</p>
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Reload page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
