import type { SkillDef } from '../core/skills'
import { OBJ, RefArt } from '../engines/positionArt'
import { Basket, ItemArt } from './art'
import { ClockArt, NoteArt } from './moneyClockArt'
import { SolidArt } from './solidArt'

/** 主页游戏格子上的小图 */
export function SkillIcon({ skill, size }: { skill: SkillDef; size: number }) {
  const s = size
  switch (skill.icon) {
    case 'count':
      return (
        <span className="skill-icon column">
          <span className="icon-row">
            {Array.from({ length: 3 }, (_, i) => (
              <ItemArt
                key={i}
                item={{ kind: skill.id === 'count10' ? 'fish' : 'apple' }}
                size={s * 0.27}
              />
            ))}
          </span>
          <span className="skill-icon-label">{skill.id === 'count10' ? '1–10' : '1–5'}</span>
        </span>
      )
    case 'numeral':
      return (
        <span className="skill-icon numeral-icon" style={{ fontSize: s * 0.5 }}>
          {skill.id === 'numeral10' ? '8' : '3'}
        </span>
      )
    case 'moreLess':
      return (
        <span className="skill-icon">
          <span className="mini-stack">
            <ItemArt item={{ kind: 'ball', color: 'blue' }} size={s * 0.26} />
          </span>
          <span className="mini-stack">
            {[0, 1, 2].map((i) => (
              <ItemArt key={i} item={{ kind: 'ball', color: 'blue' }} size={s * 0.26} />
            ))}
          </span>
        </span>
      )
    case 'size':
      return (
        <span className="skill-icon">
          <ItemArt item={{ kind: 'balloon', color: 'green' }} size={s * 0.52} />
          <ItemArt item={{ kind: 'balloon', color: 'green' }} size={s * 0.28} />
        </span>
      )
    case 'money':
      return (
        <span className="skill-icon column">
          <NoteArt value={10} width={s * 0.62} />
          <span style={{ marginTop: -s * 0.18, marginLeft: s * 0.12 }}>
            <NoteArt value={5} width={s * 0.62} />
          </span>
        </span>
      )
    case 'solids':
      return (
        <span className="skill-icon">
          <SolidArt solid="cube" color="blue" size={s * 0.36} />
          <SolidArt solid="sphere" color="red" size={s * 0.3} />
          <SolidArt solid="cone" color="yellow" size={s * 0.34} />
        </span>
      )
    case 'clock':
      return (
        <span className="skill-icon">
          <ClockArt hour={3} minute={0} size={s * 0.66} />
        </span>
      )
    case 'shapes':
      return (
        <span className="skill-icon">
          <ItemArt item={{ kind: 'triangle', color: 'yellow' }} size={s * 0.3} />
          <ItemArt item={{ kind: 'circle', color: 'red' }} size={s * 0.27} />
          <ItemArt item={{ kind: 'square', color: 'blue' }} size={s * 0.25} />
        </span>
      )
    case 'sortColor':
      return (
        <span className="skill-icon">
          <Basket width={s * 0.7} color="red" />
        </span>
      )
    case 'sortShape':
      return (
        <span className="skill-icon">
          <Basket width={s * 0.7} shape="triangle" />
        </span>
      )
    case 'pattern':
      return (
        <span className="skill-icon">
          <ItemArt item={{ kind: 'apple' }} size={s * 0.22} />
          <ItemArt item={{ kind: 'fish' }} size={s * 0.22} />
          <ItemArt item={{ kind: 'apple' }} size={s * 0.22} />
          <span className="skill-icon-q" style={{ fontSize: s * 0.24 }}>
            ?
          </span>
        </span>
      )
    case 'trace':
      return (
        <span className="skill-icon trace-icon" style={{ fontSize: s * 0.5 }}>
          2
        </span>
      )
    case 'orderSize':
      return (
        <span className="skill-icon bottom">
          {[0.2, 0.3, 0.42].map((k, i) => (
            <ItemArt key={i} item={{ kind: 'balloon', color: 'purple' }} size={s * k} />
          ))}
        </span>
      )
    case 'orderNumber':
      return (
        <span className="skill-icon numeral-icon" style={{ fontSize: s * 0.3 }}>
          1 2 3
        </span>
      )
    case 'position':
      // 跟游戏里一样的箱子（盖着的），小猫坐在上面
      return (
        <span className="skill-icon">
          <svg width={s * 0.66} height={s * 0.66} viewBox="-6 -60 112 148" aria-hidden="true">
            <RefArt kind="box" open={false} part="back" />
            <RefArt kind="box" open={false} part="front" />
            <g transform={`translate(${50 - OBJ / 2} ${-OBJ + 6})`}>
              <ItemArt item={{ kind: 'cat' }} size={OBJ} />
            </g>
          </svg>
        </span>
      )
    case 'addition':
    case 'subtraction':
    case 'addition20':
    case 'subtraction20': {
      const text = { addition: '1+2', subtraction: '3−1', addition20: '9+6', subtraction20: '15−7' }[skill.icon]
      return (
        <span className="skill-icon numeral-icon" style={{ fontSize: s * (text.length > 4 ? 0.24 : 0.3) }}>
          {text}
        </span>
      )
    }
    case 'engWords':
      return (
        <span className="skill-icon column">
          <ItemArt item={{ kind: 'cat' }} size={s * 0.42} />
          <span className="en-bubble">cat</span>
        </span>
      )
    case 'engColors':
      return (
        <span className="skill-icon column">
          <span className="icon-row">
            {(['red', 'blue', 'yellow'] as const).map((c) => (
              <ItemArt key={c} item={{ kind: 'balloon', color: c }} size={s * 0.26} />
            ))}
          </span>
          <span className="en-bubble">red</span>
        </span>
      )
    case 'engNumbers':
      return (
        <span className="skill-icon column">
          <span className="icon-row">
            {[0, 1, 2].map((i) => (
              <ItemArt key={i} item={{ kind: 'star' }} size={s * 0.24} />
            ))}
          </span>
          <span className="en-bubble">three</span>
        </span>
      )
    case 'engAnimals':
    case 'engFruits':
    case 'engFood':
    case 'engVehicles':
    case 'engSports':
    case 'engBody':
    case 'engThings':
    case 'engNature':
    case 'engArticles':
    case 'engPronouns':
    case 'engLetters':
    case 'engPhonics': {
      const icon = {
        engAnimals: ['🐶', 'dog'],
        engFruits: ['🍌', 'banana'],
        engFood: ['🍕', 'pizza'],
        engVehicles: ['🚗', 'car'],
        engSports: ['⚽', 'football'],
        engBody: ['👃', 'nose'],
        engThings: ['🎒', 'bag'],
        engNature: ['☀️', 'sun'],
        engArticles: ['🍎', 'an apple'],
        engPronouns: ['👧', 'she'],
        engLetters: ['🔤', 'A B C'],
        engPhonics: ['🐻', 'B is for…'],
      }[skill.icon]
      return (
        <span className="skill-icon column">
          <span className="emoji-icon" style={{ fontSize: s * 0.36 }}>
            {icon[0]}
          </span>
          <span className="en-bubble">{icon[1]}</span>
        </span>
      )
    }
    case 'matchNumber':
      return (
        <span className="skill-icon column">
          <span className="numeral-icon" style={{ fontSize: s * 0.3 }}>
            3
          </span>
          <span className="icon-row">
            {[0, 1, 2].map((i) => (
              <ItemArt key={i} item={{ kind: 'star' }} size={s * 0.22} />
            ))}
          </span>
        </span>
      )
  }
}
