// Texts of the sidebar panel, in Orca's UI language (`env.locale`). This is independent of the
// Telegram reply language (src/i18n.ts), which a bridge stores. Log entries stored by the worker,
// error messages from the worker and enum values stay as they are.

import type { AuditAction } from './protocol'
import type { RolePermission } from './roles'
import type { VoiceUrlProblem } from './voice-url'

export type PanelLanguage = 'en' | 'pt-BR' | 'es' | 'zh-CN'

export const PANEL_LANGUAGES: PanelLanguage[] = ['en', 'pt-BR', 'es', 'zh-CN']

// pt* -> pt-BR, es* -> es, zh* -> zh-CN, anything else (or nothing) -> en. BCP-47 tags are
// case-insensitive and may use '_'.
export function panelLanguage(locale: string | undefined | null): PanelLanguage {
  const primary = (locale ?? '').toLowerCase().split(/[-_]/)[0]
  if (primary === 'pt') return 'pt-BR'
  if (primary === 'es') return 'es'
  if (primary === 'zh') return 'zh-CN'
  return 'en'
}

type LogFilterKey = 'all' | 'errors' | 'warnings' | 'debug'
type GroupKey = 'off' | 'addressed' | 'all-mentioned' | 'all-helpful' | 'all-learn'

export type PanelMessages = {
  newTelegramBot: string
  nobodyYet: string
  reviewRoles: string
  reviewRolesTitle: string
  promptHelper: string
  allNeedsIds: string
  logFilters: Record<LogFilterKey, string>
  auditAction: Record<AuditAction, string>
  allActions: string
  auditResult: { all: string; done: string; refused: string }
  replyLanguageAuto: string
  access: { restricted: string; open: string }
  permission: Record<RolePermission, string>
  runScope: { all: string; only: string }
  group: Record<GroupKey, { label: string; description: string }>
  voiceKeyPlaceholder: { openrouter: string; openai: string; custom: string }
  exportUnavailable: string
  movedToMember: (moved: number) => string
  newRole: string
  status: { connected: string; connecting: string; needsToken: string; error: string; paused: string }
  removed: (label: string) => string
  notAnId: (id: string) => string
  settingsSaved: string
  connectedTo: (who: string) => string
  connectionFailed: string
  allowedId: (id: string) => string
  learnedSending: string
  learnedNothing: string
  logsExported: string
  auditExported: string
  removedBridge: string
  // Card
  groupsOff: string
  groupsAddressed: string
  groupsOpenLearn: string
  groupsOpenFollow: string
  groupsLearn: string
  groupsHelpful: string
  groupsMentioned: string
  peopleLine: (count: number, roles: string) => string
  peopleNone: string
  withGroups: (line: string, count: number, roles: string) => string
  anyoneOnTelegram: string
  anyoneWithRole: (count: number, roles: string) => string
  firstOrcaBot: string
  active: string
  saveTokenFirst: string
  voiceOff: string
  voiceOn: (provider: string, hasKey: boolean) => string
  connectionError: string
  unauthorizedUser: string
  userMessaged: { before: string; after: string }
  allowUser: (id: string) => string
  groupNotListed: string
  unlistedGroup: { before: string; after: (title: string) => string }
  allowGroup: (id: string) => string
  openToEveryone: string
  thisBot: string
  yourFirstOrcaBot: string
  openText: (bot: string, orca: string) => string
  edit: string
  // People and roles
  peopleWithRoles: string
  peopleAndGroups: string
  telegramId: (n: number) => string
  roleForId: (n: number) => string
  removeId: (n: number) => string
  idPlaceholder: string
  addPersonOrGroup: string
  canEverything: string
  canOnlyHelp: string
  canChat: string
  canList: (list: string) => string
  automationsMayRun: string
  noAutomations: string
  loadingAutomations: string
  automationsFailed: (reason: string) => string
  roleName: string
  fullAccessNote: string
  strangerNote: string
  extraPrompt: string
  deleteRole: string
  roles: string
  rolesDescription: string
  addRole: string
  copyRolesFrom: string
  chooseBridge: string
  copy: string
  copyNote: string
  // Editor
  editTitle: (label: string) => string
  tokenStored: string
  tokenPaste: string
  connection: string
  tokenLabel: string
  tokenSavedPlaceholder: string
  orcaBotLine: (bot: string) => string
  theFirstOrcaBotFound: string
  whoCanTalk: string
  anyoneCanUse: string
  anyoneCanUseText: (orca: string) => string
  groups: string
  inGroups: string
  followsNote: string
  learnHours: string
  learnNote: string
  sendNow: string
  sendNowNote: string
  cannotJoin: string
  cannotJoinText: string
  privacyOn: string
  privacyText: (learn: boolean) => string
  privacyStep1: string
  privacyStep2: string
  privacyStep3: string
  privacyAdmin: string
  auditNoticeLabel: string
  features: string
  voiceMessages: string
  transcriptionProvider: string
  transcriptionKey: string
  transcriptionBaseUrl: string
  transcriptionBaseUrlHint: string
  voiceUrlProblem: Record<VoiceUrlProblem, string>
  voiceUrlUnencrypted: string
  customModelPlaceholder: string
  customModelHint: string
  savedKeyDropped: string
  keySavedPlaceholder: string
  voiceSentTo: (provider: string, custom?: boolean) => string
  addKeyHint: string
  syncOrca: string
  syncPaused: string
  advanced: string
  replyLanguage: string
  replyTimeout: string
  httpProxy: string
  proxyHint: string
  transcriptionModel: string
  removingNote: string
  save: string
  cancel: string
  testConnection: string
  confirmRemove: string
  remove: string
  keep: string
  // Panel
  refresh: string
  chatsLabel: (count: number) => string
  noChatsTitle: string
  noChatsDescription: string
  noChatsYet: string
  chatBindings: (label: string) => string
  orcaChat: (id: string) => string
  nextOpensNew: string
  reset: string
  logsLabel: (count: number) => string
  debugLogging: string
  bridge: string
  logLevelFilter: string
  clearLogs: string
  exportLogs: string
  noLogsTitle: string
  noLogsDescription: string
  showingEntries: (shown: number, total: number) => string
  noEntriesMatch: string
  turnOnDebug: string
  pickLevel: string
  pickLevelOrBridge: string
  allBridges: string
  plugin: string
  bridgeActivityLogs: string
  logDetails: string
  orcaPanel: string
  someone: string
  chatMeta: (id: string) => string
  couldNotLoadAudit: string
  loadingAudit: string
  noEntriesMatchFilters: string
  pickActionOrResult: string
  nothingRecorded: string
  showingOf: (shown: number, total: number) => string
  auditEntries: string
  auditTab: string
  action: string
  result: string
  export: string
  selectBotHint: string
  allBridgesNote: string
  failedToLoad: string
  loadingPanel: string
  bridgesWithoutBot: string
  orphansText: string
  noBridgesYet: string
  bridgesConnected: (bridges: number, connected: number) => string
  noBridgesDescription: string
  addBridge: string
  setupTab: string
  tabsLabel: string
  noBridgeYet: string
  noBridgeFor: (bot: string) => string
  bridgeConnectsThisBot: string
}

