// 印出要录音的英文句子（给 scripts/make-voice.py 用）：node scripts/voice-list.mjs > voice-list.json
// 句子从 src/core/voicePhrases.ts 来（跟 app 用同一份）。

import { createServer } from 'vite'

const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
try {
  const m = await server.ssrLoadModule('/src/core/voicePhrases.ts')
  const list = m.voicePhraseList().map((text) => ({ text, file: `${m.voiceSlug(m.voiceKey(text))}.ogg` }))
  process.stdout.write(`${JSON.stringify(list, null, 1)}\n`)
} finally {
  await server.close()
}
