# Changelog

## [0.22.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.21.0...v0.22.0) (2026-12-26)


### Features

* **files:** pass videos, round videos and GIFs to the Orca bot ([29bfb24](https://github.com/drecchia/orca-telegram-bridge/commit/29bfb2454054c2382125a8937d5ad75b8a199bf4))
* **files:** pass videos, round videos and GIFs to the Orca bot ([22e8a2f](https://github.com/drecchia/orca-telegram-bridge/commit/22e8a2f916e1da650b90d07158167aa8aec586e8))
* **voice:** add custom OpenAI-compatible transcription provider ([75a8a7d](https://github.com/drecchia/orca-telegram-bridge/commit/75a8a7deba5bf8f744a9a890a92d7c6db36f8b97))
* **voice:** custom OpenAI-compatible transcription provider (audio.cpp) ([9561c99](https://github.com/drecchia/orca-telegram-bridge/commit/9561c9939f6fb564baad29dc0530578bf8a05f92))
* **voice:** retry WAV-only transcription servers via ffmpeg ([bb6f765](https://github.com/drecchia/orca-telegram-bridge/commit/bb6f7654d9751534f7248fae7b1570b504be527e))


### Bug Fixes

* **files:** keep the question when a replied-to file is too big; name and size-limit fixes for videos ([ad4fd13](https://github.com/drecchia/orca-telegram-bridge/commit/ad4fd1366584d8a79e22814fb62f932a902eaf80))
* **voice:** convert only for custom servers and keep each API key to its server ([2cedc1f](https://github.com/drecchia/orca-telegram-bridge/commit/2cedc1f5176962351a368aaf55e1858160d584b7))
* **voice:** harden the ffmpeg conversion and the custom server URL ([ca7e8a5](https://github.com/drecchia/orca-telegram-bridge/commit/ca7e8a5b87f822909ea05a39db445ccdf902fa8e))

## [0.21.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.20.0...v0.21.0) (2026-12-19)


### Features

* **tasks:** /tasks command to browse and act on the Orca bot's tasks from Telegram ([824405e](https://github.com/drecchia/orca-telegram-bridge/commit/824405ee9491e19681c7726d7db643f31a12d443))
* **tasks:** /tasks command to browse the Orca bot's tasks ([87a8bf3](https://github.com/drecchia/orca-telegram-bridge/commit/87a8bf3d747a9d432a2055714a14344e37c9f816))
* **tasks:** answer a task's question from Telegram ([c67f0a7](https://github.com/drecchia/orca-telegram-bridge/commit/c67f0a7ebbee853858d502378849d644be33ac54))
* **tasks:** Done and Cancel of open tasks via the bot ([75cecc0](https://github.com/drecchia/orca-telegram-bridge/commit/75cecc0dab7ce8e32da884d019e8cf532017c164))
* **tasks:** question options list and linked workers in the detail ([b6115ed](https://github.com/drecchia/orca-telegram-bridge/commit/b6115ed37e184f7b8ed0a7bba206d6dbfbfd4030))
* **tasks:** rich buttons in content and table layouts ([f4019d3](https://github.com/drecchia/orca-telegram-bridge/commit/f4019d3341fb2fce69bf5551b94d1ba7aa2e8741))
* **tasks:** send /tasks screens as Telegram rich messages ([1320c9f](https://github.com/drecchia/orca-telegram-bridge/commit/1320c9f42e84cb0a386c953db358dd77e82f2919))
* **tasks:** task detail with an activity timeline ([2b5ed78](https://github.com/drecchia/orca-telegram-bridge/commit/2b5ed78425a917bdf4594ca4a8283c18b99f93cb))


### Bug Fixes

* **tasks:** gate relayed answers and Done/Cancel on chat; no false "owner" claim ([e32d033](https://github.com/drecchia/orca-telegram-bridge/commit/e32d033e2cbfb6dd1ad3d2feb5c93aecbadf883b))

## [0.20.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.19.0...v0.20.0) (2026-12-12)


### Features

* **files:** handle a Telegram album as one turn with one reply ([b343fea](https://github.com/drecchia/orca-telegram-bridge/commit/b343feaaaac5115fcaafd963066dfafcb0e02eac))
* **files:** handle a Telegram album as one turn with one reply ([8c765ef](https://github.com/drecchia/orca-telegram-bridge/commit/8c765efd1ad21cb60f794f44068c988a2e34e6dd))


### Bug Fixes

* **files:** address review of album batching ([2713131](https://github.com/drecchia/orca-telegram-bridge/commit/2713131faeffb3b7da55e99f36ff7c2f22975d0f))
* **files:** keep chat order and every caption of an album ([da4e346](https://github.com/drecchia/orca-telegram-bridge/commit/da4e346120475f072e78c1c453dbe2ba3b5d346c))

## [0.19.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.18.0...v0.19.0) (2026-12-10)


### Features

* **groups:** hand an admin's replied-to attachment to the Orca bot ([68f6ddd](https://github.com/drecchia/orca-telegram-bridge/commit/68f6ddd8e280c91fdc0605fea1c1380895b92c44))
* **groups:** hand an admin's replied-to attachment to the Orca bot ([9b3460b](https://github.com/drecchia/orca-telegram-bridge/commit/9b3460b96a4e9a36b26e309705383db1813e7699))


### Bug Fixes

* **groups:** accept a bare [@mention](https://github.com/mention) reply and cap image documents at 20 MB ([3a847cd](https://github.com/drecchia/orca-telegram-bridge/commit/3a847cd73800998022c4929fbadbfdc257f434a4))
* **groups:** run the admin lookup in the chat queue and name voice files by the sent attachment ([243da2d](https://github.com/drecchia/orca-telegram-bridge/commit/243da2d9696fd5841762f891744b2d2769093d45))

## [0.18.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.17.3...v0.18.0) (2026-12-05)


### Features

* **panel:** show the panel in Orca's UI language (en, pt-BR, es, zh-CN) ([#32](https://github.com/drecchia/orca-telegram-bridge/issues/32)) ([1844fb5](https://github.com/drecchia/orca-telegram-bridge/commit/1844fb5839f4585526547a0da89a5285283f7f0e))


### Bug Fixes

* tell bots to answer in the chat, not via orchestration reply ([ca5da5a](https://github.com/drecchia/orca-telegram-bridge/commit/ca5da5a5a6ae64d3c01dec23a6585ae3f947485d))
* tell bots to answer in the chat, not via orchestration reply ([ac5f666](https://github.com/drecchia/orca-telegram-bridge/commit/ac5f666e3fdf3696f2a2257c53667d5a8ea6fc9c))

## [0.17.3](https://github.com/drecchia/orca-telegram-bridge/compare/v0.17.2...v0.17.3) (2026-12-02)


### Bug Fixes

* stop mirroring Orca-side prompts and internal notes to Telegram ([#30](https://github.com/drecchia/orca-telegram-bridge/issues/30)) ([f843f84](https://github.com/drecchia/orca-telegram-bridge/commit/f843f841fb5a41eb393f7d242583255be11af82e))

## [0.17.2](https://github.com/drecchia/orca-telegram-bridge/compare/v0.17.1...v0.17.2) (2026-11-27)


### Bug Fixes

* count listed groups apart from people on the bridge card ([#25](https://github.com/drecchia/orca-telegram-bridge/issues/25)) ([9ca4687](https://github.com/drecchia/orca-telegram-bridge/commit/9ca4687b99e060322b8e76751e4592b4729d9125))

## [0.17.1](https://github.com/drecchia/orca-telegram-bridge/compare/v0.17.0...v0.17.1) (2026-11-26)


### Bug Fixes

* rewrite plugin description for the catalog ([#21](https://github.com/drecchia/orca-telegram-bridge/issues/21)) ([50f900b](https://github.com/drecchia/orca-telegram-bridge/commit/50f900b63d0d8d0d4e5f0adb91cc9d376f8781fd))

## [0.17.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.16.0...v0.17.0) (2026-11-26)


### Features

* add catalog screenshots ([#19](https://github.com/drecchia/orca-telegram-bridge/issues/19)) ([d4eea63](https://github.com/drecchia/orca-telegram-bridge/commit/d4eea63f6adb713bcfb1e17847600e5b7169ee42))

## [0.16.0](https://github.com/drecchia/orca-telegram-bridge/compare/v0.15.5...v0.16.0) (2026-11-26)


### Features

* add catalog cover and update install for catalog listing ([#15](https://github.com/drecchia/orca-telegram-bridge/issues/15)) ([bf6affe](https://github.com/drecchia/orca-telegram-bridge/commit/bf6affead2deb2f1a18122f0dd10e0716fcc5f50))
* batch group learning mode messages in a file per group ([#16](https://github.com/drecchia/orca-telegram-bridge/issues/16)) ([1ea285a](https://github.com/drecchia/orca-telegram-bridge/commit/1ea285af370472ff44690ea4320c669415c939e5)), closes [#14](https://github.com/drecchia/orca-telegram-bridge/issues/14)

## [0.15.5](https://github.com/drecchia/orca-telegram-bridge/compare/v0.15.4...v0.15.5) (2026-11-26)


### Bug Fixes

* offer an unlisted group in the panel to allow, like a blocked user ([#12](https://github.com/drecchia/orca-telegram-bridge/issues/12)) ([05a2c59](https://github.com/drecchia/orca-telegram-bridge/commit/05a2c59e23ccf7fd3ed0abd31fac8059e66a1a61))

## [0.15.4](https://github.com/drecchia/orca-telegram-bridge/compare/v0.15.3...v0.15.4) (2026-11-26)


### Bug Fixes

* show group ID and privacy-mode cause when group messages never arrive ([#9](https://github.com/drecchia/orca-telegram-bridge/issues/9)) ([d88c69c](https://github.com/drecchia/orca-telegram-bridge/commit/d88c69c3b3aaccbf0ec41570fa5846bdead200ab))

## [0.15.3](https://github.com/drecchia/orca-telegram-bridge/compare/v0.15.2...v0.15.3) (2026-11-26)


### Bug Fixes

* restricted bridge can be saved with no allowed ID ([#5](https://github.com/drecchia/orca-telegram-bridge/issues/5)) ([3af7cfe](https://github.com/drecchia/orca-telegram-bridge/commit/3af7cfec4344f4eb4a91d2c87fb88319a2345b2d))