const en: PanelMessages = {
  newTelegramBot: 'New Telegram bot',
  nobodyYet:
    "Nobody can talk yet. Message the bot on Telegram: your ID shows up on the bot's card with an Allow button.",
  reviewRoles: 'After the update everyone on the list kept full access. Review their roles.',
  reviewRolesTitle: 'Review roles',
  promptHelper: 'A hint to the bot, not a lock: only the checkboxes above are enforced. People never see it.',
  allNeedsIds:
    'Following the conversation works only with "Only these people and groups". While anyone can talk, the bot reads only messages for it, and nothing while learning.',
  logFilters: { all: 'All levels', errors: 'Errors', warnings: 'Warnings and errors', debug: 'Debug only' },
  auditAction: {
    run: 'Ran automation',
    sync: 'Changed sync',
    new: 'Started a new chat',
    home: 'Bound Home Chat',
    bind: 'Bound a chat',
    rename: 'Renamed chat',
    retry: 'Tried again',
    details: 'Opened details',
    answer: 'Answered a task question',
    taskAction: 'Closed or canceled a task',
    refused: 'Refused',
    access: 'Changed who can talk',
    roles: 'Changed roles',
    token: 'Changed token',
    allow: 'Allowed a person',
    bridgeAdded: 'Added bridge',
    bridgeRemoved: 'Removed bridge'
  },
  allActions: 'All actions',
  auditResult: { all: 'All', done: 'Done', refused: 'Refused' },
  replyLanguageAuto: 'Auto (language of each message)',
  access: { restricted: 'Only these people and groups', open: 'Anyone on Telegram' },
  permission: {
    chat: 'Chat with the bot',
    status: '/status',
    bots: '/bots',
    newPrivate: '/new in private',
    newGroup: '/new in groups',
    homePrivate: '/home in private',
    homeGroup: '/home in groups',
    bindPrivate: '/chats and /bind in private',
    bindGroup: '/chats and /bind in groups',
    rename: '/rename',
    sync: '/sync',
    automations: '/automations',
    tasks: '/tasks',
    taskActions: '/tasks: close items (Done, Cancel)',
    run: '/run',
    errorDetails: 'See error details (private chats)'
  },
  runScope: { all: 'All', only: 'Only these' },
  group: {
    off: { label: 'Off', description: 'The bot ignores groups and leaves any group it is added to.' },
    addressed: {
      label: 'Answers when called',
      description:
        'Reads only messages for it (an @mention, a reply to the bot or a command) and answers each one. Other messages never reach the Orca bot.'
    },
    'all-mentioned': {
      label: 'Follows the conversation, answers when called',
      description: 'Reads every message as context, and answers only an @mention, a reply to the bot or a command.'
    },
    'all-helpful': {
      label: 'Follows the conversation, joins in when useful',
      description:
        'Reads every message. Answers when called, and on its own when it can clearly help; otherwise stays silent.'
    },
    'all-learn': {
      label: 'Learns from the conversation, never answers',
      description:
        "Reads every message to learn from it, as the Orca bot's SOUL.md says. Never answers in the group, not even when called; commands and buttons there do nothing."
    }
  },
  voiceKeyPlaceholder: {
    openrouter: 'OpenRouter key sk-or-…',
    openai: 'OpenAI key sk-…',
    custom: 'API key (optional)'
  },
  exportUnavailable: 'Export needs the Orca desktop app',
  movedToMember: (n) =>
    `${n === 1 ? '1 person or group' : `${n} people or groups`} had a role that is gone and now have Member.`,
  newRole: 'New role',
  status: {
    connected: 'Connected',
    connecting: 'Connecting',
    needsToken: 'Needs token',
    error: 'Error',
    paused: 'Paused'
  },
  removed: (label) => `Removed ${label}.`,
  notAnId: (id) => `"${id}" is not a Telegram ID. IDs are numbers, like 123456789 or -1001234567890.`,
  settingsSaved: 'Settings saved.',
  connectedTo: (who) => `Connected to ${who}`,
  connectionFailed: 'Connection failed',
  allowedId: (id) => `Allowed Telegram ID ${id}`,
  learnedSending: 'Sending what it learned to the Orca bot. The Logs tab shows when it is done.',
  learnedNothing: 'Nothing to send: no group message saved since the last batch.',
  logsExported: 'Logs exported.',
  auditExported: 'Audit exported.',
  removedBridge: 'removed bridge',
  groupsOff: 'Groups: off',
  groupsAddressed: 'Groups: answers when called',
  groupsOpenLearn: 'Groups: reads nothing (learning needs an ID list)',
  groupsOpenFollow: 'Groups: answers when called (following the conversation needs an ID list)',
  groupsLearn: 'Groups: learns from the conversation, never answers',
  groupsHelpful: 'Groups: follows the conversation, joins in when useful',
  groupsMentioned: 'Groups: follows the conversation, answers when called',
  peopleLine: (n, roles) => `People: ${n} (${roles})`,
  peopleNone: 'People: none yet',
  withGroups: (line, n, roles) => `${line}, groups: ${n} (${roles})`,
  anyoneOnTelegram: 'Anyone on Telegram (Stranger)',
  anyoneWithRole: (n, roles) => `Anyone on Telegram (Stranger); with a role: ${n} (${roles})`,
  firstOrcaBot: 'first Orca bot',
  active: 'Active',
  saveTokenFirst: 'Save a bot token first.',
  voiceOff: 'Voice: off',
  voiceOn: (provider, hasKey) => `Voice: ${provider}${hasKey ? '' : ' – no API key'}`,
  connectionError: 'Connection error',
  unauthorizedUser: 'Unauthorized Telegram user',
  userMessaged: { before: 'User ', after: ' messaged this bot but is not in the allowlist.' },
  allowUser: (id) => `Allow ${id}`,
  groupNotListed: 'Group not in the allowlist',
  unlistedGroup: {
    before: 'The bot is in group ',
    after: (title) => `${title}, which is not in the allowlist. Allowing it lets every member use the bot as Member.`
  },
  allowGroup: (id) => `Allow group ${id}`,
  openToEveryone: 'Open to everyone',
  thisBot: 'this bot',
  yourFirstOrcaBot: 'your first Orca bot',
  openText: (bot, orca) =>
    `Anyone who finds ${bot} on Telegram can chat with ${orca}, as a Stranger unless listed with a role. Strangers cannot run automations, change sync or reach your Orca chats, but the bot answers them with your rights. To limit it, press Edit and choose Only these people and groups.`,
  edit: 'Edit',
  peopleWithRoles: 'People with roles (everyone else is a Stranger)',
  peopleAndGroups: 'People and groups',
  telegramId: (n) => `Telegram ID ${n}`,
  roleForId: (n) => `Role for Telegram ID ${n}`,
  removeId: (n) => `Remove Telegram ID ${n}`,
  idPlaceholder: 'e.g. 123456789 or -1001234567890',
  addPersonOrGroup: 'Add person or group',
  canEverything: 'can: everything',
  canOnlyHelp: 'can: only /help',
  canChat: 'chat',
  canList: (list) => `can: ${list}`,
  automationsMayRun: 'Automations it may run',
  noAutomations: 'Orca has no automations yet.',
  loadingAutomations: 'Loading automations…',
  automationsFailed: (reason) => `Could not load Orca's automations: ${reason}. Close and open Roles to try again.`,
  roleName: 'Role name',
  fullAccessNote: 'Full access can always do everything.',
  strangerNote:
    'A Stranger can be anyone on Telegram, so it can never reach your Orca chats, automations or bridge settings.',
  extraPrompt: 'Extra prompt for the Orca bot',
  deleteRole: 'Delete role',
  roles: 'Roles',
  rolesDescription: 'What each role may do, and an extra prompt for it',
  addRole: 'Add role',
  copyRolesFrom: 'Copy roles from',
  chooseBridge: 'Choose a bridge',
  copy: 'Copy',
  copyNote: 'Copy replaces the roles above, not the people. Save keeps it.',
  editTitle: (label) => `Edit ${label}`,
  tokenStored: 'The bot token is stored encrypted in the OS keyring. Leave the field empty to keep it.',
  tokenPaste: 'Paste the token from @BotFather to connect the bot.',
  connection: 'Connection',
  tokenLabel: 'Telegram bot token',
  tokenSavedPlaceholder: '•••••••••••••••• (saved)',
  orcaBotLine: (bot) => `Orca bot: ${bot}. This Telegram bot talks only to it.`,
  theFirstOrcaBotFound: 'the first Orca bot found',
  whoCanTalk: 'Who can talk',
  anyoneCanUse: 'Anyone can use this bot',
  anyoneCanUseText: (orca) =>
    `Anyone who finds this bot can chat with ${orca}. Unlisted people get the Stranger role: no automations, sync or Orca chats, but the bot still answers them with your rights.`,
  groups: 'Groups',
  inGroups: 'In groups',
  followsNote: 'Following the conversation sends every group message to the Orca bot: one bot turn per message.',
  learnHours: 'Send what it learned every (hours)',
  learnNote:
    "The bridge saves each group's messages to a file and sends them to the Orca bot in one turn every this many hours (1 to 168), in a new Orca chat each time.",
  sendNow: 'Send now',
  sendNowNote: 'Sends what it learned so far and restarts the count.',
  cannotJoin: 'This bot cannot join groups',
  cannotJoinText: 'In @BotFather, send /setjoingroups, pick this bot and choose Enable.',
  privacyOn: 'Privacy mode is on',
  privacyText: (learn) =>
    `In groups the bot gets only messages meant for it, such as commands and replies to its messages. ${
      learn
        ? 'Learning mode runs no command and never posts, so ordinary group messages never reach it. To learn from every message:'
        : 'To follow the conversation:'
    }`,
  privacyStep1: '1. In @BotFather, send /setprivacy and pick this bot.',
  privacyStep2: '2. Choose Disable.',
  privacyStep3: '3. Add the bot to the group again.',
  privacyAdmin: 'Or make the bot an admin of the group: an admin gets every message.',
  auditNoticeLabel: 'Post a line in the group when someone changes its shared chat, sync or runs an automation',
  features: 'Features',
  voiceMessages: 'Voice messages',
  transcriptionProvider: 'Transcription provider',
  transcriptionKey: 'Transcription API key',
  transcriptionBaseUrl: 'Server base URL',
  transcriptionBaseUrlHint:
    'OpenAI-compatible endpoint, e.g. http://127.0.0.1:8080/v1 for audio.cpp.',
  voiceUrlProblem: {
    empty: 'Enter the server URL to save with voice messages on.',
    invalid: 'This is not a valid http:// or https:// URL.',
    credentials: 'Remove the user name and password from the URL; use the API key field.'
  },
  voiceUrlUnencrypted: 'Plain http to another machine: the audio and the API key travel unencrypted.',
  customModelPlaceholder: 'model id from the server',
  customModelHint: 'The ID the server itself lists (see GET /v1/models). Some servers, such as audio.cpp, require it.',
  savedKeyDropped: 'Saving deletes the saved API key: it was typed for another server.',
  keySavedPlaceholder: '•••• (saved)',
  voiceSentTo: (provider, custom) =>
    custom
      ? `Voice messages and audio files are sent to ${provider} to be transcribed, then the text goes to the Orca bot.`
      : `Voice messages and audio files are sent to ${provider} to be transcribed, then the text goes to the Orca bot. The provider charges per minute of audio.`,
  addKeyHint: 'Add an API key, or voice messages get a "not enabled" reply.',
  syncOrca: "Sync the bot's Orca-side answers to Telegram",
  syncPaused: 'Sync is paused while the bot is open to everyone. Choose Only these people and groups to use it.',
  advanced: 'Advanced',
  replyLanguage: 'Telegram reply language',
  replyTimeout: 'Reply timeout (seconds)',
  httpProxy: 'HTTP proxy URL',
  proxyHint: 'Leave empty unless you need a proxy.',
  transcriptionModel: 'Transcription model',
  removingNote: 'Removing stops this bot and deletes its token, chats and settings.',
  save: 'Save',
  cancel: 'Cancel',
  testConnection: 'Test connection',
  confirmRemove: 'Confirm remove',
  remove: 'Remove',
  keep: 'Keep',
  refresh: 'Refresh',
  chatsLabel: (n) => `Chats (${n})`,
  noChatsTitle: 'No active Telegram chats yet',
  noChatsDescription: 'Send a message to your Telegram bot after configuring your allowlist.',
  noChatsYet: 'No chats yet.',
  chatBindings: (label) => `${label} chat bindings`,
  orcaChat: (id) => `Orca chat: ${id}`,
  nextOpensNew: 'Next message opens new chat',
  reset: 'Reset',
  logsLabel: (n) => `Logs (${n})`,
  debugLogging: 'Debug logging',
  bridge: 'Bridge',
  logLevelFilter: 'Log level filter',
  clearLogs: 'Clear logs',
  exportLogs: 'Export logs',
  noLogsTitle: 'No activity logs yet',
  noLogsDescription: 'Incoming Telegram messages and bridge events appear here.',
  showingEntries: (shown, total) => `Showing ${shown} of ${total} entries`,
  noEntriesMatch: 'No entries match this filter',
  turnOnDebug: 'Turn on Debug logging to record debug entries.',
  pickLevel: 'Pick another level to see more entries.',
  pickLevelOrBridge: 'Pick another level or bridge to see more entries.',
  allBridges: 'All bridges',
  plugin: 'Plugin',
  bridgeActivityLogs: 'Bridge activity logs',
  logDetails: 'Log details',
  orcaPanel: 'Orca panel',
  someone: 'Someone',
  chatMeta: (id) => `chat ${id}`,
  couldNotLoadAudit: 'Could not load the audit',
  loadingAudit: 'Loading the audit',
  noEntriesMatchFilters: 'No entries match these filters',
  pickActionOrResult: 'Pick another action or result.',
  nothingRecorded: 'Nothing recorded yet.',
  showingOf: (shown, total) => `Showing ${shown} of ${total}`,
  auditEntries: 'Audit entries',
  auditTab: 'Audit',
  action: 'Action',
  result: 'Result',
  export: 'Export',
  selectBotHint: 'Select a bot in the left sidebar to see its Telegram bridge.',
  allBridgesNote: 'Showing all bridges: Orca did not say which bot is selected.',
  failedToLoad: 'Telegram Bridge failed to load',
  loadingPanel: 'Loading Telegram Bridge',
  bridgesWithoutBot: 'Bridges without an Orca bot',
  orphansText: 'Their Orca bot no longer exists. Edit or remove them.',
  noBridgesYet: 'No bridges yet',
  bridgesConnected: (n, connected) => `${n} ${n === 1 ? 'bridge' : 'bridges'} · ${connected} connected`,
  noBridgesDescription: 'A bridge connects one Telegram bot to one Orca bot. Add one to start.',
  addBridge: 'Add bridge',
  setupTab: 'Setup',
  tabsLabel: 'Telegram Bridge sections',
  noBridgeYet: 'no bridge yet',
  noBridgeFor: (bot) => `No Telegram bridge for ${bot}`,
  bridgeConnectsThisBot: 'A bridge connects one Telegram bot to this Orca bot.'
}

