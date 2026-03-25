// ============================================================
// Kora — Audio Engine Hook
// Web Audio API-powered radio playback with auto-reconnect.
//
// ARCHITECTURE: Single Audio Element Pattern
// ────────────────────────────────────────────
//   init()          → new Audio() + createMediaElementSource()  (ONCE)
//   playStation(A)  → audio.src = A.url → audio.play()
//   playStation(B)  → audio.pause() → audio.src = B.url → audio.play()
//   pause()         → audio.pause() ← always works (single element)
//
// This avoids orphaned Audio elements that cause:
//   - Channel not switching (old + new play simultaneously)
//   - Pause not stopping playback (only pauses latest element)
// ============================================================

'use client';

import { useReducer, useRef, useCallback, useEffect } from 'react';
import { Station, PlayerState, PlayerAction } from '@/lib/types';
import { addRecent } from '@/lib/storage';

const MAX_RETRIES = 3;
const RETRY_DELAY = 1500; // ms
const RECONNECT_DELAY = 300; // ms — invisible to user

// ─── State Reducer ─────────────────────────────────────────
const initialState: PlayerState = {
  currentStation: null,
  isPlaying: false,
  isBuffering: false,
  isConnecting: false,
  volume: 0.8,
  isMuted: false,
  error: null,
  retryCount: 0,
};

function playerReducer(state: PlayerState, action: PlayerAction): PlayerState {
  switch (action.type) {
    case 'SET_STATION':
      return { ...state, currentStation: action.station, error: null, retryCount: 0, isConnecting: true, isBuffering: false };
    case 'PLAY':
      return { ...state, isPlaying: true, isConnecting: false, isBuffering: false, error: null };
    case 'PAUSE':
      return { ...state, isPlaying: false, isBuffering: false };
    case 'BUFFERING':
      return { ...state, isBuffering: action.isBuffering };
    case 'CONNECTING':
      return { ...state, isConnecting: action.isConnecting };
    case 'SET_VOLUME':
      return { ...state, volume: action.volume, isMuted: action.volume === 0 };
    case 'TOGGLE_MUTE':
      return { ...state, isMuted: !state.isMuted };
    case 'ERROR':
      return { ...state, error: action.error, isPlaying: false, isConnecting: false, isBuffering: false };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    case 'RETRY':
      return { ...state, retryCount: state.retryCount + 1, error: null };
    case 'RESET_RETRY':
      return { ...state, retryCount: 0 };
    default:
      return state;
  }
}

