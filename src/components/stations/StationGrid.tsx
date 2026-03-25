// ============================================================
// Kora — Station Grid
// Category pills, search, list/grid toggle, proper filters.
// ============================================================

'use client';

import { useState, useMemo } from 'react';
import { Station } from '@/lib/types';
import { STATION_CATEGORIES, searchStations } from '@/lib/stations';
import { StationCard } from './StationCard';
import { StationListItem } from './StationListItem';
import { useRadio } from '@/components/RadioProvider';

type ViewMode = 'grid' | 'list';
type SortOption = 'popular' | 'name' | 'bitrate';

interface StationGridProps {
  stations: Station[];
  onSelectStation?: (station: Station) => void;
}

export function StationGrid({ stations, onSelectStation }: StationGridProps) {
  const [activeCategory, setActiveCategory] = useState('popular');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [selectedState, setSelectedState] = useState<string>('');
  const [selectedGenre, setSelectedGenre] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const { favorites } = useRadio();

  // Extract unique states and genres for filter dropdowns
  const uniqueStates = useMemo(() => {
    const states = new Set<string>();
    stations.forEach(s => {
      if (s.state && s.state.trim()) states.add(s.state.trim());
    });
    return Array.from(states).sort();
  }, [stations]);

  const uniqueGenres = useMemo(() => {
    const genres = new Set<string>();
    stations.forEach(s => {
      s.tags.forEach(tag => {
        if (tag.trim()) genres.add(tag.trim().toLowerCase());
      });
    });
    return Array.from(genres).sort();
  }, [stations]);

  // Apply all filters
  const filteredStations = useMemo(() => {
    let result = stations;
    
    // Category filter
    if (activeCategory === 'favorites') {
      result = stations.filter(s => favorites.has(s.id));
    } else if (activeCategory !== 'all') {
      const category = STATION_CATEGORIES.find(c => c.id === activeCategory);
      if (category) {
        result = category.filter(stations);
      }
    }

    // State filter
    if (selectedState) {
      result = result.filter(s => s.state === selectedState);
    }

    // Genre filter
    if (selectedGenre) {
      result = result.filter(s =>
        s.tags.some(t => t.toLowerCase() === selectedGenre)
      );
    }

    // Search
    if (searchQuery) {
      result = searchStations(result, searchQuery);
    }

    // Sort
    switch (sortBy) {
      case 'name':
        result = [...result].sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'bitrate':
        result = [...result].sort((a, b) => b.bitrate - a.bitrate);
        break;
      case 'popular':
      default:
        result = [...result].sort((a, b) => b.votes - a.votes);
        break;
    }

    return result;
  }, [stations, activeCategory, searchQuery, favorites, selectedState, selectedGenre, sortBy]);

  const activeFilterCount = [selectedState, selectedGenre].filter(Boolean).length;

  return (
    <div className="flex flex-col gap-5">
      {/* Top bar: Search + View toggle */}
      <div className="flex items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--kora-text-muted)]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <circle cx={11} cy={11} r={8} />
            <path d="m21 21-4.35-4.35" strokeLinecap="round" />
          </svg>
          <input
            type="text"
            placeholder="What do you want to listen to?"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="
              w-full pl-10 pr-4 py-2.5 rounded-full
              bg-[var(--kora-bg-hover)] border-none
              text-sm text-[var(--kora-text)] placeholder:text-[var(--kora-text-muted)]
              focus:outline-none focus:ring-2 focus:ring-[var(--kora-accent)]/30
              transition-all duration-200
            "
          />
        </div>

        {/* Filter toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`
            flex items-center gap-1.5 px-3 py-2 rounded-full text-sm transition-colors duration-150
            ${showFilters || activeFilterCount > 0
              ? 'bg-[var(--kora-accent-muted)] text-[var(--kora-accent)]'
              : 'bg-[var(--kora-bg-hover)] text-[var(--kora-text-secondary)] hover:text-[var(--kora-text)]'
            }
          `}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path d="M3 4h18M7 8h10M10 12h4" strokeLinecap="round" />
          </svg>
          Filters
          {activeFilterCount > 0 && (
            <span className="w-5 h-5 rounded-full bg-[var(--kora-accent)] text-black text-xs flex items-center justify-center font-medium">
              {activeFilterCount}
            </span>
          )}
        </button>

        {/* View toggle */}
        <div className="flex bg-[var(--kora-bg-hover)] rounded-lg p-0.5">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-2 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-[var(--kora-bg-active)] text-[var(--kora-text)]' : 'text-[var(--kora-text-muted)]'}`}
            aria-label="Grid view"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
              <path d="M1 2.5A1.5 1.5 0 012.5 1h3A1.5 1.5 0 017 2.5v3A1.5 1.5 0 015.5 7h-3A1.5 1.5 0 011 5.5v-3zm8 0A1.5 1.5 0 0110.5 1h3A1.5 1.5 0 0115 2.5v3A1.5 1.5 0 0113.5 7h-3A1.5 1.5 0 019 5.5v-3zm-8 8A1.5 1.5 0 012.5 9h3A1.5 1.5 0 017 10.5v3A1.5 1.5 0 015.5 15h-3A1.5 1.5 0 011 13.5v-3zm8 0A1.5 1.5 0 0110.5 9h3a1.5 1.5 0 011.5 1.5v3a1.5 1.5 0 01-1.5 1.5h-3A1.5 1.5 0 019 13.5v-3z" />
            </svg>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2 rounded-md transition-colors ${viewMode === 'list' ? 'bg-[var(--kora-bg-active)] text-[var(--kora-text)]' : 'text-[var(--kora-text-muted)]'}`}
            aria-label="List view"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 16 16">
              <path fillRule="evenodd" d="M2.5 12a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5zm0-4a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5zm0-4a.5.5 0 01.5-.5h10a.5.5 0 010 1H3a.5.5 0 01-.5-.5z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Filter panel (collapsible) */}
      {showFilters && (
        <div className="flex flex-wrap items-center gap-3 p-4 rounded-lg bg-[var(--kora-bg-elevated)] border border-[var(--kora-border)] animate-fadeIn">
          {/* Location filter */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-[var(--kora-text-muted)]">Location</label>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-[var(--kora-bg-hover)] text-sm text-[var(--kora-text)] border border-[var(--kora-border)] focus:outline-none focus:border-[var(--kora-accent)]"
            >
              <option value="">All locations</option>
              {uniqueStates.map(s => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Genre filter */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-[var(--kora-text-muted)]">Genre</label>
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="px-3 py-1.5 rounded-md bg-[var(--kora-bg-hover)] text-sm text-[var(--kora-text)] border border-[var(--kora-border)] focus:outline-none focus:border-[var(--kora-accent)]"
            >
              <option value="">All genres</option>
              {uniqueGenres.map(g => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="flex flex-col gap-1">
            <label className="text-xs text-[var(--kora-text-muted)]">Sort by</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3 py-1.5 rounded-md bg-[var(--kora-bg-hover)] text-sm text-[var(--kora-text)] border border-[var(--kora-border)] focus:outline-none focus:border-[var(--kora-accent)]"
            >
              <option value="popular">Most popular</option>
              <option value="name">Name (A-Z)</option>
              <option value="bitrate">Audio quality</option>
            </select>
          </div>

          {/* Clear all */}
          {activeFilterCount > 0 && (
            <button
              onClick={() => { setSelectedState(''); setSelectedGenre(''); }}
              className="self-end px-3 py-1.5 text-xs text-[var(--kora-accent)] hover:text-[var(--kora-accent-hover)] transition-colors"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {/* Category pills */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {[...STATION_CATEGORIES, { id: 'favorites', label: 'Favorites' }].map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`
              shrink-0 px-4 py-1.5 rounded-full text-sm font-medium
              transition-all duration-150
              ${activeCategory === cat.id
                ? 'bg-[var(--kora-text)] text-[var(--kora-bg)]'
                : 'bg-[var(--kora-bg-hover)] text-[var(--kora-text)] hover:bg-[var(--kora-bg-active)]'
              }
            `}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Results count */}
      <p className="text-xs text-[var(--kora-text-muted)]">
        {filteredStations.length} station{filteredStations.length !== 1 ? 's' : ''}
      </p>

      {/* Content — Grid or List */}
      {filteredStations.length > 0 ? (
        viewMode === 'grid' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-1">
            {filteredStations.map((station, i) => (
              <div key={station.id} className="animate-fadeIn" style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}>
                <StationCard station={station} onSelect={onSelectStation} />
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            {/* List header */}
            <div className="flex items-center gap-3 px-3 py-2 text-xs text-[var(--kora-text-muted)] border-b border-[var(--kora-border)]">
              <span className="w-12" />
              <span className="flex-1">Station</span>
              <span className="hidden sm:inline w-[100px]">Genre</span>
              <span className="w-10 text-right">Type</span>
            </div>
            {filteredStations.map((station, i) => (
              <div key={station.id} className="animate-fadeIn" style={{ animationDelay: `${Math.min(i * 20, 200)}ms` }}>
                <StationListItem station={station} onSelect={onSelectStation} />
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-[var(--kora-text-muted)] text-sm">
            {activeCategory === 'favorites'
              ? 'Stations you like will appear here'
              : 'No stations match your filters'}
          </p>
          {(selectedState || selectedGenre) && (
            <button
              onClick={() => { setSelectedState(''); setSelectedGenre(''); }}
              className="mt-3 text-xs text-[var(--kora-accent)] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
