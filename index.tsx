import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ChainProvider } from './chain/ChainContext';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ minHeight: '100vh', background: '#040406', color: '#fff', padding: '48px 24px', textAlign: 'center', fontFamily: 'system-ui' }}>
        <h1 style={{ fontSize: 24, fontWeight: 800 }}>Something went wrong loading UnionCoin</h1>
        <p style={{ opacity: 0.6, margin: '12px auto', maxWidth: 560, wordBreak: 'break-word' }}>{String(this.state.err.message || this.state.err)}</p>
        <button
          onClick={() => { try { localStorage.clear(); } catch {} location.reload(); }}
          style={{ marginTop: 12, padding: '12px 22px', borderRadius: 999, background: '#3b82f6', color: '#fff', border: 0, fontWeight: 700, cursor: 'pointer' }}
        >Reset and reload</button>
      </div>
    );
  }
}

createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ChainProvider>
        <App />
      </ChainProvider>
    </ErrorBoundary>
  </React.StrictMode>
);
