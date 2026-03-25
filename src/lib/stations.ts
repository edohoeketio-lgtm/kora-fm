// ============================================================
// Kora — Radio Browser API Data Layer
// Station fetching, caching, and category filtering.
// ============================================================

import { Station } from './types';

const API_BASE = 'https://de1.api.radio-browser.info/json';

// ─── Raw API response shape ────────────────────────────────
interface RawStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  homepage: string;
  favicon: string;
  tags: string;
  country: string;
  countrycode: string;
  state: string;
  language: string;
  codec: string;
  bitrate: number;
  votes: number;
  clickcount: number;
  clicktrend: number;
  lastcheckok: number;
  geo_lat: number | null;
  geo_long: number | null;
}

// ─── Transform API data into our Station type ──────────────
function transformStation(raw: RawStation): Station {
  return {
    id: raw.stationuuid,
    name: raw.name.trim(),
    url: raw.url,
    urlResolved: raw.url_resolved || raw.url,
    homepage: raw.homepage,
    favicon: raw.favicon,
    tags: raw.tags ? raw.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    country: raw.country,
    countryCode: raw.countrycode,
    state: raw.state || '',
    language: raw.language || '',
    codec: raw.codec,
    bitrate: raw.bitrate,
    votes: raw.votes,
    clickCount: raw.clickcount,
    clickTrend: raw.clicktrend,
    lastCheckOk: raw.lastcheckok === 1,
    geoLat: raw.geo_lat,
    geoLong: raw.geo_long,
  };
}

// ─── In-memory cache ───────────────────────────────────────
let stationCache: Station[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes

// ─── Fetch all Nigerian stations ───────────────────────────
export async function fetchAllStations(): Promise<Station[]> {
  const now = Date.now();
  if (stationCache && now - cacheTimestamp < CACHE_TTL) {
    return stationCache;
  }

  try {
    const res = await fetch(
      `${API_BASE}/stations/bycountry/Nigeria?limit=1000&order=votes&reverse=true&hidebroken=true`,
      { next: { revalidate: 1800 } } // ISR: 30 min
    );
    
    if (!res.ok) throw new Error(`API returned ${res.status}`);
    
    const raw: RawStation[] = await res.json();
    
    // ── Deduplicate ──────────────────────────────────────────
    // 1. Normalize stream URLs (strip query params, protocol, trailing slash)
    //    so "http://stream.foo.com/live?type=mp3" and "https://stream.foo.com/live" match.
    // 2. Also deduplicate by normalized station name to catch relay entries
    //    like "Cool FM Lagos" vs "Cool FM 96.9 Lagos" pointing to different CDN edges.
    const normalizeUrl = (url: string): string => {
      try {
        const u = new URL(url);
        // Keep host + pathname only, lowercase, strip trailing slash
        return (u.host + u.pathname).toLowerCase().replace(/\/+$/, '');
      } catch {
        return url.toLowerCase().trim();
      }
    };

    const normalizeStationName = (name: string): string => {
      return name
        .toLowerCase()
        .replace(/\s*(fm|am|radio|nigeria|ng|lagos|abuja)\s*/gi, '')
        .replace(/[\d.]+/g, '')   // strip frequencies like "96.9"
        .replace(/[^a-z]/g, '')   // letters only
        .trim();
    };

    const seenUrls = new Set<string>();
    const seenNames = new Set<string>();
    const unique = raw.filter(s => {
      const urlKey = normalizeUrl(s.url_resolved || s.url);
      const nameKey = normalizeStationName(s.name);

      // Skip if same stream URL already seen
      if (seenUrls.has(urlKey)) return false;
      
      // Skip if name is essentially the same (only if name is meaningful, 3+ chars)
      if (nameKey.length >= 3 && seenNames.has(nameKey)) return false;

      seenUrls.add(urlKey);
      if (nameKey.length >= 3) seenNames.add(nameKey);
      return true;
    });

    stationCache = unique.map(transformStation).filter(s => s.lastCheckOk);
    cacheTimestamp = now;
    return stationCache;
  } catch (err) {
    console.error('[Kora] Failed to fetch stations:', err);
    // Return cache even if stale, rather than showing nothing
    if (stationCache) return stationCache;
    return [];
  }
}

// ─── Category filters ──────────────────────────────────────
export function getPopularStations(stations: Station[], limit = 30): Station[] {
  return [...stations]
    .sort((a, b) => b.votes - a.votes)
    .slice(0, limit);
}

export function getStationsByState(stations: Station[], state: string): Station[] {
  const lower = state.toLowerCase();
  return stations.filter(s => s.state.toLowerCase().includes(lower));
}

export function getStationsByGenre(stations: Station[], genre: string): Station[] {
  const lower = genre.toLowerCase();
  return stations.filter(s =>
    s.tags.some(t => t.toLowerCase().includes(lower)) ||
    s.name.toLowerCase().includes(lower)
  );
}

export function searchStations(stations: Station[], query: string): Station[] {
  const q = query.toLowerCase().trim();
  if (!q) return stations;
  return stations.filter(s =>
    s.name.toLowerCase().includes(q) ||
    s.state.toLowerCase().includes(q) ||
    s.tags.some(t => t.toLowerCase().includes(q))
  );
}

// ─── Station categories for the UI tabs ────────────────────
export const STATION_CATEGORIES = [
  { id: 'popular', label: 'Popular', filter: (s: Station[]) => getPopularStations(s) },
  { id: 'lagos', label: 'Lagos', filter: (s: Station[]) => getStationsByState(s, 'Lagos') },
  { id: 'abuja', label: 'Abuja', filter: (s: Station[]) => getStationsByState(s, 'Abuja') },
  { id: 'ibadan', label: 'Ibadan', filter: (s: Station[]) => getStationsByState(s, 'Ibadan') },
  { id: 'enugu', label: 'Enugu', filter: (s: Station[]) => getStationsByState(s, 'Enugu') },
  { id: 'ph', label: 'Port Harcourt', filter: (s: Station[]) => getStationsByState(s, 'Rivers') },
  { id: 'gospel', label: 'Gospel', filter: (s: Station[]) => getStationsByGenre(s, 'gospel') },
  { id: 'afrobeats', label: 'Afrobeats', filter: (s: Station[]) => getStationsByGenre(s, 'afrobeats') },
  { id: 'news', label: 'News', filter: (s: Station[]) => getStationsByGenre(s, 'news') },
  { id: 'talk', label: 'Talk', filter: (s: Station[]) => getStationsByGenre(s, 'talk') },
  { id: 'religious', label: 'Religious', filter: (s: Station[]) => getStationsByGenre(s, 'christian') },
  { id: 'sports', label: 'Sports', filter: (s: Station[]) => getStationsByGenre(s, 'sports') },
  { id: 'all', label: 'All', filter: (s: Station[]) => s },
] as const;
