import React, { useEffect, useState } from 'react';

const STORAGE_KEY = 'ws_cookie_consent_v1';
export type CookieChoice = 'accepted' | 'non-personalized';

interface CookieConsentBannerProps {
  forceOpen?: boolean;
  onClose?: () => void;
}

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ forceOpen = false, onClose }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (forceOpen) {
      setVisible(true);
      return;
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [forceOpen]);

  if (!visible) return null;

  const choose = (choice: CookieChoice) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice, updatedAt: new Date().toISOString() }));
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    setVisible(false);
    onClose?.();
  };

  return (
    <div
      role="dialog"
      aria-label="Cookie and advertising preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-teal-500/35 bg-[#051326]/95 p-4 text-slate-100 shadow-2xl backdrop-blur-md"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-200">
          Weather Spectrum uses browser storage for city preferences and may use cookies (including Google AdSense) to support free forecasts. Choose personalized ads or non-personalized only. See our{' '}
          <a href="/privacy/" className="font-semibold text-sky-300 underline hover:text-emerald-300">
            Privacy Policy
          </a>
          .
        </p>
        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => choose('non-personalized')}
            className="min-h-[44px] cursor-pointer rounded-xl border border-slate-500/60 bg-slate-900/70 px-3.5 py-2 text-xs font-semibold text-slate-100 transition-colors hover:border-sky-400"
          >
            Non-Personalized
          </button>
          <button
            type="button"
            onClick={() => choose('accepted')}
            className="min-h-[44px] cursor-pointer rounded-xl bg-[#059669] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#10b981]"
          >
            Accept Cookies
          </button>
        </div>
      </div>
    </div>
  );
};
