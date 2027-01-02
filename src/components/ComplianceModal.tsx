import React, { useState, useEffect } from 'react';
import { Shield, FileText, Info, X, CheckCircle, Mail, MapPin, Award, Youtube, Twitter } from 'lucide-react';

interface ComplianceModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'privacy' | 'terms' | 'about' | 'contact';
}

export const ComplianceModal: React.FC<ComplianceModalProps> = ({
  isOpen,
  onClose,
  defaultTab = 'privacy',
}) => {
  const [tab, setTab] = useState<'privacy' | 'terms' | 'about' | 'contact'>(defaultTab);

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col bg-white border border-gray-200 rounded-2xl shadow-2xl overflow-hidden text-[#1f1f1f]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-[#F4F5F7]">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#1B4DE4]" />
            <h2 className="text-base font-bold text-[#1f1f1f]">
              Weather Spectrum Trust &amp; Legal Center
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-[#5f6368] hover:text-[#1f1f1f] hover:bg-gray-200 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-gray-200 bg-white px-6 pt-2 gap-3 text-xs sm:text-sm font-medium overflow-x-auto">
          {(
            [
              { id: 'about', label: 'Founder & Methodology', icon: <Info className="w-4 h-4" /> },
              { id: 'contact', label: 'Contact Operations', icon: <Mail className="w-4 h-4" /> },
              { id: 'privacy', label: 'Privacy Policy', icon: <Shield className="w-4 h-4" /> },
              { id: 'terms', label: 'Terms of Service', icon: <FileText className="w-4 h-4" /> },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 pb-3 px-2 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'border-[#1B4DE4] text-[#1B4DE4] font-semibold'
                  : 'border-transparent text-[#5f6368] hover:text-[#1f1f1f]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm text-[#5f6368] leading-relaxed">
          {tab === 'about' && (
            <div className="space-y-4">
              <div className="flex items-start gap-4 p-4 rounded-xl bg-[#F4F5F7]">
                <div className="w-14 h-14 rounded-2xl bg-[#003399] flex items-center justify-center font-bold text-xl text-white shrink-0">
                  SK
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1f1f1f] flex flex-wrap items-center gap-2">
                    <span>Seetaramjee Kethavarapu</span>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#1B4DE4]">
                      Founder &amp; Chief Meteorologist
                    </span>
                  </h3>
                  <p className="text-xs text-[#5f6368] mt-1 leading-relaxed">
                    Veteran <strong className="text-[#1f1f1f]">Indian Air Force (IAF) Meteorologist</strong> with over <strong className="text-[#1f1f1f]">20 years of operational synoptic experience</strong>. Specializes in Bay of Bengal cyclogenesis, monsoonal convective storms, and live satellite &amp; weather map analysis.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 bg-[#F4F5F7] rounded-xl">
                  <div className="font-semibold text-[#1f1f1f] text-xs flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#1B4DE4]" />
                    20+ Years IAF Weather Service
                  </div>
                  <div className="text-xs text-[#5f6368] mt-1">
                    Mission-critical flight meteorology, aviation storm warnings, and weather reconnaissance across India.
                  </div>
                </div>

                <div className="p-4 bg-[#F4F5F7] rounded-xl">
                  <div className="font-semibold text-[#1f1f1f] text-xs flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[#1B4DE4]" />
                    Chennai Headquarters
                  </div>
                  <div className="text-xs text-[#5f6368] mt-1">
                    Headquartered in Chennai, Tamil Nadu, delivering hyper-local coastal telemetry and Bay of Bengal cyclone surveillance.
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="https://www.youtube.com/@RamjiWeather"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#F4F5F7] hover:bg-[#ECEEF2] text-xs font-semibold text-red-600 flex items-center gap-2"
                >
                  <Youtube className="w-4 h-4" />
                  <span>Ramji Weather Channel</span>
                </a>
                <a
                  href="https://x.com/WeatherSpectrum"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#F4F5F7] hover:bg-[#ECEEF2] text-xs font-semibold text-[#1B4DE4] flex items-center gap-2"
                >
                  <Twitter className="w-4 h-4" />
                  <span>@WeatherSpectrum</span>
                </a>
              </div>

              <ul className="list-disc pl-5 space-y-1.5 text-xs text-[#5f6368]">
                <li>
                  <strong className="text-[#1f1f1f]">Live Rain &amp; Wind Forecast Map:</strong> NOAA GFS 0.25° gridded forecast fields and optional EUMETSAT Meteosat-9 IODC infrared satellite WMS overlay, rendered with WebGL.
                </li>
                <li>
                  <strong className="text-[#1f1f1f]">Numerical Models &amp; Observations:</strong> NOAA GFS/GEFS (US Public Domain), MET Norway Locationforecast 2.0 (CC BY 4.0), and live Indian ICAO airport METARs (VA/VE/VI/VO, ~68+ active) via WMO GTS / NOAA AviationWeather.
                </li>
                <li>
                  <strong className="text-[#1f1f1f]">Air Quality &amp; Storms:</strong> NASA GMAO GEOS-CF v2 (0.25° global chemistry model scored on Indian CPCB NAQI breakpoints) and NOAA NHC / NASA EONET v3 storm feeds (cross-check IMD RSMC New Delhi for Indian Ocean advisories).
                </li>
              </ul>
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#1f1f1f]">Contact Weather Spectrum Operations</h3>
              <p className="text-xs">
                For synoptic meteorological inquiries, media briefings, agricultural partnerships, or technical corrections:
              </p>
              <div className="space-y-3">
                <div className="p-4 rounded-xl bg-[#F4F5F7] flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#1B4DE4] shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-[#1f1f1f] text-xs">Meteorological Operations &amp; Lab</h4>
                    <p className="text-xs mt-0.5">
                      Weather Spectrum Forecasting Center, Chennai, Tamil Nadu, India — 600001
                    </p>
                  </div>
                </div>
                <div className="p-4 rounded-xl bg-[#F4F5F7] flex items-start gap-3">
                  <Mail className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-[#1f1f1f] text-xs">Direct Editorial &amp; Inquiries</h4>
                    <p className="text-xs mt-0.5">
                      Email:{' '}
                      <a href="mailto:contact@weatherspectrum.in" className="text-[#1B4DE4] underline">
                        contact@weatherspectrum.in
                      </a>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'privacy' && (
            <div className="space-y-3 text-xs leading-relaxed">
              <h3 className="text-base font-bold text-[#1f1f1f]">Privacy Policy &amp; Cookie Disclosure</h3>
              <p>
                Weather Spectrum does not require user registration or sell personal identification information. Approximate coordinates (only when you enable location) and saved city preferences are stored locally in your browser to render local weather and NAQI data.
              </p>
              <p>
                This site may display advertising through <strong>Google AdSense</strong>. Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google&rsquo;s use of advertising cookies enables it and its partners to serve ads based on your visit here and across the Internet.
              </p>
              <p>
                You can manage or opt out of personalized advertising via{' '}
                <a href="https://adssettings.google.com/" target="_blank" rel="noopener noreferrer" className="text-[#1B4DE4] underline">
                  Google Ads Settings
                </a>{' '}
                or{' '}
                <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" className="text-[#1B4DE4] underline">
                  aboutads.info
                </a>
                . Read our full{' '}
                <a href="/privacy/" className="text-[#1B4DE4] underline">
                  Privacy Policy
                </a>
                .
              </p>
            </div>
          )}

          {tab === 'terms' && (
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#1f1f1f]">Terms of Service</h3>
              <p className="text-xs">
                By accessing Weather Spectrum (weatherspectrum.in), you agree to these Terms of Service.
              </p>
              <p className="text-xs">
                Weather Spectrum aggregates numerical prediction models and live precipitation map feeds. For life-safety decisions during severe cyclones or storms, always follow official advisories from the India Meteorological Department (IMD) and NDMA.
              </p>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-gray-200 bg-[#F4F5F7] flex items-center justify-between text-xs text-[#5f6368]">
          <span>Weather Spectrum © 2026 · Seetaramjee Kethavarapu</span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#0B162C] hover:bg-[#17284b] text-white rounded-lg font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
