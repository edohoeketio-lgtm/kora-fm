// ============================================================
// Kora — Radio Context Provider
// Wraps the entire app so the player persists across navigation.
// ============================================================

'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAudioEngine } from '@/hooks/useAudioEngine';
import { Station } from '@/lib/types';
import { getFavoriteIds, addFavorite, removeFavorite, getRecentIds } from '@/lib/storage';

interface RadioContextValue {
  // Audio engine
  state: ReturnType<typeof useAudioEngine>['state'];
  playStation: (station: Station) => Promise<void>;
  pause: () => void;
  resume: () => Promise<void>;
  togglePlay: () => Promise<void>;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  analyserRef: ReturnType<typeof useAudioEngine>['analyserRef'];
  
  // Favorites
  favorites: Set<string>;
  toggleFavorite: (stationId: string) => Promise<void>;
  
  // Recently played
  recentIds: string[];
  
  // Stations
  stations: Station[];
  setStations: (stations: Station[]) => void;
  
  // UI state
  isPlayerExpanded: boolean;
  setPlayerExpanded: (expanded: boolean) => void;
}

const RadioContext = createContext<RadioContextValue | null>(null);

export function RadioProvider({ children }: { children: ReactNode }) {
  const engine = useAudioEngine();
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [isPlayerExpanded, setPlayerExpanded] = useState(false);

  // Load favorites and recents on mount
  useEffect(() => {
    getFavoriteIds().then(ids => setFavorites(new Set(ids)));
    getRecentIds().then(ids => setRecentIds(ids));
  }, []);

  // Refresh recents when station changes
  useEffect(() => {
    if (engine.state.currentStation) {
      getRecentIds().then(ids => setRecentIds(ids));
    }
  }, [engine.state.currentStation]);

  const toggleFavorite = async (stationId: string) => {
    const newFavs = new Set(favorites);
    if (newFavs.has(stationId)) {
      newFavs.delete(stationId);
      await removeFavorite(stationId);
    } else {
      newFavs.add(stationId);
      await addFavorite(stationId);
    }
    setFavorites(newFavs);
  };

  return (
    <RadioContext.Provider value={{
      ...engine,
      favorites,
      toggleFavorite,
      recentIds,
      stations,
      setStations,
      isPlayerExpanded,
      setPlayerExpanded,
    }}>
      {children}
    </RadioContext.Provider>
  );
}

export function useRadio() {
  const ctx = useContext(RadioContext);
  if (!ctx) throw new Error('useRadio must be used within RadioProvider');
  return ctx;
}
