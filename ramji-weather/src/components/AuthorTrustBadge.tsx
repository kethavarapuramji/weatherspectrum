import React from 'react';
import { Award, ShieldCheck, UserCheck, ExternalLink, Compass } from 'lucide-react';

interface AuthorTrustBadgeProps {
  onOpenAbout?: () => void;
  onOpenContact?: () => void;
}

export const AuthorTrustBadge: React.FC<AuthorTrustBadgeProps> = ({
  onOpenAbout,
  onOpenContact
}) => {
  return (
    <section 
      aria-label="Meteorologist Authority and Editorial Trust"
      className="w-full my-6 p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 border border-cyan-500/30 shadow-[0_0_25px_rgba(0,242,254,0.06)] relative overflow-hidden backdrop-blur-xl"
    >
      {/* Decorative background glow */}
      <div className="absolute -top-12 -right-12 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 relative z-10">
        
        {/* Left: Avatar & Credentials */}
        <div className="flex items-start sm:items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-cyan-600 via-emerald-500 to-amber-400 p-[2px] shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-zinc-950 rounded-2xl flex items-center justify-center font-black text-xl text-cyan-300">
                SK
              </div>
            </div>
            <div 
              className="absolute -bottom-1 -right-1 bg-emerald-500 text-zinc-950 p-1 rounded-full shadow-md"
              title="Verified Meteorological Expert"
            >
              <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base sm:text-lg font-bold text-white tracking-wide">
                Seetaramjee Kethavarapu
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-950/80 text-cyan-300 border border-cyan-500/40">
                <Award className="w-3 h-3 text-cyan-400" />
                Veteran IAF Meteorologist (20+ Years)
              </span>
            </div>

            <p className="text-xs sm:text-sm text-zinc-300 max-w-2xl leading-relaxed">
              Founder & Chief Meteorologist at Weather Spectrum. Over 2 decades of active military synoptic forecasting, 
              Doppler radar storm tracking, and atmospheric physics for the Indian Air Force. Operational meteorological 
              headquarters based in Anakapalle, Andhra Pradesh.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1 text-emerald-400">
                <UserCheck className="w-3.5 h-3.5" />
                Specialized in Cyclone & Monsoon Telemetry
              </span>
              <span className="hidden sm:inline text-zinc-600">•</span>
              <span className="flex items-center gap-1 text-cyan-400">
                <Compass className="w-3.5 h-3.5" />
                Physics & Atmospheric Fluid Dynamics Background
              </span>
            </div>
          </div>
        </div>

        {/* Right: Quick Action Buttons & Trust Links */}
        <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
          <button
            onClick={onOpenAbout}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-800/80 hover:bg-zinc-700 text-cyan-300 hover:text-white border border-zinc-700/80 hover:border-cyan-500/50 transition-all flex items-center gap-1.5 shadow-sm"
          >
            <span>Forecasting Methodology</span>
            <ExternalLink className="w-3 h-3 opacity-80" />
          </button>
          <button
            onClick={onOpenContact}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-cyan-500 hover:bg-cyan-400 text-zinc-950 font-bold transition-all shadow-md shadow-cyan-500/25 flex items-center gap-1.5"
          >
            <span>Contact Hub</span>
          </button>
        </div>

      </div>
    </section>
  );
};

