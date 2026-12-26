// Speech-to-text for Telegram voice messages. OpenRouter, OpenAI and any custom
// OpenAI-compatible server all speak `POST /audio/transcriptions` and answer `{ text }`.
import http from 'node:http'
import https from 'node:https'
import type { VoiceProvider } from './protocol'
import { createProxyAgent, resolveProxyUrl, trustedCaCertificates } from './telegram-api'
import { parseVoiceUrl, type VoiceUrlProblem } from './voice-url'

export const DEFAULT_VOICE_MODELS: Record<VoiceProvider, string> = {
  openrouter: 'openai/whisper-large-v3',
  openai: 'gpt-transcribe',
  // A custom server names its own model; '' leaves the choice to it.
  custom: ''
}

const PROVIDER_URLS: Record<Exclude<VoiceProvider, 'custom'>, string> = {
  openrouter: 'https://openrouter.ai/api/v1/audio/transcriptions',
  openai: 'https://api.openai.com/v1/audio/transcriptions'
}

// The smaller of the two providers' upload limits.
export const MAX_TRANSCRIBE_BYTES = 25 * 1024 * 1024

export class TranscriptionError extends Error {
  // HTTP status, or 0 for transport errors, timeouts and unreadable answers.
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'TranscriptionError'
    this.status = status
  }
}

export type TranscribeParams = {
  provider: VoiceProvider
  // '' uses the provider's default model (custom: the server's own default or none).
  model: string
  // '' for a custom server that needs no key; the Authorization header is then omitted.
  apiKey: string
  audio: Buffer
  fileName: string
  mimeType: string
  proxyUrl?: string
  timeoutMs: number
  signal?: AbortSignal
  // 'custom': the API base URL (…/v1), from the bridge's voiceBaseUrl. Other providers:
  // replaces the provider's origin (scheme + host + port), for tests.
  baseUrl?: string
}

export type Transcriber = (params: TranscribeParams) => Promise<string>

// These reach the Telegram sender and the URL may hold secrets: they never quote it.
const CUSTOM_URL_ERRORS: Record<VoiceUrlProblem, string> = {
  empty: 'Custom transcription server URL is not set',
  invalid: 'Custom transcription server URL is not a valid http:// or https:// URL',
  credentials: 'Custom transcription server URL must not contain a user name or password'
}

function providerUrl(provider: VoiceProvider, baseUrl?: string): URL {
  if (provider === 'custom') {
    // OpenAI-SDK convention: the configured base already carries the version path
    // (http://127.0.0.1:8080/v1), so only /audio/transcriptions is appended.
    const { url: base, problem } = parseVoiceUrl(baseUrl ?? '')
    if (problem) throw new TranscriptionError(CUSTOM_URL_ERRORS[problem], 0)
    const prefix = base.pathname.replace(/\/+$/, '')
    return new URL(`${prefix}/audio/transcriptions${base.search}`, base.origin)
  }
  const url = new URL(PROVIDER_URLS[provider])
  if (!baseUrl) return url
  const base = new URL(baseUrl)
  return new URL(`${url.pathname}${url.search}`, base.origin)
}

function multipartBody(
  fields: Record<string, string>,
  file: { field: string; fileName: string; mimeType: string; data: Buffer }
): { body: Buffer; contentType: string } {
  const boundary = `----OrcaTgVoice${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const chunks: Buffer[] = []
  for (const [name, value] of Object.entries(fields)) {
    chunks.push(Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${name}"\r\n\r\n${value}\r\n`, 'utf8'))
  }
  const fileName = file.fileName.replace(/["\r\n\\]/g, '_')
  chunks.push(
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${file.field}"; filename="${fileName}"\r\nContent-Type: ${file.mimeType}\r\n\r\n`,
      'utf8'
    )
  )
  chunks.push(file.data)
  chunks.push(Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'))
  return { body: Buffer.concat(chunks), contentType: `multipart/form-data; boundary=${boundary}` }
}

// A short reason from a provider's error body: `{ error: { message } }`, `{ error: "..." }` or `{ message }`.
function providerMessage(raw: string): string {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return raw.replace(/\s+/g, ' ').trim()
  }
  if (parsed && typeof parsed === 'object') {
    const err = 'error' in parsed ? parsed.error : undefined
    if (err && typeof err === 'object' && 'message' in err && typeof err.message === 'string') return err.message
    if (typeof err === 'string') return err
    if ('message' in parsed && typeof parsed.message === 'string') return parsed.message
  }
  return raw.replace(/\s+/g, ' ').trim()
}

