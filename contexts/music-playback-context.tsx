"use client"

import type { Dispatch, MutableRefObject, ReactNode, SetStateAction, SyntheticEvent } from "react"
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import type { Album as LibraryAlbum, AlbumSummary } from "@/lib/types"
import { buildMusicLibrary, type Album, type Artist, type Song } from "@/lib/music-library"
import { trackAutoplay } from "@/lib/analytics"

type NavigationLevel = "artists" | "albums" | "songs" | "nowPlaying"

interface NavigationState {
  level: NavigationLevel
  selectedArtist: Artist | null
  selectedAlbum: Album | null
  selectedSong: Song | null
}

interface AudioPlayerAdapter {
  getCurrentTime: () => number
  getDuration: () => number
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void
  setVolume: (volume: number) => void
}

interface MusicPlaybackContextType {
  navigation: NavigationState
  setNavigation: (state: NavigationState) => void
  selectedIndex: number
  setSelectedIndex: Dispatch<SetStateAction<number>>
  isPlaying: boolean
  setIsPlaying: Dispatch<SetStateAction<boolean>>
  volume: number
  setVolume: Dispatch<SetStateAction<number>>
  playerRef: MutableRefObject<AudioPlayerAdapter>
  musicLibrary: Artist[]
}

const MusicPlaybackContext = createContext<MusicPlaybackContextType | undefined>(undefined)

type DeezerAlbumPreviews = {
  tracks?: { id: string; title: string; preview: string | null; position: number | null; disc: number }[]
}

function normalizeTitle(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/[^a-z0-9]+/g, "")
}

function previewResolver(artist: string, album: string, song: Song) {
  const params = new URLSearchParams({ artist, album, title: song.title })
  if (song.deezerId) params.set("id", song.deezerId)
  return `/api/preview?${params.toString()}`
}

function deezerAlbumUrl(album: LibraryAlbum) {
  const params = new URLSearchParams({ artist: album.artist, title: album.title })
  const id = album.links.deezer?.split("album/")[1]?.match(/^\\d+/)?.[0]
  if (id) params.set("id", id)
  return `/api/deezer/album?${params.toString()}`
}

function toLegacyAlbum(album: LibraryAlbum, previews: DeezerAlbumPreviews): Album {
  const storedTracks = album.tracklist?.discs.flatMap((disc) => disc.tracks) ?? []
  const freshTracks = previews.tracks ?? []
  const byTitle = new Map(freshTracks.map((track) => [normalizeTitle(track.title), track]))
  const sameLength = freshTracks.length === storedTracks.length

  const songs = (album.tracklist?.discs ?? []).flatMap((disc) =>
    disc.tracks.map((track, index) => {
      const song: Song = {
        id: `${album.id}:${disc.disc}:${track.number}`,
        title: track.title,
        duration: track.length ?? undefined,
        deezerId: track.deezer_id ?? undefined,
        artist: album.artist,
        year: album.year == null ? undefined : String(album.year),
      }
      const flatIndex = storedTracks.indexOf(track)
      const match = byTitle.get(normalizeTitle(track.title)) ?? (sameLength ? freshTracks[flatIndex >= 0 ? flatIndex : index] : undefined)
      const resolver = previewResolver(album.artist, album.title, song)
      song.preview = match?.preview ?? resolver
      song.previewFallback = match?.preview ? resolver : null
      return song
    }),
  )

  return {
    id: album.id,
    name: album.title,
    title: album.title,
    year: album.year == null ? undefined : String(album.year),
    songs,
    coverUrl: album.cover ?? undefined,
    loaded: true,
  }
}

