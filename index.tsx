
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Suppress benign Vite WebSocket and HMR connection errors
if (typeof window !== 'undefined') {
  const isBenign = (msg: string) => {
    const lower = (msg || '').toLowerCase();
    return lower.includes('websocket') || lower.includes('vite') || lower.includes('hmr');
  };

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const msg = typeof reason === 'string' ? reason : (reason?.message || String(reason || ''));
    if (isBenign(msg)) {
      event.preventDefault();
      event.stopImmediatePropagation?.();
    }
  });

  window.addEventListener('error', (event) => {
    const msg = event.message || '';
    if (isBenign(msg)) {
      event.preventDefault();
      event.stopImmediatePropagation?.();
    }
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
