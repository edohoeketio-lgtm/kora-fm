// ============================================================
// Kora — Station Detail View
// BBC Sounds-inspired immersive station page.
// Large artwork, LIVE badge, big Play CTA, station metadata,
// plus a quick-switch rail of other stations at the bottom.
// ============================================================

'use client';

import { useState, useMemo } from 'react';
import { Station } from '@/lib/types';
import { useRadio } from '@/components/RadioProvider';
import { getStationThumbnail } from '@/lib/thumbnails';
import { Visualizer } from '@/components/player/Visualizer';

interface StationDetailProps {
  station: Station;
  allStations: Station[];
  onBack: () => void;
  onSwitchStation: (station: Station) => void;
}

export function StationDetail({ station, allStations, onBack, onSwitchStation }: StationDetailProps) {
  const { playStation, state, togglePlay, favorites, toggleFavorite } = useRadio();
  const isCurrentStation = state.currentStation?.id === station.id;
  const isPlaying = isCurrentStation && state.isPlaying;
  const isLoading = isCurrentStation && (state.isBuffering || state.isConnecting);
  const isFav = favorites.has(station.id);
  const [imgFailed, setImgFailed] = useState(false);
  const fallbackThumb = getStationThumbnail(station.name);

  const handlePlay = async () => {
    if (isCurrentStation) {
      await togglePlay();
    } else {
      await playStation(station);
    }
  };

  // Parse tags for display
  const tags = station.tags.filter(t => t.length > 0 && t.length < 30).slice(0, 5);

  // Quick-switch stations: prioritize same tags/region, exclude current
  const quickSwitchStations = useMemo(() => {
    const others = allStations.filter(s => s.id !== station.id);
    
    // Score each station by relevance to current
    const scored = others.map(s => {
      let score = 0;
      // Same state/region
      if (station.state && s.state === station.state) score += 3;
      // Shared tags
      const sharedTags = s.tags.filter(t => station.tags.includes(t)).length;
      score += sharedTags * 2;
      // Same country
      if (s.country === station.country) score += 1;
      // Popularity tiebreaker
      score += Math.min(s.votes / 1000, 1);
      return { station: s, score };
    });

    // Sort by relevance, take top 12
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 12).map(s => s.station);
  }, [allStations, station]);

  return (
    <div className="animate-fadeIn">
      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-[var(--kora-text-muted)] hover:text-[var(--kora-text)] transition-colors mb-8 group"
      >
        <svg className="w-5 h-5 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        <span className="text-sm font-medium">All stations</span>
      </button>

      {/* Hero section */}
      <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-start">
        {/* Large artwork */}
        <div className="relative w-full md:w-[280px] aspect-square rounded-xl overflow-hidden bg-[var(--kora-bg-card)] shrink-0 shadow-2xl shadow-black/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={!imgFailed && station.favicon ? station.favicon : fallbackThumb}
            alt=""
            className="w-full h-full object-cover"
            onError={() => setImgFailed(true)}
          />

          {/* Playing overlay — equalizer */}
          {isPlaying && (
            <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
              <div className="flex items-end gap-[3px] h-8">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-[4px] rounded-full bg-[var(--kora-accent)] origin-bottom"
                    style={{
                      animation: `eq 0.8s ${i * 0.12}s ease-in-out infinite`,
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Station info */}
        <div className="flex-1 min-w-0">
          {/* LIVE badge */}
          {isPlaying && (
            <div className="flex items-center gap-2 mb-3">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--kora-live)] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[var(--kora-live)]" />
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-[var(--kora-live)]">
                Live
              </span>
            </div>
          )}

          {/* Station name */}
          <h1 className={`text-3xl md:text-4xl font-bold tracking-tight leading-tight mb-2 ${
            isCurrentStation ? 'text-[var(--kora-accent)]' : 'text-[var(--kora-text)]'
          }`}>
            {station.name}
          </h1>

          {/* Location */}
          {(station.state || station.country) && (
            <p className="text-base text-[var(--kora-text-secondary)] mb-4">
              {[station.state, station.country].filter(Boolean).join(', ')}
            </p>
          )}

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 text-xs font-medium rounded-full bg-[var(--kora-bg-hover)] text-[var(--kora-text-secondary)] capitalize"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-4 mb-8">
            {/* BIG Play button */}
            <button
              onClick={handlePlay}
              disabled={!!state.error && isCurrentStation}
              className={`
                w-14 h-14 rounded-full flex items-center justify-center
                transition-all duration-200 hover:scale-105 active:scale-95
                shadow-xl shadow-black/30
                ${isCurrentStation && state.error
                  ? 'opacity-30 cursor-not-allowed bg-[var(--kora-bg-hover)]'
                  : 'bg-[var(--kora-accent)] hover:bg-[var(--kora-accent-hover)]'
                }
              `}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isLoading ? (
                <svg className="w-6 h-6 text-black animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : isPlaying ? (
                <svg className="w-7 h-7 text-black" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              ) : (
                <svg className="w-7 h-7 text-black ml-1" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            {/* Favorite button */}
            <button
              onClick={() => toggleFavorite(station.id)}
              className="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--kora-border-hover)] hover:border-[var(--kora-text-muted)] transition-colors"
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
            >
              <svg
                className={`w-5 h-5 transition-colors duration-150 ${isFav ? 'text-[var(--kora-accent)] fill-[var(--kora-accent)]' : 'text-[var(--kora-text-muted)]'}`}
                viewBox="0 0 24 24"
                fill={isFav ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>

            {/* Homepage link */}
            {station.homepage && (
              <a
                href={station.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--kora-border-hover)] hover:border-[var(--kora-text-muted)] transition-colors text-[var(--kora-text-muted)] hover:text-[var(--kora-text)]"
                aria-label="Visit station website"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}
          </div>

          {/* Visualizer when playing */}
          {isPlaying && (
            <div className="mb-6">
              <Visualizer width={280} height={48} barCount={24} compact={false} />
            </div>
          )}

          {/* Error state */}
          {isCurrentStation && state.error && (
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-[var(--kora-error)]/10 border border-[var(--kora-error)]/20 mb-6">
              <svg className="w-4 h-4 text-[var(--kora-error)] shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="text-sm text-[var(--kora-error)]">{state.error}</span>
            </div>
          )}

          {/* Station metadata */}
          <div className="border-t border-[var(--kora-border)] pt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--kora-text-muted)] mb-3">
              Station Info
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {station.codec && (
                <div>
                  <p className="text-xs text-[var(--kora-text-muted)]">Format</p>
                  <p className="text-sm text-[var(--kora-text-secondary)] font-medium">{station.codec}</p>
                </div>
              )}
              {station.bitrate > 0 && (
                <div>
                  <p className="text-xs text-[var(--kora-text-muted)]">Bitrate</p>
                  <p className="text-sm text-[var(--kora-text-secondary)] font-medium">{station.bitrate} kbps</p>
                </div>
              )}
              {station.language && (
                <div>
                  <p className="text-xs text-[var(--kora-text-muted)]">Language</p>
                  <p className="text-sm text-[var(--kora-text-secondary)] font-medium capitalize">{station.language}</p>
                </div>
              )}
              <div>
                <p className="text-xs text-[var(--kora-text-muted)]">Votes</p>
                <p className="text-sm text-[var(--kora-text-secondary)] font-medium">{station.votes.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--kora-text-muted)]">Listeners</p>
                <p className="text-sm text-[var(--kora-text-secondary)] font-medium">{station.clickCount.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Quick Switch Rail ─────────────────────────────── */}
      {quickSwitchStations.length > 0 && (
        <section className="mt-12 border-t border-[var(--kora-border)] pt-8">
          <h2 className="kora-heading-md text-[var(--kora-text)] mb-5">
            More stations
          </h2>
          <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-2 -mx-1 px-1">
            {quickSwitchStations.map((s) => (
              <QuickSwitchCard
                key={s.id}
                station={s}
                isPlaying={state.currentStation?.id === s.id && state.isPlaying}
                onClick={() => onSwitchStation(s)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ─── Quick Switch Mini Card ─────────────────────────── */
function QuickSwitchCard({
  station,
  isPlaying,
  onClick,
}: {
  station: Station;
  isPlaying: boolean;
  onClick: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const fallback = getStationThumbnail(station.name);

  return (
    <button
      onClick={onClick}
      className="group shrink-0 w-[140px] text-left cursor-pointer transition-colors duration-150"
    >
      <div className="relative w-[140px] h-[140px] rounded-lg overflow-hidden bg-[var(--kora-bg-card)] mb-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={!imgFailed && station.favicon ? station.favicon : fallback}
          alt=""
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />

        {/* Play indicator / hover overlay */}
        <div className={`
          absolute inset-0 flex items-center justify-center
          transition-all duration-200
          ${isPlaying
            ? 'bg-black/30'
            : 'bg-black/0 group-hover:bg-black/30'
          }
        `}>
          {isPlaying ? (
            <div className="flex items-end gap-[2px] h-4">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="w-[3px] rounded-full bg-[var(--kora-accent)] origin-bottom"
                  style={{ animation: `eq 0.8s ${i * 0.15}s ease-in-out infinite` }}
                />
              ))}
            </div>
          ) : (
            <svg
              className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200 drop-shadow-lg"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </div>
      </div>

      <p className={`text-xs font-medium truncate leading-snug ${isPlaying ? 'text-[var(--kora-accent)]' : 'text-[var(--kora-text)]'}`}>
        {station.name}
      </p>
      <p className="text-[11px] text-[var(--kora-text-muted)] truncate">
        {station.state || station.country}
      </p>
    </button>
  );
}
