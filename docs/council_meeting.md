# 🇳🇬 NaijaWaves — Council Meeting

> *A Spotify-grade streaming experience for Nigerian radio. Free. Open. Beautiful.*

---

## 🪑 The Council

| Seat | Agent | Role |
|------|-------|------|
| **Chair** | `agency-agents-orchestrator` | Studio Lead. Runs the meeting. |
| **CEO** | `plan-ceo-review` | Product vision. "Is this 10x?" |
| **Eng Lead** | `plan-eng-review` | Architecture rigor. Failure modes. |
| **UX Architect** | `agency-ux-architect` | Layout system, gestures, flow. |
| **UI Designer** | `agency-ui-designer` | Visual identity, animations. |
| **Frontend Lead** | `agency-frontend-developer` | Audio engine, state management. |
| **Image Director** | `agency-image-prompt-engineer` | Brand identity, station artwork. |
| **QA Lead** | `agency-evidence-collector` | Stream reliability, edge cases. |
| **Accessibility** | `agency-accessibility-auditor` | Screen readers, color contrast. |

---

## 1. CEO's Vision

**"What problem are we solving?"**

Every Nigerian radio app today looks like it was built in 2012. Ugly interfaces, broken streams, intrusive ads, no reliability. Meanwhile, 200M+ Nigerians listen to radio daily — it's the dominant media. Nobody has given them a **Spotify-quality** experience for their local stations.

**The 10x Play:** This isn't just a radio player. It's the **definitive radio experience for Nigeria** — the app everyone installs because it's beautiful, fast, and just *works.*

**Market Validation:**
- Radio Browser API returns 50+ verified, actively streaming Nigerian stations
- Stations span Lagos, Ibadan, Abuja, Enugu, Akwa Ibom, Edo, Imo, Osun
- Genres: Afrobeats, Gospel, News/Talk, Sports, Hip-Hop, Jazz, Traditional
- All streams are free, public, no licensing required

**Delight Opportunities (30 min each):**
1. **"Now Playing" metadata** — pull track info from Icecast headers so users see what song is playing
2. **Sleep timer** — "Turn off in 30 minutes" for bedtime listeners
3. **Station health badges** — green/yellow/red reliability indicator based on uptime history

---

## 2. Engineering Architecture

**We already have an audio engine.** The XTC Radio project built a production-grade Web Audio API system with:
- Dual-deck playback architecture
- BiquadFilter frequency shaping
- AnalyserNode for real-time visualization
- Gain ramps for crossfading
- IndexedDB persistence layer

We're not starting from zero. We're adapting a proven engine.

**System Architecture:**

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│  RADIO BROWSER   │────▶│   NEXT.JS APP    │────▶│   USER DEVICE    │
│   API (Free)     │     │   (PWA + Audio)  │     │  (Web / Mobile)  │
└──────────────────┘     └──────────────────┘     └──────────────────┘
  No auth needed           Web Audio API            Install as app
  50+ NG stations          Stream buffering          Works offline
  Live health checks       Auto-reconnect            (favorites/UI)
```

**Audio Playback Pipeline:**

```
[Icecast/Shoutcast Stream URL]
         │
         ▼
[HTMLAudioElement] ──▶ [MediaElementSource]
         │
         ▼
[GainNode] ──▶ [BiquadFilter] ──▶ [AnalyserNode] ──▶ [AudioContext.destination]
    │                                    │
    │                                    ▼
  Volume                          Visualizer Data
  Control                         (frequency bars)
