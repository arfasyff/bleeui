import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
  onInstalled?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'compact',
  onInstalled,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted && onInstalled) {
        onInstalled();
      }
      return;
    }
    setShowIOSGuide(true);
  };

  // In compact header mode, render when natively installable or on iOS Safari
  if (variant === 'compact' && !isInstallable && !isIOS) {
    return null;
  }

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          aria-label="Install Blee.my app"
          className="h-8 px-2.5 rounded-full bg-white hover:bg-[var(--theme-rail)] border border-[var(--theme-border-strong)] active:scale-95 transition-all inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--theme-muted)] hover:text-[var(--theme-ink)] shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 stroke-[2.1] shrink-0" />
          <span>Install</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full h-[46px] px-4 rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] active:scale-[0.99] transition-all text-white text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isInstallable ? 'Install Blee.my App' : 'How to Add to Home Screen'}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#181C19]/35 backdrop-blur-[2px] p-0 sm:p-6"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-guide-title"
            className="w-full sm:max-w-[380px] rounded-t-2xl sm:rounded-2xl bg-white px-6 pt-4 pb-6 shadow-[0_24px_60px_rgba(24,28,25,0.16)] animate-sheet-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-9 h-1 bg-[#E2E6E2] rounded-full mx-auto mb-4 sm:hidden"
              aria-hidden="true"
            />
            <div className="flex items-center justify-between pb-3 border-b border-[#ECEFED]">
              <h3
                id="install-guide-title"
                className="font-display text-[17px] font-bold text-[#181C19] tracking-[-0.02em]"
              >
                {isIOS ? 'Add to Home Screen' : 'Install Blee.my'}
              </h3>
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowIOSGuide(false)}
                className="w-10 h-10 -mr-2 rounded-full hover:bg-[#F4F5F3] flex items-center justify-center text-[#7A827C] hover:text-[#181C19] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {isIOS ? (
              <ol className="space-y-3 text-[12.5px] text-[#5E6660] leading-relaxed mt-4">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-[var(--theme-primary)] opacity-70 pt-0.5 tabular-nums shrink-0">
                    01
                  </span>
                  <span>
                    Tap{' '}
                    <strong className="text-[#181C19] font-semibold inline-flex items-center gap-1">
                      <Share className="w-3 h-3 inline" /> Share
                    </strong>{' '}
                    in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-[var(--theme-primary)] opacity-70 pt-0.5 tabular-nums shrink-0">
                    02
                  </span>
                  <span>
                    Select <strong className="text-[#181C19] font-semibold">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-[11px] font-semibold text-[var(--theme-primary)] opacity-70 pt-0.5 tabular-nums shrink-0">
                    03
                  </span>
                  <span>
                    Tap <strong className="text-[#181C19] font-semibold">Add</strong> to open Blee.my full-screen.
                  </span>
                </li>
              </ol>
            ) : (
              <p className="text-[12.5px] text-[#5E6660] leading-relaxed mt-4">
                Open your browser menu or address bar install icon and choose{' '}
                <strong className="text-[#181C19] font-semibold">Install App</strong> to run Blee.my
                in standalone mode with offline catalog access.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 w-full h-[44px] rounded-xl bg-[var(--theme-primary)] hover:bg-[var(--theme-primary-hover)] text-white text-[13px] font-semibold transition-colors cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
