// ============================================================
// Kora — Type Definitions
// ============================================================

export interface Station {
  id: string;
  name: string;
  url: string;
  urlResolved: string;
  homepage: string;
  favicon: string;
  tags: string[];
  country: string;
  countryCode: string;
  state: string;
  language: string;
  codec: string;
  bitrate: number;
  votes: number;
  clickCount: number;
  clickTrend: number;
  lastCheckOk: boolean;
  geoLat: number | null;
  geoLong: number | null;
}

export interface PlayerState {
  currentStation: Station | null;
  isPlaying: boolean;
  isBuffering: boolean;
  isConnecting: boolean;
  volume: number;
  isMuted: boolean;
  error: string | null;
  retryCount: number;
}

export type PlayerAction =
  | { type: 'SET_STATION'; station: Station }
  | { type: 'PLAY' }
  | { type: 'PAUSE' }
  | { type: 'BUFFERING'; isBuffering: boolean }
  | { type: 'CONNECTING'; isConnecting: boolean }
  | { type: 'SET_VOLUME'; volume: number }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'ERROR'; error: string }
  | { type: 'CLEAR_ERROR' }
  | { type: 'RETRY' }
  | { type: 'RESET_RETRY' };

export interface FavoriteRecord {
  stationId: string;
  addedAt: number;
}

export interface RecentRecord {
  stationId: string;
  playedAt: number;
}

export type StationCategory = 
  | 'popular'
  | 'lagos'
  | 'abuja'
  | 'ibadan'
  | 'enugu'
  | 'akwa-ibom'
  | 'gospel'
  | 'afrobeats'
  | 'news'
  | 'sports'
  | 'all';
