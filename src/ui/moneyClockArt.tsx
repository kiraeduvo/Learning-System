// 钱和时钟的图（自己画的，简单、好认，不是真的钞票图案）

/** 马币钞票的主色（跟真的钞票颜色接近，小孩子靠颜色和数字认） */
export const NOTE_COLORS: Record<number, { bg: string; dark: string }> = {
  1: { bg: '#7fa8e8', dark: '#2f5fb3' },
  5: { bg: '#86cf8e', dark: '#2e7d3c' },
  10: { bg: '#f08a7e', dark: '#b8352a' },
  20: { bg: '#f6b467', dark: '#b8661a' },
  50: { bg: '#7cc9c3', dark: '#1f7a74' },
}

export function NoteArt({ value, width }: { value: number; width: number }) {
  const c = NOTE_COLORS[value] ?? NOTE_COLORS[1]
  const h = width * 0.5
  return (
    <svg width={width} height={h} viewBox="0 0 200 100" aria-label={`RM${value}`} data-note={value}>
      <rect x="2" y="2" width="196" height="96" rx="10" fill={c.bg} stroke={c.dark} strokeWidth="4" />
      <rect x="12" y="12" width="176" height="76" rx="6" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" />
      {/* 中间的花（像大红花的样子） */}
      <g transform="translate(100 52)" fill="#fff" fillOpacity="0.55">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-13" rx="8" ry="13" transform={`rotate(${a})`} />
        ))}
        <circle r="6" fill={c.dark} fillOpacity="0.6" />
      </g>
      <text x="22" y="40" fontSize="30" fontWeight="800" fill={c.dark} fontFamily="Fredoka, system-ui, sans-serif">
        RM
      </text>
      <text
        x="182"
        y="86"
        fontSize="50"
        fontWeight="800"
        textAnchor="end"
        fill={c.dark}
        fontFamily="Fredoka, system-ui, sans-serif"
      >
        {value}
      </text>
    </svg>
  )
}

/** 一张或几张钞票：几张的话排成两行一格一格（每一张都看得到，数得出来） */
export function MoneyArt({ notes, size }: { notes: number[]; size: number }) {
  if (notes.length === 1) return <NoteArt value={notes[0]} width={size * 0.92} />
  const cols = 2
  const rows = Math.ceil(notes.length / cols)
  const gap = size * 0.03
  const w = Math.min((size * 0.94 - gap) / cols, ((size * 0.92 - gap * (rows - 1)) / rows) * 2)
  return (
    <span
      className="money-grid"
      style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, ${w}px)`, gap, justifyContent: 'center', lineHeight: 0 }}
    >
      {notes.map((n, i) => (
        <NoteArt key={i} value={n} width={w} />
      ))}
    </span>
  )
}

/** 时钟：时针短粗（红）、分针长（蓝）；半点的时候时针在两个数字中间 */
export function ClockArt({ hour, minute, size }: { hour: number; minute: number; size: number }) {
  const hourAngle = ((hour % 12 || 12) + minute / 60) * 30
  const minAngle = minute * 6
  // 用 CSS 转（换时间的时候针会慢慢转过去）
  const turn = (deg: number) => ({
    transform: `rotate(${deg}deg)`,
    transformOrigin: '100px 100px',
    transition: 'transform 1.4s ease-in-out',
  })
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-label={`${hour}:${String(minute).padStart(2, '0')}`}>
      <circle cx="100" cy="100" r="94" fill="#fff" stroke="#ffb547" strokeWidth="10" />
      {Array.from({ length: 60 }, (_, i) =>
        i % 5 ? null : (
          <line
            key={i}
            x1="100"
            y1="14"
            x2="100"
            y2="22"
            stroke="#c9b89a"
            strokeWidth="3"
            transform={`rotate(${i * 6} 100 100)`}
          />
        ),
      )}
      {Array.from({ length: 12 }, (_, i) => {
        const n = i + 1
        const a = (n * 30 * Math.PI) / 180
        return (
          <text
            key={n}
            x={100 + Math.sin(a) * 66}
            y={100 - Math.cos(a) * 66 + 9}
            fontSize="26"
            fontWeight="800"
            textAnchor="middle"
            fill="#4a3b2a"
            fontFamily="Fredoka, system-ui, sans-serif"
          >
            {n}
          </text>
        )
      })}
      <line
        x1="100"
        y1="108"
        x2="100"
        y2="30"
        stroke="#4a62d8"
        strokeWidth="7"
        strokeLinecap="round"
        style={turn(minAngle)}
        data-hand="minute"
      />
      <line
        x1="100"
        y1="106"
        x2="100"
        y2="55"
        stroke="#e2553f"
        strokeWidth="11"
        strokeLinecap="round"
        style={turn(hourAngle)}
        data-hand="hour"
      />
      <circle cx="100" cy="100" r="8" fill="#4a3b2a" />
    </svg>
  )
}
