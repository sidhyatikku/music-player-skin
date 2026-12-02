# Player guide

Music Player Skin keeps the same catalog and playback state while the device carousel changes the controls and presentation. This guide describes the Classic navigation flow and the playback states shared by every skin.

## Device carousel

The carousel contains four device skins:

1. Nokia 3310
2. iPod Nano 6
3. iPod Classic
4. Sony Walkman

The carousel wraps at either end. The iPod Classic is selected on first load. Choosing another device changes the active shell; it does not create another audio player or reset the current selection.

## Classic navigation

```mermaid
stateDiagram-v2
  [*] --> Artists
  Artists --> Albums: select artist
  Albums --> Songs: select album
  Songs --> NowPlaying: select song
  NowPlaying --> Songs: Menu
  Songs --> Albums: Menu
  Albums --> Artists: Menu
```

| Screen | What it shows | Next action |
| --- | --- | --- |
| **Artists** | Artist names and available artist images. The first artist is selected initially. | Select an artist to open its albums. |
| **Albums** | The selected artist's albums, covers, and years. | Select an album; full metadata and tracks load on demand. |
| **Songs** | Track titles for the selected album. | Select a song to start playback. |
| **Now Playing** | Artwork, track, artist, album, year, position in album, and progress. | Play/pause, change track, adjust volume, or press Menu to return to Songs. |

### iPod Classic controls

| Control | In a menu | In Now Playing |
| --- | --- | --- |
| Rotate the outer wheel | Move the selected row | Change volume in 10-point steps |
| Center button | Select the highlighted artist, album, or track | Toggle play/pause |
| Menu | Go back one level | Return to the selected album's song list |
| Previous / Next | No menu navigation | Move to the previous or next track |
| Play/Pause | No menu navigation | Toggle playback |

The other skins provide their own visual controls, but operate on the same shared music state. The controls are interactive on touchscreens as well as with a mouse.

## Playback states

- **Browsing:** No track is selected; the player remains in the artist, album, or song list.
- **Loading an album:** Selecting an album fetches its full local metadata, then requests matching Deezer tracks. The album request is deduplicated while in flight and cached for the current session.
- **Starting a preview:** Selecting a track prepares the shared audio element and attempts playback. Browser autoplay rules can require a direct user gesture.
- **Playing:** The current track and progress are reflected on each device skin.
- **Paused:** The selection and progress stay in place; play resumes the current preview.
- **Track ended:** The player advances to the next track. At the end of an album it searches the catalog queue for the next album with a playable track.
- **Preview unavailable or failed:** Preview availability is controlled by Deezer and can vary by track or region. A failed matched URL gets one resolver retry; if playback still fails, the player advances rather than holding the UI in a loading state.
- **Idle display:** On the Classic, Now Playing details fade from view after several seconds of uninterrupted playback. Touching a control restores the display.

## Album and track matching

Album metadata and track order come from the local catalog. When the album is opened, the app uses the artist and album title (or a known Deezer ID) to find a Deezer edition. Tracks are matched by normalized title, with an order-based fallback when the local and Deezer track counts agree. A resolver route can find a fresh preview for tracks without a usable matched URL.

The app only plays short preview clips provided by Deezer; it does not stream complete songs. No user account, API key, or project environment variable is needed.

## Screenshot references

- [Classic artist browser](images/ipod-classic-library.png)
- [Classic album list](images/ipod-classic-albums.png)
- [Classic song list](images/ipod-classic-songs.png)
- [Classic Now Playing](images/ipod-classic-now-playing.png)
- [iPod Nano Now Playing](images/ipod-nano-now-playing.png)
- [Nokia 3310 Now Playing](images/nokia-3310-now-playing.png)
- [Sony Walkman Now Playing](images/walkman-now-playing.png)
