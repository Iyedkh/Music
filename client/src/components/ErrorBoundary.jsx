import { Component } from 'react';

/** Last-resort fallback so a render error never leaves a blank page. */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('UI crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid h-dvh place-items-center bg-cream p-6 text-ink">
        <div className="max-w-sm text-center">
          <p className="text-3xl font-black tracking-[-0.04em]">The needle skipped.</p>
          <p className="mt-3 font-mono text-xs tracking-[0.12em] uppercase opacity-70">Something went wrong on our side.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-full border border-current px-5 py-2 font-mono text-xs tracking-[0.18em] uppercase"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
