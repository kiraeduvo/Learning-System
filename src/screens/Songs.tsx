// 儿歌：点一首就唱，歌词跟着出来；再点一次停
import { useEffect, useState } from 'react'
import { SONGS } from '../core/songs'
import { ui } from '../core/i18n'
import { music, type SongId } from '../services/music'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import './lesson.css'

export function Songs({ onBack }: { onBack: () => void }) {
  const { child } = useStore()
  const [playing, setPlaying] = useState<SongId | null>(null)
  useEffect(() => () => music.stopSong(), [])
  if (!child) return null
  const lang = child.settings.lang
  const now = SONGS.find((s) => s.id === playing)

  const toggle = (id: SongId) => {
    sfx.unlock()
    if (playing === id) {
      music.stopSong()
      setPlaying(null)
      return
    }
    setPlaying(id)
    music.playSong(id, () => setPlaying(null))
  }

  return (
    <div className="screen lesson-list songs" data-playing={playing ?? ''}>
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">🎵 {ui('songs', lang)}</h1>
      </header>
      <div className="lesson-cards">
        {SONGS.map((s, i) => (
          <button
            type="button"
            key={s.id}
            className={`lesson-card c${i % 4} ${playing === s.id ? 'song-on' : ''}`}
            onClick={() => toggle(s.id)}
            data-song={s.id}
          >
            <span className="lesson-card-emoji">{playing === s.id ? '⏸️' : s.emoji}</span>
            <span className="lesson-card-title">{s.title[lang]}</span>
          </button>
        ))}
      </div>
      {now && (
        <div className="song-lyrics" data-lyrics>
          {now.lyrics.map((l, i) => (
            <p key={i}>{l}</p>
          ))}
        </div>
      )}
    </div>
  )
}
