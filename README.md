<div align="center">

# Music Player Skin

**A tiny time machine for your music library.** Browse a collection of **1,970 albums by 1,277 artists** through four lovingly recreated portable players — then press play for a 30-second Deezer preview.

![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Audio previews](https://img.shields.io/badge/Audio-Deezer_previews-A238FF?logo=deezer&logoColor=white)

<br />

![The iPod Classic skin showing its artist browser, click wheel, and carousel controls](docs/images/ipod-classic-library.png)

*Pick a familiar device. Find a record. Let the wheel do the rest.*

</div>

---

## Inside the player

| Browse | Listen | Switch skins |
| --- | --- | --- |
| Explore 1,970 album entries, grouped into artist and album menus. | Play short Deezer previews in one shared player, with progress, pause, previous, and next. | Move between four distinct hardware-inspired interfaces without losing your place. |

### The collection, reimagined

The app opens on the **iPod Classic**, with the full catalog arranged as a familiar nested menu: **Artists → Albums → Songs → Now Playing**. Album details and tracks load when you need them, while the library screen stays focused on browsing.

### Four pocket-sized interfaces

- **iPod Classic** — monochrome menu, tactile click wheel, center select, and volume ring.
- **iPod Nano 6** — compact touchscreen-style playback display.
- **Nokia 3310** — keypad-era hardware with a pixel-inspired music screen.
- **Sony Walkman** — a vivid, dedicated music-player skin.

The carousel changes the hardware around the player; playback and the current selection remain shared.

### Preview playback, thoughtfully handled

- Deezer matches are looked up on the server when an album is opened.
- Track titles are paired with local track metadata; fresh preview URLs are requested as needed.
- Previews are short clips, not full-track streaming. Availability depends on Deezer and region.
- If an audio URL fails, the app attempts a fresh resolver URL and continues through the queue when playback cannot continue.
- No Deezer API key or account is needed.

## Screenshots

The screenshots below show real app states captured from the running project.

<table>
  <tr>
    <td align="center" width="50%"><strong>iPod Classic · artists</strong><br /><img src="docs/images/ipod-classic-library.png" alt="iPod Classic displaying the artist list on its screen" width="360" /></td>
    <td align="center" width="50%"><strong>iPod Classic · albums</strong><br /><img src="docs/images/ipod-classic-albums.png" alt="iPod Classic showing the selected artist's albums and release years" width="360" /></td>
  </tr>
  <tr>
    <td align="center"><strong>iPod Classic · songs</strong><br /><img src="docs/images/ipod-classic-songs.png" alt="iPod Classic showing the selected album's track list" width="360" /></td>
    <td align="center"><strong>iPod Classic · now playing</strong><br /><img src="docs/images/ipod-classic-now-playing.png" alt="iPod Classic showing album artwork, track information, and playback progress" width="360" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Nokia 3310 · now playing</strong><br /><img src="docs/images/nokia-3310-now-playing.png" alt="Nokia 3310-inspired player showing the current song on a pixel-style screen" width="360" /></td>
    <td align="center"><strong>iPod Nano · now playing</strong><br /><img src="docs/images/ipod-nano-now-playing.png" alt="iPod Nano-inspired player with artwork and transport controls" width="360" /></td>
  </tr>
  <tr>
    <td colspan="2" align="center"><strong>Sony Walkman · now playing</strong><br /><img src="docs/images/walkman-now-playing.png" alt="Sony Walkman-inspired pink music player showing track information and equalizer bars" width="360" /></td>
  </tr>
</table>

## Try it locally

### Requirements

- **Node.js 20.9 or newer**
- **pnpm** (the project pins its package-manager version)

```bash
git clone https://github.com/sidhyatikku/music-player-skin.git
cd music-player-skin
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Useful commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the Next.js development server. |
| `pnpm build` | Create a production build. |
| `pnpm start` | Serve the production build. |
| `pnpm build:library` | Rebuild the catalog manifest and optimized cover images from the source album folders. |

No environment variables are required for local development. The preview API uses Deezer's public endpoints.

## How to use it

1. **Choose a device.** Use the carousel arrows beneath the player.
2. **Browse artists.** The Classic starts on the artist list. Use the click wheel to move the selection.
3. **Select an artist, then an album.** Album details and the track list are loaded on demand.
4. **Choose a song.** The display changes to Now Playing and audio starts when a preview is available.
5. **Control playback.** Use the device's transport controls for play/pause and track navigation. On the Classic, press **Menu** to return to the previous list and use the click wheel for volume.

See the [Player guide](docs/PLAYER_GUIDE.md) for the complete navigation map, control notes, and playback states.

## Under the hood

```mermaid
flowchart LR
  Browser[Device skins + shared playback context]
  Summary[Server-rendered album summaries]
  Details[GET /api/albums/:id]
  Match[GET /api/deezer/album]
  Resolver[GET /api/preview]
  Data[(data/library.json)]
  Deezer[(Deezer public API)]
  Audio[(Deezer preview CDN)]

  Summary --> Data
  Browser -->|open album| Details --> Data
  Browser -->|match album tracks| Match --> Deezer
  Browser -->|play / resolve preview| Resolver --> Deezer
  Browser -->|audio| Audio
```

The catalog manifest is read on the server. The browser receives compact summaries for the initial experience and requests a full album record only when it is opened. A single native audio element is shared across all device skins.

For component boundaries, data flow, and preview resolution, see [Architecture](docs/ARCHITECTURE.md). For route parameters and response examples, see the [API reference](docs/API.md).

## Project map

```text
app/
├── api/                    # Album detail and Deezer preview routes
├── layout.tsx              # App metadata and root layout
└── page.tsx                # Device carousel entry point
components/
├── device-carousel.tsx     # Device selection and shared playback provider
├── ipod-classic.tsx        # Classic hardware shell and click-wheel controls
├── ipod-display.tsx        # Artists, albums, songs, and now-playing screens
├── ipod-nano-6.tsx         # Nano skin
├── nokia-3310.tsx          # Nokia skin
├── sony-walkman-nw-a1000.tsx # Walkman skin
└── audio-visualizer.tsx    # Playback visualization
contexts/
└── music-playback-context.tsx # Catalog loading, shared state, and audio element
data/
└── library.json            # Generated album manifest
lib/
├── albums.ts               # Server-side catalog loading and summaries
└── music-library.ts        # Artist / album view model for the device menus
docs/
├── images/                 # README screenshots
├── API.md                  # Route reference
├── ARCHITECTURE.md         # System overview
└── PLAYER_GUIDE.md         # Navigation and playback states
```

## Documentation

| Guide | What it covers |
| --- | --- |
| [Player guide](docs/PLAYER_GUIDE.md) | Device carousel, menu flow, controls, and playback states |
| [Architecture](docs/ARCHITECTURE.md) | Catalog, components, audio lifecycle, and server routes |
| [API reference](docs/API.md) | Album and Deezer route inputs, outputs, caching, and validation |
| [Adding albums](docs/ADDING_ALBUMS.md) | Source catalog format and rebuilding the manifest |
| [Contributing](CONTRIBUTING.md) | Contribution workflow and pull request checklist |
| [Changelog](CHANGELOG.md) | Project updates |

## Acknowledgements

The album catalog and artwork are maintained with their respective source references in the collection. Short music previews are provided by [Deezer](https://developers.deezer.com/api), subject to track and regional availability. The device interfaces are nostalgic tributes to classic portable-player design.

<div align="center">

---

<sub>Made for the joy of browsing music.</sub>

</div>
