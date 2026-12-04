import React, { useEffect, useState } from 'react';
import { Newspaper, Wind, CloudRain, Activity, CheckCircle2, ChevronDown, ChevronUp, Clock, Share2 } from 'lucide-react';

interface DailyBriefingProps {
  cityName?: string;
}

export const DailyBriefing: React.FC<DailyBriefingProps> = ({ cityName = 'India' }) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const todayStr = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const publishIso = new Date().toISOString();

  useEffect(() => {
    const articleScriptId = 'briefing-article-schema';
    let script = document.getElementById(articleScriptId) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement('script');
      script.id = articleScriptId;
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }

    const articleSchema = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': 'https://weatherspectrum.in/#daily-meteorological-briefing',
      },
      headline: `Daily Operational Synoptic Meteorology & Monsoon Radar Briefing — ${todayStr}`,
      description: `Synoptic atmospheric bulletin for ${cityName} covering Bay of Bengal cyclogenesis, Arabian Sea moisture flux, Doppler radar convective cells, and CPCB AQI dispersion.`,
      image: 'https://weatherspectrum.in/og-radar-preview.png',
      datePublished: publishIso,
      dateModified: publishIso,
      author: {
        '@type': 'Person',
        name: 'Seetaramjee Kethavarapu',
        jobTitle: 'Veteran Indian Air Force (IAF) Meteorologist',
        url: 'https://weatherspectrum.in/about/',
      },
      publisher: {
        '@type': 'Organization',
        name: 'Weather Spectrum',
        logo: {
          '@type': 'ImageObject',
          url: 'https://weatherspectrum.in/og-radar-preview.png',
        },
      },
    };

    script.textContent = JSON.stringify(articleSchema);
  }, [publishIso, todayStr, cityName]);

  const handleShare = () => {
    const title = `Weather Outlook: Daily Storm & Synoptic Briefing by IAF Meteorologist Seetaramjee Kethavarapu`;
    const shareText = `Read today's India weather & convective rain briefing by veteran IAF Meteorologist Seetaramjee Kethavarapu:`;
    const shareUrl = `https://weatherspectrum.in/?utm_source=briefing_share&utm_medium=viral#daily-meteorological-briefing`;

    if (navigator.share) {
      navigator.share({
        title,
        text: shareText,
        url: shareUrl,
      }).catch(() => {});
    } else {
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <article
      id="daily-meteorological-briefing"
      aria-label="Daily Meteorological Operational Briefing"
      className="rounded-2xl border border-gray-200 border-l-4 border-l-[#1B4DE4] bg-white overflow-hidden shadow-sm"
    >
      <div className="px-4 sm:px-5 py-3.5 sm:py-4 bg-[#F4F5F7] border-b border-gray-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#EEF2FF] text-[#1B4DE4] flex items-center justify-center shrink-0">
            <Newspaper className="w-4 h-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#4B5563]">
              <span className="font-bold uppercase tracking-wider text-[#1B4DE4]">
                Operational Bulletin
              </span>
              <span aria-hidden="true">·</span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {todayStr}
              </span>
            </div>
            <h2 className="text-[15px] sm:text-[16px] font-bold text-[#1f1f1f] mt-0.5">
              Today&apos;s Weather Summary &amp; Storm Outlook
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className="px-3 py-1.5 rounded-full bg-white hover:bg-gray-100 border border-gray-200 text-xs font-medium text-[#1f1f1f] flex items-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{copied ? 'Copied' : 'Share'}</span>
          </button>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1.5 rounded-full bg-white hover:bg-gray-100 border border-gray-200 text-[#1f1f1f] cursor-pointer"
            aria-label={isExpanded ? 'Collapse bulletin' : 'Expand bulletin'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-4 sm:p-5 space-y-4 text-[13px] text-[#1f1f1f] leading-relaxed">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
              <CloudRain className="w-4 h-4 text-[#1B4DE4] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#1f1f1f]">Bay of Bengal Dynamics</div>
                <div className="text-[11px] text-[#4B5563] mt-0.5">
                  Convective instability and mid-tropospheric circulation tracked across East-Central Bay.
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
              <Wind className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#1f1f1f]">Arabian Sea Wind Shear</div>
                <div className="text-[11px] text-[#4B5563] mt-0.5">
                  Moderate vertical wind shear maintaining localized showers along coastal belts.
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F5F7] flex items-start gap-2.5">
              <Activity className="w-4 h-4 text-[#E86C1F] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-[#1f1f1f]">CPCB Dispersion Index</div>
                <div className="text-[11px] text-[#4B5563] mt-0.5">
                  Boundary layer ventilation improving across northern plains during peak daylight hours.
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-[#4B5563]">
            <p>
              <strong className="text-[#1f1f1f]">Synoptic Atmosphere Overview:</strong> High-resolution ECMWF IFS 0.25° numerical simulations and composite IMD/RainViewer Doppler reflectivity reveal active convective clustering across peninsular India and coastal Andhra Pradesh, including Visakhapatnam and Anakapalle.
            </p>
            <p>
              <strong className="text-[#1f1f1f]">Doppler Radar &amp; Wind Profiling:</strong> Radial velocity scans confirm steady surface winds while upper-tropospheric patterns remain well-organized. Mariners and coastal operators can track 15-minute reflectivity loops in the Radar view.
            </p>
            <p>
              <strong className="text-[#1f1f1f]">CPCB Air Quality Outlook:</strong> Continuous monitoring stations register moderate boundary-layer dispersion across major metros, keeping primary PM2.5 and PM10 indices tracked hourly.
            </p>
          </div>

          <div className="pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5563]">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>
                Authored by <strong className="text-[#1f1f1f]">Seetaramjee Kethavarapu</strong> (IAF Retd. Meteorologist)
              </span>
            </div>
            <span>Anakapalle Meteorological Center</span>
          </div>
        </div>
      )}
    </article>
  );
};
