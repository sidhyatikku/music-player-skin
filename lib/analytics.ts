// Google Analytics event tracking utilities

export const GTM_ID = 'GTM-KHPLNV67'
export type AnalyticsParams = Record<string, string | number | boolean | null | undefined>

declare global {
  interface Window {
    gtag?: (
      command: string,
      eventName: string,
      params?: Record<string, string | number | boolean>,
    ) => void
    dataLayer?: unknown[]
  }
}

export function track(event: string, params: AnalyticsParams = {}) {
  if (typeof window === 'undefined') return
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string | number | boolean] => entry[1] != null),
  )
  if (window.gtag) window.gtag('event', event, cleanParams)
  else {
    window.dataLayer = window.dataLayer || []
    window.dataLayer.push({ event, ...cleanParams })
  }
}

export const trackEvent = (eventName: string, params?: Record<string, string | number | boolean>) => {
  track(eventName, params)
}

export const trackDeviceSwitch = (deviceName: string) => track('device_switch', { device_name: deviceName })
export const trackSongPlay = (artist: string, album: string, song: string, device: string) =>
  track('song_play', { artist, album, song, device })
export const trackSongPause = (artist: string, album: string, song: string, device: string) =>
  track('song_pause', { artist, album, song, device })
export const trackSongSkip = (direction: 'next' | 'previous', artist: string, album: string, song: string, device: string) =>
  track('song_skip', { direction, artist, album, song, device })
export const trackNavigation = (level: string, item: string, device: string) =>
  track('navigation', { level, item, device })
export const trackMenuBack = (fromLevel: string, toLevel: string, device: string) =>
  track('menu_back', { from_level: fromLevel, to_level: toLevel, device })
export const trackVolumeChange = (volume: number, device: string) => track('volume_change', { volume, device })
export const trackButtonPress = (buttonName: string, device: string) => track('button_press', { button_name: buttonName, device })
export const trackSeek = (position: number, device: string) => track('seek', { position, device })
export const trackAutoplay = (artist: string, album: string, song: string, device: string) =>
  track('song_autoplay', { artist, album, song, device })
