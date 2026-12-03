// 家长区：AI 聊天的设定（API key、模型、时间）和聊天记录

import { useEffect, useState } from 'react'
import { CHAT_TOPIC_BY_ID, parseReply, systemPrompt, turnText } from '../core/chat'
import { preschoolLevel } from '../core/dates'
import { LANG_LABEL } from '../core/i18n'
import type { ChildProfile, ChildSettings } from '../core/types'
import { aiDiagnostics, aiErrorText, CHAT_MODELS, chatModelDef, chatTurn, costUsd, toAiError } from '../services/ai'
import {
  clearChats,
  getApiKey,
  loadChats,
  looksLikeKey,
  maskKey,
  resetUsedTime,
  setApiKey,
  usedToday,
  type ChatRecord,
} from '../services/chatStore'
import { speak } from '../services/speech'
import { Section, Seg, Toggle } from './parentUi'
import './chat.css'

function formatWhen(ts: number): string {
  const d = new Date(ts)
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`
}

const usd = (n: number) => `US$${n < 0.01 ? n.toFixed(4) : n.toFixed(2)}`

export function AiSection({ child, set }: { child: ChildProfile; set: (patch: Partial<ChildSettings>) => void }) {
  const s = child.settings
  const [key, setKey] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState(false)
  const [msg, setMsg] = useState('')
  const [testing, setTesting] = useState(false)
  const [used, setUsed] = useState(0)

  useEffect(() => {
    let alive = true
    void getApiKey().then((k) => {
      if (!alive) return
      setKey(k)
      setLoaded(true)
    })
    void usedToday(child.id).then((u) => alive && setUsed(u))
    return () => {
      alive = false
    }
  }, [child.id])

  const helpLang = s.chatHelp && s.lang !== 'en' ? s.lang : null

  const save = async () => {
    const k = draft.trim()
    if (!k) return
    await setApiKey(k)
    setKey(k)
    setDraft('')
    setEditing(false)
    setMsg(
      looksLikeKey(k)
        ? '已保存。按「测试连接」试试看。'
        : '已保存。不过这看起来不像 Anthropic 的 API key（通常是 sk-ant- 开头），请检查一下。',
    )
  }

  const remove = async () => {
    if (!window.confirm('确定删除这台手机上的 API key？（聊天功能会停用）')) return
    await setApiKey(null)
    setKey(null)
    setMsg('已删除。')
  }

  // 用聊天真正的设定问一次（第一句话），确定 key、模型、格式都没问题
  const test = async () => {
    if (!key) return
    setTesting(true)
    setMsg('测试中…（会用掉一点点费用）')
    try {
      const system = systemPrompt({
        childName: child.name,
        age: preschoolLevel(child.birthYear, Date.now()),
        buddy: child.avatar,
        topic: 'animals',
        helpLang,
        tapOnly: false,
      })
      const res = await chatTurn({
        key,
        model: s.chatModel,
        system,
        messages: [{ role: 'user', content: turnText({ kind: 'start' }, child.name) }],
      })
      const diag = aiDiagnostics()
      const plain = diag.plainMode ? `（注意：API 不接受结构化输出，已改用简单模式。原因：${diag.lastBadRequest}）` : ''
      if (res.refused) {
        setMsg(`⚠️ 连接成功，但 Claude 这次没有回答（安全检查）。${plain}`)
      } else {
        const r = parseReply(res.text)
        setMsg(
          `✅ 连接成功（${res.model}）。小熊说："${r.say}"${r.help ? ` ${r.help}` : ''} · 这次大约 ${usd(costUsd(res.model, res.usage))}${plain}`,
        )
        void speak(r.say, 'en', Math.min(s.speechRate, 0.9))
      }
    } catch (e) {
      setMsg(`❌ ${aiErrorText(toAiError(e))}`)
    } finally {
      setTesting(false)
    }
  }

  const model = chatModelDef(s.chatModel)

  return (
    <Section title="AI 聊天（跟小熊用英文聊天）">
      <p className="hint">
        孩子用英文跟小熊聊天：手机听孩子说的话 → 送到 Claude（Anthropic 的 AI）→ 小熊用语音回答。照 4
        岁的程度：句子很短、一次只问一个问题、可以点图回答、说错了不纠正。名字是中文的话，小熊会用拼音叫（例如
        Xiao Bao）。需要 Anthropic 的 API key（要付费，用多少付多少）。
      </p>

      <div className="field">
        <span>API key</span>
        {!loaded ? (
          <span>…</span>
        ) : key && !editing ? (
          <span className="ai-key" data-ai-key="set">
            <code>{maskKey(key)}</code>
          </span>
        ) : (
          <span data-ai-key="none">{key ? '' : '还没有设定'}</span>
        )}
      </div>
      {loaded && (!key || editing) && (
        <div className="ai-key-form">
          <input
            type="password"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="sk-ant-…"
            aria-label="API key"
            data-ai-key-input
          />
          <div className="row-actions">
            <button type="button" className="btn primary" disabled={!draft.trim()} onClick={() => void save()} data-ai-key-save>
              保存
            </button>
            {editing && (
              <button type="button" className="btn ghost" onClick={() => setEditing(false)}>
                取消
              </button>
            )}
          </div>
        </div>
      )}
      {loaded && key && !editing && (
        <div className="row-actions">
          <button type="button" className="btn primary" disabled={testing} onClick={() => void test()} data-ai-test>
            测试连接
          </button>
          <button type="button" className="btn" onClick={() => setEditing(true)}>
            更换
          </button>
          <button type="button" className="btn ghost danger" onClick={() => void remove()}>
            删除
          </button>
        </div>
      )}
      {msg && (
        <p className="note" data-ai-msg>
          {msg}
        </p>
      )}

      <div className="field">
        <span>模型</span>
        <Seg
          value={s.chatModel}
          options={CHAT_MODELS.map((m) => ({ value: m.id, label: m.label.replace('Claude ', '') }))}
          onChange={(chatModel) => set({ chatModel })}
        />
      </div>
      <p className="hint">
        {model.label}：{model.note}。每次 5 分钟大约{' '}
        {model.id === 'claude-opus-5-5' ? 'US$0.10–0.25' : model.id === 'claude-sonnet-5-5' ? 'US$0.05–0.12' : 'US$0.01'}
        （估计；下面的聊天记录有每次的费用）。
      </p>
      <div className="field">
        <span>每次聊几分钟</span>
        <Seg
          value={s.chatMinutes}
          options={[3, 5, 8, 10].map((n) => ({ value: n, label: `${n} 分钟` }))}
          onChange={(chatMinutes) => set({ chatMinutes })}
        />
      </div>
      <div className="field">
        <span>每天最多聊</span>
        <Seg
          value={s.chatDailyMinutes}
          options={[5, 10, 15, 20, 30].map((n) => ({ value: n, label: `${n} 分钟` }))}
          onChange={(chatDailyMinutes) => set({ chatDailyMinutes })}
        />
      </div>
      <p className="hint">
        今天已经聊了 {Math.round(used / 60)} 分钟。
        {used > 0 && (
          <button
            type="button"
            className="link inline"
            onClick={() => void resetUsedTime(child.id).then(() => setUsed(0))}
          >
            重新算
          </button>
        )}
      </p>
      <Toggle
        label={s.lang === 'en' ? '听不懂时帮忙（孩子的语言是英文，不需要）' : `听不懂时用${LANG_LABEL[s.lang]}帮忙`}
        on={s.chatHelp && s.lang !== 'en'}
        onChange={(chatHelp) => set({ chatHelp })}
      />

      <h3>怎样拿 API key</h3>
      <ol className="hint ai-steps">
        <li>
          用电脑或手机打开 <b>console.anthropic.com</b>，注册或登入（这是 Claude API 的网站，跟 claude.ai 的帐号是分开的）。
        </li>
        <li>到 Billing 充值（例如 US$5）。</li>
        <li>建议到 Limits 设定每月的花费上限（例如 US$5），就不会用超过。</li>
        <li>到 API Keys → Create Key，复制，贴到上面按「保存」，再按「测试连接」。</li>
      </ol>
      <p className="hint">
        安全：key 只存在这台手机，不会放进备份，也不会上传到别的地方。聊天时，孩子的名字和说的话会送到
        Anthropic。因为没有自己的伺服器，拿到这台手机的人理论上找得到这个 key，所以请设定花费上限；手机不见了，到
        Console 把 key 删掉就好。
      </p>
    </Section>
  )
}

export function ChatLogSection({ child }: { child: ChildProfile }) {
  const [records, setRecords] = useState<ChatRecord[] | null>(null)

  useEffect(() => {
    let alive = true
    void loadChats().then((r) => alive && setRecords(r))
    return () => {
      alive = false
    }
  }, [])

  const mine = (records ?? []).filter((r) => r.childId === child.id)
  const flagged = mine.filter((r) => r.flagged).length
  const total = mine.reduce((sum, r) => sum + (r.costUsd || 0), 0)

  return (
    <Section title="聊天记录">
      {records === null ? (
        <p className="hint">…</p>
      ) : mine.length === 0 ? (
        <p className="hint">还没有聊天记录。孩子跟小熊聊过以后，每一句都会在这里。</p>
      ) : (
        <>
          {flagged > 0 && (
            <p className="note" data-chat-flagged>
              ⚠️ 有 {flagged} 次聊天里，孩子说了可能需要注意的话（受伤、害怕、不开心……），请看下面标示 ⚠️ 的记录。
            </p>
          )}
          <p className="hint">
            最近 {mine.length} 次，一共大约 {usd(total)}。点一下可以看每一句。
          </p>
          <div className="chat-log-list">
            {mine.map((r) => (
              <details key={r.id} className={`chat-log ${r.flagged ? 'flagged' : ''}`} data-chat-log={r.id}>
                <summary>
                  {r.flagged && '⚠️ '}
                  {formatWhen(r.startedAt)} · {CHAT_TOPIC_BY_ID[r.topic]?.emoji ?? '💬'} · {Math.max(1, Math.round(r.durationSec / 60))} 分钟 · 回答{' '}
                  {r.answers} 次 · ⭐{r.stars} · {usd(r.costUsd || 0)}
                </summary>
                <ul>
                  {r.lines.map((l, i) => (
                    <li key={i} className={`chat-line ${l.who} ${l.flag ? 'flag' : ''}`}>
                      {l.who === 'buddy' ? '🐻 ' : l.who === 'child' ? '🧒 ' : ''}
                      {l.text}
                      {l.tapped && <small>（点图）</small>}
                      {l.help && <span className="chat-line-help"> {l.help}</span>}
                    </li>
                  ))}
                </ul>
                <p className="hint">
                  模型：{r.model}
                  {r.error ? ` · 出过的错：${r.error}` : ''}
                </p>
              </details>
            ))}
          </div>
          <div className="row-actions">
            <button
              type="button"
              className="btn ghost danger"
              onClick={() => {
                if (!window.confirm('确定清除所有聊天记录？')) return
                void clearChats().then(() => setRecords([]))
              }}
            >
              清除聊天记录
            </button>
          </div>
        </>
      )}
    </Section>
  )
}
