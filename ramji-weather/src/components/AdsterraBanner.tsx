import React, { useEffect, useRef } from 'react';

interface AdsterraBannerProps {
  zoneKey?: string;
  format?: '300x250' | '728x90' | '468x60' | '320x50' | '160x600';
  className?: string;
  onFailed?: () => void;
}

const DIMENSIONS: Record<string, { width: number; height: number }> = {
  '300x250': { width: 300, height: 250 },
  '728x90': { width: 728, height: 90 },
  '468x60': { width: 468, height: 60 },
  '320x50': { width: 320, height: 50 },
  '160x600': { width: 160, height: 600 },
};

export const AdsterraBanner: React.FC<AdsterraBannerProps> = ({
  zoneKey = '49aa96dd02ace3b8a8174e82f0afe2d8',
  format = '728x90',
  className = '',
  onFailed,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const dims = DIMENSIONS[format] || { width: 728, height: 90 };

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    container.innerHTML = '';

    const iframe = document.createElement('iframe');
    iframe.width = `${dims.width}`;
    iframe.height = `${dims.height}`;
    iframe.style.border = 'none';
    iframe.style.overflow = 'hidden';
    iframe.scrolling = 'no';
    iframe.title = 'Advertisement';

    container.appendChild(iframe);

    try {
      const doc = iframe.contentWindow?.document || iframe.contentDocument;
      if (doc) {
        doc.open();
        doc.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="utf-8">
            <style>
              body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; background: transparent; overflow: hidden; }
            </style>
          </head>
          <body>
            <script>
              atOptions = {
                'key' : '${zoneKey}',
                'format' : 'iframe',
                'height' : ${dims.height},
                'width' : ${dims.width},
                'params' : {}
              };
            </script>
            <script data-cfasync="false" src="https://bauval.org/22/${zoneKey}"></script>
          </body>
          </html>
        `);
        doc.close();
      }

      // Detect if Adsterra actually injected real visible content; if blank after 3500ms, signal failure
      const checkTimer = setTimeout(() => {
        try {
          const docAfter = iframe.contentWindow?.document || iframe.contentDocument;
          const body = docAfter?.body;
          const nonScriptChildren = Array.from(body?.children || []).filter(c => c.tagName !== 'SCRIPT');
          const hasRealContent = Boolean(
            body && (
              nonScriptChildren.length > 0 ||
              body.querySelector('a, img, iframe, ins, canvas, [id*="ad"], [class*="ad"]') !== null
            )
          );
          if (!hasRealContent && onFailed) {
            onFailed();
          }
        } catch {
          if (onFailed) onFailed();
        }
      }, 3500);

      return () => clearTimeout(checkTimer);
    } catch (err) {
      console.warn('Adsterra iframe init error:', err);
      if (onFailed) onFailed();
    }

    return () => {
      container.innerHTML = '';
    };
  }, [zoneKey, dims.width, dims.height, onFailed]);

  return (
    <div
      className={`adsterra-banner w-full overflow-hidden text-center my-3 ${className}`}
      style={{ minHeight: `${dims.height}px` }}
    >
      <div className="text-[11px] text-[#5f6368] mb-1.5 flex items-center justify-center gap-1">
        <span>Advertisement</span>
        <span className="text-[9px] opacity-60">ⓘ</span>
      </div>
      <div
        ref={containerRef}
        className="w-full max-w-full flex items-center justify-center overflow-x-auto"
        style={{ minHeight: `${dims.height}px` }}
      />
    </div>
  );
};
