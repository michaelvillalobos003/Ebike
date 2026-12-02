import { useState } from 'react';
import type { SvgVariant } from '../types/bike';

interface BikeVisualProps {
  name: string;
  category: string;
  imageSrc?: string;
  svgVariant: SvgVariant;
  className?: string;
  aspectClass?: string;
}

function TechnicalBikeSvg({ variant, name }: { variant: SvgVariant; name: string }) {
  const accent = variant === 'emoto' ? '#CCFF00' : variant === 'moped' ? '#00E5FF' : '#CCFF00';

  return (
    <div className="relative h-full w-full flex flex-col items-center justify-center bg-[#12151B] text-slate-300 overflow-hidden select-none">
      {/* Subtle blueprint grid */}
      <svg
        aria-hidden="true"
        className="absolute inset-0 h-full w-full opacity-20"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={`grid-${variant}`} width="28" height="28" patternUnits="userSpaceOnUse">
            <path d="M 28 0 L 0 0 0 28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#grid-${variant})`} />
      </svg>

      {/* Bespoke side-profile chassis schematic */}
      <svg
        viewBox="0 0 400 220"
        className="relative z-10 w-4/5 max-w-[320px] h-auto"
        role="img"
        aria-label={`${name} technical profile`}
      >
        {variant === 'emoto' && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Rear & Front wheels */}
            <circle cx="92" cy="156" r="42" stroke="#64748B" strokeWidth="5" />
            <circle cx="92" cy="156" r="30" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
            <circle cx="308" cy="156" r="42" stroke="#64748B" strokeWidth="5" />
            <circle cx="308" cy="156" r="30" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
            {/* Swingarm & Frame */}
            <path d="M92 156 L176 144 L212 92 L264 76 L276 112 L198 156 Z" stroke="#E2E8F0" strokeWidth="3.5" />
            {/* Battery Block */}
            <rect x="192" y="96" width="44" height="46" rx="4" fill="#1E242D" stroke={accent} strokeWidth="2" />
            {/* Inverted Fork */}
            <line x1="258" y1="62" x2="308" y2="156" stroke={accent} strokeWidth="5" />
            {/* Seat & Fender */}
            <path d="M108 92 Q158 84 218 84 L264 76" stroke="#94A3B8" strokeWidth="6" />
            <path d="M262 72 L308 82" stroke="#64748B" strokeWidth="3" />
            {/* Handlebar */}
            <path d="M254 62 L238 56" stroke="#F8FAFC" strokeWidth="3.5" />
          </g>
        )}

        {variant === 'moped' && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Fat 20-inch wheels */}
            <circle cx="96" cy="156" r="40" stroke="#64748B" strokeWidth="8" />
            <circle cx="96" cy="156" r="24" stroke="#334155" strokeWidth="2" />
            <circle cx="304" cy="156" r="40" stroke="#64748B" strokeWidth="8" />
            <circle cx="304" cy="156" r="24" stroke="#334155" strokeWidth="2" />
            {/* Tubular scrambler frame */}
            <path d="M96 156 L186 152 L248 92 L176 92 L96 156" stroke="#E2E8F0" strokeWidth="3.5" />
            <path d="M186 152 L268 102" stroke="#94A3B8" strokeWidth="2.5" />
            {/* Center battery */}
            <rect x="200" y="104" width="32" height="42" rx="3" fill="#1E242D" stroke={accent} strokeWidth="2" />
            {/* Long bench saddle */}
            <path d="M114 88 L224 88" stroke="#D97706" strokeWidth="11" />
            {/* Dual-crown fork & round headlight */}
            <line x1="252" y1="68" x2="304" y2="156" stroke="#CBD5E1" strokeWidth="4.5" />
            <circle cx="274" cy="84" r="9" fill="#1E242D" stroke={accent} strokeWidth="2.5" />
          </g>
        )}

        {variant === 'fat-tire' && (
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Wide 20x4 fat tires */}
            <circle cx="96" cy="156" r="42" stroke="#64748B" strokeWidth="9" />
            <circle cx="96" cy="156" r="26" stroke="#334155" strokeWidth="2" />
            <circle cx="304" cy="156" r="42" stroke="#64748B" strokeWidth="9" />
            <circle cx="304" cy="156" r="26" stroke="#334155" strokeWidth="2" />
            {/* Step-over cruiser frame */}
            <path d="M96 156 L182 152 L252 94 L164 94 Z" stroke="#E2E8F0" strokeWidth="3.5" />
            {/* Integrated pack */}
            <line x1="186" y1="146" x2="244" y2="100" stroke={accent} strokeWidth="7" />
            {/* Saddle & Fork */}
            <path d="M138 86 L184 86" stroke="#CBD5E1" strokeWidth="8" />
            <line x1="248" y1="70" x2="304" y2="156" stroke="#94A3B8" strokeWidth="4" />
            <path d="M248 70 L232 62" stroke="#F8FAFC" strokeWidth="3.5" />
          </g>
        )}
      </svg>

      <div className="relative z-10 mt-2 flex items-center gap-2 text-[11px] font-mono tracking-wider uppercase text-slate-400">
        <span style={{ color: accent }}>{variant === 'emoto' ? 'E-MOTO CHASSIS' : variant === 'moped' ? 'SCRAMBLER FRAME' : 'ALL-TERRAIN FAT TIRE'}</span>
        <span aria-hidden="true">·</span>
        <span>SPEC SCHEMATIC</span>
      </div>
    </div>
  );
}

export function BikeVisual({
  name,
  category,
  imageSrc,
  svgVariant,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: BikeVisualProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#12151B] ${aspectClass} ${className}`}
    >
      {imageSrc && !imgError ? (
        <img
          src={imageSrc}
          alt={`${name} — ${category} side profile`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <TechnicalBikeSvg variant={svgVariant} name={name} />
      )}
    </div>
  );
}
