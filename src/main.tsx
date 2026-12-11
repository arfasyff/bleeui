import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Store } from 'lucide-react';
import './index.css';
import App from './App';
import AdminApp from './admin/AdminApp';
import { isAdminPath } from './lib/tenantContext';
import { installPreviewMockApi } from './lib/previewMockApi';

installPreviewMockApi();

function RootShell() {
  const [surface, setSurface] = useState<'storefront' | 'admin'>(() =>
    isAdminPath() ? 'admin' : 'storefront'
  );

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden">
      <div className="shrink-0 h-9 bg-[#18181B] text-white border-b border-white/10 px-3 flex items-center justify-between gap-2 text-[12px] z-50">
        <span className="font-display font-bold tracking-tight text-white/90 truncate">
          Blee<span className="text-emerald-400">.my</span>
        </span>
        <div className="flex items-center gap-1 bg-white/10 p-0.5 rounded-lg">
          <button
            type="button"
            onClick={() => setSurface('storefront')}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              surface === 'storefront'
                ? 'bg-white text-[#18181B]'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </button>
          <button
            type="button"
            onClick={() => setSurface('admin')}
            className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              surface === 'admin'
                ? 'bg-white text-[#18181B]'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <LayoutDashboard className="w-3.5 h-3.5" />
            <span>Seller Admin</span>
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto [&>div.h-dvh]:!h-full">
        {surface === 'admin' ? <AdminApp /> : <App />}
      </div>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <React.StrictMode>
      <RootShell />
    </React.StrictMode>
  );
}
