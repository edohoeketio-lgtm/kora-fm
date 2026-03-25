// ============================================================
// Kora — IndexedDB Storage Layer
// Favorites and Recently Played persistence.
// ============================================================

const DB_NAME = 'kora-db';
const DB_VERSION = 1;
const FAVORITES_STORE = 'favorites';
const RECENT_STORE = 'recent';
const MAX_RECENT = 50;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(FAVORITES_STORE)) {
        db.createObjectStore(FAVORITES_STORE, { keyPath: 'stationId' });
      }
      if (!db.objectStoreNames.contains(RECENT_STORE)) {
        const store = db.createObjectStore(RECENT_STORE, { keyPath: 'stationId' });
        store.createIndex('playedAt', 'playedAt', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// ─── Favorites ─────────────────────────────────────────────
export async function getFavoriteIds(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(FAVORITES_STORE, 'readonly');
      const store = tx.objectStore(FAVORITES_STORE);
      const request = store.getAllKeys();
      request.onsuccess = () => resolve(request.result as string[]);
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

export async function addFavorite(stationId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FAVORITES_STORE, 'readwrite');
    const store = tx.objectStore(FAVORITES_STORE);
    store.put({ stationId, addedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeFavorite(stationId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(FAVORITES_STORE, 'readwrite');
    const store = tx.objectStore(FAVORITES_STORE);
    store.delete(stationId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function isFavorite(stationId: string): Promise<boolean> {
  const ids = await getFavoriteIds();
  return ids.includes(stationId);
}

// ─── Recently Played ──────────────────────────────────────
export async function getRecentIds(): Promise<string[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(RECENT_STORE, 'readonly');
      const store = tx.objectStore(RECENT_STORE);
      const index = store.index('playedAt');
      const request = index.getAllKeys();
      request.onsuccess = () => {
        const keys = request.result as string[];
        resolve(keys.reverse().slice(0, MAX_RECENT));
      };
      request.onerror = () => reject(request.error);
    });
  } catch {
    return [];
  }
}

export async function addRecent(stationId: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(RECENT_STORE, 'readwrite');
    const store = tx.objectStore(RECENT_STORE);
    store.put({ stationId, playedAt: Date.now() });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
