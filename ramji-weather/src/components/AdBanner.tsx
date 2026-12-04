import React, { useEffect, useRef, useState } from 'react';
import { AdsterraBanner } from './AdsterraBanner';
import { SponsorAdCard } from './SponsorAdCard';

interface AdBannerProps {
  slot?: string;
  format?: 'auto' | 'horizontal' | 'rectangle' | 'vertical';
  responsive?: boolean;
  className?: string;
  client?: string;
  network?: 'adsense' | 'adsterra' | 'both' | 'sponsor';
  adsterraZoneKey?: string;
}

export const AdBanner: React.FC<AdBannerProps> = ({
  slot = '5432109876',
  format = 'auto',
  responsive = true,
  className = '',
  client = 'ca-pub-3302864442716795',
  network = 'both',
  adsterraZoneKey = '49aa96dd02ace3b8a8174e82f0afe2d8',
}) => {
  const adRef = useRef<HTMLModElement>(null);
  const pushedRef = useRef(false);

  // Check if slot is empty or a known placeholder countdown sequence
  const isPlaceholderSlot = !slot || slot === '5432109876' || slot === '9876543210' || slot === '1234567890';
  const [adSenseUnfilled, setAdSenseUnfilled] = useState(isPlaceholderSlot);
  const [adsterraFailed, setAdsterraFailed] = useState(false);

  const creativeIndex = slot === '9876543210' ? 2 : (format === 'horizontal' ? 1 : 0);
  const adsterraFormat = '728x90';
  const cardFormat = format === 'horizontal' ? 'horizontal' : 'rectangle';

  useEffect(() => {
    if (network === 'adsterra' || network === 'sponsor') return;
    if (isPlaceholderSlot) return;
    if (pushedRef.current) return;

    try {
      if (typeof window !== 'undefined' && adRef.current) {
        const isLoaded = adRef.current.getAttribute('data-adsbygoogle-status');
        if (!isLoaded) {
          ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
          pushedRef.current = true;
        }

        // Monitor if AdSense reports unfilled status for real slots
        const checkInterval = setInterval(() => {
          if (adRef.current) {
            const status = adRef.current.getAttribute('data-ad-status');
            if (status === 'unfilled') {
              setAdSenseUnfilled(true);
              clearInterval(checkInterval);
            }
          }
        }, 500);

        const checkTimer = setTimeout(() => {
          clearInterval(checkInterval);
          if (adRef.current && adRef.current.getAttribute('data-ad-status') === 'unfilled') {
            setAdSenseUnfilled(true);
          }
        }, 1500);

        return () => {
          clearInterval(checkInterval);
          clearTimeout(checkTimer);
        };
      }
    } catch (e) {
      setAdSenseUnfilled(true);
    }
  }, [network, isPlaceholderSlot]);

  // If slot is placeholder, or AdSense is unfilled, or network is set to adsterra/sponsor
  if (isPlaceholderSlot || network === 'adsterra' || network === 'sponsor' || (network === 'both' && adSenseUnfilled)) {
    // Serve Adsterra when not sponsor-only and not failed, falling back to SponsorAdCard if blocked/unfilled
    if (network !== 'sponsor' && !adsterraFailed && adsterraZoneKey) {
      return (
        <AdsterraBanner
          zoneKey={adsterraZoneKey}
          format={adsterraFormat}
          className={className}
          onFailed={() => setAdsterraFailed(true)}
        />
      );
    }

    // High-visibility, guaranteed active sponsor ad banner
    return (
      <SponsorAdCard
        format={cardFormat}
        className={className}
        creativeIndex={creativeIndex}
      />
    );
  }

  return (
    <div
      className={`ad-container w-full overflow-hidden text-center my-3 ${className}`}
      style={{ minHeight: format === 'rectangle' ? '250px' : '90px' }}
    >
      <div className="text-[11px] text-[#5f6368] mb-1.5 flex items-center justify-center gap-1">
        <span>Advertisement</span>
        <span className="text-[9px] opacity-60">ⓘ</span>
      </div>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{ display: 'block', minHeight: format === 'rectangle' ? '250px' : '90px' }}
        data-ad-client={client}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
    </div>
  );
};
