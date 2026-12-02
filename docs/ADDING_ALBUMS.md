# Adding albums

The committed catalog is generated from artist-specific metadata and artwork folders. Metadata is the source of track names and playback order; artwork-only entries can be browsed, but do not contain tracks to play.

## Source layout

```text
data/albums/
├── Album Info/
│   └── 21 Savage/
│       ├── i am - i was.json
│       └── Issa Album.json
└── Album Art/
    └── 21 Savage/
        ├── i am - i was.jpg
        └── Issa Album.jpg
```

Metadata and artwork should use the same artist folder and filename stem. Supported artwork extensions are `.jpg`, `.jpeg`, `.png`, and `.webp`. Large source artwork is tracked with Git LFS; optimized WebP covers are generated for the app.

## Album metadata

Add a JSON file under `data/albums/Album Info/<Artist>/<Album title>.json`:

```json
{
  "title": "Example Album",
  "artist": "Example Artist",
  "year": 2024,
  "release_date": "2024-01-12",
  "type": "Album",
  "description": "Optional album description.",
  "genres": ["indie pop"],
  "rating": { "value_out_of_5": 4, "votes": 12 },
  "links": {
    "musicbrainz": "https://musicbrainz.org/release-group/example"
  },
  "tracklist": {
    "source": "musicbrainz",
    "total_tracks": 2,
    "total_length": "6:18",
    "discs": [
      {
        "disc": 1,
        "format": "Digital Media",
        "title": null,
        "tracks": [
          { "number": "1", "title": "Opening Track", "length": "3:04" },
          { "number": "2", "title": "Second Track", "length": "3:14" }
        ]
      }
    ]
  }
}
```

| Field | Required | Notes |
| --- | :---: | --- |
| `title` | Yes | Album title shown in the device menu and used to match previews. |
| `artist` | Yes | Artist name shown in the menu and used for Deezer matching. |
| `year` | No | Release year displayed by the player. |
| `release_date` | No | Used as the more precise sort value when present. |
| `type` | No | Album, EP, single, or another release type. |
| `description`, `genres`, `rating` | No | Optional catalog details. |
| `links` | No | HTTPS source references. Spotify-specific keys and URLs are removed by the builder. |
| `tracklist` | No | A list of discs and ordered track entries. Without it, the album has no playable song list. |

Each track needs a `title`; `number` and `length` are recommended. The builder also accepts an optional Deezer track ID and preview metadata in its source track format. Deezer lookups at runtime provide fresh preview URLs, so do not rely on URLs saved in local metadata staying valid.

## Add cover artwork

Place a square cover image at `data/albums/Album Art/<Artist>/<Album title>.<ext>`. If the metadata uses a different artwork filename, set `cover_file` to the artwork path relative to `data/albums/` (for example `Album Art/Example Artist/Example Cover.jpg`).

## Regenerate the manifest and covers

Make sure Git LFS artwork is present, then run:

```bash
git lfs pull
pnpm install
pnpm build:library
```

The builder reads album JSON and artwork, then updates:

- `data/library.json` — compact catalog manifest used by the app.
- `public/covers/<Artist>/<Album>.webp` — optimized, 600px maximum covers.

The builder also sanitizes source metadata by removing Spotify-specific keys and URLs from album JSON. Review the resulting diff before committing. Keep the source metadata, generated manifest, and generated cover files together in the same change.

## Verify the entry

Run `pnpm dev`, then browse to the artist and album on a device skin. Confirm the cover and year appear, the album opens to the expected track list, and selecting a song attempts a Deezer preview. Preview coverage varies by track and region; an unavailable preview does not mean the album metadata failed to load.