const ptBR: PanelMessages = {
  newTelegramBot: 'Novo bot do Telegram',
  nobodyYet:
    'Ninguém pode conversar ainda. Envie uma mensagem ao bot no Telegram: seu ID aparece no cartão do bot com um botão Permitir.',
  reviewRoles: 'Após a atualização, todos da lista mantiveram acesso total. Revise os papéis deles.',
  reviewRolesTitle: 'Revise os papéis',
  promptHelper: 'Uma dica para o bot, não uma trava: só as caixas acima são aplicadas. As pessoas nunca a veem.',
  allNeedsIds:
    'Acompanhar a conversa só funciona com "Somente estas pessoas e grupos". Enquanto qualquer um pode conversar, o bot lê apenas as mensagens para ele, e nada durante o aprendizado.',
  logFilters: {
    all: 'Todos os níveis',
    errors: 'Erros',
    warnings: 'Avisos e erros',
    debug: 'Somente depuração'
  },
  auditAction: {
    run: 'Executou automação',
    sync: 'Alterou a sincronização',
    new: 'Iniciou um novo chat',
    home: 'Vinculou o Chat inicial',
    bind: 'Vinculou um chat',
    rename: 'Renomeou o chat',
    retry: 'Tentou de novo',
    details: 'Abriu os detalhes',
    answer: 'Respondeu a pergunta de uma tarefa',
    taskAction: 'Concluiu ou cancelou uma tarefa',
    refused: 'Recusado',
    access: 'Alterou quem pode conversar',
    roles: 'Alterou os papéis',
    token: 'Alterou o token',
    allow: 'Permitiu uma pessoa',
    bridgeAdded: 'Adicionou ponte',
    bridgeRemoved: 'Removeu ponte'
  },
  allActions: 'Todas as ações',
  auditResult: { all: 'Todos', done: 'Feito', refused: 'Recusado' },
  replyLanguageAuto: 'Automático (idioma de cada mensagem)',
  access: { restricted: 'Somente estas pessoas e grupos', open: 'Qualquer pessoa no Telegram' },
  permission: {
    chat: 'Conversar com o bot',
    status: '/status',
    bots: '/bots',
    newPrivate: '/new no privado',
    newGroup: '/new em grupos',
    homePrivate: '/home no privado',
    homeGroup: '/home em grupos',
    bindPrivate: '/chats e /bind no privado',
    bindGroup: '/chats e /bind em grupos',
    rename: '/rename',
    sync: '/sync',
    automations: '/automations',
    tasks: '/tasks',
    taskActions: '/tasks: concluir ou cancelar tarefas (Done, Cancel)',
    run: '/run',
    errorDetails: 'Ver detalhes de erros (chats privados)'
  },
  runScope: { all: 'Todas', only: 'Somente estas' },
  group: {
    off: { label: 'Desligado', description: 'O bot ignora grupos e sai de qualquer grupo em que for adicionado.' },
    addressed: {
      label: 'Responde quando chamado',
      description:
        'Lê apenas as mensagens para ele (uma @menção, uma resposta ao bot ou um comando) e responde a cada uma. As outras mensagens nunca chegam ao bot do Orca.'
    },
    'all-mentioned': {
      label: 'Acompanha a conversa, responde quando chamado',
      description:
        'Lê todas as mensagens como contexto e responde apenas a uma @menção, uma resposta ao bot ou um comando.'
    },
    'all-helpful': {
      label: 'Acompanha a conversa, participa quando for útil',
      description:
        'Lê todas as mensagens. Responde quando chamado e, por conta própria, quando puder ajudar claramente; fora isso, fica em silêncio.'
    },
    'all-learn': {
      label: 'Aprende com a conversa, nunca responde',
      description:
        'Lê todas as mensagens para aprender com elas, como diz o SOUL.md do bot do Orca. Nunca responde no grupo, nem quando chamado; comandos e botões ali não fazem nada.'
    }
  },
  voiceKeyPlaceholder: {
    openrouter: 'Chave do OpenRouter sk-or-…',
    openai: 'Chave da OpenAI sk-…',
    custom: 'Chave de API (opcional)'
  },
  exportUnavailable: 'A exportação precisa do app desktop do Orca',
  movedToMember: (n) =>
    `${n === 1 ? '1 pessoa ou grupo tinha' : `${n} pessoas ou grupos tinham`} um papel que não existe mais e agora ${n === 1 ? 'tem' : 'têm'} Membro.`,
  newRole: 'Novo papel',
  status: {
    connected: 'Conectado',
    connecting: 'Conectando',
    needsToken: 'Precisa de token',
    error: 'Erro',
    paused: 'Pausado'
  },
  removed: (label) => `${label} removido.`,
  notAnId: (id) => `"${id}" não é um ID do Telegram. IDs são números, como 123456789 ou -1001234567890.`,
  settingsSaved: 'Configurações salvas.',
  connectedTo: (who) => `Conectado a ${who}`,
  connectionFailed: 'Falha na conexão',
  allowedId: (id) => `ID do Telegram ${id} permitido`,
  learnedSending: 'Enviando o que aprendeu ao bot do Orca. A aba Logs mostra quando terminar.',
  learnedNothing: 'Nada a enviar: nenhuma mensagem de grupo salva desde o último lote.',
  logsExported: 'Logs exportados.',
  auditExported: 'Auditoria exportada.',
  removedBridge: 'ponte removida',
  groupsOff: 'Grupos: desligado',
  groupsAddressed: 'Grupos: responde quando chamado',
  groupsOpenLearn: 'Grupos: não lê nada (aprender exige uma lista de IDs)',
  groupsOpenFollow: 'Grupos: responde quando chamado (acompanhar a conversa exige uma lista de IDs)',
  groupsLearn: 'Grupos: aprende com a conversa, nunca responde',
  groupsHelpful: 'Grupos: acompanha a conversa, participa quando for útil',
  groupsMentioned: 'Grupos: acompanha a conversa, responde quando chamado',
  peopleLine: (n, roles) => `Pessoas: ${n} (${roles})`,
  peopleNone: 'Pessoas: nenhuma ainda',
  withGroups: (line, n, roles) => `${line}, grupos: ${n} (${roles})`,
  anyoneOnTelegram: 'Qualquer pessoa no Telegram (Estranho)',
  anyoneWithRole: (n, roles) => `Qualquer pessoa no Telegram (Estranho); com um papel: ${n} (${roles})`,
  firstOrcaBot: 'primeiro bot do Orca',
  active: 'Ativo',
  saveTokenFirst: 'Salve primeiro um token de bot.',
  voiceOff: 'Voz: desligada',
  voiceOn: (provider, hasKey) => `Voz: ${provider}${hasKey ? '' : ' – sem chave de API'}`,
  connectionError: 'Erro de conexão',
  unauthorizedUser: 'Usuário do Telegram não autorizado',
  userMessaged: { before: 'O usuário ', after: ' enviou mensagem a este bot, mas não está na lista de permitidos.' },
  allowUser: (id) => `Permitir ${id}`,
  groupNotListed: 'Grupo fora da lista de permitidos',
  unlistedGroup: {
    before: 'O bot está no grupo ',
    after: (title) =>
      `${title}, que não está na lista de permitidos. Permitir faz todos os membros usarem o bot como Membro.`
  },
  allowGroup: (id) => `Permitir grupo ${id}`,
  openToEveryone: 'Aberto a todos',
  thisBot: 'este bot',
  yourFirstOrcaBot: 'seu primeiro bot do Orca',
  openText: (bot, orca) =>
    `Qualquer pessoa que encontrar ${bot} no Telegram pode conversar com ${orca}, como Estranho, a menos que esteja na lista com um papel. Estranhos não podem executar automações, alterar a sincronização nem acessar seus chats do Orca, mas o bot responde a eles com os seus direitos. Para limitar, pressione Editar e escolha Somente estas pessoas e grupos.`,
  edit: 'Editar',
  peopleWithRoles: 'Pessoas com papéis (todos os outros são Estranhos)',
  peopleAndGroups: 'Pessoas e grupos',
  telegramId: (n) => `ID do Telegram ${n}`,
  roleForId: (n) => `Papel do ID do Telegram ${n}`,
  removeId: (n) => `Remover ID do Telegram ${n}`,
  idPlaceholder: 'ex.: 123456789 ou -1001234567890',
  addPersonOrGroup: 'Adicionar pessoa ou grupo',
  canEverything: 'pode: tudo',
  canOnlyHelp: 'pode: só /help',
  canChat: 'conversar',
  canList: (list) => `pode: ${list}`,
  automationsMayRun: 'Automações que pode executar',
  noAutomations: 'O Orca ainda não tem automações.',
  loadingAutomations: 'Carregando automações…',
  automationsFailed: (reason) =>
    `Não foi possível carregar as automações do Orca: ${reason}. Feche e abra Papéis para tentar de novo.`,
  roleName: 'Nome do papel',
  fullAccessNote: 'Acesso total sempre pode fazer tudo.',
  strangerNote:
    'Um Estranho pode ser qualquer pessoa no Telegram, então nunca alcança seus chats do Orca, automações ou configurações da ponte.',
  extraPrompt: 'Prompt extra para o bot do Orca',
  deleteRole: 'Excluir papel',
  roles: 'Papéis',
  rolesDescription: 'O que cada papel pode fazer e um prompt extra para ele',
  addRole: 'Adicionar papel',
  copyRolesFrom: 'Copiar papéis de',
  chooseBridge: 'Escolha uma ponte',
  copy: 'Copiar',
  copyNote: 'Copiar substitui os papéis acima, não as pessoas. Salvar confirma.',
  editTitle: (label) => `Editar ${label}`,
  tokenStored: 'O token do bot é guardado criptografado no chaveiro do sistema. Deixe o campo vazio para mantê-lo.',
  tokenPaste: 'Cole o token do @BotFather para conectar o bot.',
  connection: 'Conexão',
  tokenLabel: 'Token do bot do Telegram',
  tokenSavedPlaceholder: '•••••••••••••••• (salvo)',
  orcaBotLine: (bot) => `Bot do Orca: ${bot}. Este bot do Telegram fala apenas com ele.`,
  theFirstOrcaBotFound: 'o primeiro bot do Orca encontrado',
  whoCanTalk: 'Quem pode conversar',
  anyoneCanUse: 'Qualquer pessoa pode usar este bot',
  anyoneCanUseText: (orca) =>
    `Qualquer pessoa que encontrar este bot pode conversar com ${orca}. Quem não está na lista recebe o papel Estranho: sem automações, sincronização nem chats do Orca, mas o bot ainda responde com os seus direitos.`,
  groups: 'Grupos',
  inGroups: 'Em grupos',
  followsNote:
    'Acompanhar a conversa envia cada mensagem do grupo ao bot do Orca: um turno do bot por mensagem.',
  learnHours: 'Enviar o que aprendeu a cada (horas)',
  learnNote:
    'A ponte salva as mensagens de cada grupo em um arquivo e as envia ao bot do Orca em um único turno a cada tantas horas (1 a 168), em um novo chat do Orca a cada vez.',
  sendNow: 'Enviar agora',
  sendNowNote: 'Envia o que aprendeu até agora e reinicia a contagem.',
  cannotJoin: 'Este bot não pode entrar em grupos',
  cannotJoinText: 'No @BotFather, envie /setjoingroups, escolha este bot e selecione Enable.',
  privacyOn: 'O modo de privacidade está ativado',
  privacyText: (learn) =>
    `Em grupos, o bot recebe apenas as mensagens destinadas a ele, como comandos e respostas às suas mensagens. ${
      learn
        ? 'O modo de aprendizado não executa comandos e nunca publica, então mensagens comuns do grupo nunca chegam a ele. Para aprender com todas as mensagens:'
        : 'Para acompanhar a conversa:'
    }`,
  privacyStep1: '1. No @BotFather, envie /setprivacy e escolha este bot.',
  privacyStep2: '2. Escolha Disable.',
  privacyStep3: '3. Adicione o bot ao grupo novamente.',
  privacyAdmin: 'Ou torne o bot administrador do grupo: um administrador recebe todas as mensagens.',
  auditNoticeLabel: 'Publicar uma linha no grupo quando alguém alterar o chat compartilhado, a sincronização ou executar uma automação',
  features: 'Recursos',
  voiceMessages: 'Mensagens de voz',
  transcriptionProvider: 'Provedor de transcrição',
  transcriptionKey: 'Chave de API da transcrição',
  transcriptionBaseUrl: 'URL base do servidor',
  transcriptionBaseUrlHint:
    'Endpoint compatível com OpenAI, ex.: http://127.0.0.1:8080/v1 para o audio.cpp.',
  voiceUrlProblem: {
    empty: 'Informe a URL do servidor para salvar com as mensagens de voz ligadas.',
    invalid: 'Esta não é uma URL http:// ou https:// válida.',
    credentials: 'Tire o usuário e a senha da URL; use o campo da chave de API.'
  },
  voiceUrlUnencrypted: 'http simples para outra máquina: o áudio e a chave de API trafegam sem criptografia.',
  customModelPlaceholder: 'ID do modelo do servidor',
  customModelHint: 'O ID que o próprio servidor lista (veja GET /v1/models). Alguns servidores, como o audio.cpp, o exigem.',
  savedKeyDropped: 'Salvar apaga a chave de API salva: ela foi digitada para outro servidor.',
  keySavedPlaceholder: '•••• (salva)',
  voiceSentTo: (provider, custom) =>
    custom
      ? `Mensagens de voz e arquivos de áudio são enviados ao ${provider} para serem transcritos, e depois o texto vai para o bot do Orca.`
      : `Mensagens de voz e arquivos de áudio são enviados ao ${provider} para serem transcritos, e depois o texto vai para o bot do Orca. O provedor cobra por minuto de áudio.`,
  addKeyHint: 'Adicione uma chave de API, ou as mensagens de voz recebem a resposta "não ativado".',
  syncOrca: 'Sincronizar com o Telegram as respostas do bot no lado do Orca',
  syncPaused:
    'A sincronização fica em pausa enquanto o bot está aberto a todos. Escolha Somente estas pessoas e grupos para usá-la.',
  advanced: 'Avançado',
  replyLanguage: 'Idioma das respostas no Telegram',
  replyTimeout: 'Tempo limite da resposta (segundos)',
  httpProxy: 'URL do proxy HTTP',
  proxyHint: 'Deixe vazio, a menos que precise de um proxy.',
  transcriptionModel: 'Modelo de transcrição',
  removingNote: 'Remover interrompe este bot e apaga seu token, chats e configurações.',
  save: 'Salvar',
  cancel: 'Cancelar',
  testConnection: 'Testar conexão',
  confirmRemove: 'Confirmar remoção',
  remove: 'Remover',
  keep: 'Manter',
  refresh: 'Atualizar',
  chatsLabel: (n) => `Chats (${n})`,
  noChatsTitle: 'Nenhum chat ativo do Telegram ainda',
  noChatsDescription: 'Envie uma mensagem ao seu bot do Telegram depois de configurar a lista de permitidos.',
  noChatsYet: 'Nenhum chat ainda.',
  chatBindings: (label) => `Chats vinculados de ${label}`,
  orcaChat: (id) => `Chat do Orca: ${id}`,
  nextOpensNew: 'A próxima mensagem abre um novo chat',
  reset: 'Redefinir',
  logsLabel: (n) => `Logs (${n})`,
  debugLogging: 'Log de depuração',
  bridge: 'Ponte',
  logLevelFilter: 'Filtro de nível de log',
  clearLogs: 'Limpar logs',
  exportLogs: 'Exportar logs',
  noLogsTitle: 'Nenhum log de atividade ainda',
  noLogsDescription: 'As mensagens recebidas do Telegram e os eventos da ponte aparecem aqui.',
  showingEntries: (shown, total) => `Mostrando ${shown} de ${total} entradas`,
  noEntriesMatch: 'Nenhuma entrada corresponde a este filtro',
  turnOnDebug: 'Ative o log de depuração para registrar entradas de depuração.',
  pickLevel: 'Escolha outro nível para ver mais entradas.',
  pickLevelOrBridge: 'Escolha outro nível ou ponte para ver mais entradas.',
  allBridges: 'Todas as pontes',
  plugin: 'Plugin',
  bridgeActivityLogs: 'Logs de atividade da ponte',
  logDetails: 'Detalhes do log',
  orcaPanel: 'Painel do Orca',
  someone: 'Alguém',
  chatMeta: (id) => `chat ${id}`,
  couldNotLoadAudit: 'Não foi possível carregar a auditoria',
  loadingAudit: 'Carregando a auditoria',
  noEntriesMatchFilters: 'Nenhuma entrada corresponde a estes filtros',
  pickActionOrResult: 'Escolha outra ação ou resultado.',
  nothingRecorded: 'Nada registrado ainda.',
  showingOf: (shown, total) => `Mostrando ${shown} de ${total}`,
  auditEntries: 'Entradas da auditoria',
  auditTab: 'Auditoria',
  action: 'Ação',
  result: 'Resultado',
  export: 'Exportar',
  selectBotHint: 'Selecione um bot na barra lateral esquerda para ver sua ponte do Telegram.',
  allBridgesNote: 'Mostrando todas as pontes: o Orca não informou qual bot está selecionado.',
  failedToLoad: 'Falha ao carregar o Telegram Bridge',
  loadingPanel: 'Carregando o Telegram Bridge',
  bridgesWithoutBot: 'Pontes sem bot do Orca',
  orphansText: 'O bot do Orca delas não existe mais. Edite ou remova.',
  noBridgesYet: 'Nenhuma ponte ainda',
  bridgesConnected: (n, connected) => `${n} ${n === 1 ? 'ponte' : 'pontes'} · ${connected} ${connected === 1 ? 'conectada' : 'conectadas'}`,
  noBridgesDescription: 'Uma ponte liga um bot do Telegram a um bot do Orca. Adicione uma para começar.',
  addBridge: 'Adicionar ponte',
  setupTab: 'Configuração',
  tabsLabel: 'Seções do Telegram Bridge',
  noBridgeYet: 'ainda sem ponte',
  noBridgeFor: (bot) => `Nenhuma ponte do Telegram para ${bot}`,
  bridgeConnectsThisBot: 'Uma ponte liga um bot do Telegram a este bot do Orca.'
}

