# SPEC: Voice messages (transcription per bridge)

**Date:** 2026-11-25
**Status:** implemented in 0.6.0 (providers OpenRouter + OpenAI, everything per bridge, no transcript echo, voice + audio files); custom provider, WAV retry and the voice key rule added after 0.21.0

## Goal
Telegram voice messages (and audio files) are ignored today: Orca bots run agent CLIs that take
text only, so the plugin must transcribe the audio and send the text. Each bridge can turn this on
and choose its own provider, model and API key.

## Behavior
- A bridge with **Voice messages** on transcribes an incoming `voice` (OGG/Opus) or `audio`
  (mp3, m4a, ogg, wav, flac, webm…) message, then dispatches the text like a typed message,
  prefixed `[Voice message, transcribed]` (a caption, when present, comes first).
- Provider endpoints, all OpenAI-compatible `POST …/audio/transcriptions` (multipart, `file` + `model`,
  `response_format=json`):
  - OpenRouter: `https://openrouter.ai/api/v1/audio/transcriptions`, default model `openai/whisper-large-v3`.
  - OpenAI: `https://api.openai.com/v1/audio/transcriptions`, default model `gpt-transcribe`
    (`whisper-1` shuts down 2027-02-26).
  - Custom: any OpenAI-compatible server at the bridge's `voiceBaseUrl` (OpenAI-SDK style `…/v1`),
    e.g. a local audio.cpp `audiocpp_server` on `http://127.0.0.1:8080/v1`. The API key is optional
    (no `Authorization` header when empty). The model is the server's own id; no `model` field is sent
    when it is empty, but some servers, such as audio.cpp, require it. Plain `http://` is allowed; to
    another machine the panel warns that the audio and the key travel unencrypted. A URL that is empty,
    not http(s), or has a user name or password is refused: the panel blocks Save while voice is on, and
    the worker answers a voice message with the reason and sends no request. Errors and logs never quote the URL; the exported diagnostics show only its origin and path.
  - No language hint is sent (auto-detect; the two APIs name the field differently).
- "OpenAI-compatible" fixes the endpoint shape, not the codecs: OpenAI and OpenRouter accept `ogg`
  as sent by Telegram and never get a converted file, but custom servers like audio.cpp without its
  `audio_decode` frontend want WAV. The file goes as sent first; when a custom server refuses it with
  HTTP 400, 415 or 422 and it is not WAV already, it goes once more as 16 kHz mono WAV made by ffmpeg
  (`voice-transcode.ts`, a soft dependency). Nothing is remembered: a WAV-only server refuses each
  message once before the retry. The status is not read for its meaning, because servers word it
  differently; so another 400 (a wrong model) also costs one conversion. If the conversion fails, the
  sender gets the server's reason first, then the conversion's.
- The conversion reads only ogg, mp3, m4a/mp4, wav, flac, webm and aac, and only the downloaded file:
  a playlist that points to other files is refused. A WAV of 25 MB or more (about 13 minutes) is refused
  as too large, never sent cut. The sender gets a short reason; ffmpeg's own output goes only to the log,
  without the temp folder's path. An aborted or timed-out ffmpeg is killed, and the chat goes on after at
  most 5 more seconds even if it does not exit.
- The bridge's HTTP proxy, when set, is used for the transcription call too, except for an `http://` server URL.
- Voice off, or on without an API key for OpenRouter or OpenAI: the sender gets a short localized reply that voice
  messages are not enabled for this bot; nothing reaches the Orca bot.
- Transcription failure (HTTP error, timeout, empty text, file over 20 MB, Telegram's download cap for bots): a short localized
  reply with the reason, a warn log with details; nothing reaches the Orca bot.
- No transcript echo to Telegram. The transcript is never logged (only duration, bytes, model, ms).
- The API key is a secret (`voiceKey.<bridgeId>`), redacted from logs/exports like the bot token,
  deleted when the bridge is removed. It is also deleted by a save that moves the provider to or from
  `custom`, or changes the origin of the custom URL, unless that save brings a new key: a key never
  reaches a custom server it was not typed for. If the delete fails, the save fails. Between OpenRouter
  and OpenAI the key is kept. The panel shows a key as saved only while the draft keeps its destination,
  and says when saving deletes it.
- Provider, URL, model and key are read together when a message is handled, so a save during the
  download cannot send the old key to the new server.
- Switching to or from `custom` in the panel empties the model; going back restores the saved one.
- Access rules, group rules and the per-chat queue apply exactly as for text.

## API / Interface
- `BridgeConfig`: `voiceEnabled`, `voiceProvider: 'openrouter' | 'openai' | 'custom'`, `voiceModel` (''
  = provider default), `voiceBaseUrl` (custom only), `hasVoiceKey`.
- `SaveConfigInput`: optional `voiceEnabled`, `voiceProvider`, `voiceModel`, `voiceBaseUrl`,
  `voiceApiKey` (empty keeps the saved key, except as above), `clearVoiceKey`.
- Defaults for new, migrated and older stored bridges: off, `openrouter`, `''`, no URL, no key.

## Acceptance Criteria
1. [x] A voice message on a bridge with voice on reaches its Orca bot as the transcribed text. (worker tests, fake transcriber)
2. [x] OpenRouter and OpenAI requests go to the right URL with the right model and key. (transcribe tests, local server)
3. [x] Voice off / no key (OpenRouter, OpenAI) / provider error: the sender gets a clear reply; nothing is dispatched.
4. [x] The voice API key never appears in logs, exports or panel state.
5. [x] Panel: the voice options appear only while the switch is on; Save sends them.
6. [x] `orca plugin test` (151) and `orca plugin check` pass; tsc shows no new error (12 older type-only errors remain).
7. [x] A custom server gets the request at its own URL, with key and model only when set. (transcribe tests)
8. [x] A custom server that refuses the file gets it once more as WAV; OpenAI and OpenRouter never do. (worker tests)
9. [x] The conversion reads only the downloaded audio file, refuses a too large WAV and leaves no temp files. (voice-transcode tests)
10. [x] A saved key never reaches another custom server, also when a save happens during a download. (worker tests)
11. [x] Panel: an unusable custom URL blocks Save with a reason; plain http to another machine shows a warning. (panel tests)
12. [ ] A voice message transcribed by a real `audiocpp_server`.

## Out of Scope
- Video notes, Groq, transcript echo, text-to-speech replies, a managed local server (the custom
  provider covers user-run servers; spawning audio.cpp itself is future work).
