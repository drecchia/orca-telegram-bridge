// Checks on the custom transcription server's base URL, shared by the panel and the worker.
import type { VoiceProvider } from './protocol'

export type VoiceUrlProblem = 'empty' | 'invalid' | 'credentials'

export function parseVoiceUrl(raw: string): { url: URL; problem: null } | { url: null; problem: VoiceUrlProblem } {
  const text = raw.trim()
  if (!text) return { url: null, problem: 'empty' }
  let url: URL
  try {
    url = new URL(text)
  } catch {
    return { url: null, problem: 'invalid' }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return { url: null, problem: 'invalid' }
  if (url.username || url.password) return { url: null, problem: 'credentials' }
  return { url, problem: null }
}

// Where the saved API key may go. A key is kept only while this stays the same: it must not reach a
// custom server it was not typed for. OpenAI and OpenRouter count as one, as before 'custom'.
export function voiceKeyDestination(provider: VoiceProvider, baseUrl: string): string {
  if (provider !== 'custom') return 'hosted'
  return `custom ${parseVoiceUrl(baseUrl).url?.origin ?? baseUrl.trim()}`
}

// Plain http to another machine: the audio and the key can be read on the way.
export function sendsUnencrypted(raw: string): boolean {
  const { url } = parseVoiceUrl(raw)
  if (url?.protocol !== 'http:') return false
  return !(url.hostname === 'localhost' || url.hostname === '[::1]' || /^127\.\d+\.\d+\.\d+$/.test(url.hostname))
}
