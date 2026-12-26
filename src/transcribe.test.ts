import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { assert, test } from 'orca/testing'
import { isAudioFormatError, transcribeAudio, TranscriptionError, type TranscribeParams } from './transcribe'

type Seen = { path: string; auth: string; contentType: string; body: string }

const KEY = 'sk-test-SECRETKEY987654321'

// One local server per test: answers every request with `status` and `body`, records what it saw.
async function withServer(
  status: number,
  body: string,
  run: (baseUrl: string, seen: Seen[]) => Promise<void>
): Promise<void> {
  const seen: Seen[] = []
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => chunks.push(chunk))
    req.on('end', () => {
      seen.push({
        path: req.url ?? '',
        auth: req.headers.authorization ?? '',
        contentType: req.headers['content-type'] ?? '',
        body: Buffer.concat(chunks).toString('latin1')
      })
      res.writeHead(status, { 'Content-Type': 'application/json' })
      res.end(body)
    })
  })
  const listening = Promise.withResolvers<void>()
  server.listen(0, '127.0.0.1', () => listening.resolve())
  await listening.promise
  try {
    await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, seen)
  } finally {
    const closed = Promise.withResolvers<void>()
    server.close(() => closed.resolve())
    await closed.promise
  }
}

function params(baseUrl: string, overrides: Partial<TranscribeParams> = {}): TranscribeParams {
  return {
    provider: 'openai',
    model: '',
    apiKey: KEY,
    audio: Buffer.from('OggS-fake-opus'),
    fileName: 'voice.ogg',
    mimeType: 'audio/ogg',
    timeoutMs: 5000,
    baseUrl,
    ...overrides
  }
}

// The value of one multipart text field.
function field(body: string, name: string): string | undefined {
  return new RegExp(`name="${name}"\\r\\n\\r\\n([^\\r]*)\\r\\n`).exec(body)?.[1]
}

async function rejection(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise
  } catch (err) {
    return err
  }
  throw new Error('expected a rejection')
}

test('an OpenAI request posts the model, response_format=json, the Bearer key and the audio file', async () => {
  await withServer(200, '{"text":" hello there "}', async (baseUrl, seen) => {
    const text = await transcribeAudio(params(baseUrl))
    assert.equal(text, 'hello there')
    assert.equal(seen[0].path, '/v1/audio/transcriptions')
    assert.equal(seen[0].auth, `Bearer ${KEY}`)
    assert.match(seen[0].contentType, /^multipart\/form-data; boundary=/)
    assert.equal(field(seen[0].body, 'model'), 'gpt-transcribe')
    assert.equal(field(seen[0].body, 'response_format'), 'json')
    assert.match(seen[0].body, /name="file"; filename="voice\.ogg"\r\nContent-Type: audio\/ogg\r\n\r\nOggS-fake-opus\r\n/)
  })
})

test('an OpenRouter request goes to its own path with the chosen model', async () => {
  await withServer(200, '{"text":"ok"}', async (baseUrl, seen) => {
    await transcribeAudio(params(baseUrl, { provider: 'openrouter', model: 'openai/whisper-large-v3-turbo' }))
    assert.equal(seen[0].path, '/api/v1/audio/transcriptions')
    assert.equal(field(seen[0].body, 'model'), 'openai/whisper-large-v3-turbo')
  })
  await withServer(200, '{"text":"ok"}', async (baseUrl, seen) => {
    await transcribeAudio(params(baseUrl, { provider: 'openrouter' }))
    assert.equal(field(seen[0].body, 'model'), 'openai/whisper-large-v3')
  })
})

test('a custom server gets the request at its own base URL, version path kept, no key needed', async () => {
  await withServer(200, '{"text":"local words"}', async (origin, seen) => {
    const text = await transcribeAudio(
      params(`${origin}/v1`, { provider: 'custom', model: 'phonon-2', apiKey: '', fileName: 'voice.wav', mimeType: 'audio/wav' })
    )
    assert.equal(text, 'local words')
    assert.equal(seen[0].path, '/v1/audio/transcriptions')
    assert.equal(seen[0].auth, '')
    assert.equal(field(seen[0].body, 'model'), 'phonon-2')
    assert.equal(field(seen[0].body, 'response_format'), 'json')
  })
})

