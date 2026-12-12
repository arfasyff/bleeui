import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import AdminApp from './admin/AdminApp';
import PlatformApp from './platform/PlatformApp';
import { isAdminPath, isPlatformPath } from './lib/tenantContext';

const rootEl = document.getElementById('root');
if (rootEl) {
  let content: React.ReactNode = <App />;
  if (isPlatformPath()) {
    content = <PlatformApp />;
  } else if (isAdminPath()) {
    content = <AdminApp />;
  }
  createRoot(rootEl).render(<React.StrictMode>{content}</React.StrictMode>);
}
