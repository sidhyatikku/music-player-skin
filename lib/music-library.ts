import type { AlbumSummary } from './types'

export interface Song {
  id: string
  title: string
  duration?: string
  deezerId?: string
  preview?: string | null
  previewFallback?: string | null
  artist?: string
  year?: string
}

export interface Album {
  id: string
  name: string
  title: string
  year?: string
  songs: Song[]
  coverUrl?: string
  loaded: boolean
}

export interface Artist {
  id: string
  name: string
  albums: Album[]
  photoUrl?: string
}

export function buildMusicLibrary(summaries: AlbumSummary[]): Artist[] {
  const artists = new Map<string, Artist>()

  for (const summary of summaries) {
    let artist = artists.get(summary.artist)
    if (!artist) {
      artist = { id: summary.artist, name: summary.artist, albums: [], photoUrl: summary.cover ?? undefined }
      artists.set(summary.artist, artist)
    }

    artist.albums.push({
      id: summary.id,
      name: summary.title,
      title: summary.title,
      year: summary.year == null ? undefined : String(summary.year),
      songs: [],
      coverUrl: summary.cover ?? undefined,
      loaded: false,
    })
  }

  return [...artists.values()]
}