// ─── The Hook ──────────────────────────────────────────────
export function useAudioEngine() {
  const [state, dispatch] = useReducer(playerReducer, initialState);

  // Refs for audio — never cause re-renders
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceConnectedRef = useRef(false);
  const retryTimerRef = useRef<NodeJS.Timeout | null>(null);
  const stateRef = useRef(state); // For non-reactive access in closures
  const switchIdRef = useRef(0); // Monotonic counter to prevent stale callbacks

  // Keep stateRef in sync
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // ─── Initialize Audio Infrastructure (ONCE) ──────────────
  const ensureAudioReady = useCallback(() => {
    // 1. Create AudioContext if needed
    if (!audioContextRef.current) {
      const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const gain = ctx.createGain();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.8;
      gain.connect(analyser);
      analyser.connect(ctx.destination);
      audioContextRef.current = ctx;
      gainNodeRef.current = gain;
      analyserRef.current = analyser;
    }

    // 2. Create single Audio element if needed
    if (!audioRef.current) {
      const audio = new Audio();
      audio.crossOrigin = 'anonymous';
      audio.preload = 'none';
      audio.volume = 1; // Volume controlled via GainNode
      audioRef.current = audio;
    }

    // 3. Connect source ONCE
    if (!sourceConnectedRef.current && audioRef.current && audioContextRef.current && gainNodeRef.current) {
      try {
        const source = audioContextRef.current.createMediaElementSource(audioRef.current);
        source.connect(gainNodeRef.current);
        sourceConnectedRef.current = true;
      } catch {
        // Already connected — this is fine
        sourceConnectedRef.current = true;
      }
    }

    // 4. Apply current gain
    if (gainNodeRef.current && audioContextRef.current) {
      const vol = stateRef.current.isMuted ? 0 : stateRef.current.volume;
      gainNodeRef.current.gain.setValueAtTime(vol, audioContextRef.current.currentTime);
    }
  }, []);

  // ─── Play a station ──────────────────────────────────────
  const playStation = useCallback(async (station: Station) => {
    ensureAudioReady();

    // Resume AudioContext if suspended (browser autoplay policy)
    if (audioContextRef.current?.state === 'suspended') {
      await audioContextRef.current.resume();
    }

    const audio = audioRef.current;
    if (!audio) return;

    // Cancel any pending retries from previous station
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }

    // Increment switch ID — any in-flight callbacks from old station will be stale
    const thisSwitch = ++switchIdRef.current;

    // Update state
    dispatch({ type: 'SET_STATION', station });

    // Stop current playback cleanly
    audio.pause();

    // Clear old event handlers to prevent stale callbacks
    audio.oncanplay = null;
    audio.onplaying = null;
    audio.onwaiting = null;
    audio.onerror = null;
    audio.onended = null;

    // ─── Event handlers (scoped to this switch) ─────────────
    audio.oncanplay = () => {
      if (switchIdRef.current !== thisSwitch) return;
      dispatch({ type: 'BUFFERING', isBuffering: false });
    };

    audio.onplaying = () => {
      if (switchIdRef.current !== thisSwitch) return;
      dispatch({ type: 'PLAY' });
      dispatch({ type: 'RESET_RETRY' });
      addRecent(station.id).catch(() => {}); // Fire-and-forget
    };

    audio.onwaiting = () => {
      if (switchIdRef.current !== thisSwitch) return;
      dispatch({ type: 'BUFFERING', isBuffering: true });
    };

    audio.onerror = () => {
      if (switchIdRef.current !== thisSwitch) return;
      const current = stateRef.current;
      if (current.retryCount < MAX_RETRIES) {
        dispatch({ type: 'RETRY' });
        retryTimerRef.current = setTimeout(() => {
          if (switchIdRef.current !== thisSwitch) return;
          audio.load();
          audio.play().catch(() => {});
        }, current.retryCount === 0 ? RECONNECT_DELAY : RETRY_DELAY);
      } else {
        dispatch({ type: 'ERROR', error: 'Station unavailable. Try another.' });
      }
    };

    audio.onended = () => {
      if (switchIdRef.current !== thisSwitch) return;
      // Live streams shouldn't end — this means disconnection
      const current = stateRef.current;
      if (current.isPlaying && current.retryCount < MAX_RETRIES) {
        dispatch({ type: 'RETRY' });
        retryTimerRef.current = setTimeout(() => {
          if (switchIdRef.current !== thisSwitch) return;
          audio.load();
          audio.play().catch(() => {});
        }, RECONNECT_DELAY);
      }
    };

    // Set new source and play
    audio.src = station.urlResolved || station.url;
    audio.load();

    try {
      await audio.play();
    } catch {
      // Autoplay blocked — user gesture required
      dispatch({ type: 'CONNECTING', isConnecting: false });
    }
  }, [ensureAudioReady]);

  // ─── Pause ───────────────────────────────────────────────
  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    // Cancel any pending retries
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    dispatch({ type: 'PAUSE' });
  }, []);

  // ─── Resume ──────────────────────────────────────────────
  const resume = useCallback(async () => {
    if (audioContextRef.current?.state === 'suspended') {
      await audioContextRef.current.resume();
    }
    if (audioRef.current) {
      try {
        await audioRef.current.play();
      } catch {
        dispatch({ type: 'ERROR', error: 'Tap to play' });
      }
    }
  }, []);

  // ─── Toggle play/pause ──────────────────────────────────
  const togglePlay = useCallback(async () => {
    if (stateRef.current.isPlaying) {
      pause();
    } else {
      await resume();
    }
  }, [pause, resume]);

  // ─── Volume ──────────────────────────────────────────────
  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    if (gainNodeRef.current && audioContextRef.current) {
      gainNodeRef.current.gain.setValueAtTime(clamped, audioContextRef.current.currentTime);
    }
    dispatch({ type: 'SET_VOLUME', volume: clamped });
  }, []);

  const toggleMute = useCallback(() => {
    if (gainNodeRef.current && audioContextRef.current) {
      const newMuted = !stateRef.current.isMuted;
      gainNodeRef.current.gain.setValueAtTime(
        newMuted ? 0 : stateRef.current.volume,
        audioContextRef.current.currentTime
      );
    }
    dispatch({ type: 'TOGGLE_MUTE' });
  }, []);

  // ─── Cleanup ─────────────────────────────────────────────
  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.removeAttribute('src');
        audioRef.current.load();
      }
      if (audioContextRef.current?.state !== 'closed') {
        audioContextRef.current?.close().catch(() => {});
      }
    };
  }, []);

  return {
    state,
    playStation,
    pause,
    resume,
    togglePlay,
    setVolume,
    toggleMute,
    analyserRef,
  };
}