function scrub(text: string, apiKey: string): string {
  const short = text.slice(0, 200)
  return apiKey ? short.split(apiKey).join('<redacted>') : short
}

export function transcribeAudio(params: TranscribeParams): Promise<string> {
  const { provider, apiKey, timeoutMs, signal } = params
  const model = params.model.trim() || DEFAULT_VOICE_MODELS[provider]
  let url: URL
  try {
    url = providerUrl(provider, params.baseUrl)
  } catch (err) {
    return Promise.reject(err)
  }
  // A custom server with no configured model gets no model field; the fixed providers
  // always have their default.
  const fields: Record<string, string> = { response_format: 'json' }
  if (model) fields.model = model
  const { body, contentType } = multipartBody(fields, {
    field: 'file',
    fileName: params.fileName,
    mimeType: params.mimeType,
    data: params.audio
  })
  const secure = url.protocol === 'https:'
  const proxyUrl = secure ? resolveProxyUrl(params.proxyUrl) : undefined
  const label = provider === 'openai' ? 'OpenAI' : provider === 'custom' ? 'Custom endpoint' : 'OpenRouter'

  return new Promise<string>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new TranscriptionError('Transcription aborted', 0))
      return
    }
    let agent: https.Agent | undefined
    try {
      agent = proxyUrl ? createProxyAgent(proxyUrl, timeoutMs, signal, trustedCaCertificates()) : undefined
    } catch (err) {
      reject(new TranscriptionError(err instanceof Error ? err.message : String(err), 0))
      return
    }
    // Plain http for a custom server on localhost (audio.cpp, whisper.cpp) or a test server's baseUrl.
    const request: typeof https.request = secure ? https.request : http.request
    const req = request(
      {
        // Orca's worker runtime looks up "[::1]" as a name, so an IPv6 address goes without brackets;
        // the proxy's CONNECT target needs them.
        hostname: agent ? url.hostname : url.hostname.replace(/^\[|\]$/g, ''),
        port: url.port || (secure ? 443 : 80),
        path: `${url.pathname}${url.search}`,
        method: 'POST',
        agent,
        ca: secure ? trustedCaCertificates() : undefined,
        headers: {
          // A custom server may need no key at all (local audio.cpp): send no header then.
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
          'Content-Type': contentType,
          'Content-Length': body.length
        }
      },
      (res) => {
        const status = res.statusCode ?? 0
        const chunks: Buffer[] = []
        res.on('data', (chunk: Buffer) => chunks.push(chunk))
        res.on('error', (err) => reject(new TranscriptionError(`${label} response error: ${err.message}`, status)))
        res.on('close', () => {
          if (!res.complete) reject(new TranscriptionError(`${label} closed the connection early`, status))
        })
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8')
          if (status < 200 || status >= 300) {
            const reason = scrub(providerMessage(raw), apiKey)
            reject(new TranscriptionError(`${label} error ${status}${reason ? `: ${reason}` : ''}`, status))
            return
          }
          let parsed: unknown
          try {
            parsed = JSON.parse(raw)
          } catch {
            reject(new TranscriptionError(`${label} returned no JSON: ${scrub(raw, apiKey)}`, status))
            return
          }
          const text = parsed && typeof parsed === 'object' && 'text' in parsed ? parsed.text : undefined
          if (typeof text !== 'string') {
            reject(new TranscriptionError(`${label} returned no text`, status))
            return
          }
          resolve(text.trim())
        })
      }
    )

    const fail = (err: TranscriptionError) => {
      reject(err)
      req.destroy(err)
    }
    const onAbort = () => fail(new TranscriptionError('Transcription aborted', 0))
    signal?.addEventListener('abort', onAbort, { once: true })
    req.setTimeout(timeoutMs, () => fail(new TranscriptionError(`${label} timed out after ${timeoutMs} ms`, 0)))
    req.on('error', (err) => {
      reject(err instanceof TranscriptionError ? err : new TranscriptionError(`${label} request failed: ${err.message}`, 0))
    })
    req.on('close', () => signal?.removeEventListener('abort', onAbort))
    req.end(body)
  })
}
