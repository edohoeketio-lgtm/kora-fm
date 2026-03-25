// ============================================================
// Kora — Home Client Component
// Premium editorial layout with station grid + detail view.
// ============================================================

'use client';

import { useEffect, useState, useCallback } from 'react';
import { Station } from '@/lib/types';
import { StationGrid } from '@/components/stations/StationGrid';
import { StationDetail } from '@/components/stations/StationDetail';
import { useRadio } from '@/components/RadioProvider';

interface HomeClientProps {
  initialStations: Station[];
}

export function HomeClient({ initialStations }: HomeClientProps) {
  const { setStations } = useRadio();
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);

  useEffect(() => {
    setStations(initialStations);
  }, [initialStations, setStations]);

  const handleSelectStation = useCallback((station: Station) => {
    setSelectedStation(station);
    // Scroll to top smoothly
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBack = useCallback(() => {
    setSelectedStation(null);
  }, []);

  return (
    <main className="min-h-screen max-w-screen-xl mx-auto px-5 sm:px-8 pt-8 pb-28">
      {/* Header */}
      <header className="flex items-center justify-between mb-10">
        <div
          className="flex items-center gap-3 cursor-pointer"
          onClick={selectedStation ? handleBack : undefined}
          role={selectedStation ? 'button' : undefined}
          tabIndex={selectedStation ? 0 : undefined}
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--kora-accent)] flex items-center justify-center">
            <svg className="w-4 h-4 text-black" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55C7.79 13 6 14.79 6 17s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" />
            </svg>
          </div>
          <span className="text-base font-bold text-[var(--kora-text)] tracking-tight">Kora</span>
        </div>
      </header>

      {selectedStation ? (
        /* Detail View */
        <StationDetail
          station={selectedStation}
          allStations={initialStations}
          onBack={handleBack}
          onSwitchStation={handleSelectStation}
        />
      ) : (
        /* Browse View */
        <>
          <section className="mb-8">
            <h1 className="kora-heading-lg text-[var(--kora-text)]">
              {getGreeting()}
            </h1>
          </section>
          <StationGrid stations={initialStations} onSelectStation={handleSelectStation} />
        </>
      )}
    </main>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}
