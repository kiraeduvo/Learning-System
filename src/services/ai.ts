// AI 聊天：从手机直接呼叫 Claude（Anthropic 官方 SDK）
//
// - API key 只存在这台手机里（家长区输入，chatStore.ts），不放进备份、不放进 GitHub、不放进 APK。
// - 没有自己的伺服器，所以 SDK 要开 dangerouslyAllowBrowser：只适合自己家里用。
//   拿到这台手机的人理论上找得到 key，所以请在 Anthropic Console 设定每月花费上限。
// - 回答用结构化输出（JSON，格式在 core/chat.ts 的 REPLY_SCHEMA），effort 用 low（聊天要快）。
// - Opus / Sonnet 被安全检查拒绝时，伺服器自动改用别的模型回答（fallbacks: 'default'）；Haiku 没有这个功能。
// - 万一 API 不接受这些设定（400），这次打开 app 都改用最简单的请求（纯文字），聊天还是可以继续。
// - SDK 第一次聊天才载入，不会让 app 打开变慢。

import type Anthropic from '@anthropic-ai/sdk'
import { REPLY_SCHEMA, type ChatMessage } from '../core/chat'
import type { ChatModel } from '../core/types'

export type { ChatModel }

export interface ChatModelDef {
  id: ChatModel
  label: string
  /** 家长区的说明 */
  note: string
  /** 美元 / 一百万 tokens（估计费用用；缓存写入是输入的 1.25 倍） */
  price: { input: number; output: number; cacheRead: number }
  /** 被安全检查拒绝时，伺服器自动改用别的模型（Haiku 不支援） */
  fallback: boolean
}

export const CHAT_MODELS: ChatModelDef[] = [
  {
    id: 'claude-opus-5-5',
    label: 'Claude Opus 5.5',
    note: '最聪明（默认）',
    price: { input: 4, output: 20, cacheRead: 0.2 },
    fallback: true,
  },
  {
    id: 'claude-sonnet-5-5',
    label: 'Claude Sonnet 5.5',
    note: '费用大约一半',
    price: { input: 2, output: 10, cacheRead: 0.1 },
    fallback: true,
  },
  {
    id: 'claude-haiku-5-5',
    label: 'Claude Haiku 5.5',
    note: '最快、最便宜',
    price: { input: 0.1, output: 0.5, cacheRead: 0.01 },
    fallback: false,
  },
]

export const DEFAULT_CHAT_MODEL: ChatModel = 'claude-opus-5-5'

export function chatModelDef(id: string): ChatModelDef {
  return CHAT_MODELS.find((m) => m.id === id) ?? CHAT_MODELS[0]
}

export function isChatModel(v: unknown): v is ChatModel {
  return CHAT_MODELS.some((m) => m.id === v)
}

export interface ChatUsage {
  input: number
  output: number
  cacheRead: number
  cacheWrite: number
}

export const NO_USAGE: ChatUsage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 }

export function addUsage(a: ChatUsage, b: ChatUsage): ChatUsage {
  return {
    input: a.input + b.input,
    output: a.output + b.output,
    cacheRead: a.cacheRead + b.cacheRead,
    cacheWrite: a.cacheWrite + b.cacheWrite,
  }
}

/** 估计的费用（美元） */
export function costUsd(model: string, u: ChatUsage): number {
  const p = chatModelDef(model).price
  return (u.input * p.input + u.cacheWrite * p.input * 1.25 + u.cacheRead * p.cacheRead + u.output * p.output) / 1e6
}

export interface ChatTurnResult {
  /** AI 回答的文字（结构化输出时是 JSON） */
  text: string
  /** 被安全检查拒绝了（换了模型也一样） */
  refused: boolean
  /** 回答到一半被 max_tokens 切断 */
  truncated: boolean
  /** 真正回答的模型 */
  model: string
  usage: ChatUsage
}

export type AiErrorKind =
  | 'auth'
  | 'billing'
  | 'permission'
  | 'model'
  | 'rateLimit'
  | 'busy'
  | 'network'
  | 'timeout'
  | 'badRequest'
  | 'aborted'
  | 'other'

export class AiError extends Error {
  readonly kind: AiErrorKind
  constructor(kind: AiErrorKind, message: string) {
    super(message)
    this.kind = kind
    this.name = 'AiError'
  }
}

type Sdk = typeof import('@anthropic-ai/sdk').default

let sdk: Sdk | null = null
let client: { key: string; c: Anthropic } | null = null
/** API 不接受结构化输出 / beta 功能时（400），这次打开 app 都用最简单的请求 */
let plainMode = false
let lastBadRequest = ''

async function getClient(key: string): Promise<Anthropic> {
  if (client && client.key === key) return client.c
  if (!sdk) sdk = (await import('@anthropic-ai/sdk')).default
  // 小孩不会等太久：25 秒没回应就算了，只重试一次
  const c = new sdk({ apiKey: key, dangerouslyAllowBrowser: true, timeout: 25_000, maxRetries: 1 })
  client = { key, c }
  return c
}

