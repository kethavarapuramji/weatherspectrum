import React from 'react';

interface SponsorAdCardProps {
  format?: 'rectangle' | 'horizontal' | 'auto';
  className?: string;
  creativeIndex?: number;
}

const CREATIVES = [
  {
    badge: 'Sponsored • Radar Intel',
    title: 'Live Doppler Rain Radar HD',
    tagline: 'Precision 20X Zoom Live Rain Map',
    description: 'Track street-level rain clusters, cloud tops, and convective storm advection across India.',
    cta: 'Launch Radar Scanner',
    actionHref: '/radar/chennai/',
    icon: '⚡',
    gradient: 'from-blue-600 via-indigo-600 to-cyan-500',
  },
  {
    badge: 'Sponsored • Public Air Telemetry',
    title: 'National CPCB AQI Alert Feed',
    tagline: 'Hourly PM2.5 & PM10 Air Quality',
    description: 'Real-time air health index readings across 97+ Indian cities with health safety advisories.',
    cta: 'Check City AQI',
    actionHref: '/aqi/delhi/',
    icon: '🍃',
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
  },
];

export const SponsorAdCard: React.FC<SponsorAdCardProps> = ({
  format = 'rectangle',
  className = '',
  creativeIndex = 0,
}) => {
  const creative = CREATIVES[creativeIndex % CREATIVES.length];
  const isHorizontal = format === 'horizontal';

  const handleClick = (e: React.MouseEvent) => {
    if (creative.actionHref.startsWith('#')) {
      e.preventDefault();
      const target = document.querySelector(creative.actionHref);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  if (isHorizontal) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-blue-200/60 bg-gradient-to-r from-blue-50/50 via-white to-indigo-50/40 p-3 sm:p-4 shadow-sm hover:shadow-md transition-shadow ${className}`}
        style={{ minHeight: '90px' }}
      >
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${creative.gradient} flex items-center justify-center text-white text-lg shadow-sm flex-shrink-0`}>
              {creative.icon}
            </div>
            <div>
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-1.5 py-0.5 rounded">
                  {creative.badge}
                </span>
                <span className="text-[10px] text-slate-400">ⓘ</span>
              </div>
              <h4 className="text-sm font-bold text-slate-900 leading-tight">
                {creative.title}
              </h4>
              <p className="text-xs text-slate-600 line-clamp-1 hidden sm:block">
                {creative.description}
              </p>
            </div>
          </div>
          <a
            href={creative.actionHref}
            onClick={handleClick}
            className="inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-[#1B4DE4] hover:bg-[#003399] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap self-stretch sm:self-auto text-center"
          >
            <span>{creative.cta}</span>
            <span>↗</span>
          </a>
        </div>
      </div>
    );
  }

  // Rectangle / Auto Format (300x250)
  return (
    <div
      className={`relative w-full max-w-[340px] mx-auto overflow-hidden rounded-2xl border border-blue-200/60 bg-gradient-to-b from-blue-50/60 via-white to-slate-50/50 p-4 shadow-sm hover:shadow-md transition-all ${className}`}
      style={{ minHeight: '250px' }}
    >
      {/* Top Ad Identification Bar */}
      <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-full">
          {creative.badge}
        </span>
        <span className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer" title="Weather Spectrum Sponsor Network">
          ⓘ Ad
        </span>
      </div>

      {/* Main Body */}
      <div className="flex items-start gap-3 mb-3">
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${creative.gradient} flex items-center justify-center text-white text-xl shadow-md flex-shrink-0`}>
          {creative.icon}
        </div>
        <div>
          <h4 className="text-sm font-bold text-slate-900 leading-snug">
            {creative.title}
          </h4>
          <span className="text-[11px] font-semibold text-blue-600 block mt-0.5">
            {creative.tagline}
          </span>
        </div>
      </div>

      <p className="text-xs text-slate-600 leading-relaxed mb-4">
        {creative.description}
      </p>

      {/* Interactive CTA */}
      <a
        href={creative.actionHref}
        onClick={handleClick}
        className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-[#1B4DE4] hover:bg-[#003399] active:scale-[0.99] text-white text-xs font-bold tracking-wide shadow-sm transition-all"
      >
        <span>{creative.cta}</span>
        <span>↗</span>
      </a>

      <div className="mt-2.5 text-center">
        <span className="text-[9px] text-slate-400 tracking-wider">
          VERIFIED METEOROLOGICAL PARTNER • WEATHER SPECTRUM
        </span>
      </div>
    </div>
  );
};
