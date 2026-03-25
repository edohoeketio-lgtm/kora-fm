// ============================================================
// Kora — Persistent Player Bar
// Minimal bottom bar. Content-first, chrome-last.
// ============================================================

'use client';

import { useRadio } from '@/components/RadioProvider';
import { Visualizer } from '@/components/player/Visualizer';

export function PlayerBar() {
  const { state, togglePlay, toggleMute, setVolume, favorites, toggleFavorite, setPlayerExpanded } = useRadio();
  const { currentStation, isPlaying, isBuffering, isConnecting, volume, isMuted, error } = state;

  if (!currentStation) return null;

  const isFav = favorites.has(currentStation.id);
  const hash = currentStation.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  const hue = (hash * 37) % 360;
  const saturation = 25 + (hash % 20);

  return (
    <>
      <div className="h-[72px]" />

      <div className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--kora-bg)] border-t border-[var(--kora-border)]">
        {/* Buffering indicator — subtle top line */}
        {(isBuffering || isConnecting) && (
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-[var(--kora-bg-hover)] overflow-hidden">
            <div className="h-full w-1/4 bg-[var(--kora-accent)] rounded-full animate-[slide_1.2s_ease-in-out_infinite]" />
          </div>
        )}

        <div className="flex items-center gap-4 px-4 py-3 max-w-screen-xl mx-auto">
          {/* Station info — left */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {/* Mini artwork */}
            <div
              className="shrink-0 w-12 h-12 rounded-md overflow-hidden"
              style={{
                background: `linear-gradient(135deg, hsl(${hue}, ${saturation}%, 22%), hsl(${hue}, ${saturation - 8}%, 14%))`,
              }}
            >
              {currentStation.favicon && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentStation.favicon}
                  alt=""
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              )}
            </div>

            {/* Text */}
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--kora-text)] truncate">
                {currentStation.name}
              </p>
              <p className="text-xs text-[var(--kora-text-muted)] truncate">
                {error ? (
                  <span className="text-[var(--kora-error)]">{error}</span>
                ) : isConnecting ? (
                  'Connecting...'
                ) : isBuffering ? (
                  'Buffering...'
                ) : (
                  currentStation.state || currentStation.country
                )}
              </p>
            </div>

            {/* Favorite */}
            <button
              onClick={() => toggleFavorite(currentStation.id)}
              className="shrink-0 p-1.5 transition-colors hover:text-[var(--kora-text)]"
              aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
            >
              <svg
                className={`w-4 h-4 transition-colors duration-150 ${isFav ? 'text-[var(--kora-accent)] fill-[var(--kora-accent)]' : 'text-[var(--kora-text-muted)]'}`}
                viewBox="0 0 24 24"
                fill={isFav ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={2}
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
            </button>
          </div>

          {/* Controls — center */}
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              disabled={!!error}
              className={`
                w-9 h-9 rounded-full flex items-center justify-center
                transition-all duration-150 hover:scale-105 active:scale-95
                ${error ? 'opacity-30 cursor-not-allowed' : ''}
                bg-[var(--kora-text)] text-[var(--kora-bg)]
              `}
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                </svg>
              ) : (
                <svg className="w-[18px] h-[18px] ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
          </div>

          {/* Visualizer + Volume — right */}
          <div className="flex items-center gap-3 flex-1 justify-end">
            {/* Compact visualizer */}
            <div className="hidden sm:block">
              <Visualizer width={64} height={24} barCount={10} compact />
            </div>

            {/* Volume */}
            <div className="hidden md:flex items-center gap-2">
              <button
                onClick={toggleMute}
                className="p-1 text-[var(--kora-text-muted)] hover:text-[var(--kora-text-secondary)] transition-colors"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  {isMuted || volume === 0 ? (
                    <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                  ) : volume < 0.5 ? (
                    <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
                  ) : (
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                  )}
                </svg>
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={isMuted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-24 h-1 cursor-pointer"
                aria-label="Volume"
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