export function toAiError(e: unknown): AiError {
  if (e instanceof AiError) return e
  const msg = e instanceof Error ? e.message : String(e)
  const A = sdk
  if (!A) return new AiError('other', msg)
  if (e instanceof A.APIUserAbortError) return new AiError('aborted', msg)
  if (e instanceof A.APIConnectionTimeoutError || e instanceof A.RequestTimeoutError) return new AiError('timeout', msg)
  if (e instanceof A.APIConnectionError) return new AiError('network', msg)
  if (e instanceof A.AuthenticationError) return new AiError('auth', msg)
  if (e instanceof A.PaymentRequiredError) return new AiError('billing', msg)
  if (e instanceof A.PermissionDeniedError) return new AiError('permission', msg)
  if (e instanceof A.NotFoundError) return new AiError('model', msg)
  if (e instanceof A.RateLimitError) return new AiError('rateLimit', msg)
  if (e instanceof A.BadRequestError) {
    // 余额不够也是 400
    return new AiError(/credit balance|billing/i.test(msg) ? 'billing' : 'badRequest', msg)
  }
  if (e instanceof A.InternalServerError) return new AiError('busy', msg)
  if (e instanceof A.APIError && e.status === 402) return new AiError('billing', msg)
  return new AiError('other', msg)
}

/** 给家长看的错误说明 */
export function aiErrorText(e: AiError): string {
  switch (e.kind) {
    case 'auth':
      return 'API key 不对（或已经被删除）。请到家长区重新输入。'
    case 'billing':
      return 'Anthropic 账户没有余额了：请到 console.anthropic.com 的 Billing 充值。'
    case 'permission':
      return '这个 API key 没有权限用这个模型。'
    case 'model':
      return '找不到这个模型：请到家长区换一个模型试试。'
    case 'rateLimit':
      return '请求太多了（或到了花费上限），等一下再试。'
    case 'busy':
      return 'Claude 现在很忙，等一下再试。'
    case 'network':
      return '连不上网络：请检查 Wi-Fi 或数据。'
    case 'timeout':
      return '等太久没有回应，再试一次。'
    case 'badRequest':
      return `请求有问题：${e.message}`
    case 'aborted':
      return '已经取消。'
    default:
      return `出了问题：${e.message}`
  }
}

/** 家长区显示：API 有没有拒绝过这些设定 */
export function aiDiagnostics(): { plainMode: boolean; lastBadRequest: string } {
  return { plainMode, lastBadRequest }
}

export interface ChatRequest {
  key: string
  model: ChatModel
  system: string
  messages: ChatMessage[]
}

function toParams(messages: ChatMessage[]): Anthropic.MessageParam[] {
  return messages.map((m): Anthropic.MessageParam =>
    m.role === 'user' ? { role: 'user', content: m.content } : { role: 'assistant', content: m.content },
  )
}

function result(msg: Anthropic.Message | Anthropic.Beta.BetaMessage): ChatTurnResult {
  // 一定要先看 stop_reason：被拒绝时 content 可能是空的，或只有一半
  const parts: string[] = []
  for (const block of msg.content) {
    if (block.type === 'text') parts.push(block.text)
  }
  const u = msg.usage
  return {
    text: parts.join(''),
    refused: msg.stop_reason === 'refusal',
    truncated: msg.stop_reason === 'max_tokens',
    model: msg.model,
    usage: {
      input: u.input_tokens,
      output: u.output_tokens,
      cacheRead: u.cache_read_input_tokens ?? 0,
      cacheWrite: u.cache_creation_input_tokens ?? 0,
    },
  }
}

async function request(c: Anthropic, req: ChatRequest, plain: boolean, signal?: AbortSignal): Promise<ChatTurnResult> {
  // 回答很短，但模型会先想一下（thinking 也算在 max_tokens 里），所以给多一点空间
  const base = { model: req.model, max_tokens: 4096, system: req.system, messages: toParams(req.messages) }
  if (plain) return result(await c.messages.create(base, { signal }))

  const output_config = {
    effort: 'low' as const,
    format: { type: 'json_schema' as const, schema: REPLY_SCHEMA },
  }
  if (chatModelDef(req.model).fallback) {
    return result(
      await c.beta.messages.create(
        {
          ...base,
          cache_control: { type: 'ephemeral' },
          output_config,
          betas: ['server-side-fallback-2026-07-01'],
          fallbacks: 'default',
        },
        { signal },
      ),
    )
  }
  // Haiku：effort 低的时候可以不先想，回答更快（Opus 一定会先想一下）
  return result(
    await c.messages.create(
      { ...base, cache_control: { type: 'ephemeral' }, output_config, thinking: { type: 'disabled' } },
      { signal },
    ),
  )
}

/** 问 AI 一次（小熊的下一句话） */
export async function chatTurn(req: ChatRequest, signal?: AbortSignal): Promise<ChatTurnResult> {
  let c: Anthropic
  try {
    c = await getClient(req.key)
  } catch (e) {
    // SDK 载入失败（例如更新 app 时旧的档案不见了）
    throw new AiError('other', e instanceof Error ? e.message : String(e))
  }
  try {
    return await request(c, req, plainMode, signal)
  } catch (e) {
    const err = toAiError(e)
    if (err.kind !== 'badRequest' || plainMode) throw err
    // API 不接受结构化输出 / beta 功能：改用最简单的请求再试一次
    lastBadRequest = err.message
    plainMode = true
    try {
      return await request(c, req, true, signal)
    } catch (e2) {
      throw toAiError(e2)
    }
  }
}