const es: PanelMessages = {
  newTelegramBot: 'Nuevo bot de Telegram',
  nobodyYet:
    'Nadie puede hablar todavía. Escribe al bot en Telegram: tu ID aparece en la tarjeta del bot con un botón Permitir.',
  reviewRoles: 'Tras la actualización, todos los de la lista conservaron acceso total. Revisa sus roles.',
  reviewRolesTitle: 'Revisa los roles',
  promptHelper: 'Una pista para el bot, no un candado: solo se aplican las casillas de arriba. Las personas nunca la ven.',
  allNeedsIds:
    'Seguir la conversación solo funciona con "Solo estas personas y grupos". Mientras cualquiera pueda hablar, el bot lee solo los mensajes dirigidos a él, y nada durante el aprendizaje.',
  logFilters: {
    all: 'Todos los niveles',
    errors: 'Errores',
    warnings: 'Avisos y errores',
    debug: 'Solo depuración'
  },
  auditAction: {
    run: 'Ejecutó una automatización',
    sync: 'Cambió la sincronización',
    new: 'Inició un chat nuevo',
    home: 'Vinculó el Chat principal',
    bind: 'Vinculó un chat',
    rename: 'Renombró el chat',
    retry: 'Lo intentó de nuevo',
    details: 'Abrió los detalles',
    answer: 'Respondió la pregunta de una tarea',
    taskAction: 'Cerró o canceló una tarea',
    refused: 'Rechazado',
    access: 'Cambió quién puede hablar',
    roles: 'Cambió los roles',
    token: 'Cambió el token',
    allow: 'Permitió a una persona',
    bridgeAdded: 'Añadió un puente',
    bridgeRemoved: 'Eliminó un puente'
  },
  allActions: 'Todas las acciones',
  auditResult: { all: 'Todos', done: 'Hecho', refused: 'Rechazado' },
  replyLanguageAuto: 'Automático (idioma de cada mensaje)',
  access: { restricted: 'Solo estas personas y grupos', open: 'Cualquiera en Telegram' },
  permission: {
    chat: 'Hablar con el bot',
    status: '/status',
    bots: '/bots',
    newPrivate: '/new en privado',
    newGroup: '/new en grupos',
    homePrivate: '/home en privado',
    homeGroup: '/home en grupos',
    bindPrivate: '/chats y /bind en privado',
    bindGroup: '/chats y /bind en grupos',
    rename: '/rename',
    sync: '/sync',
    automations: '/automations',
    tasks: '/tasks',
    taskActions: '/tasks: cerrar tareas (Done, Cancel)',
    run: '/run',
    errorDetails: 'Ver detalles de errores (chats privados)'
  },
  runScope: { all: 'Todas', only: 'Solo estas' },
  group: {
    off: { label: 'Desactivado', description: 'El bot ignora los grupos y sale de cualquier grupo al que lo añadan.' },
    addressed: {
      label: 'Responde cuando lo llaman',
      description:
        'Lee solo los mensajes dirigidos a él (una @mención, una respuesta al bot o un comando) y responde a cada uno. Los demás mensajes nunca llegan al bot de Orca.'
    },
    'all-mentioned': {
      label: 'Sigue la conversación, responde cuando lo llaman',
      description:
        'Lee todos los mensajes como contexto y responde solo a una @mención, una respuesta al bot o un comando.'
    },
    'all-helpful': {
      label: 'Sigue la conversación, participa cuando es útil',
      description:
        'Lee todos los mensajes. Responde cuando lo llaman y, por iniciativa propia, cuando claramente puede ayudar; si no, guarda silencio.'
    },
    'all-learn': {
      label: 'Aprende de la conversación, nunca responde',
      description:
        'Lee todos los mensajes para aprender de ellos, como indica el SOUL.md del bot de Orca. Nunca responde en el grupo, ni siquiera cuando lo llaman; los comandos y botones allí no hacen nada.'
    }
  },
  voiceKeyPlaceholder: {
    openrouter: 'Clave de OpenRouter sk-or-…',
    openai: 'Clave de OpenAI sk-…',
    custom: 'Clave de API (opcional)'
  },
  exportUnavailable: 'Exportar requiere la app de escritorio de Orca',
  movedToMember: (n) =>
    `${n === 1 ? '1 persona o grupo tenía' : `${n} personas o grupos tenían`} un rol que ya no existe y ahora ${n === 1 ? 'tiene' : 'tienen'} Miembro.`,
  newRole: 'Rol nuevo',
  status: {
    connected: 'Conectado',
    connecting: 'Conectando',
    needsToken: 'Falta el token',
    error: 'Error',
    paused: 'En pausa'
  },
  removed: (label) => `${label} eliminado.`,
  notAnId: (id) => `"${id}" no es un ID de Telegram. Los IDs son números, como 123456789 o -1001234567890.`,
  settingsSaved: 'Ajustes guardados.',
  connectedTo: (who) => `Conectado a ${who}`,
  connectionFailed: 'Falló la conexión',
  allowedId: (id) => `ID de Telegram ${id} permitido`,
  learnedSending: 'Enviando lo aprendido al bot de Orca. La pestaña Logs muestra cuándo termina.',
  learnedNothing: 'Nada que enviar: no hay mensajes de grupo guardados desde el último lote.',
  logsExported: 'Logs exportados.',
  auditExported: 'Auditoría exportada.',
  removedBridge: 'puente eliminado',
  groupsOff: 'Grupos: desactivado',
  groupsAddressed: 'Grupos: responde cuando lo llaman',
  groupsOpenLearn: 'Grupos: no lee nada (aprender requiere una lista de IDs)',
  groupsOpenFollow: 'Grupos: responde cuando lo llaman (seguir la conversación requiere una lista de IDs)',
  groupsLearn: 'Grupos: aprende de la conversación, nunca responde',
  groupsHelpful: 'Grupos: sigue la conversación, participa cuando es útil',
  groupsMentioned: 'Grupos: sigue la conversación, responde cuando lo llaman',
  peopleLine: (n, roles) => `Personas: ${n} (${roles})`,
  peopleNone: 'Personas: ninguna todavía',
  withGroups: (line, n, roles) => `${line}, grupos: ${n} (${roles})`,
  anyoneOnTelegram: 'Cualquiera en Telegram (Extraño)',
  anyoneWithRole: (n, roles) => `Cualquiera en Telegram (Extraño); con un rol: ${n} (${roles})`,
  firstOrcaBot: 'primer bot de Orca',
  active: 'Activo',
  saveTokenFirst: 'Guarda primero un token de bot.',
  voiceOff: 'Voz: desactivada',
  voiceOn: (provider, hasKey) => `Voz: ${provider}${hasKey ? '' : ' – sin clave de API'}`,
  connectionError: 'Error de conexión',
  unauthorizedUser: 'Usuario de Telegram no autorizado',
  userMessaged: { before: 'El usuario ', after: ' escribió a este bot pero no está en la lista de permitidos.' },
  allowUser: (id) => `Permitir ${id}`,
  groupNotListed: 'Grupo fuera de la lista de permitidos',
  unlistedGroup: {
    before: 'El bot está en el grupo ',
    after: (title) =>
      `${title}, que no está en la lista de permitidos. Permitirlo deja que todos los miembros usen el bot como Miembro.`
  },
  allowGroup: (id) => `Permitir grupo ${id}`,
  openToEveryone: 'Abierto a todos',
  thisBot: 'este bot',
  yourFirstOrcaBot: 'tu primer bot de Orca',
  openText: (bot, orca) =>
    `Cualquiera que encuentre ${bot} en Telegram puede hablar con ${orca}, como Extraño salvo que esté en la lista con un rol. Los extraños no pueden ejecutar automatizaciones, cambiar la sincronización ni acceder a tus chats de Orca, pero el bot les responde con tus permisos. Para limitarlo, pulsa Editar y elige Solo estas personas y grupos.`,
  edit: 'Editar',
  peopleWithRoles: 'Personas con roles (todos los demás son Extraños)',
  peopleAndGroups: 'Personas y grupos',
  telegramId: (n) => `ID de Telegram ${n}`,
  roleForId: (n) => `Rol del ID de Telegram ${n}`,
  removeId: (n) => `Quitar ID de Telegram ${n}`,
  idPlaceholder: 'p. ej. 123456789 o -1001234567890',
  addPersonOrGroup: 'Añadir persona o grupo',
  canEverything: 'puede: todo',
  canOnlyHelp: 'puede: solo /help',
  canChat: 'hablar',
  canList: (list) => `puede: ${list}`,
  automationsMayRun: 'Automatizaciones que puede ejecutar',
  noAutomations: 'Orca aún no tiene automatizaciones.',
  loadingAutomations: 'Cargando automatizaciones…',
  automationsFailed: (reason) =>
    `No se pudieron cargar las automatizaciones de Orca: ${reason}. Cierra y abre Roles para intentarlo de nuevo.`,
  roleName: 'Nombre del rol',
  fullAccessNote: 'El acceso total siempre puede hacerlo todo.',
  strangerNote:
    'Un Extraño puede ser cualquiera en Telegram, así que nunca llega a tus chats de Orca, automatizaciones ni ajustes del puente.',
  extraPrompt: 'Prompt adicional para el bot de Orca',
  deleteRole: 'Eliminar rol',
  roles: 'Roles',
  rolesDescription: 'Qué puede hacer cada rol y un prompt adicional para él',
  addRole: 'Añadir rol',
  copyRolesFrom: 'Copiar roles de',
  chooseBridge: 'Elige un puente',
  copy: 'Copiar',
  copyNote: 'Copiar reemplaza los roles de arriba, no las personas. Guardar lo confirma.',
  editTitle: (label) => `Editar ${label}`,
  tokenStored: 'El token del bot se guarda cifrado en el llavero del sistema. Deja el campo vacío para conservarlo.',
  tokenPaste: 'Pega el token de @BotFather para conectar el bot.',
  connection: 'Conexión',
  tokenLabel: 'Token del bot de Telegram',
  tokenSavedPlaceholder: '•••••••••••••••• (guardado)',
  orcaBotLine: (bot) => `Bot de Orca: ${bot}. Este bot de Telegram habla solo con él.`,
  theFirstOrcaBotFound: 'el primer bot de Orca encontrado',
  whoCanTalk: 'Quién puede hablar',
  anyoneCanUse: 'Cualquiera puede usar este bot',
  anyoneCanUseText: (orca) =>
    `Cualquiera que encuentre este bot puede hablar con ${orca}. Quienes no están en la lista reciben el rol Extraño: sin automatizaciones, sincronización ni chats de Orca, pero el bot les sigue respondiendo con tus permisos.`,
  groups: 'Grupos',
  inGroups: 'En grupos',
  followsNote:
    'Seguir la conversación envía cada mensaje del grupo al bot de Orca: un turno del bot por mensaje.',
  learnHours: 'Enviar lo aprendido cada (horas)',
  learnNote:
    'El puente guarda los mensajes de cada grupo en un archivo y los envía al bot de Orca en un solo turno cada tantas horas (1 a 168), en un chat de Orca nuevo cada vez.',
  sendNow: 'Enviar ahora',
  sendNowNote: 'Envía lo aprendido hasta ahora y reinicia la cuenta.',
  cannotJoin: 'Este bot no puede unirse a grupos',
  cannotJoinText: 'En @BotFather, envía /setjoingroups, elige este bot y selecciona Enable.',
  privacyOn: 'El modo de privacidad está activado',
  privacyText: (learn) =>
    `En los grupos, el bot recibe solo los mensajes dirigidos a él, como comandos y respuestas a sus mensajes. ${
      learn
        ? 'El modo de aprendizaje no ejecuta comandos y nunca publica, así que los mensajes normales del grupo nunca le llegan. Para aprender de todos los mensajes:'
        : 'Para seguir la conversación:'
    }`,
  privacyStep1: '1. En @BotFather, envía /setprivacy y elige este bot.',
  privacyStep2: '2. Elige Disable.',
  privacyStep3: '3. Vuelve a añadir el bot al grupo.',
  privacyAdmin: 'O haz al bot administrador del grupo: un administrador recibe todos los mensajes.',
  auditNoticeLabel: 'Publicar una línea en el grupo cuando alguien cambie su chat compartido, la sincronización o ejecute una automatización',
  features: 'Funciones',
  voiceMessages: 'Mensajes de voz',
  transcriptionProvider: 'Proveedor de transcripción',
  transcriptionKey: 'Clave de API de transcripción',
  transcriptionBaseUrl: 'URL base del servidor',
  transcriptionBaseUrlHint:
    'Endpoint compatible con OpenAI, p. ej. http://127.0.0.1:8080/v1 para audio.cpp.',
  voiceUrlProblem: {
    empty: 'Escribe la URL del servidor para guardar con los mensajes de voz activados.',
    invalid: 'Esta no es una URL http:// o https:// válida.',
    credentials: 'Quita el usuario y la contraseña de la URL; usa el campo de la clave de API.'
  },
  voiceUrlUnencrypted: 'http simple hacia otra máquina: el audio y la clave de API viajan sin cifrar.',
  customModelPlaceholder: 'ID del modelo del servidor',
  customModelHint: 'El ID que lista el propio servidor (ver GET /v1/models). Algunos servidores, como audio.cpp, lo exigen.',
  savedKeyDropped: 'Al guardar se borra la clave de API guardada: se escribió para otro servidor.',
  keySavedPlaceholder: '•••• (guardada)',
  voiceSentTo: (provider, custom) =>
    custom
      ? `Los mensajes de voz y archivos de audio se envían a ${provider} para transcribirlos, y luego el texto va al bot de Orca.`
      : `Los mensajes de voz y archivos de audio se envían a ${provider} para transcribirlos, y luego el texto va al bot de Orca. El proveedor cobra por minuto de audio.`,
  addKeyHint: 'Añade una clave de API, o los mensajes de voz recibirán la respuesta "no activado".',
  syncOrca: 'Sincronizar con Telegram las respuestas del bot en el lado de Orca',
  syncPaused:
    'La sincronización está en pausa mientras el bot esté abierto a todos. Elige Solo estas personas y grupos para usarla.',
  advanced: 'Avanzado',
  replyLanguage: 'Idioma de respuesta en Telegram',
  replyTimeout: 'Tiempo de espera de respuesta (segundos)',
  httpProxy: 'URL del proxy HTTP',
  proxyHint: 'Déjalo vacío a menos que necesites un proxy.',
  transcriptionModel: 'Modelo de transcripción',
  removingNote: 'Eliminar detiene este bot y borra su token, chats y ajustes.',
  save: 'Guardar',
  cancel: 'Cancelar',
  testConnection: 'Probar conexión',
  confirmRemove: 'Confirmar eliminación',
  remove: 'Eliminar',
  keep: 'Conservar',
  refresh: 'Actualizar',
  chatsLabel: (n) => `Chats (${n})`,
  noChatsTitle: 'Aún no hay chats activos de Telegram',
  noChatsDescription: 'Envía un mensaje a tu bot de Telegram después de configurar la lista de permitidos.',
  noChatsYet: 'Aún no hay chats.',
  chatBindings: (label) => `Chats vinculados de ${label}`,
  orcaChat: (id) => `Chat de Orca: ${id}`,
  nextOpensNew: 'El próximo mensaje abre un chat nuevo',
  reset: 'Restablecer',
  logsLabel: (n) => `Logs (${n})`,
  debugLogging: 'Log de depuración',
  bridge: 'Puente',
  logLevelFilter: 'Filtro de nivel de log',
  clearLogs: 'Borrar logs',
  exportLogs: 'Exportar logs',
  noLogsTitle: 'Aún no hay logs de actividad',
  noLogsDescription: 'Los mensajes entrantes de Telegram y los eventos del puente aparecen aquí.',
  showingEntries: (shown, total) => `Mostrando ${shown} de ${total} entradas`,
  noEntriesMatch: 'Ninguna entrada coincide con este filtro',
  turnOnDebug: 'Activa el log de depuración para registrar entradas de depuración.',
  pickLevel: 'Elige otro nivel para ver más entradas.',
  pickLevelOrBridge: 'Elige otro nivel o puente para ver más entradas.',
  allBridges: 'Todos los puentes',
  plugin: 'Plugin',
  bridgeActivityLogs: 'Logs de actividad del puente',
  logDetails: 'Detalles del log',
  orcaPanel: 'Panel de Orca',
  someone: 'Alguien',
  chatMeta: (id) => `chat ${id}`,
  couldNotLoadAudit: 'No se pudo cargar la auditoría',
  loadingAudit: 'Cargando la auditoría',
  noEntriesMatchFilters: 'Ninguna entrada coincide con estos filtros',
  pickActionOrResult: 'Elige otra acción o resultado.',
  nothingRecorded: 'Aún no hay nada registrado.',
  showingOf: (shown, total) => `Mostrando ${shown} de ${total}`,
  auditEntries: 'Entradas de auditoría',
  auditTab: 'Auditoría',
  action: 'Acción',
  result: 'Resultado',
  export: 'Exportar',
  selectBotHint: 'Selecciona un bot en la barra lateral izquierda para ver su puente de Telegram.',
  allBridgesNote: 'Mostrando todos los puentes: Orca no indicó qué bot está seleccionado.',
  failedToLoad: 'No se pudo cargar Telegram Bridge',
  loadingPanel: 'Cargando Telegram Bridge',
  bridgesWithoutBot: 'Puentes sin bot de Orca',
  orphansText: 'Su bot de Orca ya no existe. Edítalos o elimínalos.',
  noBridgesYet: 'Aún no hay puentes',
  bridgesConnected: (n, connected) => `${n} ${n === 1 ? 'puente' : 'puentes'} · ${connected} ${connected === 1 ? 'conectado' : 'conectados'}`,
  noBridgesDescription: 'Un puente conecta un bot de Telegram con un bot de Orca. Añade uno para empezar.',
  addBridge: 'Añadir puente',
  setupTab: 'Configuración',
  tabsLabel: 'Secciones de Telegram Bridge',
  noBridgeYet: 'aún sin puente',
  noBridgeFor: (bot) => `No hay puente de Telegram para ${bot}`,
  bridgeConnectsThisBot: 'Un puente conecta un bot de Telegram con este bot de Orca.'
}

