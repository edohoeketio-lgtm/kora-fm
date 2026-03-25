/**
 * Kora — Station Thumbnail System
 * 
 * Uses a deterministic hash of each station's name to assign
 * one of 15 unique photographic thumbnails. This ensures:
 * - Every station gets a visually distinct image
 * - No two adjacent stations are likely to share the same thumbnail
 * - The same station always gets the same image (deterministic)
 */

const THUMBNAIL_COUNT = 15;

/**
 * Simple djb2 string hash — fast, deterministic, good distribution.
 */
function hashString(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

/**
 * Returns the fallback thumbnail path for a station.
 * Uses the station name to deterministically select from 15 unique
 * photographic images — no genre matching, no repeats from identical categories.
 */
export function getStationThumbnail(stationName: string): string {
  const index = (hashString(stationName) % THUMBNAIL_COUNT) + 1;
  const paddedIndex = String(index).padStart(2, '0');
  return `/thumbnails/thumb_${paddedIndex}.png`;
}
