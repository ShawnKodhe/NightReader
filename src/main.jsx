import React from 'react'
import ReactDOM from 'react-dom/client'
import App from '@/App.jsx'
import '@/index.css'

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error('App crashed:', error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ minHeight: '100vh', background: '#12100c', color: '#f5efe6', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
          <div style={{ maxWidth: 520, margin: '40px auto' }}>
            <p style={{ letterSpacing: '0.2em', textTransform: 'uppercase', fontSize: 12, color: '#d6b36a' }}>Something went wrong</p>
            <h1 style={{ fontSize: 28, margin: '8px 0 12px' }}>NightReader couldn’t load</h1>
            <p style={{ color: '#d8cdbf', lineHeight: 1.6 }}>
              {String(this.state.error?.message || this.state.error || 'An unexpected error occurred.')}
            </p>
            <button
              onClick={() => window.location.reload()}
              style={{ marginTop: 16, padding: '10px 16px', background: '#2a2118', color: '#f5efe6', border: '1px solid #3a2f22', borderRadius: 4, cursor: 'pointer' }}
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootEl = document.getElementById('root');
if (!rootEl) {
  document.body.innerHTML = '<div style="padding:24px;color:#f5efe6;background:#12100c;min-height:100vh">App root not found.</div>';
} else {
  ReactDOM.createRoot(rootEl).render(
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  );
}
