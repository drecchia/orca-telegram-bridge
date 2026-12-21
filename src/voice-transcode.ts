// WAV conversion for transcription servers that take WAV only. OpenAI's own API
// accepts OGG/Opus as Telegram sends it, but "OpenAI-compatible" only fixes the
// endpoint shape: audio.cpp without its audio_decode frontend, whisper.cpp-style
// servers and some self-hosted endpoints want PCM WAV. ffmpeg is a soft dependency;
// when it is missing the caller gets a clear error instead of a failed request.
import { spawn } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export type VoiceTranscoder = (audio: Buffer, fileName: string, signal?: AbortSignal) => Promise<Buffer>

const FFMPEG_TIMEOUT_MS = 60_000

// 16 kHz mono s16 PCM: what speech-to-text models expect.
const FFMPEG_ARGS = ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y']

function runFfmpeg(args: string[], signal?: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Audio conversion aborted'))
      return
    }
    const child = spawn('ffmpeg', [...FFMPEG_ARGS, ...args], { stdio: ['ignore', 'ignore', 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk: Buffer) => {
      stderr = (stderr + chunk.toString('utf8')).slice(-2000)
    })
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      reject(new Error(`ffmpeg timed out after ${FFMPEG_TIMEOUT_MS} ms`))
    }, FFMPEG_TIMEOUT_MS)
    const onAbort = () => {
      child.kill('SIGKILL')
      reject(new Error('Audio conversion aborted'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
    child.on('error', (err) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      reject(
        (err as NodeJS.ErrnoException).code === 'ENOENT'
          ? new Error('ffmpeg is not installed or not on PATH; this transcription server needs WAV audio')
          : new Error(`ffmpeg failed to start: ${err.message}`)
      )
    })
    child.on('close', (code) => {
      clearTimeout(timer)
      signal?.removeEventListener('abort', onAbort)
      if (code === 0) resolve('')
      else reject(new Error(`ffmpeg could not convert the audio to WAV${stderr.trim() ? `: ${stderr.trim()}` : ''}`))
    })
  })
}

export const transcodeToWav: VoiceTranscoder = async (audio, fileName, signal) => {
  const dir = await mkdtemp(path.join(os.tmpdir(), 'tg-voice-'))
  try {
    const inPath = path.join(dir, `in${path.extname(fileName).toLowerCase() || '.ogg'}`)
    const outPath = path.join(dir, 'out.wav')
    await writeFile(inPath, audio)
    await runFfmpeg(['-i', inPath, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', outPath], signal)
    return await readFile(outPath)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
