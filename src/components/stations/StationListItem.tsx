// ============================================================
// Kora — Station List Item
// Horizontal row card for list view — compact, information-dense.
// ============================================================

'use client';

import { Station } from '@/lib/types';
import { useRadio } from '@/components/RadioProvider';
import { getStationThumbnail } from '@/lib/thumbnails';
import { useState } from 'react';

interface StationListItemProps {
  station: Station;
  onSelect?: (station: Station) => void;
}

export function StationListItem({ station, onSelect }: StationListItemProps) {
  const { playStation, state, togglePlay } = useRadio();
  const isCurrentStation = state.currentStation?.id === station.id;
  const isPlaying = isCurrentStation && state.isPlaying;
  const [imgFailed, setImgFailed] = useState(false);
  const fallbackThumb = getStationThumbnail(station.name);

  const handleRowClick = () => {
    if (onSelect) {
      onSelect(station);
    } else {
      if (isCurrentStation) {
        togglePlay();
      } else {
        playStation(station);
      }
    }
  };

  const handlePlayClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCurrentStation) {
      await togglePlay();
    } else {
      await playStation(station);
    }
  };

  return (
    <div
      onClick={handleRowClick}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleRowClick(); } }}
      role="button"
      tabIndex={0}
      className={`
        group flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer
        transition-colors duration-150
        ${isCurrentStation
          ? 'bg-[var(--kora-bg-hover)]'
          : 'hover:bg-[var(--kora-bg-hover)]'
        }
      `}
    >
      {/* Thumbnail */}
      <div className="relative shrink-0 w-12 h-12 rounded-md overflow-hidden bg-[var(--kora-bg-card)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={!imgFailed && station.favicon ? station.favicon : fallbackThumb}
          alt=""
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />

        {/* Play overlay */}
        <div
          onClick={handlePlayClick}
          className={`
          absolute inset-0 flex items-center justify-center bg-black/50
          transition-opacity duration-150
          ${isCurrentStation ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}
        `}>
          {isPlaying ? (
            <div className="flex items-end gap-[2px] h-3">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-[3px] rounded-full bg-[var(--kora-accent)] origin-bottom"
                  style={{ animation: `eq 0.8s ${i * 0.15}s ease-in-out infinite` }}
                />
              ))}
            </div>
          ) : (
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </div>
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isCurrentStation ? 'text-[var(--kora-accent)]' : 'text-[var(--kora-text)]'}`}>
          {station.name}
        </p>
        <p className="text-xs text-[var(--kora-text-muted)] truncate">
          {[station.state || station.country, station.bitrate > 0 ? `${station.bitrate}kbps` : null]
            .filter(Boolean)
            .join(' · ')}
        </p>
      </div>

      {/* Genre tag — one only */}
      {station.tags[0] && (
        <span className="hidden sm:inline text-xs text-[var(--kora-text-muted)] truncate max-w-[100px]">
          {station.tags[0]}
        </span>
      )}

      {/* Duration / Live indicator */}
      <span className="shrink-0 text-xs text-[var(--kora-text-muted)]">
        LIVE
      </span>
    </div>
  );
}
