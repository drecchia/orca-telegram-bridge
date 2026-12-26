// WAV conversion for transcription servers that take WAV only. OpenAI's own API
// accepts OGG/Opus as Telegram sends it, but "OpenAI-compatible" only fixes the
// endpoint shape: audio.cpp without its audio_decode frontend, whisper.cpp-style
// servers and some self-hosted endpoints want PCM WAV. ffmpeg is a soft dependency;
// when it is missing the caller gets a clear error instead of a failed request.
import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process'
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { MAX_TRANSCRIBE_BYTES } from './transcribe'

export type VoiceTranscoder = (audio: Buffer, fileName: string, signal?: AbortSignal) => Promise<Buffer>

// Replaced by tests only.
export type WavTranscoderOptions = {
  spawn?: (command: string, args: string[], options: SpawnOptions) => ChildProcess
  timeoutMs?: number
  // How long a killed ffmpeg may take to exit before the caller stops waiting for it.
  killGraceMs?: number
  maxBytes?: number
}

// The message goes to the Telegram sender, so it stays generic; `cause` (ffmpeg's own words)
// only reaches the log.
export class TranscodeError extends Error {
  constructor(message: string, cause?: string) {
    super(message, cause ? { cause } : undefined)
    this.name = 'TranscodeError'
  }
}

const FFMPEG_TIMEOUT_MS = 60_000
const FFMPEG_KILL_GRACE_MS = 5_000

const FFMPEG_ARGS = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y']

// The file comes from a Telegram sender: only plain audio containers, read from the one local file.
// Without this a playlist (HLS, concat) makes ffmpeg open other local or network paths.
const FFMPEG_INPUT_ARGS = [
  '-protocol_whitelist',
  'file',
  '-format_whitelist',
  'ogg,mp3,mov,wav,flac,matroska,aac'
]

// ffmpeg also picks a format by extension, so the sender's own is used only when listed here.
const INPUT_EXTENSIONS = new Set(['.ogg', '.oga', '.opus', '.mp3', '.m4a', '.mp4', '.aac', '.wav', '.flac', '.webm'])

function inputExtension(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase()
  return INPUT_EXTENSIONS.has(ext) ? ext : '.ogg'
}

// The temp folder's path holds the OS user name.
function hideTempPath(text: string): string {
  return text.split(os.tmpdir()).join('<temp>')
}

function runFfmpeg(args: string[], options: WavTranscoderOptions, signal?: AbortSignal): Promise<void> {
  const timeoutMs = options.timeoutMs ?? FFMPEG_TIMEOUT_MS
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new TranscodeError('Audio conversion aborted'))
      return
    }
    const child = (options.spawn ?? spawn)('ffmpeg', [...FFMPEG_ARGS, ...args], {
      stdio: ['ignore', 'ignore', 'pipe'],
      windowsHide: true
    })
    let stderr = ''
    child.stderr?.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString('utf8')).slice(-2000)
    })
    let stopReason: TranscodeError | null = null
    let killTimer: NodeJS.Timeout | undefined
    const settle = (err: TranscodeError | null) => {
      clearTimeout(timer)
      clearTimeout(killTimer)
      signal?.removeEventListener('abort', onAbort)
      if (err) reject(err)
      else resolve()
    }
    // Settles on 'close': until ffmpeg exits, Windows keeps its files locked and the temp folder
    // cannot be removed. The grace timer keeps a process that never exits from blocking the chat.
    const stop = (reason: TranscodeError) => {
      if (stopReason) return
      stopReason = reason
      killTimer = setTimeout(() => {
        child.stderr?.destroy()
        child.unref()
        settle(reason)
      }, options.killGraceMs ?? FFMPEG_KILL_GRACE_MS)
      child.kill('SIGKILL')
    }
    const timer = setTimeout(() => stop(new TranscodeError(`ffmpeg timed out after ${timeoutMs} ms`)), timeoutMs)
    const onAbort = () => stop(new TranscodeError('Audio conversion aborted'))
    signal?.addEventListener('abort', onAbort, { once: true })
    child.on('error', (err) => {
      // A failed kill also lands here; 'close' or the grace timer ends that case.
      if (stopReason) return
      settle(
        (err as NodeJS.ErrnoException).code === 'ENOENT'
          ? new TranscodeError('ffmpeg is not installed or not on PATH; this transcription server needs WAV audio')
          : new TranscodeError('ffmpeg failed to start', hideTempPath(err.message))
      )
    })
    child.on('close', (code) => {
      if (stopReason) settle(stopReason)
      else if (code === 0) settle(null)
      else settle(new TranscodeError('ffmpeg could not convert the audio to WAV', hideTempPath(stderr.trim())))
    })
  })
}

export function createWavTranscoder(options: WavTranscoderOptions = {}): VoiceTranscoder {
  const maxBytes = options.maxBytes ?? MAX_TRANSCRIBE_BYTES
  return async (audio, fileName, signal) => {
    let dir: string | null = null
    try {
      dir = await mkdtemp(path.join(os.tmpdir(), 'tg-voice-'))
      const inPath = path.join(dir, `in${inputExtension(fileName)}`)
      const outPath = path.join(dir, 'out.wav')
      await writeFile(inPath, audio)
      // 16 kHz mono s16 PCM: what speech-to-text models expect. -fs stops the file from growing.
      const output = ['-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', '-fs', String(maxBytes), outPath]
      await runFfmpeg([...FFMPEG_INPUT_ARGS, '-i', inPath, ...output], options, signal)
      // At -fs ffmpeg cuts the file and still exits 0, so a file that reached it is not whole.
      if ((await stat(outPath)).size >= maxBytes) {
        throw new TranscodeError(`the audio is too large: converted to WAV it passes ${Math.floor(maxBytes / 1024 / 1024)} MB`)
      }
      return await readFile(outPath)
    } catch (err) {
      if (err instanceof TranscodeError) throw err
      throw new TranscodeError(
        'Audio conversion failed on a temporary file',
        hideTempPath(err instanceof Error ? err.message : String(err))
      )
    } finally {
      // Best effort: a cleanup error must not replace the result or the real error.
      if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }).catch(() => {})
    }
  }
}

export const transcodeToWav: VoiceTranscoder = createWavTranscoder()
