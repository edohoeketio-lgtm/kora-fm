// ============================================================
// Kora — Station Card
// Minimal card — artwork is the hero, text is secondary.
// Uses AI-generated thumbnails as fallbacks.
//
// CLICK TARGETS:
//   Card body → opens station detail view
//   Play button → plays station immediately (stays in grid)
// ============================================================

'use client';

import { useState } from 'react';
import { Station } from '@/lib/types';
import { useRadio } from '@/components/RadioProvider';
import { getStationThumbnail } from '@/lib/thumbnails';

interface StationCardProps {
  station: Station;
  onSelect?: (station: Station) => void;
}

export function StationCard({ station, onSelect }: StationCardProps) {
  const { playStation, state, togglePlay } = useRadio();
  const isCurrentStation = state.currentStation?.id === station.id;
  const isPlaying = isCurrentStation && state.isPlaying;
  const [imgFailed, setImgFailed] = useState(false);
  const fallbackThumb = getStationThumbnail(station.name);

  const handleCardClick = () => {
    if (onSelect) {
      onSelect(station);
    } else {
      // Fallback: if no onSelect, play directly (legacy behavior)
      if (isCurrentStation) {
        togglePlay();
      } else {
        playStation(station);
      }
    }
  };

  const handlePlayClick = async (e: React.MouseEvent) => {
    e.stopPropagation(); // Don't trigger card click
    if (isCurrentStation) {
      await togglePlay();
    } else {
      await playStation(station);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleCardClick(); } }}
      role="button"
      tabIndex={0}
      className="group relative cursor-pointer p-3 rounded-lg transition-colors duration-200 hover:bg-[var(--kora-bg-hover)]"
    >
      {/* Artwork — station favicon or AI-generated category thumbnail */}
      <div className="relative w-full aspect-square rounded-md mb-3 overflow-hidden bg-[var(--kora-bg-card)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={!imgFailed && station.favicon ? station.favicon : fallbackThumb}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />

        {/* Play button — appears on hover, Spotify-style */}
        <div className={`
          absolute bottom-2 right-2
          transition-all duration-200
          ${isCurrentStation 
            ? 'opacity-100 translate-y-0' 
            : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
          }
        `}>
          <button
            onClick={handlePlayClick}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-[var(--kora-accent)] shadow-xl shadow-black/40 transition-transform duration-150 hover:scale-105 active:scale-95"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? (
              <svg className="w-5 h-5 text-black" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-black ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>
        </div>

        {/* Equalizer indicator for playing state */}
        {isPlaying && (
          <div className="absolute top-2 left-2 flex items-end gap-[2px] h-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="w-[3px] rounded-full bg-[var(--kora-accent)] origin-bottom"
                style={{
                  animation: `eq 0.8s ${i * 0.15}s ease-in-out infinite`,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Text */}
      <h3 className={`text-sm font-medium truncate leading-snug ${isCurrentStation ? 'text-[var(--kora-accent)]' : 'text-[var(--kora-text)]'}`}>
        {station.name}
      </h3>
      <p className="text-xs text-[var(--kora-text-muted)] mt-0.5 truncate">
        {station.state || station.country}
      </p>
    </div>
  );
}
