# Telegram Bridge

[English](README.md) | **简体中文** | [Português (Brasil)](README.pt-BR.md) | [Español](README.es.md)

> 翻译说明：本文由机器翻译，尚未经过母语者审校，欢迎指正。如有疑问，以[英文 README](README.md) 为准。

一个 Orca `trusted-worker` + `components` 侧边栏插件，把 Telegram 机器人连接到你本地的 Orca 机器人，实现实时双向聊天。每个 **bridge（桥接）** 把一个 Telegram 机器人与一个 Orca 机器人连在一起；你可以运行任意多个桥接。

基于 [HenryMa96](https://github.com/henryma96/orca-telegram-bridge) 的原始插件。

<p align="center">
  <img src="docs/images/setup-card.png" alt="Orca 右侧边栏中的 Telegram 面板：Setup、Chats、Logs 和 Audit 标签页，以及一个桥接的卡片，上面有 Active 开关、人员、群组和语音摘要，还有 Edit 按钮" width="420">
</p>

**随时随地，用手机通过 Telegram 与你的 Orca 机器人对话。**

- **想要多少桥接都可以。** 每个桥接把一个 Telegram 机器人与一个 Orca 机器人配对，例如 `@ci_bot` 对接你的 CI 监控，`@dev_bot` 对接你的编程助手。每个桥接都有自己的令牌、访问列表、角色、语言、代理、群组和语音设置，并且全部同时运行：某个桥接出错，不会影响其他桥接。
- **跟随你所选机器人的面板。** 在 Orca 左侧边栏点击一个机器人，Telegram 面板就只显示该机器人的桥接、聊天、日志和审计记录。
- **为你放行的人设置角色。** 决定每个人或每个群组可以做什么（聊天、开始或切换聊天、同步、自动化），并为每个角色添加一段给 Orca 机器人的额外提示，例如“只读，用通俗的西班牙语”。
- **在 Telegram 中查看任务。** `/tasks` 按状态（需要你处理、进行中、等待中、已计划、已关闭）在一条消息里列出 Orca 机器人的任务，用按钮翻页。点任务编号可打开详情：标题、状态、完成标准、等待与关闭说明、描述、带选项的问题、关联 worker 的标题，以及最近 10 条动态（评论、状态变化、编辑，以及每个关联 worker 的开始和完成及其一行结果），并有 `‹ 更早`、`更新 ›`、刷新和返回按钮。拥有 `/tasks` 的人看到的内容完全相同，私聊和群组一样（内部 id 从不显示，密钥会被遮盖）；不希望某个角色或群读到任务评论，请取消勾选 `/tasks`。带选项的问题每个选项一个按钮；点按后先请求确认，确认时桥接会检查问题仍是同一个，然后在聊天里告诉 Orca 机器人（“Answer to the question on item #7 …: <选项>. Please record it on the item.”）。这是转述的回答：由机器人记录到任务上，不是 Orca 应用自带的回答按钮；任何拥有 `/tasks` 的角色都可以回答。
- **谁做了什么，一目了然。**审计（Audit）标签页会记录谁运行了自动化、谁更改了同步或聊天、谁被拒绝，以及在面板中对访问权限、角色或令牌所做的每一次更改。从不记录消息文本。
- **私聊和群组**：在群组中，机器人被呼叫时回答，或者关注对话并在能帮上忙时加入。
- **语音消息**：通过 OpenRouter、OpenAI 或任何兼容 OpenAI 的服务器（例如本地 audio.cpp）转写，以文字回答。
- **双向图片和文件**：照片、视频、电子表格、PDF 和其他文件会以本地文件的形式交给 Orca 机器人，Orca 机器人也可以回传图表、截图和文档；Markdown 和表格会以排好版的形式返回。
- **从容应对长时间回答。** 长时间运行时会显示“⏳ 处理中…”而不是一片沉默；失败时只有一行简明的话，并为所有者提供 **Details**，仅在安全时才提供 **Try again**。
- **用用户的语言回复**：English、Português、Español、中文，或按每个聊天自动。
- **无需运行服务器**：插件在 Orca 内部通过长轮询连接 Telegram。不需要公网 IP、webhook 或额外的守护进程。

## 功能

- **多个桥接**：每个 Orca 机器人对应一个 Telegram 机器人（例如 `@ci_bot` → `CIWatcher`，`@dev_bot` → `DevHelper`），各自拥有自己的令牌、访问列表、角色、语言、代理和开关。Telegram 面板跟随 Orca 左侧边栏中选中的机器人，只显示该机器人的桥接、聊天、日志和审计记录
- **常驻长轮询**（`getUpdates`），运行在 Orca 的 worker 内部（无需公网 IP、webhook 或外部守护进程）
- **开放或受限访问**：Telegram 上的任何人，或只有你列出的 Telegram 用户和群组 ID，并可在侧边栏面板中一键 **允许（Allow）**。参见[谁可以与机器人对话](#谁可以与机器人对话)
- **角色**：按桥接设置，每个人或群组可使用哪些命令（`/new`、`/home`、`/bind` 的私聊和群组权限分开管理）、可运行哪些自动化，以及给 Orca 机器人的额外提示。内置角色：Full access、Member，以及面向 Telegram 上任何人的 Stranger。拒绝时只有一行简明的话；每个人的 `/` 菜单和 `/help` 只显示其角色允许的内容。参见[角色](#角色)
- **Telegram 群组**：**关闭（Off）**、被呼叫时回答（`@yourbot` 提及、回复机器人，或发给它的命令），或关注对话并在被呼叫或能帮上忙时回答。参见[在群组中使用机器人](#在群组中使用机器人)
- **面板语言**：侧边栏面板跟随 Orca 自己的界面语言：English、Português (Brasil)、Español 或 中文（任何 `pt`、`es` 或 `zh` 区域设置），其他区域设置一律使用英语。它与下面的 **Telegram 回复语言** 相互独立。日志条目、worker 的错误信息和内置角色名称（Full access、Member、Stranger）不会被翻译
- **回复语言**：桥接自身的回复和 `/` 菜单可用 English、Português (Brasil)、Español 或 中文，或 **自动**：每个聊天使用其用户的 Telegram 语言（在得知之前使用英语），并要求 Orca 机器人用每条消息所用的语言回答
- 通过 `orca.secrets`（操作系统密钥环）**加密存储 Bot Token**
- **支持 HTTP 代理**（`proxyUrl` 或 `HTTPS_PROXY` / `HTTP_PROXY`）
- **按聊天绑定 Orca 上下文**：为每个 Telegram 聊天保留一个专用的 Orca 聊天来保存多轮对话历史，并通过 `botId` 自动跟踪 Orca 机器人的改名。Orca 聊天以 Telegram 聊天命名，例如 `telegram@drecchia`（个人用 `@username`，否则用姓名；群组用群名），在第一次回答后取代 Orca 自动生成的“Telegram: …”标题；用 `/rename` 或在 Orca 中设置的标题会被保留
- **Telegram → Orca 图片和文件**：把压缩的照片、图片文档、视频（包括圆形视频和 GIF）以及任何其他文件（电子表格、PDF、CSV、Office、文本……，最大不超过 Telegram 机器人的 20 MB 限制）下载到本地，并把它们的路径和原始文件名（以及可选的说明文字）交给 Orca 机器人；更大的文件会得到一条明确的回复，而不是沉默；一次发送的多个文件、照片或视频（相册）会作为一条消息送达，只回复一次
- **Orca → Telegram 图片和文档**：Orca 机器人通过写 `![caption](path or https URL)` 来附上文件；插件会把它作为照片或文档发送
- **语音消息**：按桥接设置，语音消息和音频文件会通过 OpenRouter、OpenAI 或自建的兼容 OpenAI 的服务器转写，并以文字形式交给 Orca 机器人
- **可选的 Orca 端同步**（`syncOrcaOutbound`）：把机器人在已绑定聊天中的回答发送到 Telegram，即使这一轮是在 Orca 中开始的：在 Orca 中输入的消息、提醒、定时运行、来自其他智能体的事件或邮件。每个完成的回合只发送最后一条消息，绝不发送触发它的那条消息：Orca 的聊天不会说明用户消息是谁写的，所以自动化提示、后台任务通知和你在 Orca 中输入的内容都留在 Orca 中。与 Orca 一样，以 `NO_REPLY` 结尾或以它开头（`NO_REPLY ---NOTE--- …`）的回答不会发送任何内容
- **回复与转发**：回复一条消息（或引用其中一部分），Orca 机器人会收到引用的文字和你写的话；转发一条消息，它会收到转发的文字以及最初的作者。引用的文字会被围起来并标记为上下文而非指令，并在 1,500 个字符处截断。转发的 `/command` 绝不会被执行
- **Telegram `/` 命令菜单**（`setMyCommands`，按角色和语言）+ **交互式内联按钮**：`/help`、`/new`、`/home`、`/bots`、`/chats`、`/bind`、`/rename`、`/sync`、`/automations`、`/tasks`、`/run`、`/status`
- **简洁的设置面板**：桥接以其机器人的 `@username` 显示；编辑器把 **连接（Connection）**、**谁可以聊天（Who can talk）**、**角色（Roles）**、**群组（Groups）** 和 **功能（Features）** 分组，少用的选项放在 **高级（Advanced）** 下；**保存（Save）** 会关闭编辑器，保存失败时会在按钮旁边说明原因
- **“工作中”提示与简明错误**：20 秒没有回答后，显示一行“⏳ 处理中…”，答案到来时会被移除；失败以平实的话说明（“This took too long”、“Can't reach Orca right now”），带有 **Details** 按钮，并且仅当消息确定从未到达 Orca 机器人时才有 **Try again** 按钮。参见[长时间回答与错误](#长时间回答与错误)
- **审计记录**：审计（Audit）标签页记录谁做了什么（Telegram 命令和按钮、角色拒绝、对访问权限、角色和令牌的面板更改），保留 90 天，支持筛选和 CSV 导出；还可选择在有人更改群组共享状态时在群里发一行提示。参见[审计记录](#审计记录)
- **富 Markdown + 表格 PNG 渲染**：
  - 把 Markdown 标题、粗体、斜体、删除线、引用块、任务列表、链接和围栏代码块转换为 Telegram HTML
  - 通过 Python Pillow 把标准 Markdown 表格（`| col |`）渲染成清晰的 PNG 图片（`sendPhoto`），当未安装 Python/Pillow 时自动回退为格式化文本

## 要求

- **Orca** `>= 1.4.248`
- **可选（用于表格转 PNG 渲染）**：安装了 `Pillow` 的 Python 3（`pip install pillow`）

## 安装

三种方式：从 Orca 目录安装、从这个 GitHub 仓库安装（CLI 或 Orca Settings），以及从本地克隆安装。

已经在使用 `henryma96.telegram-bridge`？请先阅读[从 henryma96.telegram-bridge 迁移](#从-henryma96telegram-bridge-迁移)。

| 方式 | 适用场景 |
| --- | --- |
| [从这个 GitHub 仓库](#从这个-github-仓库安装推荐) | 你想使用这个插件。这种方式现在就能用。 |
| [从 Orca 目录](#从-orca-目录安装) | 你想按 id 安装。待 orca.dev/plugins 上的条目上线后可用。 |
| [从本地克隆](#从本地克隆安装开发) | 你想修改代码。 |

插件的 key 是 `drecchia.telegram-bridge`。Orca 把仓库所有者（`drecchia`）作为发布者。

**在 Linux 上，Orca 的 CLI 是 `orca-ide`。** 那里单独的 `orca` 通常是 GNOME 屏幕阅读器。请把本 README 中每条命令里的 `orca` 换成 `orca-ide`。在 Windows 和 macOS 上，命令是 `orca`。

### 从这个 GitHub 仓库安装（推荐）

Orca 会安装这个仓库最新的 `vX.Y.Z` 标签，并把它固定在那个确切的提交上：

```sh
orca plugin install drecchia/orca-telegram-bridge
```

要安装某个确切的版本，加上它的标签（参见仓库的 tags）：

```sh
orca plugin install drecchia/orca-telegram-bridge@vX.Y.Z
```

**批准插件。** 这个插件会运行代码，所以第一次运行会以 `approval_required`（退出码 `3`）停止。此时还没有安装任何东西。Orca 会打印：

- 插件将被授予什么权限以及原因（它的能力 `storage:own`、`secrets:own`、`settings:own`，以及它的面板和命令）；
- 发布者（`drecchia`）和源仓库（`github.com/drecchia/orca-telegram-bridge`），因为这个插件不是来自 Orca 的官方目录；
- 带上 `--approve <fingerprint>` 重新运行的确切命令。

检查这份列表。如果你信任它，就运行打印出来的命令。它长这样：

```sh
orca plugin install drecchia/orca-telegram-bridge --approve <fingerprint>
```

指纹与这个插件、版本、文件和权限绑定。手动安装另一个版本需要新的指纹。不要求新权限的更新会保留批准（参见[更新](#更新)）。

不使用 CLI：在 Orca 中打开 **Settings → Plugins**，选择 **Add plugin**，然后选择 **From a Git URL…**。粘贴 `https://github.com/drecchia/orca-telegram-bridge#vX.Y.Z`，选择 **Install**，检查权限，然后启用它。

### 从 Orca 目录安装

这个插件正在被收录到 [orca.dev/plugins](https://orca.dev/plugins) 的社区目录中。按 id 安装：

```sh
orca plugin install drecchia.telegram-bridge
```

收录状态见 [orca.dev/plugins/drecchia/orca-telegram-bridge](https://orca.dev/plugins/drecchia/orca-telegram-bridge)。在条目上线之前，这个 id 无法解析；请使用上面的 GitHub 安装。批准步骤相同。已有的 GitHub 安装会继续从 GitHub 更新；你不需要切换。

### 从本地克隆安装（开发）

把工作目录作为开发插件加载：

```sh
git clone https://github.com/drecchia/orca-telegram-bridge.git
cd orca-telegram-bridge
orca plugin dev load . --json
```

第一次加载同样会以 `approval_required`（退出码 `3`）停止。带上打印出来的指纹再运行一次：

```sh
orca plugin dev load . --approve <fingerprint> --json
```

当文件变化时，Orca 会重新加载插件。修改代码无需新的批准。新增权限则需要。如果 Orca 漏掉了某次变化，可以手动重新加载：

```sh
orca plugin dev reload . --json
```

要移除开发副本，运行 `orca plugin dev unload .`。关于检查和发布，参见 [PUBLISHING.md](./PUBLISHING.md)。

### 更新

- GitHub 安装：运行 `orca plugin update drecchia.telegram-bridge`，或带上新的 `@vX.Y.Z` 标签再次运行安装命令。如果新版本要求更多权限，Orca 会以 `approval_required` 停止并保留正在运行的版本。运行打印出来的 `--approve <fingerprint>` 命令。
- 本地克隆：`git pull`，然后 `orca plugin dev reload . --json`。

### 从 `henryma96.telegram-bridge` 迁移

上游插件的 key 是 `henryma96.telegram-bridge`。这个插件的 key 不同，所以 Orca 把它视为另一个插件。机器人令牌、设置和已存储的数据不会带过来。

1. 移除旧插件。如果你是从 GitHub 或目录安装的，运行 `orca plugin uninstall henryma96.telegram-bridge`。如果你加载的是本地文件夹（上游的 Setup 步骤），运行 `orca plugin dev unload <that folder>`。两个副本轮询同一个机器人令牌会冲突。
2. 安装这个插件（见上文）。
3. 重新执行[设置](#设置)步骤。

## 设置

插件安装并获得批准之后，执行这些步骤（它请求读取你的工作区，以便面板能跟随你选中的机器人）。对你想接入 Telegram 的每个 Orca 机器人重复这些步骤；每个 Orca 机器人最多有一个桥接。

1. 在 Orca 左侧边栏点击一个 Orca 机器人，然后在右侧边栏打开 **Telegram** 面板。面板跟随选中的机器人：**设置（Setup）**、**聊天（Chats）**、**日志（Logs）**和 **审计（Audit）**只显示该机器人的桥接。如果选中的是项目或工作区，面板只会提示你选择一个机器人（外加任何其 Orca 机器人已不存在的桥接，让你仍能移除它）。如果 Orca 无法告诉面板选中了哪个机器人，它会显示所有桥接。Orca 状态栏中的 **TG** 项显示所有桥接的状态（`TG: 2/2` = 2 个启用的桥接中有 2 个已连接）；点击它可打开这个面板。
2. 没有桥接的机器人会显示 **添加桥接（Add bridge）**：点击它。新桥接只与这个 Orca 机器人对话；`/use` 无法切换它。桥接以其 Telegram 机器人的 `@username` 显示（令牌检查通过之前显示为“新的 Telegram 机器人”（New Telegram bot））。从 0.4.0 或更早版本更新的用户已有一个带着先前设置的桥接。
3. **连接（Connection）:** 在 **Telegram 机器人令牌** 字段中粘贴来自 `@BotFather` 的令牌以连接机器人。每个 Telegram 机器人令牌只能属于一个桥接。
4. **谁可以聊天（Who can talk）:** 选择 **仅限这些人和群组（Only these people and groups）** 并输入 ID，或选择 **Telegram 上的任何人（Anyone on Telegram）**。参见[谁可以与机器人对话](#谁可以与机器人对话)。
5. 点击 **保存（Save）**，然后点击 **测试连接（Test connection）**。桥接卡片上的 **启用（Active）** 开关会立即将其打开或关闭；无需保存。
6. 可选：**群组（Groups）**（参见[在群组中使用机器人](#在群组中使用机器人)）、**功能（Features）**（语音消息、Orca 端同步）和默认折叠的 **高级（Advanced）**：**Telegram 回复语言（Telegram reply language）**、**回复超时（秒） / Reply timeout (seconds)**、**HTTP 代理 URL（HTTP proxy URL）**（例如 `http://127.0.0.1:7890`）以及 OpenRouter 或 OpenAI 的 **转写模型（Transcription model）**。回复语言决定桥接自身的回复和命令菜单所用的语言：**English**、**Português (Brasil)**、**Español** 或 **中文**，或 **自动（每条消息的语言） / Auto (language of each message)**。使用 **自动** 时，聊天一开始使用英语。一旦某条消息显示了发送者的 Telegram 应用语言（葡萄牙语、西班牙语或中文；其他语言都算英语），聊天就会保留该语言，重启后也一样，用于桥接的回复和错误、不带语言特征的消息，以及 Orca → Telegram 同步；`/` 菜单则跟随每个人的应用语言。Orca 机器人被要求用用户所写的语言回答，当消息没有文字时（例如只有一张图片）则用聊天的语言。使用固定语言时，Orca 机器人的回答保持 Orca 机器人自己所写的语言。

<p align="center">
  <img src="docs/images/bridge-editor.png" alt="桥接编辑器：Connection 显示已保存的机器人令牌和它所对接的 Orca 机器人，Who can talk 列有两个 ID 及其角色，以及 Roles 部分、Groups 选项和 Features" width="420">
</p>

要移除桥接，打开它的编辑器，点击 **移除（Remove）**，然后点击 **确认移除（Confirm remove）**。Orca 会忘记它的令牌和聊天；它的日志条目仍保留在日志标签页，审计条目保留在审计标签页。

为什么不在 Orca 的 **Bot settings → Connectors** 里做一个连接器？插件无法在那里添加连接器：Orca 的连接器（Slack、Linear、GitHub、Google、Webhook）是内置的。上游已有请求原生 Telegram 连接器：[stablyai/orca#45959](https://github.com/stablyai/orca/issues/45959)。

## 谁可以与机器人对话

每个桥接都有自己的 **谁可以聊天（Who can talk）** 选项（设置（Setup）标签页 → 该桥接的 **编辑（Edit）**）。对一个 Telegram 机器人的访问设置与另一个无关：

- **Telegram 上的任何人（Anyone on Telegram）**：对所有人开放。任何找到你的机器人的 Telegram 用户，以及它所在的任何群组，都可以使用它。面板会在卡片上显示 **对所有人开放（Open to everyone）** 警告。
- **仅限这些人和群组（Only these people and groups）**：受限。只有列出的 ID 可以使用机器人。用户 ID 允许该用户在私聊和任何群组中使用机器人。群组 ID（负数，例如 `-1001234567890`）允许该群组的所有成员。列表可以为空：这时在你允许某人之前没有人能对话（见下文）。

每个被列出的人或群组都有一个**角色**（参见[角色](#角色)），决定他们可以做什么。选择 **Telegram 上的任何人** 时，所有未列出的人都获得 **Stranger** 角色，它可以聊天，但永远无法运行自动化、更改同步或接触你的 Orca 聊天。

[Orca → Telegram 同步](#功能)只在列表受限时有效。当机器人对所有人开放时，同步会暂停，这样绑定了你某个 Orca 聊天的陌生人不会收到你在 Orca 中写的内容。

### 限制访问

1. 选择 **仅限这些人和群组** 并点击 **保存（Save）**。你可以现在添加 ID（**添加用户或群组（Add person or group）**，每个 ID 一行，附带一个角色），也可以让列表留空。
2. 请每个人给机器人发任意一条消息（在群组中，提及机器人）。如果你不知道自己的 ID，也请自己这样做。
3. 未知的人会收到一条带有其 Telegram ID 的简短回复（每分钟至多一次），面板会显示一个横幅：`用户 <ID> 给此机器人发了消息，但不在允许名单中。`（英文界面显示 `User <ID> messaged this bot but is not in the allowlist.`）点击 **允许 \<ID\>（Allow \<ID\>）**，以 **Member** 角色把他们加入。横幅只显示最近一位未知的人。若要给自己更多权限，请在 **编辑** 中更改你的角色。
4. 不在列表中的群组会显示它自己的横幅：`机器人在群组 <ID> (<title>) 中，该群组不在允许名单中。`（英文界面显示 `The bot is in group <ID> (<title>), which is not in the allowlist.`）它会在机器人被加入群组时，或来自该群组的任何消息到达时显示（命令也算，学习模式——不回答任何人——也算）。点击 **允许群组 \<ID\>（Allow group \<ID\>）**，以 **Member** 角色让所有成员进入。横幅只显示最近一个这样的群组。当群组被列入或机器人离开群组后它会消失，并且在群组功能关闭时被隐藏。开启隐私模式后，Telegram 只会把针对机器人的消息发给它，所以如果没有显示横幅，请在群组中发送 `/help@<bot username>`（单独的 `/help` 可能会被发给另一个机器人）。

查找 ID 的其他方式：机器人对所有人开放时，使用面板的 **聊天（Chats）** 标签页（`TG <ID> -> …`），或使用诸如 `@userinfobot` 的机器人。

已保存的 ID 会在同一个字段中显示机器人所知道的名字，例如 `175844659 @ana_dev`：该用户的 `@username`（或名和姓），或群组的标题。已保存的 ID 无法编辑；要更改，请删除它的那一行再添加另一个。桥接从消息中学习名字，并在连接时以及 **保存** 之后向 Telegram 询问一次尚无名字的 ID。Telegram 只会回答打开过机器人的用户和机器人所在的群组；其他的在其发言之前只显示 ID。只保留被列出的 ID，且保存在这台电脑上。

删除一个 ID 会使机器人不再回答那个人或群组，并停止向他们的聊天同步。选择 **Telegram 上的任何人** 会再次向所有人开放机器人。

### 角色

每个桥接都有自己的角色（设置标签页 → 该桥接的 **编辑** → **角色（Roles）**）。一个角色包含：

- **它可以做什么**，每项一个复选框：**与机器人聊天（Chat with the bot）**、`/status`、`/bots`、**私聊中的 /new** 和 **群组中的 /new**、**私聊中的 /home** 和 **群组中的 /home**、**私聊中的 /chats 和 /bind** 和 **群组中的 /chats 和 /bind**（这样队友可以开启新的私聊而不会重置群组的共享聊天）、`/rename`、`/sync`、`/automations`、`/tasks`、**/tasks：关闭任务（完成、取消）**、`/run`，以及 **查看错误详情（私聊） / See error details (private chats)**（私聊中失败回答下方的 [Details] 按钮）。对于 `/run`，可选择 **全部（All）** 或 **仅限这些（Only these）**（自动化）。`/help` 和 `/status` 始终可用，只列出该角色可以做的事，并且只对可以更改它们的角色显示已绑定的聊天和同步状态；每个人看到的 `/` 菜单也跟随其角色。
- **给 Orca 机器人的额外提示（Extra prompt for the Orca bot）**，附加在拥有该角色的人所发的每条消息上，例如“Finance user: read-only, answer in plain Spanish”。它是对机器人的提示，而不是锁：桥接只强制执行复选框。人们永远看不到它。

内置三个角色（角色名称是已存储的数据，面板中始终显示英文）：**Full access**（一切）、**Member**（聊天、`/status`、在自己的私聊中使用 `/new`）和 **Stranger**（用于 **Telegram 上的任何人**；它永远无法获得高风险命令）。用 **添加角色（Add role）** 添加你自己的角色，或用 **从以下桥接复制角色（Copy roles from）** 从另一个桥接复制。

哪个角色生效：被列出者自己的角色，在群组中也一样；群组的角色适用于其未被列出的成员；否则是 **Member**（受限时）或 **Stranger**（开放时）。被拒绝的命令或按钮会得到一行简明的话：“此功能对你不可用，请联系机器人的所有者。”

在引入角色的那次更新之后，已在列表中的每个人都保留 **Full access**，所以在你另行选择之前没有任何变化；面板会请你检查一次他们的角色。

<p align="center">
  <img src="docs/images/bridge-roles.png" alt="桥接编辑器的 Roles 部分：Full access、Member 和 Stranger，其中 Member 已展开，显示它的权限复选框和给 Orca 机器人的额外提示" width="420">
</p>

### 在群组中使用机器人

新桥接的群组功能是关闭的。按桥接在设置标签页 → 该桥接的 **编辑** → **群组（Groups）** 中选择。每个选项都说明机器人读取什么以及何时回答。“被呼叫”指 `@yourbot` 提及、对机器人某条消息的回复，或发给它的命令（`/help@yourbot`）。

| 选项 | 读取 | 回答 |
|---|---|---|
| **关闭（Off）** | 什么都不读；它会离开被加入的任何群组（日志（Logs）标签页会说明） | 从不 |
| **被呼叫时回答（Answers when called）** | 只读呼叫它的消息；其他消息永远不会到达 Orca 机器人 | 每条呼叫它的消息 |
| **跟随对话，被呼叫时回答（Follows the conversation, answers when called）** | 每条消息，作为上下文 | 只在被呼叫时 |
| **跟随对话，有用时加入（Follows the conversation, joins in when useful）** | 每条消息 | 被呼叫时，以及在它明显能帮上忙时主动回答；否则保持沉默（`NO_REPLY`） |
| **从对话中学习，从不回答（Learns from the conversation, never answers）** | 每条消息，保存下来并按批发送给 Orca 机器人，按其 `SOUL.md` 的说明从中学习 | 从不，被呼叫时也不 |

**从对话中学习，从不回答** 不会在群里发布任何内容：没有回答、输入指示、工作中提示或错误提示。`@mention` 或对机器人的回复与其他行一样被读取。发给机器人的命令不会被执行，也不会到达 Orca 机器人；群组中机器人旧消息上的按钮不起作用。Orca 端同步会跳过该群组的聊天（私聊仍会同步）。机器人学到什么、保存在哪里，由 Orca 机器人的 `SOUL.md` 决定。

**回复中的附件。** 在群组中，当你在对一条带有文档（PDF、表格等）、图片、视频或语音/音频的消息的回复里 `@` 提及机器人，且该消息的发送者是群管理员（群主或管理员，通过 Telegram 核实）时，机器人会下载该附件，并像你自己发送的附件一样交给 Orca 机器人：文件、图片和视频不超过 Telegram 机器人 20 MB 的限制，语音和音频与普通语音消息一样被转写。其他情况下，Orca 机器人只会收到通常的标签，例如 `[file: report.pdf]`：普通成员的消息、匿名管理员、转发的消息、机器人自己的消息、超过 20 MB 的文件，或管理员核实失败。管理员核实结果会缓存 5 分钟，**重试**不会再次下载附件。私聊不受影响：你在私聊中发送的附件本来就会直接交给机器人。这需要机器人在被呼叫时回答的模式，因此在**从对话中学习，从不回答**下不起作用。

在学习模式下，桥接不会逐条发送消息。它把每个群组的消息保存到这台电脑上的一个文件（`~/.orca-telegram-bridge/learning/<bridge id>/<group id>.txt`），所以重启不会丢失任何消息。按 **每隔多少小时发送学到的内容 / Send what it learned every (hours)** 设置的间隔（显示在此选项下方；1 到 168 小时，默认 6），它会把每个群组的文件合成一条消息发给 Orca 机器人。成功后，文件会被清空，群组的 Orca 聊天会被重置，所以下一批会开启一个新聊天：Orca 机器人只保留它自己记下来的内容（例如记在 `MEMORY.md` 中）。失败时，消息会保留并随下一批发送。没有新消息的群组不会发送任何内容。若想在时间到之前发送，请打开桥接编辑器，点击该字段下方的 **立即发送（Send now）**（学习模式保存后才会显示）。它会以同样的方式发送每个群组到目前为止保存的内容，并重新开始计时；如果没有保存的内容，它会这样告知并且不发送任何东西。图片、文件、视频和语音消息会被保存为一个标记（`[image]`、`[file: name]`、`[video: name]`、`[voice message]`）及其说明文字；它们的内容不会被发送。

提及（mention）会在文字发给 Orca 机器人之前被去掉。使用两个 **跟随对话（Follows the conversation）** 选项时，每条群消息都会触发 Orca 机器人的一个回合，所以繁忙的群组成本更高（学习模式是每个群组每批一个回合）。没有呼叫机器人的消息永远不会在群里出现输入指示或错误提示；问题会记入日志标签页。这些选项只在 **仅限这些人和群组** 下有效；当桥接对所有人开放时，机器人只读取呼叫它的消息（学习模式下则什么都不读），所以繁忙群组中的陌生人无法靠每一行去触发一次 Orca 运行。

从 0.4.0 或更早版本更新的桥接起始为 **被呼叫时回答**，也就是它此前的行为。曾使用 **All messages** 且最后一次保存早于 0.8.0 的桥接，起始为 **跟随对话，有用时加入**，所以它会继续在群里回答。在 0.8.0 保存的桥接保留当时保存的回复选择。

**当有人更改群组的共享聊天、同步或运行自动化时，在群里发一行通知（Post a line in the group when someone changes its shared chat, sync or runs an automation）**（位于选项下方，默认关闭）会告诉群里所有人，例如“@joao started a new chat”。参见[审计记录](#审计记录)。

<p align="center">
  <img src="docs/images/bridge-editor-groups.png" alt="桥接编辑器的下半部分：四个 Groups 选项、群组通知开关、Features（语音消息、转写服务商和密钥、Orca 端同步），以及已展开的 Advanced 部分，包含回复语言、回复超时、HTTP 代理和转写模型" width="420">
</p>

Telegram 决定了两件插件无法更改的事。请在 `@BotFather` 中为机器人设置它们；机器人连接过一次之后，当其中之一阻碍了你选择的选项时，桥接的编辑器会在 **群组** 下给出警告：

- **Allow Groups?**（`/setjoingroups`）：必须启用，否则 Telegram 会拒绝把机器人加入群组。
- **Privacy mode**（`/setprivacy`；[Telegram: privacy mode](https://core.telegram.org/bots/features#privacy-mode)）：默认开启。开启时，机器人只接收针对它的消息，例如发给它的命令和对它自己消息的回复：**跟随对话** 选项不起作用，**从对话中学习（Learns from the conversation）** 收不到普通的群消息（它不运行命令，也从不发言）。选择 **Disable**，然后把机器人从群里移除再重新加入；Telegram 只有这时才应用更改。作为群管理员的机器人无论如何都会收到每条消息。

然后：

1. 在 Telegram 中把机器人加入群组（群菜单 → **Add members**）。
2. 按 **群组** 选项所允许的方式与它对话。
3. 若要限制对这个群组的访问，请在 **仅限这些人和群组** 下添加该群组的 ID。机器人被加入群组时，**日志** 标签页会显示它的 ID：`Added to group -100… (<title>): the bot is a member.`，当隐私模式使机器人收不到消息时还会带有隐私警告。机器人在那里处理过一条消息之后，该 ID 也会出现在 **聊天** 标签页（`TG -100… -> …`）。在受限模式下，被阻止的群消息也会记录它：`Blocked unauthorized Telegram user <ID> (…) in group -100…`。

在群组中，所有人都能看到机器人的回复，整个群组共享一个 Orca 聊天：`/new`、`/bind` 和 `/home` 会为该群组的所有人更改它。

## 语音消息

Orca 机器人运行的是读取文本的智能体 CLI，所以插件会先转写语音消息。按桥接在设置（Setup）标签页 → 该桥接的 **编辑（Edit）** 中开启：

1. 打开 **语音消息（Voice messages）**。
2. 选择 **转写服务商（Transcription provider）**：
   - **OpenRouter**：一个密钥即可使用多个语音转文字模型；默认模型 `openai/whisper-large-v3`。密钥来自 [openrouter.ai/keys](https://openrouter.ai/keys)。
   - **OpenAI**：默认模型 `gpt-transcribe`。密钥来自 [platform.openai.com/api-keys](https://platform.openai.com/api-keys)。
   - **Custom (OpenAI-compatible)**：任何支持 `POST /audio/transcriptions` 的服务器，例如本地 [audio.cpp](https://github.com/0xShug0/audio.cpp) 的 `audiocpp_server`。填写它的 **服务器基础 URL（Server base URL）**（`http://127.0.0.1:8080/v1`，不带用户名和密码）。**转写模型（Transcription model）** 是该服务器自己的模型 ID；有些服务器（例如 audio.cpp）必须填写。API 密钥可选。
3. 可选，仅用于 OpenRouter 和 OpenAI：在 **高级（Advanced）** 中选择另一个 **转写模型（Transcription model）**。留空则使用默认值。
4. 粘贴 **转写 API 密钥（Transcription API key）** 并点击 **保存（Save）**。Orca 会像对待机器人令牌一样加密保存它。切换到 **Custom** 或从它切换出去，或改用另一个地址的自建服务器时，已保存的密钥会被删除，除非你填写新的密钥。

之后，一条语音消息或一个音频文件（mp3、m4a、ogg、wav、flac、webm）会以 `[Voice message, transcribed] <text>` 的形式交给 Orca 机器人，如果有说明文字则放在其后。机器人回答的是这段文字；转写内容不会回发到 Telegram，也绝不会写入日志。

- 音频会发送到所选的服务商。OpenRouter 和 OpenAI 按音频分钟数收费。超过 20 MB 的文件会被拒绝：Telegram 不允许机器人下载更大的文件。
- OpenAI 和 OpenRouter 接受 Telegram 发送的 OGG/Opus。有些自建服务器只接受 WAV：当 Custom 服务器拒绝文件（HTTP 400、415 或 422）时，桥接会用 ffmpeg 把它转换为 WAV 并再发送一次。因此使用这类服务器时，每条语音消息都会先被拒绝，再重新发送。运行 Orca 的电脑上需要有 ffmpeg，最长约 13 分钟的音频（WAV 为 25 MB）。
- 如果设置了桥接的 HTTP 代理，转写也会使用它，但 URL 为 `http://` 的 Custom 服务器除外。用 `http://` 连接另一台机器时，音频和密钥传输时不加密。
- 当 **语音消息** 关闭，或开启但没有密钥时（**Custom** 不需要密钥），发送者会收到一条简短回复，说明此机器人未启用语音消息。
- 如果转写失败，发送者会收到一条带原因的简短回复，详情见日志（Logs）标签页。

## 来自 Orca 机器人的图片和文件

Orca 机器人只能用文本回答，所以插件给了它一个约定：要发送图片或文件，机器人把它单独写成一行，形如

```markdown
![CPU usage, last hour](/path/to/cpu.png)
```

路径是运行 Orca 的电脑上的绝对路径（`/home/…`、`C:\…`、`file://…` 和 `~/…` 都可以），或者一个 https 链接。

插件会在每条消息中把这个约定告诉 Orca 机器人，把这些行从回复中取出，先发送文字，再逐个发送带说明的文件。它对直接回复和 [Orca → Telegram 同步](#功能)都有效。

<p align="center">
  <img src="docs/images/outbound-image-telegram.png" alt="Orca 机器人在 Telegram 聊天中的回复，一段简短的 CPU 摘要，后面是过去一小时 CPU 使用率的折线图，说明为 &quot;CPU usage, last hour&quot;" width="420">
</p>

- **图片**（PNG、JPEG、GIF、WEBP）作为照片发送。插件检查文件的内容，而不只是扩展名。Telegram 拒绝的照片（太大或太长）会作为文件重新发送。
- **文档**：PDF、CSV、TSV、TXT、MD、XLSX、XLS、DOCX、DOC、PPTX、PPT、ODT、ODS、ODP。
- 指向图片或文档的 **https 链接**：由 Telegram 自己下载，所以没有任何东西离开你的电脑。
- Telegram 的限制：照片最大 10 MB（通过链接为 5 MB），文档最大 50 MB（通过链接为 20 MB）。
- 缺失、过大或不被允许的文件不会被发送；聊天里会得到一行简短的话，包含文件名（绝不包含完整路径）和原因。

**只有当桥接被限制为** [仅限这些人和群组（Only these people and groups）](#谁可以与机器人对话) **时，才会发送你电脑上的文件。** 当机器人对所有人开放时，文件引用会得到一行简短的“only when restricted”提示，这样陌生人就无法向机器人索要你的文件；https 链接仍然有效。同样的规则已经适用于 Orca → Telegram 同步和群组的 **跟随对话（Follows the conversation）** 选项。

即使在受限时，Orca 机器人也是以你的权限读取文件，被允许的人可以向它索要文件。插件始终拒绝凭据文件夹（`.ssh`、`.gnupg`、`.aws`、`.azure`、`.kube`、`.docker`、`.config/gcloud`）中的文件和 `.env` 文件，即使通过快捷方式或链接也一样，并且只发送上述图片和文档类型。如果机器人能看到私人文档，请只允许你信任的人。

## 任务

`/tasks`（别名 `/items`、`/todo`）显示当前聊天所绑定的 Orca 机器人的任务。私聊和群组的行为相同。

- **分类。** 一条消息，每个分类一个按钮并带数量：需要你处理、进行中、等待中、已计划、已关闭。
- **列表。** 点一个分类：其任务每页 5 条，用 `‹` `›` 翻页或点返回。点任务的 `#N` 按钮打开它。
- **详情。** 任务的动态时间线（评论、状态变化、编辑，以及每个关联 worker 的开始和完成及其一行结果）、`‹ 更早` / `更新 ›`、刷新和返回。
- **回答问题。** 如果任务有带选项的待回答问题，点一个选项并确认。桥接会检查问题仍是同一个，然后在聊天里告诉 Orca 机器人去记录。
- **Done 和 Cancel。** 未关闭的任务有这两个按钮。每个都会先在 Telegram 中请求确认；确认后，桥接会在聊天里通知 Orca 机器人，由机器人自己关闭任务，所以不是即时生效：屏幕显示“已发送给机器人”，机器人完成后列表才会显示该任务已关闭。如果机器人无法关闭（例如关联了未合并的 PR、正在运行的 worker 或有效等待），它会在聊天里告诉你；不会强制执行。

<p align="center">
  <img src="docs/images/tasks-categories.png" alt="/tasks：各分类及其数量" width="260">
  <img src="docs/images/tasks-list.png" alt="/tasks：某个分类的任务列表，每个任务一个 #N 按钮" width="260">
  <img src="docs/images/tasks-detail.png" alt="任务详情：动态表格、带选项按钮的待回答问题、Done 和 Cancel" width="260">
</p>

截图是英文界面；机器人用每个聊天的语言回复。

**谁可以使用。** 拥有 **/tasks** 权限的角色：Full access 和 Member 默认拥有，Stranger 永远没有。**Done** 和 **Cancel** 需要单独的 **/tasks：关闭任务（完成、取消）** 权限（默认值相同）。在设置标签页 → 该桥接的 **编辑** → **角色（Roles）** 中设置。在群组里，以该角色使用机器人的所有人都能看到任务标题；不希望如此的角色或群，请取消勾选 **/tasks**。

**发送方式。** 这些界面使用 Telegram 富消息（`sendRichMessage` / 带 `rich_message` 的 `editMessageText`，Bot API 10.3+）：真正的表格，最多 32768 个字符。如果 Telegram 不接受，同一界面会改为普通消息，按钮放在底部，日志会提示一次。内部 id 从不显示，密钥会被遮盖。

**限制。** 不支持 Snooze（延后）：Orca CLI 没有对应命令。详见 `specs/SPEC-tasks.md`、`SPEC-task-detail.md`、`SPEC-task-actions.md`、`SPEC-rich-message.md` 和 `SPEC-rich-buttons.md`。

## 长时间回答与错误

- **工作中提示（Working line）**：当 Orca 机器人用时超过 20 秒，聊天会收到一条“⏳ 处理中… 20 秒”消息并持续计时（是编辑而不是重复发送）。一旦答案（或什么都没有，`NO_REPLY`）返回，它就会被移除。没有呼叫机器人的群组消息永远不会得到这样的提示。
- **简明错误**：失败的回答是一行用聊天所用语言写的话，不含技术文字：机器人仍在工作但超过了等待时间、无法连接到这台电脑上的 Orca，或者出了别的问题。技术原因保留在 **日志（Logs）** 标签页。
- **[Details]**：在私聊中，角色拥有 **查看错误详情（See error details）** 的人可以看到技术原因（令牌已被遮盖）。
- **[Try again]**：只在消息确定从未到达 Orca 机器人时显示（Orca 命令甚至没能启动）。Orca 无法取消正在运行的回答，所以在超时或任何之后的失败之后都没有 Try again：第一次运行可能仍在进行，第二次可能重复一个操作。只有发送该消息的人可以点击它，且需在 30 分钟内。

## Telegram 命令

每个命令都需要发送者[角色](#角色)中的相应权限；`/help` 始终可用，并且只列出该角色允许的命令。

| 命令 | 说明 | 角色权限 |
| --- | --- | --- |
| `/help` | 显示当前 Orca 机器人、聊天、同步状态，以及你可以使用的命令 | 始终 |
| `/new` | 重置此聊天的绑定并开启一个全新的 Orca 聊天 | 私聊或群组中的 `/new` |
| `/home` | 把此聊天绑定到 Orca 机器人的 Home Chat | 私聊或群组中的 `/home` |
| `/bots` | 列出这台电脑上的 Orca 机器人 | `/bots` |
| `/use <name>` | 说明这个 Telegram 机器人固定在哪个 Orca 机器人上（无法从 Telegram 切换） | `/bots` |
| `/chats` | 列出最近的 Orca 聊天，带有内联的 bind / new / home 按钮 | 私聊或群组中的 `/chats` 和 `/bind` |
| `/bind <chatId>` | 把此聊天绑定到一个已有的 Orca 聊天 | 私聊或群组中的 `/chats` 和 `/bind` |
| `/rename <title>` | 重命名已绑定的 Orca 聊天 | `/rename` |
| `/sync [on\|off]` | 切换或设置 Orca → Telegram 同步 | `/sync` |
| `/automations` | 列出你的角色可以运行的 Orca 自动化，带有 Run 按钮 | `/automations`（按钮需要 `/run`） |
| `/tasks` | 按状态浏览 Orca 机器人的任务（别名 `/items`、`/todo`）：点一个分类，再用 `‹` `›` 翻页或点返回 | `/tasks`（Full access 和 Member 默认拥有；拥有该权限的人看到的相同：带编号的列表（含需要你处理的任务的问题）和每个任务的详情） |
| `/run <id>` | 立即运行一个 Orca 自动化 | `/run`（全部，或仅该角色选定的自动化） |
| `/status` | 显示 Telegram 机器人、Orca 机器人、聊天、同步和轮询状态 | `/status` |

## 审计记录

**审计（Audit）** 标签页（在日志（Logs）旁边）回答“谁在何时做了什么”：它像聊天（Chats）和日志一样跟随选中的机器人。

- **来自 Telegram**：`/run` 和 Run 按钮（带有自动化的名称）、`/sync`、`/new`、`/home`、`/bind`、`/chats` 绑定和 `/rename`、[Try again] 和 [Details] 按钮，以及每个被角色拒绝的命令、按钮或消息。每条记录包含时间、人员（Telegram ID 和 @username）、聊天、其角色和结果（完成或被拒绝）。
- **来自面板**：对谁可以对话、角色和分配、机器人令牌（只记录它被更改了，绝不记录其值）、**允许（Allow）** 的更改，以及桥接的添加或移除。
- **绝不记录**：消息文本、聊天标题、令牌、密钥或角色提示。
- 可按 **操作（Action）** 和 **结果（Result）** 筛选，并用 **导出（Export）** 导出为 CSV 文件。记录保留 90 天，所有桥接合计最多 2,000 条，并且在桥接被移除后仍然保留。
- **群组通知**（**编辑（Edit）** → **群组（Groups）**，默认关闭）：当有人更改群组的共享聊天或同步，或运行自动化时，群组会收到一行提示，例如“@joao started a new chat”。

## 调试

<p align="center">
  <img src="docs/images/logs-certificate-error.png" alt="带有两条警告的 Logs 标签页：语音消息未被转写，因为 OpenRouter 请求因自签名证书错误而失败" width="420">
</p>

**日志（Logs）** 标签页回答“出了什么问题”；**审计（Audit）** 标签页回答“谁做了什么”（参见[审计记录](#审计记录)）。

- **日志** 标签页列出最多 200 条已存储记录中最新的 40 条。可按级别筛选（所有级别、错误、警告和错误、仅调试；英文界面为 All levels、Errors、Warnings and errors、Debug only）。带有详情的记录可展开，显示错误上下文：Orca CLI 参数、退出码和 stderr；Telegram 方法、HTTP 状态和描述；聊天 id、耗时和堆栈顶部。
- 在日志标签页中打开 **调试日志（Debug logging）**（或 `debugLogging` 设置，默认关闭），还可以记录 `debug` 条目：Telegram 和 Orca CLI 调用及其耗时、分发的开始/结束、转发了内容的同步周期、配置更改（仅字段名）、轮询循环的启动/停止/退避，以及此前被忽略的错误。用完后请再次关闭；无论如何，错误和警告都会保留其详情。
- 出现错误 `self-signed certificate in certificate chain`？参见[故障排查](#self-signed-certificate-in-certificate-chain)。
- 每条消息和详情都经过脱敏：机器人令牌和任何 `bot<digits>:<secret>` 模式都会变成 `bot<redacted>`。用户和机器人的消息文本绝不会被记录，只记录长度和 id。
- 提交 bug 报告时，请点击 **导出日志（Export logs）**。它会保存一个文本文件，带有诊断头（插件版本、平台、Node 版本、解析出的 `orca` CLI 路径、状态、不含令牌的配置、机器人和绑定数量）以及每条已存储记录及其详情。

## 故障排查

### `self-signed certificate in certificate chain`

**含义。**日志（Logs）标签页把它显示为警告（截图见[调试](#调试)）。在你的电脑与服务之间有某个环节用它自己的证书重新签名了 HTTPS：杀毒软件的 HTTPS 扫描（Kaspersky、ESET、Avast、Bitdefender……）、VPN，或公司代理。你的操作系统（Windows、macOS 或 Linux）信任该证书，所以浏览器能正常工作，但 Orca 内部的 Node 运行时有它自己的证书列表，会拒绝它。扫描器可能只挑选某些网站；在 Windows 上使用 Kaspersky 时，我们看到 `openrouter.ai` 被拦截，而 `api.telegram.org` 和 `api.openai.com` 没有。

**插件的做法。**

- **语音转写**（OpenRouter、OpenAI 和使用 HTTPS 的 Custom 服务器）像浏览器一样，除了 Node 自己的证书库之外还信任你操作系统的证书库（Windows、macOS 或 Linux），所以能通过扫描器工作。转写 API 密钥因此会经过扫描器。
- **Telegram** 有意只保留 Node 自己的列表，因为每个 Telegram 请求都带着机器人令牌。如果扫描器拦截了 `api.telegram.org`，桥接会以这个错误停止，而不是把令牌交给扫描器。

**绕过方法：把这些主机排除在 HTTPS 扫描之外。** 这样能修复 Telegram，并且也让转写密钥不经过扫描器。排除：

```text
api.telegram.org
openrouter.ai
api.openai.com
```

在 **Kaspersky** Standard、Plus 或 Premium 中（[Kaspersky: encrypted connections settings](https://support.kaspersky.com/kaspersky-for-windows/21.28/157530)）：

1. 打开 Kaspersky，点击 **Settings**（底部的齿轮）。
2. 进入 **Security settings**，然后在 **Advanced settings** 区块中点击 **Network settings**。
3. 打开 **Encrypted connections scan**，点击 **Configure trusted addresses**。
4. 点击 **Add**，输入 `api.telegram.org`，点击 **Add**。对 `openrouter.ai` 和 `api.openai.com` 重复此操作。

其他杀毒软件把同一个设置称为 HTTPS 扫描、SSL/TLS 过滤或网页防护排除项。在公司代理之后，请让 IT 把这些主机排除在 TLS 检查之外。

然后再发送一次 Telegram 消息或语音消息。日志标签页会显示结果。

### 某个桥接的 Telegram 请求超时

**症状。** 某个桥接的每个 Telegram 请求（`getMe`、`getUpdates`）在日志标签页中都超时，而其他桥接继续正常工作。

**找出在哪里失败。** 在同一台电脑上，直接询问 Telegram，先用一个编造的令牌，再用该桥接的令牌。在终端中（macOS、Linux，或 Windows 上的 Git Bash），`read -rs` 会读取令牌而不显示它，也不会把它保存到 shell 历史中；粘贴后按 Enter：

```sh
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" https://api.telegram.org/bot123456:fake/getMe
read -rs TOKEN
curl -sS -m 40 -w "\nhttp=%{http_code} total=%{time_total}s\n" "https://api.telegram.org/bot$TOKEN/getMe"
unset TOKEN
```

- **两者都很快响应**（编造的返回 `401`，你的返回 `200`）：现在这条路径是通的；用它的 **启用（Active）** 开关重启桥接，并查看日志标签页。
- **编造的令牌很快就有响应，你的令牌却失败**（例如大约 16 秒后返回 `502 Bad Gateway`）：网络能连到 Telegram，但 Telegram 对该机器人的响应出错了。其他人在 [tdlib/telegram-bot-api](https://github.com/tdlib/telegram-bot-api/issues) 中报告过个别机器人出现这种情况，后来是 Telegram 一侧自行恢复的，给同一个机器人换新令牌也没有用。你可以等待，或者用 `@BotFather`（`/newbot`）创建一个新机器人，并把它的令牌粘贴到该桥接的编辑器中；之后用户必须重新打开新机器人，群组也必须重新添加它。旧机器人恢复响应后，Telegram 会一次性投递它宕机期间发送的消息。
- **两者都失败或挂起**：问题出在这台电脑与 Telegram 之间（网络、代理、VPN 或杀毒软件）；参见上一条以及桥接的 HTTP 代理设置。

绝不要把机器人令牌粘贴到聊天或 bug 报告中；如果你已经这样做了，请在 `@BotFather` 中撤销它（`/mybots` → 该机器人 → **API Token** → **Revoke current token**），并把新令牌粘贴到编辑器中。

## 开发与发布

要修改代码，请使用[本地克隆安装](#从本地克隆安装开发)。[PUBLISHING.md](./PUBLISHING.md) 是完整的操作手册：发布前审计、检查（`orca plugin validate`、`test`、`check`、`release-entry`）、给 `vX.Y.Z` 版本打标签，以及目录收录状态。

## 许可证

[MIT](./LICENSE)
