import { spawn, spawnSync, type ChildProcess, type SpawnOptions } from 'node:child_process'
import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import { syncBuiltinESMExports } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { test as nodeTest } from 'node:test'
import { assert, test } from 'orca/testing'
import { createWavTranscoder, transcodeToWav, TranscodeError } from './voice-transcode'

type Call = { args: string[]; options: SpawnOptions }

// Runs `script` in Node in place of ffmpeg, with ffmpeg's arguments; the last one is the WAV to write.
function fakeFfmpeg(script: string) {
  const calls: Call[] = []
  return {
    calls,
    spawn: (_command: string, args: string[], options: SpawnOptions): ChildProcess => {
      calls.push({ args, options })
      return spawn(process.execPath, ['-e', script, '--', ...args], options)
    }
  }
}

// A child that ignores everything until the test makes it close.
function stuckChild() {
  const kills: unknown[] = []
  const child = Object.assign(new EventEmitter(), {
    stderr: null,
    kill: (signal: unknown) => kills.push(signal) > 0,
    unref: () => {}
  })
  const spawned = Promise.withResolvers<string>()
  return {
    child,
    kills,
    // Resolves with the conversion's temp folder.
    spawned: spawned.promise,
    spawn: (_command: string, args: string[]): ChildProcess => {
      spawned.resolve(path.dirname(args[args.length - 1]))
      return child as unknown as ChildProcess
    }
  }
}

async function rejection(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise
  } catch (err) {
    if (err instanceof Error) return err
    throw err
  }
  throw new Error('expected a rejection')
}

const argAfter = (args: string[], name: string) => args[args.indexOf(name) + 1]

const WRITE_WAV = "require('fs').writeFileSync(process.argv.at(-1), 'RIFF-wav')"

test('ffmpeg may read only plain audio containers from the one file, hidden, with a size cap', async () => {
  const fake = fakeFfmpeg(WRITE_WAV)
  const wav = await createWavTranscoder({ spawn: fake.spawn, maxBytes: 5000 })(Buffer.from('OggS'), 'voice.ogg')
  assert.equal(wav.toString(), 'RIFF-wav')
  const { args, options } = fake.calls[0]
  const input = args.indexOf('-i')
  for (const name of ['-protocol_whitelist', '-format_whitelist']) {
    assert.ok(args.includes(name) && args.indexOf(name) < input, `${name} must come before the input`)
  }
  assert.equal(argAfter(args, '-protocol_whitelist'), 'file')
  assert.equal(argAfter(args, '-format_whitelist'), 'ogg,mp3,mov,wav,flac,matroska,aac')
  assert.equal(argAfter(args, '-fs'), '5000')
  assert.equal(options.windowsHide, true)
  assert.equal(fs.existsSync(path.dirname(args[input + 1])), false, 'the temp folder is removed')
})

test("the sender's extension is used only when it is a known audio one", async () => {
  const fake = fakeFfmpeg(WRITE_WAV)
  const transcode = createWavTranscoder({ spawn: fake.spawn })
  for (const name of ['Song.MP3', 'list.m3u8', 'list.ffconcat', 'noext']) await transcode(Buffer.from('x'), name)
  assert.deepEqual(
    fake.calls.map((c) => path.basename(argAfter(c.args, '-i'))),
    ['in.mp3', 'in.ogg', 'in.ogg', 'in.ogg']
  )
})

test('a WAV that reached the size cap is refused as too large, not returned cut', async () => {
  const fake = fakeFfmpeg("require('fs').writeFileSync(process.argv.at(-1), Buffer.alloc(1000))")
  const err = await rejection(createWavTranscoder({ spawn: fake.spawn, maxBytes: 1000 })(Buffer.from('x'), 'a.flac'))
  assert.ok(err instanceof TranscodeError)
  assert.match(err.message, /too large/)
})

