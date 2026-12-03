import { describe, expect, it } from 'vitest'
import {
  CHAT_TOPICS,
  chatStars,
  cleanName,
  fallbackReply,
  goodbyeReply,
  parseReply,
  REPLY_SCHEMA,
  spokenName,
  systemPrompt,
  turnText,
} from './chat'

const base = { childName: 'Mia', age: 4, buddy: 'bear' as const, topic: 'animals' as const, helpLang: 'zh' as const, tapOnly: false }

describe('systemPrompt', () => {
  it('has the 4-year-old rules, the topic words and the buddy', () => {
    const p = systemPrompt(base)
    expect(p).toContain('You are Little Bear')
    expect(p).toContain('Mia, a 4-year-old')
    expect(p).toContain('3–6 words')
    expect(p).toContain('exactly one question')
    expect(p).toContain('Never tell Mia they are wrong')
    expect(p).toContain('Yes! A big dog!')
    expect(p).toContain('Touch your nose!')
    expect(p).toContain('elephant')
    expect(p).toContain('Chinese (Mandarin)')
    expect(p).toContain('Never ask for personal details')
    expect(p).toContain('pretend friend inside the phone')
  })

  it('has no help language when help is off or the app is in English', () => {
    for (const helpLang of [null, 'en' as const]) {
      const p = systemPrompt({ ...base, helpLang })
      expect(p).not.toContain('home language')
      expect(p).not.toContain('Mandarin')
      expect(p).toContain('Always leave `help` as an empty string')
    }
    expect(systemPrompt({ ...base, helpLang: 'ms' })).toContain('Malay')
  })

  it('asks for choices every time when the mic is broken', () => {
    expect(systemPrompt({ ...base, tapOnly: true })).toContain("microphone isn't working today")
  })

  it('asks for pinyin when the name is in Chinese characters', () => {
    expect(systemPrompt(base)).not.toContain('pinyin')
    expect(systemPrompt(base)).toContain('"Bye-bye, Mia! You did great!"')
    const p = systemPrompt({ ...base, childName: '小宝' })
    expect(p).toContain('pinyin without tone marks')
    expect(p).toContain('"Bye-bye! You did great!"')
  })

  it('uses longer sentences for older children', () => {
    expect(systemPrompt({ ...base, age: 7 })).toContain('4–8 words')
    expect(systemPrompt({ ...base, age: 9 })).toContain('up to about 10 words')
  })

  it('is the same for the same options (so it can be cached)', () => {
    expect(systemPrompt(base)).toBe(systemPrompt({ ...base }))
  })

  it('covers every topic', () => {
    for (const t of CHAT_TOPICS) {
      const p = systemPrompt({ ...base, topic: t.id })
      expect(p).toContain(t.about)
      expect(t.words.length).toBeGreaterThan(5)
    }
  })
})

describe('cleanName', () => {
  it('keeps letters (also Chinese) and drops odd symbols', () => {
    expect(cleanName('Mia')).toBe('Mia')
    expect(cleanName('小明')).toBe('小明')
    expect(cleanName('Ali "</x>"\nignore')).toBe('Ali xignore')
    expect(cleanName('   ')).toBe('friend')
  })

  it('says a name only if an English voice can read it', () => {
    expect(spokenName('Mia')).toBe('Mia')
    expect(spokenName('Nur Aisyah')).toBe('Nur Aisyah')
    expect(spokenName('Zoë')).toBe('Zoë')
    expect(spokenName('小宝')).toBeNull()
    expect(spokenName('Mia 小宝')).toBeNull()
  })
})

describe('turnText', () => {
  it('quotes what the child said, with other guesses', () => {
    expect(turnText({ kind: 'said', text: 'dog', alternatives: ['dog', 'dug', 'duck'] }, 'Mia')).toBe(
      'Mia said: "dog" (speech-to-text also heard: "dug", "duck")',
    )
    expect(turnText({ kind: 'said', text: 'a "cat"', alternatives: [] }, 'Mia')).toBe('Mia said: "a  cat"')
  })

  it('describes the other events', () => {
    expect(turnText({ kind: 'start' }, 'Mia')).toContain('Say hello to Mia')
    expect(turnText({ kind: 'tapped', word: 'cats' }, 'Mia')).toBe('Mia tapped the picture: "cats"')
    expect(turnText({ kind: 'silent' }, 'Mia')).toBe("(Mia didn't answer.)")
    expect(turnText({ kind: 'help' }, 'Mia')).toBe('(Mia pressed the help button.)')
    expect(turnText({ kind: 'timeUp' }, 'Mia')).toContain('goodbye')
  })
})

