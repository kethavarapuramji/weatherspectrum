import React from 'react';
import { X, BookOpen, Radio, Shield, Waves, Wind, Zap, Layers, Compass } from 'lucide-react';
import { SCIENTIFIC_DBZ_BANDS, RADAR_PRODUCTS } from '../services/scientificRadarPhysics';

interface RadarAcademyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RadarAcademyModal: React.FC<RadarAcademyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn select-none overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[90vh] bg-[#030d22] border border-cyan-500/30 rounded-2xl shadow-2xl flex flex-col text-slate-100 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-cyan-500/20 bg-gradient-to-r from-blue-950/60 to-cyan-950/40">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                <span>Doppler Radar Meteorology Academy</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                  WMO / IMD Standards
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Scientific guide to radar reflectivity (dBZ), Doppler velocity, beam refraction &amp; dual-polarization
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close Academy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto text-sm leading-relaxed text-slate-300">
          {/* Section 1: What is dBZ? */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300 font-bold">
              <Radio className="w-4 h-4" />
              <span>1. Decibels of Reflectivity (dBZ) Explained</span>
            </div>
            <p className="text-xs text-slate-300">
              Radar reflectivity factor (Z) measures the microwave energy backscattered by hydrometeors (raindrops, graupel, hail). Because backscatter spans 7 orders of magnitude, meteorologists express Z logarithmically in dBZ:
            </p>
            <div className="p-2.5 rounded-lg bg-black/60 font-mono text-center text-xs text-amber-300 border border-amber-500/20">
              dBZ = 10 · log₁₀( Z / [1 mm⁶/m³] )
            </div>
            <p className="text-xs text-slate-400">
              Under Rayleigh scattering (D &lt;&lt; λ), backscatter is proportional to D⁶ (drop diameter to the 6th power). A single 4 mm raindrop reflects 64 times more radar power than a 2 mm drop, and 4,096 times more than a 1 mm drop!
            </p>

            {/* dBZ Quick Table */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              {SCIENTIFIC_DBZ_BANDS.map((b, i) => (
                <div key={i} className="p-2 rounded-lg bg-black/40 border border-white/5 text-[11px] space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: b.color }} />
                    <span className="font-bold text-white">{b.range}</span>
                  </div>
                  <div className="text-[10px] text-cyan-300">{b.name}</div>
                  <div className="text-[9.5px] text-slate-400 font-mono">{b.rainfallRateMmh}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Section 2: Doppler Velocity & Storm-Relative Velocity */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <Wind className="w-4 h-4" />
              <span>2. Doppler Velocity: Inbound vs Outbound Wind Motion</span>
            </div>
            <p className="text-xs text-slate-300">
              Doppler radars emit pulses at known radio frequencies (S-band: 2.8 GHz, C-band: 5.6 GHz). Moving hydrometeors shift the frequency via the Doppler effect:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 space-y-1">
                <span className="font-bold text-emerald-300">Cool Colors (Green / Blue / Cyan)</span>
                <p className="text-[11px] text-slate-300">
                  <strong>Inbound Motion:</strong> Raindrops and air mass traveling <em>towards</em> the radar antenna.
                </p>
              </div>
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-500/30 space-y-1">
                <span className="font-bold text-rose-300">Warm Colors (Yellow / Orange / Red)</span>
                <p className="text-[11px] text-slate-300">
                  <strong>Outbound Motion:</strong> Raindrops traveling <em>away from</em> the radar antenna.
                </p>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              When green and red pixels are situated side-by-side in adjacent radar gates (couplet), meteorologists diagnose severe cyclonic rotation, microbursts, or tornado vortex signatures (TVS).
            </p>
          </div>

          {/* Section 3: Dual-Polarization (ZDR, CC, KDP) */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <Waves className="w-4 h-4" />
              <span>3. Dual-Polarization Technology (IMD Modern S-band &amp; C-band DWR)</span>
            </div>
            <p className="text-xs text-slate-300">
              Dual-Pol transmits and receives both horizontally and vertically polarized radio pulses, revealing the physical shape, orientation, and phase of scatterers:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 space-y-1">
                <span className="font-bold text-cyan-300">ZDR (Differential Reflectivity)</span>
                <p className="text-[10.5px] text-slate-400">
                  Oblate flattened raindrops have ZDR &gt; 1.5 dB. Spherical or tumbling hailstones have ZDR ≈ 0 dB.
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 space-y-1">
                <span className="font-bold text-purple-300">CC (Correlation Coeff)</span>
                <p className="text-[10.5px] text-slate-400">
                  Measures hydrometeor shape uniformity. Pure rain: CC &gt; 0.96. Tornado debris, birds, insects: CC &lt; 0.80.
                </p>
              </div>
              <div className="p-2.5 rounded-lg bg-black/40 border border-white/10 space-y-1">
                <span className="font-bold text-amber-300">KDP (Specific Phase)</span>
                <p className="text-[10.5px] text-slate-400">
                  Phase shift per km caused by liquid water mass. Unaffected by radar attenuation or hail contamination.
                </p>
              </div>
            </div>
          </div>

          {/* Section 4: Earth Curvature & Beam Height Formula */}
          <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300 font-bold">
              <Compass className="w-4 h-4" />
              <span>4. Beam Height Physics (4/3 Effective Earth Radius)</span>
            </div>
            <p className="text-xs text-slate-300">
              Radar beams travel straight while the Earth curves beneath them. Standard atmospheric refraction bends the beam slightly downwards, modeled with effective radius k·R = (4/3)·6371 km ≈ 8495 km:
            </p>
            <div className="p-2 rounded-lg bg-black/60 font-mono text-center text-xs text-cyan-300 border border-cyan-500/20">
              h = √( r² + (kR)² + 2r·kR·sin(θ) ) - kR + h_antenna
            </div>
            <p className="text-[11px] text-slate-400">
              At 100 km distance, a 0.5° tilt beam is already 1.4 km above ground level. At 250 km, the beam is at 4.7 km altitude! This is why radars cannot see shallow surface drizzle at long range (overshooting).
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-white/10 bg-black/40 flex items-center justify-between text-xs text-slate-400">
          <span>Curated by Seetaramjee Kethavarapu (Veteran IAF Meteorologist)</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold transition-all cursor-pointer shadow-md"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