export function MusicPlaybackProvider({ children, albums }: { children: ReactNode; albums: AlbumSummary[] }) {
  const musicLibrary = useMemo(() => buildMusicLibrary(albums), [albums])
  const [navigation, setNavigationState] = useState<NavigationState>({
    level: "artists",
    selectedArtist: null,
    selectedAlbum: null,
    selectedSong: null,
  })
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [isPlaying, setIsPlayingState] = useState(false)
  const [volume, setVolumeState] = useState(50)
  const audioRef = useRef<HTMLAudioElement>(null)
  const navigationRef = useRef(navigation)
  const albumCache = useRef(new Map<string, Album>())
  const albumRequests = useRef(new Map<string, Promise<Album>>())
  const currentTrackKey = useRef<string | null>(null)
  const fallbackAttemptedFor = useRef<string | null>(null)

  const playerRef = useRef<AudioPlayerAdapter>({
    getCurrentTime: () => audioRef.current?.currentTime ?? 0,
    getDuration: () => audioRef.current?.duration ?? 0,
    seekTo: (seconds) => {
      if (audioRef.current) audioRef.current.currentTime = seconds
    },
    setVolume: (nextVolume) => {
      if (audioRef.current) audioRef.current.volume = Math.max(0, Math.min(100, nextVolume)) / 100
    },
  })

  useEffect(() => {
    navigationRef.current = navigation
  }, [navigation])

  const loadAlbumDetails = useCallback(async (summary: Album): Promise<Album> => {
    const cached = albumCache.current.get(summary.id)
    if (cached) return cached

    const request = albumRequests.current.get(summary.id)
    if (request) return request

    const pending = (async () => {
      try {
        const response = await fetch(`/api/albums/${encodeURIComponent(summary.id)}`)
        if (!response.ok) throw new Error(`Album request failed: ${response.status}`)
        const details = (await response.json()) as LibraryAlbum
        let previews: DeezerAlbumPreviews = { tracks: [] }
        try {
          const previewResponse = await fetch(deezerAlbumUrl(details), { cache: "no-store" })
          if (previewResponse.ok) previews = (await previewResponse.json()) as DeezerAlbumPreviews
        } catch {
          previews = { tracks: [] }
        }
        const loaded = toLegacyAlbum(details, previews)
        albumCache.current.set(summary.id, loaded)
        return loaded
      } catch {
        const unavailable: Album = { ...summary, songs: [], loaded: true }
        albumCache.current.set(summary.id, unavailable)
        return unavailable
      } finally {
        albumRequests.current.delete(summary.id)
      }
    })()

    albumRequests.current.set(summary.id, pending)
    return pending
  }, [])

  const setNavigation = useCallback((state: NavigationState) => {
    setNavigationState(state)
    const target = state.level === "songs" ? state.selectedAlbum : null
    if (!target || target.loaded) return

    void loadAlbumDetails(target).then((loaded) => {
      setNavigationState((current) => {
        if (current.level !== "songs" || current.selectedAlbum?.id !== target.id) return current
        const updated = { ...current, selectedAlbum: loaded }
        navigationRef.current = updated
        return updated
      })
    })
  }, [loadAlbumDetails])

  const setVolume: Dispatch<SetStateAction<number>> = useCallback((value) => {
    setVolumeState((current) => {
      const next = typeof value === "function" ? value(current) : value
      const clamped = Math.max(0, Math.min(100, next))
      if (audioRef.current) audioRef.current.volume = clamped / 100
      return clamped
    })
  }, [])

  const playNextSong = useCallback(async () => {
    const current = navigationRef.current
    const currentArtist = current.selectedArtist
    const currentAlbum = current.selectedAlbum
    const currentSong = current.selectedSong
    if (!currentArtist || !currentAlbum || !currentSong) return

    const currentSongIndex = currentAlbum.songs.findIndex((song) => song.id === currentSong.id)
    if (currentSongIndex >= 0 && currentSongIndex < currentAlbum.songs.length - 1) {
      const nextSong = currentAlbum.songs[currentSongIndex + 1]
      const nextNavigation = { ...current, selectedSong: nextSong }
      navigationRef.current = nextNavigation
      setNavigationState(nextNavigation)
      trackAutoplay(currentArtist.name, currentAlbum.name, nextSong.title, "Auto")
      setIsPlayingState(true)
      return
    }

    const queue = musicLibrary.flatMap((artist) => artist.albums.map((album) => ({ artist, album })))
    if (queue.length === 0) {
      setIsPlayingState(false)
      return
    }

    const position = queue.findIndex(({ artist, album }) => artist.name === currentArtist.name && album.id === currentAlbum.id)
    for (let step = 1; step <= queue.length; step += 1) {
      const next = queue[(Math.max(position, -1) + step) % queue.length]
      const album = await loadAlbumDetails(next.album)
      const firstSong = album.songs[0]
      if (!firstSong) continue

      const nextNavigation: NavigationState = {
        level: "nowPlaying",
        selectedArtist: next.artist,
        selectedAlbum: album,
        selectedSong: firstSong,
      }
      navigationRef.current = nextNavigation
      setNavigationState(nextNavigation)
      trackAutoplay(next.artist.name, album.name, firstSong.title, "Auto")
      setIsPlayingState(true)
      return
    }

    setIsPlayingState(false)
  }, [loadAlbumDetails, musicLibrary])

  const handleAudioError = useCallback((event: SyntheticEvent<HTMLAudioElement>) => {
    const audio = event.currentTarget
    if (audio.error?.code === 1) return

    const current = navigationRef.current
    const song = current.selectedSong
    const album = current.selectedAlbum
    const artist = current.selectedArtist
    const key = album && song ? `${album.id}:${song.id}` : null

    if (audio && song?.previewFallback && key && fallbackAttemptedFor.current !== key) {
      fallbackAttemptedFor.current = key
      audio.src = song.previewFallback
      audio.load()
      audio.play().catch(() => setIsPlayingState(false))
      return
    }

    setIsPlayingState(false)
    if (artist && album && song) void playNextSong()
  }, [playNextSong])

  const selectedSong = navigation.selectedSong
  const selectedAlbum = navigation.selectedAlbum
  const selectedArtist = navigation.selectedArtist
  const trackKey = selectedSong && selectedAlbum ? `${selectedAlbum.id}:${selectedSong.id}` : null

  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !selectedSong || !selectedAlbum || !selectedArtist) return

    if (currentTrackKey.current !== trackKey) {
      currentTrackKey.current = trackKey
      fallbackAttemptedFor.current = null
      audio.src = selectedSong.preview ?? previewResolver(selectedArtist.name, selectedAlbum.name, selectedSong)
      audio.load()
    }

    if (isPlaying) {
      audio.play().catch(() => setIsPlayingState(false))
    } else {
      audio.pause()
    }
  }, [isPlaying, selectedAlbum, selectedArtist, selectedSong, trackKey])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100
  }, [volume])

  return (
    <MusicPlaybackContext.Provider
      value={{
        navigation,
        setNavigation,
        selectedIndex,
        setSelectedIndex,
        isPlaying,
        setIsPlaying: setIsPlayingState,
        volume,
        setVolume,
        playerRef,
        musicLibrary,
      }}
    >
      <audio
        ref={audioRef}
        preload="none"
        className="hidden"
        aria-hidden="true"
        onPlay={() => setIsPlayingState(true)}
        onEnded={() => {
          setIsPlayingState(false)
          void playNextSong()
        }}
        onError={handleAudioError}
      />
      {children}
    </MusicPlaybackContext.Provider>
  )
}

export function useMusicPlayback() {
  const context = useContext(MusicPlaybackContext)
  if (context === undefined) {
    throw new Error("useMusicPlayback must be used within a MusicPlaybackProvider")
  }
  return context
}