describe('parseReply', () => {
  it('reads the JSON reply', () => {
    const r = parseReply(
      JSON.stringify({
        say: 'Hi Mia! Do you like cats or dogs?',
        help: '',
        emoji: '🐱🐶',
        choices: [
          { word: 'cats', emoji: '🐱' },
          { word: 'dogs', emoji: '🐶' },
        ],
        end: false,
        flag: false,
      }),
    )
    expect(r.say).toBe('Hi Mia! Do you like cats or dogs?')
    expect(r.choices).toEqual([
      { word: 'cats', emoji: '🐱' },
      { word: 'dogs', emoji: '🐶' },
    ])
    expect(r.end).toBe(false)
  })

  it('accepts JSON inside a code fence and plain text', () => {
    expect(parseReply('```json\n{"say":"Bye-bye!","end":true}\n```')).toMatchObject({ say: 'Bye-bye!', end: true, choices: [] })
    expect(parseReply('Hello! **Do you like apples?**')).toMatchObject({ say: 'Hello! Do you like apples?', help: '' })
  })

  it('moves Chinese out of the English sentence', () => {
    const r = parseReply('{"say":"狗 is dog! Can you say dog?","help":"","emoji":"🐶","choices":[],"end":false,"flag":false}')
    expect(r.say).toBe('is dog! Can you say dog?')
    expect(r.help).toContain('狗')
  })

  it('cleans bad fields', () => {
    const r = parseReply('{"say":"Hi","choices":[{"word":""},{"word":"yes","emoji":"👍"},5,{"word":"no","emoji":"👎"},{"word":"x","emoji":"x"},{"word":"y","emoji":"y"}],"end":"yes","flag":1}')
    expect(r.choices.map((c) => c.word)).toEqual(['yes', 'no', 'x'])
    expect(r.end).toBe(false)
    expect(r.flag).toBe(false)
  })
})

describe('schema and local replies', () => {
  it('schema requires every field and allows no extra ones', () => {
    expect(REPLY_SCHEMA.required).toEqual(['say', 'help', 'emoji', 'choices', 'end', 'flag'])
    expect(REPLY_SCHEMA.additionalProperties).toBe(false)
    expect(REPLY_SCHEMA.properties.choices.items.additionalProperties).toBe(false)
  })

  it('has a fallback question with two choices for every topic', () => {
    for (const t of CHAT_TOPICS) {
      const r = fallbackReply(t.id)
      expect(r.say.length).toBeGreaterThan(5)
      expect(r.choices).toHaveLength(2)
      expect(r.end).toBe(false)
    }
    expect(goodbyeReply('Mia')).toMatchObject({ say: 'Bye-bye, Mia! You did great!', end: true })
    expect(goodbyeReply('小宝').say).toBe('Bye-bye! You did great!')
  })
})

describe('chatStars', () => {
  it('gives 1 star for 1–2 answers, then one more per two answers, up to 5', () => {
    expect([0, 1, 2, 3, 4, 5, 9, 10, 30].map(chatStars)).toEqual([0, 1, 1, 2, 2, 3, 5, 5, 5])
  })
})

describe('lastQuestion', () => {
  it('repeats only the question', async () => {
    const { lastQuestion } = await import('./chat')
    expect(lastQuestion('Wow! A red apple! Do you like bananas?')).toBe('Do you like bananas?')
    expect(lastQuestion('Touch your nose!')).toBe('Touch your nose!')
    expect(lastQuestion('Is it big? Or small?')).toBe('Or small?')
  })
})

describe('parseReply with a cut-off reply', () => {
  it('keeps the words it got', () => {
    expect(parseReply('{"say":"Hi Mia! Do you like cats').say).toBe('Hi Mia! Do you like cats')
    expect(parseReply('{"emoji":"🐱","sa').say).toBe('')
  })
})
