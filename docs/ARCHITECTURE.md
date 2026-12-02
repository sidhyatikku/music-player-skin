# Architecture

Music Player Skin is a Next.js App Router application built around one catalog, a shared playback state, and four independently styled device shells.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 App Router |
| UI | React 19, TypeScript, Tailwind CSS 4, custom CSS and gradients |
| Device navigation | React state in `DeviceCarousel` and `MusicPlaybackProvider` |
| Catalog | Committed `data/library.json`, loaded by server code |
| Audio | One native `<audio>` element, wrapped by the playback context |
| Preview source | Deezer public API and its preview CDN (no API key) |
| Analytics | `@vercel/analytics` |

## System map

```mermaid
flowchart TB
  Page[app/page.tsx]
  Carousel[DeviceCarousel]
  Provider[MusicPlaybackProvider]
  Skins[iPod Classic · iPod Nano · Nokia · Walkman]
  Catalog[lib/albums.ts]
  Manifest[(data/library.json)]
  AlbumRoute[/api/albums/:id]
  MatchRoute[/api/deezer/album]
  PreviewRoute[/api/preview]
  Deezer[(Deezer API)]
  CDN[(Deezer preview CDN)]

  Page -->|album summaries| Carousel
  Carousel --> Provider
  Provider --> Skins
  Catalog --> Manifest
  Page --> Catalog
  Provider -->|request album details| AlbumRoute --> Catalog
  Provider -->|find matching tracks| MatchRoute --> Deezer
  Provider -->|resolve / retry preview| PreviewRoute --> Deezer
  Provider -->|audio playback| CDN
```

## Catalog and loading strategy

`lib/albums.ts` reads `data/library.json` on the server and caches the parsed catalog for the process lifetime. `getAlbumSummaries()` returns only the fields needed to build artist and album menu entries. The initial view model groups these summaries by artist; album tracklists are not expanded into the client until an album is selected.

The full album endpoint, `GET /api/albums/[id]`, returns a single catalog record. The playback context then asks `GET /api/deezer/album` for Deezer track matches. Requests are deduplicated while in flight and loaded album details are cached for the current page session.

The `data/library.json` manifest is generated from the source album metadata and cover-art trees. Run `pnpm build:library` after changing that source. The current committed manifest contains 1,970 album entries across 1,277 artist names.

## Component responsibilities

```text
app/page.tsx
└── DeviceCarousel
    └── MusicPlaybackProvider
        ├── IPodClassic
        │   ├── IPodDisplay        # Artists → Albums → Songs → Now Playing
        │   └── ClickWheel          # browse, select, back, transport, volume
        ├── IPodNano6
        ├── Nokia3310
        ├── SonyWalkmanNWA1000
        └── <audio>                # shared by every device skin
```

- `DeviceCarousel` owns the active device and the animated carousel transition.
- `MusicPlaybackProvider` owns the catalog view model, current navigation, selected track, play state, volume, and the audio element.
- Device components present the shared state using different hardware metaphors and controls.
- `IPodDisplay` renders the Classic's artist, album, song, and Now Playing screens.
- `lib/music-library.ts` adapts album summaries into artist and album menu entries.
- `lib/albums.ts` provides server-side catalog summaries and album lookup.

## Playback lifecycle

```mermaid
stateDiagram-v2
  [*] --> Artists
  Artists --> Albums: select artist
  Albums --> Songs: select album / load record
  Songs --> NowPlaying: select song
  NowPlaying --> Paused: pause
  Paused --> NowPlaying: play
  NowPlaying --> NowPlaying: next / previous
  NowPlaying --> NextTrack: preview ends or fails
  NextTrack --> NowPlaying: next playable track
  NextTrack --> Paused: queue has no playable track
  NowPlaying --> Songs: back to track list
  Songs --> Albums: back to albums
  Albums --> Artists: back to artists
```

Track lookup and playback are separate steps:

1. When an album is selected, the context fetches its local metadata and requests Deezer matches.
2. Tracks are paired by normalized title, with position as a fallback when the lists have matching lengths.
3. The audio element plays the matched preview URL when available. If there is no match, it can use `/api/preview` to resolve a fresh URL from the track and album metadata.
4. If playback errors on a matched URL, the context tries its resolver fallback once. Ended or unavailable audio advances through the current album and then the catalog queue when a playable track is found.

The previews are short licensed clips (typically 30 seconds), not full-track playback. Deezer can return no preview for a track or region.

## API routes

| Route | Responsibility |
| --- | --- |
| `GET /api/albums/[id]` | Return the full local album record. |
| `GET /api/deezer/album` | Match an album and return fresh Deezer track metadata and preview URLs. |
| `GET /api/preview` | Resolve one track's preview URL and redirect to the Deezer CDN. |
| `GET /api/search` | Search catalog track titles and return matching album IDs. |

All endpoints are read-only and require no credentials. Input is bounded and cleaned; numeric Deezer IDs are validated, and preview URLs are accepted only from HTTPS `*.dzcdn.net` hosts. Album search results can be cached because album IDs are stable; signed preview tracklists are fetched without caching.

See the [API reference](API.md) for parameters, response examples, and cache behavior.

## Source layout

```text
app/                         App Router page, metadata, and route handlers
components/                  Device skins, carousel, and player controls
contexts/                    Shared music playback state
hooks/                       Device and click-wheel interaction helpers
lib/                         Catalog, models, analytics, and shared utilities
data/library.json            Generated album manifest
public/covers/               Optimized album artwork
public/                       Static player assets and icons
docs/                         Project and contributor documentation
```

## Local setup

```bash
pnpm install
pnpm dev
```

To regenerate the committed catalog from its source metadata and artwork, see [Adding albums](ADDING_ALBUMS.md). No API keys or environment variables are needed for the local app or Deezer preview routes.