test("a failed conversion gives a generic reason; ffmpeg's words are the cause, without the temp path", async () => {
  const fake = fakeFfmpeg("process.stderr.write('Error opening ' + process.argv.at(-1)); process.exitCode = 1")
  const err = await rejection(createWavTranscoder({ spawn: fake.spawn })(Buffer.from('x'), 'voice.ogg'))
  assert.equal(err.message, 'ffmpeg could not convert the audio to WAV')
  assert.match(String(err.cause), /^Error opening <temp>.*out\.wav$/)
  assert.equal(String(err.cause).includes(os.tmpdir()), false)
})

test('a missing ffmpeg says so', async () => {
  const missing = (_command: string, args: string[], options: SpawnOptions) => spawn('no-such-ffmpeg-binary', args, options)
  const err = await rejection(createWavTranscoder({ spawn: missing })(Buffer.from('x'), 'voice.ogg'))
  assert.match(err.message, /ffmpeg is not installed/)
})

for (const how of ['abort', 'timeout'] as const) {
  test(`on ${how} ffmpeg is killed and the call ends only when it has closed`, async () => {
    const stuck = stuckChild()
    const abort = new AbortController()
    let settled = false
    const result = rejection(
      createWavTranscoder({ spawn: stuck.spawn, timeoutMs: how === 'timeout' ? 10 : 60_000 })(
        Buffer.from('x'),
        'voice.ogg',
        abort.signal
      )
    ).finally(() => (settled = true))
    const dir = await stuck.spawned
    if (how === 'abort') abort.abort()
    await new Promise((resolve) => setTimeout(resolve, 100))
    assert.deepEqual(stuck.kills, ['SIGKILL'])
    assert.equal(settled, false, 'still waiting for ffmpeg to close')
    assert.equal(fs.existsSync(dir), true)
    stuck.child.emit('close', null)
    assert.match((await result).message, how === 'abort' ? /aborted/ : /timed out after 10 ms/)
    assert.equal(fs.existsSync(dir), false, 'the temp folder is removed')
  })
}

test('an ffmpeg that never exits does not hold the caller past the grace time', async () => {
  const stuck = stuckChild()
  const err = await rejection(
    createWavTranscoder({ spawn: stuck.spawn, timeoutMs: 10, killGraceMs: 20 })(Buffer.from('x'), 'voice.ogg')
  )
  assert.match(err.message, /timed out/)
})

test('a cleanup error does not replace the real error', async () => {
  const fake = fakeFfmpeg('process.exitCode = 1')
  const realRm = fsp.rm
  let left = ''
  fsp.rm = async (target) => {
    left = String(target)
    throw Object.assign(new Error('EBUSY: resource busy or locked'), { code: 'EBUSY' })
  }
  syncBuiltinESMExports()
  try {
    const err = await rejection(createWavTranscoder({ spawn: fake.spawn })(Buffer.from('x'), 'voice.ogg'))
    assert.ok(left, 'the cleanup ran')
    assert.equal(err.message, 'ffmpeg could not convert the audio to WAV')
  } finally {
    fsp.rm = realRm
    syncBuiltinESMExports()
    if (left) await realRm(left, { recursive: true, force: true })
  }
})

const noFfmpeg = spawnSync('ffmpeg', ['-version'], { windowsHide: true }).error ? 'ffmpeg is not installed here' : false

nodeTest('real ffmpeg: converts audio, and refuses a playlist that points to another file', { skip: noFfmpeg }, async () => {
  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'tg-voice-test-'))
  try {
    const make = (name: string) => {
      const file = path.join(dir, name)
      const made = spawnSync('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=d=1', file], { windowsHide: true })
      assert.equal(made.status, 0, String(made.stderr))
      return file
    }
    const wav = await transcodeToWav(fs.readFileSync(make('tone.flac')), 'tone.flac')
    assert.equal(wav.toString('latin1', 0, 4), 'RIFF')
    // 1 s of 16 kHz mono s16.
    assert.ok(wav.length > 31_000 && wav.length < 33_000, `unexpected size ${wav.length}`)

    const other = make('other.ts')
    const playlist = `#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:1,\n${other}\n#EXT-X-ENDLIST\n`
    const err = await rejection(transcodeToWav(Buffer.from(playlist), 'song.m3u8'))
    assert.match(err.message, /could not convert/)
  } finally {
    await fsp.rm(dir, { recursive: true, force: true })
  }
})
