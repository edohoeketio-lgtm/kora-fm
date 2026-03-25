// ============================================================
// Kora — Main Page
// Server component that fetches stations, client grid + player.
// ============================================================

import { fetchAllStations } from '@/lib/stations';
import { HomeClient } from './HomeClient';

export default async function Home() {
  const stations = await fetchAllStations();

  return <HomeClient initialStations={stations} />;
}