```

**Reliability Engineering (The "Spotify Feel"):**

| Challenge | Solution |
|-----------|----------|
| Stream drops mid-listen | Auto-reconnect in <200ms, 3 silent retries before showing UI |
| Slow initial connection | 5-second buffer before playback starts |
| Station switching lag | Pre-buffer next station when user browses |
| CORS blocking on some streams | Proxy fallback via `/api/stream/[stationId]` |
| Station permanently offline | Health check on app load, hide dead stations |
| Mixed HTTP/HTTPS | Service worker proxy for HTTP streams on HTTPS page |

**Data Layer:**

```javascript
// Station data from Radio Browser API — cached in IndexedDB
export async function getAllStations()              → Station[]
export async function getStationsByState(state)     → Station[]
export async function getStationsByGenre(genre)     → Station[]
export async function getPopularStations(limit)     → Station[]
export async function getFavorites()                → Station[]
export async function addFavorite(stationId)        → void
export async function getRecentlyPlayed()           → Station[]
```

---

## 3. UX Architecture

**Core Principle:** The player never stops. Navigation happens *around* the audio. You can browse stations, switch categories, check favorites — the music never interrupts.

**App Structure:**

```
┌─────────────────────────────────────────────┐
│              STATUS BAR (PWA)               │
├─────────────────────────────────────────────┤
│  🔍 Search                    [☰ Settings] │
├─────────────────────────────────────────────┤
│                                             │
│         STATION DISCOVERY                   │
│                                             │
│  [Popular] [Lagos] [Abuja] [Ibadan] [All]  │ ← Horizontal scroll tabs
│                                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐      │
│  │ Bond FM  │ │ Metro FM│ │ Yes FM  │      │ ← Card grid
│  │  92.9    │ │  Lagos  │ │  101.7  │      │
│  │  Lagos   │ │         │ │ Ibadan  │      │
│  │  🟢 Live │ │  🟢 Live│ │  🟢 Live│      │
│  └─────────┘ └─────────┘ └─────────┘      │
│                                             │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐      │
│  │Splash FM│ │ Brila FM│ │ Cool FM │      │
│  │  105.5  │ │ Sports  │ │  96.9   │      │
│  │ Ibadan  │ │         │ │  Lagos  │      │
│  │  🟢 Live│ │  🟢 Live│ │  🟡 Slow│      │
│  └─────────┘ └─────────┘ └─────────┘      │
│                                             │
├─────────────────────────────────────────────┤
│  ▶  Bond 92.9 FM   ━━━━━━━━━━⚪──── 🔊   │ ← Persistent player bar
│     Lagos • Live  ░░▓▓▓▓▓▓█▓▓░░  ❤️  💤   │ ← Visualizer + fav + sleep
└─────────────────────────────────────────────┘
│  🏠 Home  │  🔍 Browse  │  ❤️ Favorites   │ ← Bottom nav
└─────────────────────────────────────────────┘
```

**Expanded Player (swipe up on player bar):**

```
┌─────────────────────────────────────────────┐
│              ◀ Now Playing                  │
│                                             │
│         ┌───────────────────────┐           │
│         │                       │           │
│         │    [Station Artwork]  │           │
│         │                       │           │
│         │     Bond 92.9 FM      │           │
│         │       Lagos           │           │
│         └───────────────────────┘           │
│                                             │
│    ░░░▓▓▓▓▓▓▓▓▓▓█████▓▓▓▓▓░░░░░           │ ← Full-width visualizer
│                                             │
│         🔊 ━━━━━━━━━━⚪────                │ ← Volume slider
│                                             │
│      ❤️ Favorite    💤 Sleep Timer          │
│      📡 Station Info  📤 Share              │
│                                             │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─        │
│  Similar Stations:                          │
│  Metro FM Lagos • Splash FM • Cool FM       │
└─────────────────────────────────────────────┘
```

**Design Tokens:**

| Token | Value |
|-------|-------|
| `--bg-dark` | `#0A0A0F` (near-black, Spotify-esque) |
| `--bg-card` | `#16161F` |
| `--bg-player` | `#1A1A2E` |
| `--accent-green` | `#1DB954` (live indicator) |
| `--accent-amber` | `#FFB800` (slow/buffering) |
| `--accent-red` | `#FF4444` (offline) |
| `--text-primary` | `#FFFFFF` |
| `--text-secondary` | `#A0A0B0` |
| Font: Headings | Inter, 700 |
| Font: Body | Inter, 400 |
| Corner radius | 12px (cards), 24px (player) |

---

## 4. Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| Framework | Next.js (App Router) | SSR, PWA support, API routes for stream proxying |
| Styling | Tailwind CSS | Rapid UI development, dark mode built-in |
| Audio | Web Audio API | Visualizer, gain control, frequency analysis |
| Data | Radio Browser API | Free, no auth, 50+ Nigerian stations |
| Storage | IndexedDB | Favorites, recently played, station cache |
| PWA | next-pwa | Install to home screen, offline UI shell |
| Animations | Framer Motion | Smooth transitions, gesture handling |
| Deployment | Vercel | Free tier, edge functions for stream proxy |

---

## 5. Execution Order

```
STEP 1 ──▶ Scaffold Next.js + Tailwind + PWA project
STEP 2 ──▶ Build the data layer (Radio Browser API integration + caching)
STEP 3 ──▶ Build the audio engine (Web Audio API pipeline + reconnection)
STEP 4 ──▶ Build the station discovery UI (cards, categories, search)
STEP 5 ──▶ Build the persistent player bar + expanded player view
STEP 6 ──▶ Build the visualizer (frequency bars from AnalyserNode)
STEP 7 ──▶ Build favorites + recently played (IndexedDB)
STEP 8 ──▶ Generate brand assets (logo, station placeholder art)
STEP 9 ──▶ QA pass (test every station, responsive, edge cases)
STEP 10 ──▶ Deploy to Vercel (live URL)
```

---

## 6. NOT in Scope (Phase 1)

| Deferred | Reason |
|----------|--------|
| User accounts / auth | Not needed — favorites stored locally |
| Social features | Phase 2 |
| Podcast integration | Phase 2 |
| Station submission form | Phase 2 |
| Analytics dashboard | Post-launch |
| React Native mobile app | Phase 2 — PWA first |
| Ad monetization | Post-launch |

---

## 7. Product Name

**NaijaWaves** 🇳🇬🌊

> *Every station. One beautiful app.*

---

> **Council Verdict:** The data is live. The audio engine exists. The gap in the market is massive. This project is greenlit for SCOPE EXPANSION. When the founder says "Build it," we execute Steps 1-10.
