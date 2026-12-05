// 故事书：选一个故事听

import { ui } from '../core/i18n'
import { STORIES, type Story } from '../core/stories'
import { speak } from '../services/speech'
import { sfx } from '../services/sfx'
import { useStore } from '../state/store'
import './story.css'

export function StoryList({ onBack, onPick }: { onBack: () => void; onPick: (s: Story) => void }) {
  const { child } = useStore()
  if (!child) return null
  const lang = child.settings.lang
  return (
    <div className="screen story-list">
      <header className="session-top">
        <button type="button" className="round-btn" onClick={onBack} aria-label="back">
          ⌂
        </button>
        <h1 className="screen-title">📖 {ui('stories', lang)}</h1>
      </header>
      <div className="story-books">
        {STORIES.map((s, i) => (
          <button
            type="button"
            key={s.id}
            className={`story-book c${i % 4}`}
            onClick={() => {
              sfx.unlock()
              sfx.tap()
              void speak(s.titleEn, 'en', child.settings.speechRate)
              onPick(s)
            }}
            data-story={s.id}
          >
            <span className="story-book-cover">{s.cover}</span>
            <span className="story-book-title">{s.titleEn}</span>
            {lang !== 'en' && <span className="story-book-sub">{s.titleZh}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
