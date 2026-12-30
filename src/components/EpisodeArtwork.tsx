import { useState } from 'react';
import type { BtsEntry, Episode } from '../types/sorryflix';

interface EpisodeArtworkProps {
  episode: Episode;
  resolvedThumbnailUrl?: string | null;
  className?: string;
}

export function EpisodeArtwork({
  episode,
  resolvedThumbnailUrl,
  className = '',
}: EpisodeArtworkProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = resolvedThumbnailUrl || episode.thumbnailPath;

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={`${episode.title} thumbnail`}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setImgFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  // Bespoke editorial SVG artwork for EP 04 (3D sculpture), EP 07, EP 08, or missing upload fallback
  if (episode.artworkVariant === 'interactive' || episode.kind === 'interactive') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#160a10] via-[#2b0b16] to-[#09090b] flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 640 360"
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="ep04Glow" cx="50%" cy="48%" r="48%">
              <stop offset="0%" stopColor="#d4b584" stopOpacity="0.28" />
              <stop offset="48%" stopColor="#6e1b2f" stopOpacity="0.26" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ep04Petal" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8f263e" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#340a15" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          <rect width="640" height="360" fill="url(#ep04Glow)" />
          {/* Architectural petal arcs */}
          <g transform="translate(320 180)">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-96"
                rx="18"
                ry="54"
                fill="none"
                stroke="#d4b584"
                strokeOpacity="0.22"
                strokeWidth="1"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle r="130" fill="none" stroke="#d4b584" strokeOpacity="0.16" strokeDasharray="3 7" />
            <circle r="86" fill="none" stroke="#8f263e" strokeOpacity="0.38" />
            <path
              d="M -175 -16 C -140 -60, -108 -52, -96 -10 C -112 20, -152 18, -175 -16 Z"
              fill="url(#ep04Petal)"
            />
            <path
              d="M 175 18 C 142 62, 108 54, 96 12 C 112 -18, 152 -16, 175 18 Z"
              fill="url(#ep04Petal)"
            />
          </g>
        </svg>
        <div className="relative z-10 text-center px-6">
          <p className="text-[11px] tracking-[0.26em] text-[#d4b584] mb-2 uppercase">
            Interactive 3D Artwork
          </p>
          <p className="font-display text-4xl sm:text-5xl tracking-[0.18em] text-[#f5efe6] font-semibold">
            SORRY
          </p>
          <p className="text-[11px] tracking-[0.16em] text-[#c8bfb2] mt-2">
            — Animated By Baggo
          </p>
        </div>
      </div>
    );
  }

  if (episode.artworkVariant === 'words') {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#121114] via-[#1c1316] to-[#09090b] flex items-center justify-center ${className}`}
      >
        <svg viewBox="0 0 640 360" className="absolute inset-0 w-full h-full" aria-hidden="true">
          <defs>
            <radialGradient id="ep07Halo" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#d4b584" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="360" fill="url(#ep07Halo)" />
          <rect x="64" y="48" width="512" height="264" fill="none" stroke="#d4b584" strokeOpacity="0.18" />
          <line x1="120" y1="224" x2="520" y2="224" stroke="#d4b584" strokeOpacity="0.22" />
          <line x1="180" y1="242" x2="460" y2="242" stroke="#f5efe6" strokeOpacity="0.12" />
        </svg>
        <div className="relative z-10 text-center px-10 max-w-md">
          <p className="text-[11px] tracking-[0.22em] text-[#d4b584] mb-3 uppercase">
            Episode 07
          </p>
          <p className="font-display italic text-2xl sm:text-3xl text-[#f5efe6] leading-snug">
            “Accountability begins with listening.”
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#1b0b11] via-[#340d19] to-[#09090b] flex items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 640 360" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <radialGradient id="ep08Glow" cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor="#d4b584" stopOpacity="0.26" />
            <stop offset="55%" stopColor="#4a1220" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="640" height="360" fill="url(#ep08Glow)" />
        <circle cx="320" cy="180" r="118" fill="none" stroke="#d4b584" strokeOpacity="0.2" />
        <circle cx="320" cy="180" r="96" fill="none" stroke="#f5efe6" strokeOpacity="0.1" />
        <line x1="250" y1="180" x2="390" y2="180" stroke="#d4b584" strokeOpacity="0.25" />
      </svg>
      <div className="relative z-10 text-center px-8">
        <p className="text-[11px] tracking-[0.24em] text-[#d4b584] mb-2 uppercase">
          Episode {episode.number} · Finale
        </p>
        <p className="font-display text-3xl sm:text-4xl text-[#f5efe6] font-medium">
          {episode.title}
        </p>
        <p className="text-xs text-[#c8bfb2] mt-2">
          Take all the time you need, Bujji
        </p>
      </div>
    </div>
  );
}

interface BtsPosterProps {
  entry: BtsEntry;
  className?: string;
}

export function BtsPosterArtwork({ entry, className = '' }: BtsPosterProps) {
  const paletteMap: Record<BtsEntry['artworkVariant'], [string, string, string]> = {
    setup: ['#1c1415', '#3c1420', '#d4b584'],
    outtake: ['#111813', '#273123', '#d4b584'],
    petals: ['#1f0d13', '#4b1423', '#e6cfa7'],
    script: ['#1a1612', '#33281d', '#d4b584'],
    late: ['#0e0f15', '#2b131d', '#c8bfb2'],
  };
  const [c1, c2, accent] = paletteMap[entry.artworkVariant] ?? paletteMap.setup;

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden ${className}`}
      style={{
        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 55%, #09090b 100%)`,
      }}
    >
      <svg viewBox="0 0 800 450" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <circle cx="400" cy="225" r="140" fill="none" stroke={accent} strokeOpacity="0.18" />
        <line x1="80" y1="72" x2="140" y2="72" stroke={accent} strokeOpacity="0.35" />
        <line x1="660" y1="378" x2="720" y2="378" stroke={accent} strokeOpacity="0.35" />
        <path
          d="M 400 130 C 430 165, 430 205, 400 225 C 370 205, 370 165, 400 130 Z"
          fill={accent}
          fillOpacity="0.14"
        />
      </svg>
      <div className="relative z-10 text-center px-6 max-w-md">
        <p className="text-[11px] tracking-[0.22em] text-[#d4b584] uppercase mb-2">
          Reel {String(entry.order).padStart(2, '0')} · {entry.momentTag}
        </p>
        <p className="font-display text-2xl sm:text-3xl text-[#f5efe6] leading-snug">
          {entry.heading}
        </p>
        <p className="text-xs text-[#c8bfb2] mt-3">
          Upload your BTS video clip in Studio to play it here automatically on scroll
        </p>
      </div>
    </div>
  );
}