const zhCN: PanelMessages = {
  newTelegramBot: '新的 Telegram 机器人',
  nobodyYet: '目前还没有人可以聊天。请在 Telegram 上给机器人发消息：你的 ID 会出现在机器人卡片上，并带有“允许”按钮。',
  reviewRoles: '更新后，名单中的所有人都保留了完全访问权限。请检查他们的角色。',
  reviewRolesTitle: '请检查角色',
  promptHelper: '这只是给机器人的提示，不是锁：只有上面的复选框会被强制执行。用户永远看不到它。',
  allNeedsIds:
    '只有选择“仅限这些人和群组”时才能跟随对话。当任何人都能聊天时，机器人只读取发给它的消息，学习模式下则什么都不读取。',
  logFilters: { all: '所有级别', errors: '错误', warnings: '警告和错误', debug: '仅调试' },
  auditAction: {
    run: '运行了自动化',
    sync: '更改了同步',
    new: '开始了新聊天',
    home: '绑定了主聊天',
    bind: '绑定了聊天',
    rename: '重命名了聊天',
    retry: '重试了',
    details: '打开了详情',
    answer: '回答了任务的问题',
    taskAction: '关闭或取消了任务',
    refused: '已拒绝',
    access: '更改了谁可以聊天',
    roles: '更改了角色',
    token: '更改了令牌',
    allow: '允许了一个人',
    bridgeAdded: '添加了桥接',
    bridgeRemoved: '移除了桥接'
  },
  allActions: '所有操作',
  auditResult: { all: '全部', done: '已完成', refused: '已拒绝' },
  replyLanguageAuto: '自动（每条消息的语言）',
  access: { restricted: '仅限这些人和群组', open: 'Telegram 上的任何人' },
  permission: {
    chat: '与机器人聊天',
    status: '/status',
    bots: '/bots',
    newPrivate: '私聊中的 /new',
    newGroup: '群组中的 /new',
    homePrivate: '私聊中的 /home',
    homeGroup: '群组中的 /home',
    bindPrivate: '私聊中的 /chats 和 /bind',
    bindGroup: '群组中的 /chats 和 /bind',
    rename: '/rename',
    sync: '/sync',
    automations: '/automations',
    tasks: '/tasks',
    taskActions: '/tasks：关闭任务（完成、取消）',
    run: '/run',
    errorDetails: '查看错误详情（私聊）'
  },
  runScope: { all: '全部', only: '仅限这些' },
  group: {
    off: { label: '关闭', description: '机器人忽略群组，并会退出被添加进的任何群组。' },
    addressed: {
      label: '被呼叫时回答',
      description:
        '只读取发给它的消息（@提及、对机器人的回复或命令）并逐条回答。其他消息永远不会到达 Orca 机器人。'
    },
    'all-mentioned': {
      label: '跟随对话，被呼叫时回答',
      description: '读取每条消息作为上下文，只回答 @提及、对机器人的回复或命令。'
    },
    'all-helpful': {
      label: '跟随对话，有用时加入',
      description: '读取每条消息。被呼叫时回答;在明显能帮上忙时也会主动回答;其余时间保持沉默。'
    },
    'all-learn': {
      label: '从对话中学习，从不回答',
      description:
        '按 Orca 机器人的 SOUL.md 所述，读取每条消息以便学习。绝不在群里回答，即使被呼叫也不会;那里的命令和按钮都不起作用。'
    }
  },
  voiceKeyPlaceholder: {
    openrouter: 'OpenRouter 密钥 sk-or-…',
    openai: 'OpenAI 密钥 sk-…',
    custom: 'API 密钥（可选）'
  },
  exportUnavailable: '导出需要 Orca 桌面应用',
  movedToMember: (n) => `${n} 个人或群组的角色已不存在，现在改为“成员”。`,
  newRole: '新角色',
  status: { connected: '已连接', connecting: '连接中', needsToken: '需要令牌', error: '错误', paused: '已暂停' },
  removed: (label) => `已移除 ${label}。`,
  notAnId: (id) => `“${id}”不是 Telegram ID。ID 是数字，例如 123456789 或 -1001234567890。`,
  settingsSaved: '设置已保存。',
  connectedTo: (who) => `已连接到 ${who}`,
  connectionFailed: '连接失败',
  allowedId: (id) => `已允许 Telegram ID ${id}`,
  learnedSending: '正在把学到的内容发送给 Orca 机器人。完成时“日志”标签页会显示。',
  learnedNothing: '没有可发送的内容：自上一批以来没有保存任何群消息。',
  logsExported: '日志已导出。',
  auditExported: '审计已导出。',
  removedBridge: '已移除的桥接',
  groupsOff: '群组：关闭',
  groupsAddressed: '群组：被呼叫时回答',
  groupsOpenLearn: '群组：不读取任何内容（学习需要 ID 名单）',
  groupsOpenFollow: '群组：被呼叫时回答（跟随对话需要 ID 名单）',
  groupsLearn: '群组：从对话中学习，从不回答',
  groupsHelpful: '群组：跟随对话，有用时加入',
  groupsMentioned: '群组：跟随对话，被呼叫时回答',
  peopleLine: (n, roles) => `用户：${n}（${roles}）`,
  peopleNone: '用户：暂无',
  withGroups: (line, n, roles) => `${line}，群组：${n}（${roles}）`,
  anyoneOnTelegram: 'Telegram 上的任何人（陌生人）',
  anyoneWithRole: (n, roles) => `Telegram 上的任何人（陌生人）；已分配角色：${n}（${roles}）`,
  firstOrcaBot: '第一个 Orca 机器人',
  active: '启用',
  saveTokenFirst: '请先保存机器人令牌。',
  voiceOff: '语音：关闭',
  voiceOn: (provider, hasKey) => `语音：${provider}${hasKey ? '' : ' – 没有 API 密钥'}`,
  connectionError: '连接错误',
  unauthorizedUser: '未授权的 Telegram 用户',
  userMessaged: { before: '用户 ', after: ' 给此机器人发了消息，但不在允许名单中。' },
  allowUser: (id) => `允许 ${id}`,
  groupNotListed: '群组不在允许名单中',
  unlistedGroup: {
    before: '机器人在群组 ',
    after: (title) => `${title} 中，该群组不在允许名单中。允许后，每位成员都能以“成员”身份使用机器人。`
  },
  allowGroup: (id) => `允许群组 ${id}`,
  openToEveryone: '对所有人开放',
  thisBot: '此机器人',
  yourFirstOrcaBot: '你的第一个 Orca 机器人',
  openText: (bot, orca) =>
    `任何在 Telegram 上找到 ${bot} 的人都可以与 ${orca} 聊天，除非列入名单并分配了角色，否则都是“陌生人”。陌生人不能运行自动化、更改同步或访问你的 Orca 聊天，但机器人会以你的权限回答他们。要限制访问，请点击“编辑”并选择“仅限这些人和群组”。`,
  edit: '编辑',
  peopleWithRoles: '已分配角色的用户（其他所有人都是陌生人）',
  peopleAndGroups: '用户和群组',
  telegramId: (n) => `Telegram ID ${n}`,
  roleForId: (n) => `Telegram ID ${n} 的角色`,
  removeId: (n) => `移除 Telegram ID ${n}`,
  idPlaceholder: '例如 123456789 或 -1001234567890',
  addPersonOrGroup: '添加用户或群组',
  canEverything: '可以：所有操作',
  canOnlyHelp: '可以：仅 /help',
  canChat: '聊天',
  canList: (list) => `可以：${list}`,
  automationsMayRun: '可运行的自动化',
  noAutomations: 'Orca 还没有自动化。',
  loadingAutomations: '正在加载自动化…',
  automationsFailed: (reason) => `无法加载 Orca 的自动化：${reason}。请关闭后重新打开“角色”重试。`,
  roleName: '角色名称',
  fullAccessNote: '完全访问权限始终可以执行所有操作。',
  strangerNote: '陌生人可能是 Telegram 上的任何人，因此永远无法访问你的 Orca 聊天、自动化或桥接设置。',
  extraPrompt: '给 Orca 机器人的额外提示',
  deleteRole: '删除角色',
  roles: '角色',
  rolesDescription: '每个角色可以做什么，以及它的额外提示',
  addRole: '添加角色',
  copyRolesFrom: '从以下桥接复制角色',
  chooseBridge: '选择一个桥接',
  copy: '复制',
  copyNote: '复制会替换上面的角色，不会替换用户。保存后生效。',
  editTitle: (label) => `编辑 ${label}`,
  tokenStored: '机器人令牌已加密存储在系统钥匙串中。留空则保持不变。',
  tokenPaste: '粘贴来自 @BotFather 的令牌以连接机器人。',
  connection: '连接',
  tokenLabel: 'Telegram 机器人令牌',
  tokenSavedPlaceholder: '•••••••••••••••• (已保存)',
  orcaBotLine: (bot) => `Orca 机器人：${bot}。此 Telegram 机器人只与它对话。`,
  theFirstOrcaBotFound: '找到的第一个 Orca 机器人',
  whoCanTalk: '谁可以聊天',
  anyoneCanUse: '任何人都可以使用此机器人',
  anyoneCanUseText: (orca) =>
    `任何找到此机器人的人都可以与 ${orca} 聊天。不在名单中的人会获得“陌生人”角色：不能使用自动化、同步或 Orca 聊天，但机器人仍会以你的权限回答他们。`,
  groups: '群组',
  inGroups: '在群组中',
  followsNote: '跟随对话会把每条群消息都发送给 Orca 机器人：每条消息触发一轮机器人处理。',
  learnHours: '每隔多少小时发送学到的内容',
  learnNote:
    '桥接会把每个群组的消息保存到文件，并每隔这么多小时（1 到 168）在一轮中发送给 Orca 机器人，每次都使用新的 Orca 聊天。',
  sendNow: '立即发送',
  sendNowNote: '发送到目前为止学到的内容并重新计时。',
  cannotJoin: '此机器人无法加入群组',
  cannotJoinText: '在 @BotFather 中发送 /setjoingroups,选择此机器人并选择 Enable。',
  privacyOn: '隐私模式已开启',
  privacyText: (learn) =>
    `在群组中，机器人只会收到发给它的消息，例如命令和对它消息的回复。${
      learn
        ? '学习模式不运行命令也从不发言，因此普通群消息永远不会到达它。要从每条消息中学习：'
        : '要跟随对话：'
    }`,
  privacyStep1: '1. 在 @BotFather 中发送 /setprivacy 并选择此机器人。',
  privacyStep2: '2. 选择 Disable。',
  privacyStep3: '3. 重新把机器人添加到群组。',
  privacyAdmin: '或者把机器人设为群组管理员：管理员会收到每条消息。',
  auditNoticeLabel: '当有人更改群组的共享聊天、同步或运行自动化时，在群里发一行通知',
  features: '功能',
  voiceMessages: '语音消息',
  transcriptionProvider: '转写服务商',
  transcriptionKey: '转写 API 密钥',
  transcriptionBaseUrl: '服务器基础 URL',
  transcriptionBaseUrlHint:
    '兼容 OpenAI 的端点，例如 audio.cpp 的 http://127.0.0.1:8080/v1。',
  voiceUrlProblem: {
    empty: '语音消息开启时，请填写服务器 URL 后再保存。',
    invalid: '这不是有效的 http:// 或 https:// URL。',
    credentials: '请从 URL 中去掉用户名和密码；请使用 API 密钥字段。'
  },
  voiceUrlUnencrypted: '以明文 http 连接另一台机器：音频和 API 密钥传输时不加密。',
  customModelPlaceholder: '服务器的模型 ID',
  customModelHint: '服务器自己列出的 ID（见 GET /v1/models）。有些服务器（例如 audio.cpp）必须填写。',
  savedKeyDropped: '保存会删除已保存的 API 密钥：它是为另一个服务器填写的。',
  keySavedPlaceholder: '•••• (已保存)',
  voiceSentTo: (provider, custom) =>
    custom
      ? `语音消息和音频文件会发送到 ${provider} 进行转写，然后文字交给 Orca 机器人。`
      : `语音消息和音频文件会发送到 ${provider} 进行转写，然后文字交给 Orca 机器人。服务商按音频分钟数收费。`,
  addKeyHint: '请添加 API 密钥，否则语音消息会收到“未启用”的回复。',
  syncOrca: '把 Bot 在 Orca 端的回答同步到 Telegram',
  syncPaused: '机器人对所有人开放时，同步会暂停。选择“仅限这些人和群组”后才能使用。',
  advanced: '高级',
  replyLanguage: 'Telegram 回复语言',
  replyTimeout: '回复超时（秒）',
  httpProxy: 'HTTP 代理 URL',
  proxyHint: '除非需要代理，否则请留空。',
  transcriptionModel: '转写模型',
  removingNote: '移除会停止此机器人，并删除它的令牌、聊天和设置。',
  save: '保存',
  cancel: '取消',
  testConnection: '测试连接',
  confirmRemove: '确认移除',
  remove: '移除',
  keep: '保留',
  refresh: '刷新',
  chatsLabel: (n) => `聊天 (${n})`,
  noChatsTitle: '还没有活跃的 Telegram 聊天',
  noChatsDescription: '配置好允许名单后，请给你的 Telegram 机器人发一条消息。',
  noChatsYet: '还没有聊天。',
  chatBindings: (label) => `${label} 的聊天绑定`,
  orcaChat: (id) => `Orca 聊天：${id}`,
  nextOpensNew: '下一条消息会打开新聊天',
  reset: '重置',
  logsLabel: (n) => `日志 (${n})`,
  debugLogging: '调试日志',
  bridge: '桥接',
  logLevelFilter: '日志级别筛选',
  clearLogs: '清除日志',
  exportLogs: '导出日志',
  noLogsTitle: '还没有活动日志',
  noLogsDescription: '收到的 Telegram 消息和桥接事件会显示在这里。',
  showingEntries: (shown, total) => `显示 ${shown} / ${total} 条`,
  noEntriesMatch: '没有符合此筛选的条目',
  turnOnDebug: '开启“调试日志”以记录调试条目。',
  pickLevel: '选择其他级别以查看更多条目。',
  pickLevelOrBridge: '选择其他级别或桥接以查看更多条目。',
  allBridges: '所有桥接',
  plugin: '插件',
  bridgeActivityLogs: '桥接活动日志',
  logDetails: '日志详情',
  orcaPanel: 'Orca 面板',
  someone: '某人',
  chatMeta: (id) => `聊天 ${id}`,
  couldNotLoadAudit: '无法加载审计',
  loadingAudit: '正在加载审计',
  noEntriesMatchFilters: '没有符合这些筛选的条目',
  pickActionOrResult: '选择其他操作或结果。',
  nothingRecorded: '还没有任何记录。',
  showingOf: (shown, total) => `显示 ${shown} / ${total}`,
  auditEntries: '审计条目',
  auditTab: '审计',
  action: '操作',
  result: '结果',
  export: '导出',
  selectBotHint: '在左侧边栏选择一个机器人，查看它的 Telegram 桥接。',
  allBridgesNote: '显示所有桥接：Orca 没有说明选中了哪个机器人。',
  failedToLoad: 'Telegram Bridge 加载失败',
  loadingPanel: '正在加载 Telegram Bridge',
  bridgesWithoutBot: '没有 Orca 机器人的桥接',
  orphansText: '它们的 Orca 机器人已不存在。请编辑或移除它们。',
  noBridgesYet: '还没有桥接',
  bridgesConnected: (n, connected) => `${n} 个桥接 · ${connected} 个已连接`,
  noBridgesDescription: '一个桥接把一个 Telegram 机器人连接到一个 Orca 机器人。添加一个即可开始。',
  addBridge: '添加桥接',
  setupTab: '设置',
  tabsLabel: 'Telegram Bridge 分区',
  noBridgeYet: '还没有桥接',
  noBridgeFor: (bot) => `${bot} 还没有 Telegram 桥接`,
  bridgeConnectsThisBot: '一个桥接把一个 Telegram 机器人连接到此 Orca 机器人。'
}

const CATALOG: Record<PanelLanguage, PanelMessages> = { en, 'pt-BR': ptBR, es, 'zh-CN': zhCN }

export function tp(lang: PanelLanguage): PanelMessages {
  return CATALOG[lang]
}