test('a custom server with no model posts no model field; a bare host posts to /audio/transcriptions', async () => {
  await withServer(200, '{"text":"ok"}', async (origin, seen) => {
    await transcribeAudio(params(`${origin}/`, { provider: 'custom', model: '', apiKey: '' }))
    assert.equal(seen[0].path, '/audio/transcriptions')
    assert.equal(field(seen[0].body, 'model'), undefined)
    assert.equal(seen[0].auth, '')
  })
  // A custom server that does want a key still gets the Bearer header.
  await withServer(200, '{"text":"ok"}', async (origin, seen) => {
    await transcribeAudio(params(`${origin}/v1/`, { provider: 'custom', model: 'm', apiKey: KEY }))
    assert.equal(seen[0].path, '/v1/audio/transcriptions')
    assert.equal(seen[0].auth, `Bearer ${KEY}`)
  })
})

test('a custom provider without a usable URL rejects before any request', async () => {
  for (const baseUrl of [undefined, '', 'not a url', 'ftp://127.0.0.1/x']) {
    const err = await rejection(
      transcribeAudio(params('http://127.0.0.1:9', { provider: 'custom', baseUrl, apiKey: '' }))
    )
    assert.ok(err instanceof TranscriptionError, `not a TranscriptionError for ${baseUrl}`)
    if (err instanceof TranscriptionError) assert.equal(err.status, 0)
  }
})

test('a custom URL with credentials is refused, and no URL error quotes the URL', async () => {
  for (const baseUrl of [
    'http://bob:s3cret@127.0.0.1:9/v1',
    'http://s3cret@127.0.0.1:9/v1',
    'http://bob:s3cret@',
    'example.org?key=s3cret',
    'ftp://127.0.0.1/s3cret'
  ]) {
    const err = await rejection(transcribeAudio(params(baseUrl, { provider: 'custom', apiKey: '' })))
    assert.ok(err instanceof TranscriptionError)
    if (err instanceof TranscriptionError) {
      assert.match(err.message, /^Custom transcription server URL /)
      assert.equal(err.message.includes('s3cret'), false, err.message)
    }
  }
})

test('an IPv6 server is requested by its address without brackets', async () => {
  // Node accepts "[::1]" too; the runtime Orca runs workers in does not, so check what is passed.
  const realRequest = http.request
  const hosts: unknown[] = []
  http.request = ((options: http.RequestOptions) => {
    hosts.push(options.hostname)
    throw new Error('stop here')
  }) as unknown as typeof http.request
  try {
    for (const baseUrl of ['http://[::1]:8080/v1', 'http://127.0.0.1:8080/v1']) {
      await rejection(transcribeAudio(params(baseUrl, { provider: 'custom', apiKey: '' })))
    }
  } finally {
    http.request = realRequest
  }
  assert.deepEqual(hosts, ['::1', '127.0.0.1'])
})

test('isAudioFormatError spots codec rejections, not other failures', () => {
  assert.equal(isAudioFormatError(new TranscriptionError('x error 415: Unsupported Media Type', 415)), true)
  assert.equal(isAudioFormatError(new TranscriptionError('x error 400: only WAV files are supported', 400)), true)
  assert.equal(isAudioFormatError(new TranscriptionError('x error 422: invalid codec ogg/opus', 422)), true)
  assert.equal(isAudioFormatError(new TranscriptionError('x error 400: model not found', 400)), false)
  assert.equal(isAudioFormatError(new TranscriptionError('x error 401: bad key', 401)), false)
  assert.equal(isAudioFormatError(new TranscriptionError('x error 500: boom', 500)), false)
  assert.equal(isAudioFormatError(new TranscriptionError('timed out', 0)), false)
  assert.equal(isAudioFormatError(new Error('415 whatever')), false)
})

test('a 401 becomes a TranscriptionError with status 401, the provider reason and no key', async () => {
  const body = JSON.stringify({ error: { message: `Incorrect API key provided: ${KEY}` } })
  await withServer(401, body, async (baseUrl) => {
    const err = await rejection(transcribeAudio(params(baseUrl)))
    assert.ok(err instanceof TranscriptionError, 'not a TranscriptionError')
    if (!(err instanceof TranscriptionError)) return
    assert.equal(err.status, 401)
    assert.match(err.message, /^OpenAI error 401: Incorrect API key provided/)
    assert.ok(!err.message.includes(KEY), 'the error message holds the key')
  })
})

test('an answer that is not JSON, or has no text, is an error rather than an empty transcript', async () => {
  for (const body of ['<html>Bad gateway</html>', '{"result":"hi"}', 'null']) {
    await withServer(200, body, async (baseUrl) => {
      const err = await rejection(transcribeAudio(params(baseUrl)))
      assert.ok(err instanceof TranscriptionError, `not a TranscriptionError for ${body}`)
    })
  }
})
