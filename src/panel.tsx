import {
  atom,
  Badge,
  Box,
  Button,
  Callout,
  Card,
  Checkbox,
  Code,
  CodeView,
  Collapsible,
  EmptyState,
  files,
  Heading,
  host,
  IconButton,
  Input,
  List,
  ListItem,
  on,
  plugin,
  RadioGroup,
  read,
  RelativeTime,
  Row,
  Select,
  set,
  Spinner,
  Stack,
  Switch,
  Tab,
  Tabs,
  Text,
  Textarea,
  env,
  type Atom,
  type IconName,
  type PanelContext
} from 'orca'
import type {
  AuditAction,
  AuditEntry,
  AuditQuery,
  BridgeConfig,
  BridgeConnectionStatus,
  BridgeLogEntry,
  BridgeState,
  BridgeView,
  FocusedBot,
  GroupMode,
  GroupReply,
  SaveConfigInput,
  VoiceProvider
} from './protocol'
import type { ReplyLanguageSetting } from './i18n'
import { panelLanguage, tp, type PanelMessages } from './panel-i18n'
import { parseVoiceUrl, sendsUnencrypted, voiceKeyDestination } from './voice-url'
import {
  BUILT_IN_ROLE_IDS,
  FULL_ROLE_ID,
  MEMBER_ROLE_ID,
  normalizeRoles,
  ROLE_PERMISSIONS,
  STRANGER_FORBIDDEN,
  STRANGER_ROLE_ID,
  type BridgeRole,
  type RolePermission
} from './roles'

type LogFilter = 'all' | 'errors' | 'warnings' | 'debug'
// Who can talk to the bot: only the listed Telegram IDs (the list may start empty), or anyone.
type AccessMode = 'restricted' | 'open'

// Select option values must be non-empty: these stand for "every bridge" and "no bridge".
const ALL_BRIDGES = 'all'
const PLUGIN_LOGS = '__plugin__'

const bridgeState = atom<BridgeState | null>(null)
type PanelTab = 'setup' | 'bindings' | 'logs' | 'audit'
const activeTab = atom<PanelTab>('setup', 'setup', { persist: 'plugin' })
const logFilter = atom<LogFilter>('logFilter', 'all', { persist: 'plugin' })
const logBridgeFilter = atom<string>('logBridgeFilter', ALL_BRIDGES, { persist: 'plugin' })
// The bot selected in Orca's sidebar, as the worker found it; null until its first answer.
const focus = atom<FocusedBot | null>(null)
// Rises with each focus request; an answer to an older request is dropped.
let focusRequest = 0

type AuditActionFilter = AuditAction | 'all'
type AuditResultFilter = 'all' | 'done' | 'refused'
const auditActionFilter = atom<AuditActionFilter>('auditActionFilter', 'all', { persist: 'plugin' })
const auditResultFilter = atom<AuditResultFilter>('auditResultFilter', 'all', { persist: 'plugin' })
// The audit lives in the worker; the tab asks for it when opened, on Refresh and on filter changes.
type AuditLoad =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; entries: AuditEntry[]; total: number }
  | { status: 'failed'; reason: string }
const audit = atom<AuditLoad>({ status: 'idle' })
// Rises with each audit request; an answer to an older request (other bot or filters) is dropped.
let auditRequest = 0

// The bridge whose editor is open; one at a time.
const editingBridgeId = atom<string | null>(null)
// The bridge whose Remove was pressed once; a second press on Confirm remove removes it.
const confirmRemoveId = atom<string | null>(null)
// Roles whose section is open in the editor; Collapsible is driven from here so it opens and
// closes predictably.
const openRoleIds = atom<string[]>([])

const tokenDraft = atom('')
const accessModeDraft = atom<AccessMode>('restricted')
// One row per Telegram user or group ID with its role. `key` keeps each row's field in place
// while rows above it are removed.
type AssignmentRow = { key: string; id: string; roleId: string; saved: boolean }
const assignmentRowsDraft = atom<AssignmentRow[]>([])
// Pixels. The ID field fits "-1001234567890 @a_long_username"; the role field fits "Full access".
const ID_FIELD_WIDTH = 260
const ROLE_FIELD_WIDTH = 140
let rowSeq = 0
// Shown under the rows when Save is refused: a row that is not an ID.
const allowedIdsError = atom<string | null>(null)
const rolesDraft = atom<BridgeRole[]>([])
// Why rows changed role without being touched (their role was deleted or copied over).
const rolesNote = atom<string | null>(null)
// The bridge whose roles "Copy" takes; '' = none chosen.
const copyRolesFrom = atom('')
// Orca's automations for the "Only these" run list, loaded when Roles is opened.
type AutomationsLoad =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; items: { id: string; name: string }[] }
  | { status: 'failed'; reason: string }
const automations = atom<AutomationsLoad>({ status: 'idle' })
// Why the last Save failed; shown only next to the editor's buttons, not again at the top.
const saveError = atom<string | null>(null)
const proxyUrlDraft = atom('')
const timeoutDraft = atom('300')
const syncOrcaOutboundDraft = atom(false)
const replyLanguageDraft = atom<ReplyLanguageSetting>('en')
const allowGroupsDraft = atom(false)
const groupModeDraft = atom<GroupMode>('addressed')
const groupReplyDraft = atom<GroupReply>('mentioned')
const learnBatchHoursDraft = atom('6')
const groupAuditNoticeDraft = atom(false)
const voiceEnabledDraft = atom(false)
const voiceProviderDraft = atom<VoiceProvider>('openrouter')
const voiceModelDraft = atom('')
const voiceBaseUrlDraft = atom('')
const voiceKeyDraft = atom('')
const busy = atom(false)
const feedback = atom<{ tone: 'success' | 'danger' | 'accent'; text: string } | null>(null)
// The bridge the drafts were filled from.
const hydratedFor = atom<string | null>(null)
// Set by any form edit; worker refreshes must not overwrite unsaved drafts.
const formDirty = atom(false)

const MAX_LABEL = 500

// The panel speaks Orca's UI language, not the bridge's Telegram reply language.
function m(): PanelMessages {
  return tp(panelLanguage(env.locale))
}

function logFilters(): Array<{ value: LogFilter; label: string }> {
  const { logFilters: f } = m()
  return [
    { value: 'all', label: f.all },
    { value: 'errors', label: f.errors },
    { value: 'warnings', label: f.warnings },
    { value: 'debug', label: f.debug }
  ]
}
function auditActionOptions(): Array<{ value: AuditActionFilter; label: string }> {
  const { auditAction, allActions } = m()
  return [
    { value: 'all', label: allActions },
    ...(Object.keys(auditAction) as AuditAction[]).map((value) => ({ value, label: auditAction[value] }))
  ]
}
function auditResultOptions(): Array<{ value: AuditResultFilter; label: string }> {
  const { auditResult } = m()
  return [
    { value: 'all', label: auditResult.all },
    { value: 'done', label: auditResult.done },
    { value: 'refused', label: auditResult.refused }
  ]
}
// Language names stay in their own language, so each can be found whatever the panel speaks.
function replyLanguageOptions(): Array<{ value: ReplyLanguageSetting; label: string }> {
  return [
    { value: 'auto', label: m().replyLanguageAuto },
    { value: 'en', label: 'English' },
    { value: 'pt-BR', label: 'Português (Brasil)' },
    { value: 'es', label: 'Español' },
    { value: 'zh-CN', label: '中文' }
  ]
}
function accessOptions(): Array<{ value: AccessMode; label: string }> {
  const { access } = m()
  return [
    { value: 'restricted', label: access.restricted },
    { value: 'open', label: access.open }
  ]
}
function runScopeOptions() {
  const { runScope } = m()
  return [
    { value: 'all', label: runScope.all },
    { value: 'only', label: runScope.only }
  ]
}
// One choice says both what the bot reads in a group and when it answers; it maps to allowGroups,
// groupMode and groupReply.
type GroupBehavior = 'off' | 'addressed' | 'all-mentioned' | 'all-helpful' | 'all-learn'
const GROUP_BEHAVIORS: GroupBehavior[] = ['off', 'addressed', 'all-mentioned', 'all-helpful', 'all-learn']
function groupOptions(): Array<{ value: GroupBehavior; label: string; description: string }> {
  const { group } = m()
  return GROUP_BEHAVIORS.map((value) => ({ value, label: group[value].label, description: group[value].description }))
}

function groupBehavior(allowGroups: boolean, groupMode: GroupMode, groupReply: GroupReply): GroupBehavior {
  if (!allowGroups) return 'off'
  return groupMode === 'addressed' ? 'addressed' : `all-${groupReply}`
}
const VOICE_PROVIDER_OPTIONS: Array<{ value: VoiceProvider; label: string }> = [
  { value: 'openrouter', label: 'OpenRouter' },
  { value: 'openai', label: 'OpenAI' },
  { value: 'custom', label: 'Custom (OpenAI-compatible)' }
]
const VOICE_PROVIDER_LABEL: Record<VoiceProvider, string> = {
  openrouter: 'OpenRouter',
  openai: 'OpenAI',
  custom: 'Custom endpoint'
}
const VOICE_DEFAULT_MODEL: Record<VoiceProvider, string> = {
  openrouter: 'openai/whisper-large-v3',
  openai: 'gpt-transcribe',
  // A custom server names its own model; the field stays a placeholder hint instead.
  custom: ''
}

function clip(text: string): string {
  return text.length > MAX_LABEL ? `${text.slice(0, MAX_LABEL)}…` : text
}

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

function edit<T>(draft: Atom<T>, value: T): void {
  set(draft, value)
  set(formDirty, true)
}

function findBridge(state: BridgeState, bridgeId: string | null): BridgeView | undefined {
  return bridgeId ? state.bridges.find((b) => b.id === bridgeId) : undefined
}

function isTelegramId(id: string): boolean {
  return /^-?\d+$/.test(id)
}

// The valid IDs of a saved list, as the worker reads it.
function telegramIds(raw: string): string[] {
  return [...new Set(raw.split(/[\s,;]+/).filter(isTelegramId))]
}

// `saved`: the ID is on the saved list, so its field is read-only (to change an ID, remove the row
// and add another). Rows added in the editor stay editable until Save.
function newRow(id: string, roleId: string, saved = false): AssignmentRow {
  rowSeq += 1
  return { key: `row-${rowSeq}`, id, roleId, saved }
}

// Restricted: the listed IDs, each with its role (Member when it has none, as the worker reads
// it). Open: the IDs that have a role. Assignments outside a restricted list are not shown, so
// a save never lets them talk.
function rowsFromConfig(config: BridgeConfig): AssignmentRow[] {
  const ids = config.restricted
    ? telegramIds(config.allowedUserIds)
    : Object.keys(config.roleAssignments)
  return ids.map((id) => newRow(id, config.roleAssignments[id] ?? MEMBER_ROLE_ID, true))
}

function updateRow(key: string, patch: Partial<AssignmentRow>): void {
  edit(
    assignmentRowsDraft,
    read(assignmentRowsDraft).map((row) => (row.key === key ? { ...row, ...patch } : row))
  )
}

function updateRole(roleId: string, change: (role: BridgeRole) => BridgeRole): void {
  edit(
    rolesDraft,
    read(rolesDraft).map((role) => (role.id === roleId ? change(role) : role))
  )
}

// After roles were deleted or replaced, rows whose role is gone get Member, and the note says so.
function rowsFallBackToMember(roles: BridgeRole[]): void {
  const known = new Set(roles.map((r) => r.id))
  const rows = read(assignmentRowsDraft)
  const moved = rows.filter((row) => !known.has(row.roleId)).length
  if (moved === 0) return
  edit(
    assignmentRowsDraft,
    rows.map((row) => (known.has(row.roleId) ? row : { ...row, roleId: MEMBER_ROLE_ID }))
  )
  set(
    rolesNote,
    m().movedToMember(moved)
  )
}

function addRole(): void {
  const id = `r-${Math.random().toString(36).slice(2, 8)}`
  edit(rolesDraft, [
    ...read(rolesDraft),
    { id, name: m().newRole, permissions: ['chat', 'status', 'newPrivate'], prompt: '', runAutomationIds: null }
  ])
}

function deleteRole(roleId: string): void {
  const roles = read(rolesDraft).filter((r) => r.id !== roleId)
  edit(rolesDraft, roles)
  rowsFallBackToMember(roles)
}

// Replaces this editor's roles with another bridge's; its people are not copied. Saved with Save.
function copyRoles(state: BridgeState): void {
  const from = findBridge(state, read(copyRolesFrom))
  if (!from) return
  const roles = normalizeRoles(from.config.roles)
  edit(rolesDraft, roles)
  rowsFallBackToMember(roles)
}

async function loadAutomations(): Promise<void> {
  const now = read(automations).status
  if (now === 'loading' || now === 'ready') return
  set(automations, { status: 'loading' })
  try {
    const list = await plugin.request('bridge.listAutomations')
    set(automations, { status: 'ready', items: list.map((a) => ({ id: a.id, name: a.name })) })
  } catch (err) {
    set(automations, { status: 'failed', reason: errorText(err) })
  }
}

// Fills the drafts from the bridge being edited. Without `force` it only fills an editor that
// has not been filled yet, so worker pushes never overwrite what the user typed.
function hydrateForm(state: BridgeState, force = false): void {
  const id = read(editingBridgeId)
  const bridge = findBridge(state, id)
  if (!bridge) return
  if (!force && read(hydratedFor) === id) return
  set(accessModeDraft, bridge.config.restricted ? 'restricted' : 'open')
  set(allowedIdsError, null)
  set(assignmentRowsDraft, rowsFromConfig(bridge.config))
  set(rolesDraft, normalizeRoles(bridge.config.roles))
  set(rolesNote, null)
  set(proxyUrlDraft, bridge.config.proxyUrl)
  set(timeoutDraft, String(bridge.config.replyTimeoutSec))
  set(syncOrcaOutboundDraft, bridge.config.syncOrcaOutbound)
  set(replyLanguageDraft, bridge.config.replyLanguage)
  set(allowGroupsDraft, bridge.config.allowGroups)
  set(groupModeDraft, bridge.config.groupMode)
  set(groupReplyDraft, bridge.config.groupReply)
  set(learnBatchHoursDraft, String(bridge.config.learnBatchHours))
  set(groupAuditNoticeDraft, bridge.config.groupAuditNotice)
  set(voiceEnabledDraft, bridge.config.voiceEnabled)
  set(voiceProviderDraft, bridge.config.voiceProvider)
  set(voiceModelDraft, bridge.config.voiceModel)
  set(voiceBaseUrlDraft, bridge.config.voiceBaseUrl)
  set(hydratedFor, id)
  set(formDirty, false)
}

function openEditor(state: BridgeState, bridgeId: string): void {
  set(editingBridgeId, bridgeId)
  set(confirmRemoveId, null)
  set(tokenDraft, '')
  set(voiceKeyDraft, '')
  set(allowedIdsError, null)
  set(copyRolesFrom, '')
  set(automations, { status: 'idle' })
  set(saveError, null)
  hydrateForm(state, true)
}

function closeEditor(): void {
  set(editingBridgeId, null)
  set(hydratedFor, null)
  set(tokenDraft, '')
  set(voiceKeyDraft, '')
  set(allowedIdsError, null)
  set(saveError, null)
  set(formDirty, false)
}

function statusMeta(status: BridgeConnectionStatus): {
  label: string
  tone: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
} {
  switch (status) {
    case 'connected':
      return { label: m().status.connected, tone: 'success' }
    case 'connecting':
      return { label: m().status.connecting, tone: 'accent' }
    case 'needs_token':
      return { label: m().status.needsToken, tone: 'warning' }
    case 'error':
      return { label: m().status.error, tone: 'danger' }
    case 'stopped':
      return { label: m().status.paused, tone: 'neutral' }
  }
}

// The bot's @username is the one name people see. It is unknown until the token is checked, so
// lists where old bridges must stay apart pass the stored name as the fallback.
function bridgeLabel(bridge: BridgeView, fallback = m().newTelegramBot): string {
  return bridge.botUsername ? `@${bridge.botUsername}` : fallback
}

async function refresh(): Promise<void> {
  try {
    const next = await plugin.request('bridge.getState')
    set(bridgeState, next)
    hydrateForm(next, !read(formDirty))
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

function focusKey(value: FocusedBot | null): string | null {
  if (!value) return null
  return value.kind === 'bot' ? `bot:${value.bot.name}` : value.kind
}

// The worker reads Orca's focus itself (its workspace ids match its workspace list), so a focus
// change only says when to ask. A failed request counts as unknown: every bridge stays reachable.
async function refreshFocus(): Promise<void> {
  const request = ++focusRequest
  let next: FocusedBot
  try {
    next = await plugin.request('bridge.focusedBot')
  } catch (err) {
    next = { kind: 'unknown', reason: errorText(err) }
  }
  if (request !== focusRequest) return
  const before = read(focus)
  // An editor, a pending Remove or a message belongs to the bot that was shown.
  if (before && focusKey(before) !== focusKey(next)) {
    closeEditor()
    set(confirmRemoveId, null)
    if (read(bridgeState)) set(feedback, null)
  }
  set(focus, next)
  // The audit shown belongs to the bot that was shown.
  if (before && focusKey(before) !== focusKey(next)) reloadAuditIfShown()
}

// `orcaBot` pins the new bridge to the bot it was added for.
async function addBridge(orcaBot?: string): Promise<void> {
  set(busy, true)
  set(feedback, null)
  try {
    const res = await plugin.request('bridge.add', orcaBot ? { orcaBot } : {})
    set(bridgeState, res.state)
    openEditor(res.state, res.bridgeId)
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  } finally {
    set(busy, false)
  }
}

async function removeBridge(bridge: BridgeView): Promise<void> {
  set(busy, true)
  set(feedback, null)
  try {
    const next = await plugin.request('bridge.remove', { bridgeId: bridge.id })
    set(bridgeState, next)
    if (read(editingBridgeId) === bridge.id) closeEditor()
    set(feedback, { tone: 'success', text: m().removed(bridgeLabel(bridge, bridge.name)) })
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  } finally {
    set(confirmRemoveId, null)
    set(busy, false)
  }
}

// The bridge's bot is fixed by where it is shown: the focused bot, or the bot it already has.
async function saveConfig(bridge: BridgeView, orcaBot: string): Promise<void> {
  const restricted = read(accessModeDraft) === 'restricted'
  // Empty rows are skipped; a row that is not an ID refuses the save rather than losing it.
  const rows = read(assignmentRowsDraft)
    .map((row) => ({ ...row, id: row.id.trim() }))
    .filter((row) => row.id !== '')
  const notAnId = rows.find((row) => !isTelegramId(row.id))
  if (notAnId) {
    set(allowedIdsError, clip(m().notAnId(notAnId.id)))
    return
  }
  const roles = read(rolesDraft)
  const known = new Set(roles.map((r) => r.id))
  const roleAssignments: Record<string, string> = {}
  for (const row of rows) roleAssignments[row.id] = known.has(row.roleId) ? row.roleId : MEMBER_ROLE_ID
  const ids = [...new Set(rows.map((row) => row.id))]
  set(busy, true)
  set(feedback, null)
  set(saveError, null)
  try {
    const parsedTimeout = Number.parseInt(read(timeoutDraft), 10)
    const parsedBatchHours = Number.parseInt(read(learnBatchHoursDraft), 10)
    const cleanToken = read(tokenDraft).trim()
    const cleanVoiceKey = read(voiceKeyDraft).trim()
    const payload: SaveConfigInput = {
      bridgeId: bridge.id,
      orcaBot,
      restricted,
      // While open the list is empty: then the rows only give roles.
      allowedUserIds: restricted ? ids.join(', ') : '',
      roleAssignments,
      roles,
      proxyUrl: read(proxyUrlDraft).trim(),
      replyTimeoutSec: Number.isFinite(parsedTimeout) ? parsedTimeout : 300,
      syncOrcaOutbound: read(syncOrcaOutboundDraft),
      replyLanguage: read(replyLanguageDraft),
      allowGroups: read(allowGroupsDraft),
      groupMode: read(groupModeDraft),
      groupReply: read(groupReplyDraft),
      learnBatchHours: Number.isFinite(parsedBatchHours) ? parsedBatchHours : 6,
      groupAuditNotice: read(groupAuditNoticeDraft),
      voiceEnabled: read(voiceEnabledDraft),
      voiceProvider: read(voiceProviderDraft),
      voiceModel: read(voiceModelDraft).trim(),
      voiceBaseUrl: read(voiceBaseUrlDraft).trim(),
      ...(cleanToken ? { botToken: cleanToken } : {}),
      ...(cleanVoiceKey ? { voiceApiKey: cleanVoiceKey } : {})
    }
    const next = await plugin.request('bridge.saveConfig', payload)
    set(bridgeState, next)
    // Back to the card, whose summary shows what was saved; the note sits at the top, now in view.
    closeEditor()
    set(feedback, { tone: 'success', text: m().settingsSaved })
  } catch (err) {
    set(saveError, errorText(err))
  } finally {
    set(busy, false)
  }
}

async function testConnection(bridgeId: string): Promise<void> {
  set(busy, true)
  set(feedback, null)
  try {
    const res = await plugin.request('bridge.testConnection', { bridgeId })
    set(bridgeState, res.state)
    if (res.ok) {
      set(feedback, {
        tone: 'success',
        text: m().connectedTo(`@${res.username || res.botId}`)
      })
    } else {
      set(feedback, { tone: 'danger', text: res.error || m().connectionFailed })
    }
  } catch (err) {
    set(feedback, {
      tone: 'danger',
      text: err instanceof Error ? err.message : String(err)
    })
  } finally {
    set(busy, false)
  }
}

async function setEnabled(bridgeId: string, enabled: boolean): Promise<void> {
  set(busy, true)
  set(feedback, null)
  try {
    const next = await plugin.request('bridge.setEnabled', { bridgeId, enabled })
    set(bridgeState, next)
    hydrateForm(next, !read(formDirty))
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  } finally {
    set(busy, false)
  }
}

async function allowBlockedUser(bridgeId: string, userId: string): Promise<void> {
  set(busy, true)
  try {
    const next = await plugin.request('bridge.allowUserId', { bridgeId, userId })
    set(bridgeState, next)
    if (read(editingBridgeId) === bridgeId) {
      const bridge = findBridge(next, bridgeId)
      if (read(formDirty)) {
        // Keep what the owner is typing; add the allowed ID with the role the worker gave it.
        if (bridge && !read(assignmentRowsDraft).some((row) => row.id.trim() === userId)) {
          set(
            assignmentRowsDraft,
            [...read(assignmentRowsDraft), newRow(userId, bridge.config.roleAssignments[userId] ?? MEMBER_ROLE_ID, true)]
          )
        }
        set(accessModeDraft, 'restricted')
        set(allowedIdsError, null)
      } else hydrateForm(next, true)
    }
    set(feedback, { tone: 'success', text: m().allowedId(userId) })
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  } finally {
    set(busy, false)
  }
}

async function resetBinding(bridgeId: string, tgChatId: string): Promise<void> {
  try {
    const next = await plugin.request('bridge.resetBinding', { bridgeId, tgChatId })
    set(bridgeState, next)
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

async function sendLearnedNow(bridgeId: string): Promise<void> {
  set(busy, true)
  set(feedback, null)
  try {
    const res = await plugin.request('bridge.sendLearnedNow', { bridgeId })
    set(bridgeState, res.state)
    set(
      feedback,
      res.started
        ? { tone: 'success', text: m().learnedSending }
        : { tone: 'accent', text: m().learnedNothing }
    )
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  } finally {
    set(busy, false)
  }
}

async function clearLogs(): Promise<void> {
  try {
    const next = await plugin.request('bridge.clearLogs')
    set(bridgeState, next)
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

async function setDebugLogging(enabled: boolean): Promise<void> {
  try {
    const next = await plugin.request('bridge.setDebugLogging', { enabled })
    set(bridgeState, next)
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

// files.saveAs is desktop-only and needs the Export press's gesture, so nothing else is awaited
// between the worker's answer and the save dialog.
async function exportLogs(): Promise<void> {
  if (!host.has('files.saveAs')) {
    set(feedback, { tone: 'danger', text: m().exportUnavailable })
    return
  }
  try {
    const { fileName, text } = await plugin.request('bridge.exportLogs')
    const res = await files.saveAs({ suggestedName: fileName, mimeType: 'text/plain', data: text })
    if (res.status === 'saved') set(feedback, { tone: 'success', text: m().logsExported })
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

// The audit follows the shown bot like Chats and Logs: its bridge, or every bridge when Orca did
// not say which bot is selected. null: nothing to ask (no bot shown, or the bot has no bridge).
function auditQuery(): AuditQuery | null {
  const state = read(bridgeState)
  const focused = read(focus)
  if (!state || !focused || focused.kind === 'none') return null
  let scope: AuditQuery = {}
  if (focused.kind === 'bot') {
    const bridge = bridgeOfBot(state, focused.bot.name)
    if (!bridge) return null
    scope = { bridgeId: bridge.id }
  }
  const action = read(auditActionFilter)
  const result = read(auditResultFilter)
  return { ...scope, ...(action !== 'all' ? { action } : {}), ...(result !== 'all' ? { result } : {}) }
}

async function loadAudit(): Promise<void> {
  const request = ++auditRequest
  const query = auditQuery()
  if (!query) {
    set(audit, { status: 'ready', entries: [], total: 0 })
    return
  }
  set(audit, { status: 'loading' })
  try {
    const res = await plugin.request('bridge.listAudit', query)
    if (request !== auditRequest) return
    set(audit, { status: 'ready', entries: res.entries, total: res.total })
  } catch (err) {
    if (request !== auditRequest) return
    set(audit, { status: 'failed', reason: errorText(err) })
  }
}

function reloadAuditIfShown(): void {
  if (read(activeTab) === 'audit') void loadAudit()
}

// Same gesture rule as exportLogs: only the worker's answer is awaited before the save dialog.
async function exportAudit(): Promise<void> {
  const query = auditQuery()
  if (!query) return
  try {
    const { fileName, text } = await plugin.request('bridge.exportAudit', query)
    const res = await files.saveAs({ suggestedName: fileName, mimeType: 'text/csv', data: text })
    if (res.status === 'saved') set(feedback, { tone: 'success', text: m().auditExported })
  } catch (err) {
    set(feedback, { tone: 'danger', text: errorText(err) })
  }
}

function matchesFilter(entry: BridgeLogEntry, filter: LogFilter): boolean {
  switch (filter) {
    case 'errors':
      return entry.level === 'error'
    case 'warnings':
      return entry.level === 'error' || entry.level === 'warn'
    case 'debug':
      return entry.level === 'debug'
    case 'all':
      return true
  }
}

// Entries without a bridge id (plugin-wide, or stored before 0.5.0) count as 'Plugin'.
function matchesBridge(entry: BridgeLogEntry, bridgeFilter: string): boolean {
  if (bridgeFilter === ALL_BRIDGES) return true
  if (bridgeFilter === PLUGIN_LOGS) return !entry.bridgeId
  return entry.bridgeId === bridgeFilter
}

function levelIcon(level: BridgeLogEntry['level']): IconName {
  switch (level) {
    case 'error':
      return 'error'
    case 'warn':
      return 'warning'
    case 'debug':
      return 'bug'
    case 'info':
      return 'info'
  }
}

// Entries stored by 0.2.0 have no scope; they all came from the bridge itself. Without names (one
// bridge's own log) the bridge is not repeated on each entry.
function logMeta(entry: BridgeLogEntry, bridgeNames: Map<string, string> | null): string {
  const base = `${entry.level.toUpperCase()} · ${entry.scope ?? 'bridge'}`
  if (!entry.bridgeId || !bridgeNames) return base
  return `${base} · ${clip(bridgeNames.get(entry.bridgeId) ?? m().removedBridge)}`
}

function formatTime(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

// A List takes only ListItems, so runs of plain entries share a List and each entry with
// details becomes its own Collapsible, keeping newest-first order.
type LogBlock = BridgeLogEntry[] | { entry: BridgeLogEntry; details: string }

function logBlocks(entries: BridgeLogEntry[]): LogBlock[] {
  const blocks: LogBlock[] = []
  for (const entry of entries) {
    const last = blocks[blocks.length - 1]
    if (entry.details) blocks.push({ entry, details: entry.details })
    else if (Array.isArray(last)) last.push(entry)
    else blocks.push([entry])
  }
  return blocks
}

export function setup(ctx: PanelContext): void {
  ctx.subscriptions.push(
    plugin.on('bridge.stateChanged', (next) => {
      set(bridgeState, next)
      hydrateForm(next, false)
    }),
    on('workspace.changed', () => void refreshFocus())
  )
  // The audit needs both the bridges and the focus to know which bridge to ask for.
  void Promise.all([refresh(), refreshFocus()]).then(reloadAuditIfShown)
}

// The card's plain-words line for groups. While the bot is open to everyone the worker reads
// only messages that call it, even with a Follows the conversation option saved.
function groupsSummary(bridge: BridgeView, openToEveryone: boolean): string {
  const { allowGroups, groupMode, groupReply } = bridge.config
  const behavior = groupBehavior(allowGroups, groupMode, groupReply)
  const msg = m()
  if (behavior === 'off') return msg.groupsOff
  if (behavior === 'addressed') return msg.groupsAddressed
  if (openToEveryone) return behavior === 'all-learn' ? msg.groupsOpenLearn : msg.groupsOpenFollow
  if (behavior === 'all-learn') return msg.groupsLearn
  return behavior === 'all-helpful' ? msg.groupsHelpful : msg.groupsMentioned
}

// "Full access 1, Member 2": how many of these IDs have each role, in the roles' order.
function roleCounts(config: BridgeConfig, ids: string[]): string {
  return config.roles
    .map((role) => ({
      name: role.name,
      count: ids.filter((id) => (config.roleAssignments[id] ?? MEMBER_ROLE_ID) === role.id).length
    }))
    .filter((r) => r.count > 0)
    .map((r) => `${r.name} ${r.count}`)
    .join(', ')
}

// The card's line for who can talk and with which role.
function peopleSummary(bridge: BridgeView, openToEveryone: boolean): string {
  const { config } = bridge
  if (!openToEveryone) {
    // Group chat IDs are negative: count them apart from people.
    const ids = telegramIds(config.allowedUserIds)
    const people = ids.filter((id) => !id.startsWith('-'))
    const groups = ids.filter((id) => id.startsWith('-'))
    const line = people.length > 0 ? m().peopleLine(people.length, roleCounts(config, people)) : m().peopleNone
    return groups.length > 0 ? m().withGroups(line, groups.length, roleCounts(config, groups)) : line
  }
  const ids = Object.keys(config.roleAssignments)
  return ids.length > 0
    ? m().anyoneWithRole(ids.length, roleCounts(config, ids))
    : m().anyoneOnTelegram
}

// Shown on the card and in the editor until the roles are saved once after the update.
function reviewRolesCallout() {
  return (
    <Callout tone="warning" title={m().reviewRolesTitle} icon="warning">
      <Text size="xs">{m().reviewRoles}</Text>
    </Callout>
  )
}

// `botName` is the bridge's Orca bot; '' means the first Orca bot found.
function bridgeCard(bridge: BridgeView, botName: string, isBusy: boolean) {
  const msg = m()
  const badge = statusMeta(bridge.status)
  const openToEveryone = !bridge.config.restricted
  const blockedUserId = bridge.lastBlockedUserId
  const unlistedGroup = bridge.unlistedGroup
  return (
    <Card
      key={`bridge:${bridge.id}`}
      title={clip(bridgeLabel(bridge))}
      description={clip(`→ ${botName || msg.firstOrcaBot}`)}
    >
      <Stack gap="xs">
        <Row justify="between" align="center">
          <Switch
            key={`active:${bridge.id}`}
            label={msg.active}
            checked={bridge.config.enabled}
            disabled={isBusy || !bridge.config.hasToken}
            onChange={(v) => void setEnabled(bridge.id, v)}
          />
          <Badge tone={badge.tone}>{badge.label}</Badge>
        </Row>
        {!bridge.config.hasToken && (
          <Text muted size="xs">
            {msg.saveTokenFirst}
          </Text>
        )}
        <Text muted size="xs">
          {clip(peopleSummary(bridge, openToEveryone))}
        </Text>
        <Text muted size="xs">
          {groupsSummary(bridge, openToEveryone)}
        </Text>
        <Text muted size="xs">
          {!bridge.config.voiceEnabled
            ? msg.voiceOff
            : msg.voiceOn(
                VOICE_PROVIDER_LABEL[bridge.config.voiceProvider],
                // A custom server may need no key; only then is "no API key" worth showing.
                bridge.config.hasVoiceKey || bridge.config.voiceProvider === 'custom'
              )}
        </Text>
        {bridge.lastError && (
          <Callout tone="danger" title={msg.connectionError} icon="error">
            <Text size="xs">{clip(bridge.lastError)}</Text>
          </Callout>
        )}
        {blockedUserId && (
          <Callout tone="warning" title={msg.unauthorizedUser} icon="warning">
            <Stack gap="xs">
              <Text size="xs">
                {msg.userMessaged.before}
                <Code>{blockedUserId}</Code>
                {msg.userMessaged.after}
              </Text>
              <Button
                key={`allow:${bridge.id}`}
                size="xs"
                variant="outline"
                disabled={isBusy}
                onPress={() => void allowBlockedUser(bridge.id, blockedUserId)}
              >
                {msg.allowUser(blockedUserId)}
              </Button>
            </Stack>
          </Callout>
        )}
        {unlistedGroup && (
          <Callout tone="warning" title={msg.groupNotListed} icon="warning">
            <Stack gap="xs">
              <Text size="xs">
                {msg.unlistedGroup.before}
                <Code>{unlistedGroup.id}</Code>
                {msg.unlistedGroup.after(clip(unlistedGroup.title ? ` (${unlistedGroup.title})` : ''))}
              </Text>
              <Button
                key={`allow-group:${bridge.id}`}
                size="xs"
                variant="outline"
                disabled={isBusy}
                onPress={() => void allowBlockedUser(bridge.id, unlistedGroup.id)}
              >
                {msg.allowGroup(unlistedGroup.id)}
              </Button>
            </Stack>
          </Callout>
        )}
        {openToEveryone && (
          <Callout tone="warning" title={msg.openToEveryone} icon="warning">
            <Text size="xs">
              {clip(
                msg.openText(
                  bridge.botUsername ? `@${bridge.botUsername}` : msg.thisBot,
                  botName || msg.yourFirstOrcaBot
                )
              )}
            </Text>
          </Callout>
        )}
        {!bridge.config.rolesReviewed && reviewRolesCallout()}
        <Row gap="xs">
          <Button
            key={`edit:${bridge.id}`}
            size="sm"
            variant="outline"
            icon="edit"
            disabled={isBusy}
            onPress={() => {
              const state = read(bridgeState)
              if (state) openEditor(state, bridge.id)
            }}
          >
            {msg.edit}
          </Button>
        </Row>
      </Stack>
    </Card>
  )
}

// A new row: the first one is most likely the owner, who must not lock themselves out.
function addRow(): void {
  const rows = read(assignmentRowsDraft)
  edit(assignmentRowsDraft, [...rows, newRow('', rows.length === 0 ? FULL_ROLE_ID : MEMBER_ROLE_ID)])
  set(allowedIdsError, null)
}

// The Who can talk list: one Telegram ID and its role per row. Optional in both modes: a
// restricted bridge with no rows lets nobody in until someone is allowed from the card.
// `knownNames` puts the name the bridge knows after each ID, matched as the ID is typed.
function assignmentRows(accessMode: AccessMode, idsError: string | null, knownNames: Record<string, string>) {
  const rows = read(assignmentRowsDraft)
  const roleOptions = read(rolesDraft).map((r) => ({ value: r.id, label: clip(r.name.trim() || r.id) }))
  const note = read(rolesNote)
  const msg = m()
  return (
    <Stack gap="xs">
      <Text size="sm" weight="medium">
        {accessMode === 'open' ? msg.peopleWithRoles : msg.peopleAndGroups}
      </Text>
      {rows.map((row, i) => {
        const id = row.id.trim()
        // A "not an ID" refusal points at the rows that are not IDs.
        const invalid = idsError !== null && id !== '' && !isTelegramId(id)
        const name = Object.hasOwn(knownNames, id) ? knownNames[id] : undefined
        return (
          // Fixed widths: without them the Select sizes itself by the role's label and the ID field
          // takes what is left, so every row would line up differently.
          <Row key={row.key} gap="xs" align="center">
            <Box key={`idbox:${row.key}`} width={ID_FIELD_WIDTH}>
              {row.saved ? (
                // A saved ID cannot be edited: remove the row and add another instead. `value`
                // without `onChange` is read-only. The name already carries its "@" when it is a
                // username.
                <Input
                  key={`id:${row.key}`}
                  label={msg.telegramId(i + 1)}
                  labelHidden
                  value={name ? `${row.id} ${name}` : row.id}
                  invalid={invalid}
                />
              ) : (
                <Input
                  key={`id:${row.key}`}
                  label={msg.telegramId(i + 1)}
                  labelHidden
                  value={row.id}
                  placeholder={msg.idPlaceholder}
                  invalid={invalid}
                  onChange={(v) => {
                    updateRow(row.key, { id: v })
                    set(allowedIdsError, null)
                  }}
                />
              )}
            </Box>
            <Box key={`rolebox:${row.key}`} width={ROLE_FIELD_WIDTH}>
              <Select
                key={`role:${row.key}`}
                label={msg.roleForId(i + 1)}
                labelHidden
                value={row.roleId}
                options={roleOptions}
                onChange={(v) => updateRow(row.key, { roleId: v })}
              />
            </Box>
            <IconButton
              key={`remove:${row.key}`}
              icon="close"
              label={msg.removeId(i + 1)}
              size="sm"
              variant="ghost"
              onPress={() => {
                edit(
                  assignmentRowsDraft,
                  read(assignmentRowsDraft).filter((r) => r.key !== row.key)
                )
                set(allowedIdsError, null)
              }}
            />
          </Row>
        )
      })}
      {idsError && (
        <Text tone="danger" size="xs">
          {idsError}
        </Text>
      )}
      {note && (
        <Text muted size="xs">
          {note}
        </Text>
      )}
      <Row>
        <Button size="sm" variant="outline" icon="add" onPress={addRow}>
          {msg.addPersonOrGroup}
        </Button>
      </Row>
    </Stack>
  )
}

// "can: chat, /status, /new in private", for a role's closed title.
function roleSummary(role: BridgeRole): string {
  const msg = m()
  if (role.permissions.length === ROLE_PERMISSIONS.length) return msg.canEverything
  if (role.permissions.length === 0) return msg.canOnlyHelp
  return msg.canList(role.permissions.map((p) => (p === 'chat' ? msg.canChat : msg.permission[p])).join(', '))
}

// With /run allowed: every automation, or only the ticked ones from Orca's list.
function runPicker(role: BridgeRole) {
  const load = read(automations)
  const chosen = role.runAutomationIds
  const msg = m()
  return (
    <Stack gap="xs">
      <RadioGroup
        key={`run-scope:${role.id}`}
        label={msg.automationsMayRun}
        value={chosen === null ? 'all' : 'only'}
        options={runScopeOptions()}
        orientation="horizontal"
        onChange={(v) =>
          updateRole(role.id, (r) => ({ ...r, runAutomationIds: v === 'only' ? (r.runAutomationIds ?? []) : null }))
        }
      />
      {chosen !== null && load.status === 'ready' && load.items.length === 0 && (
        <Text muted size="xs">
          {msg.noAutomations}
        </Text>
      )}
      {chosen !== null &&
        load.status === 'ready' &&
        load.items.map((a) => (
          <Checkbox
            key={`run:${role.id}:${a.id}`}
            label={clip(a.name)}
            checked={chosen.includes(a.id)}
            onChange={(v) =>
              updateRole(role.id, (r) => {
                const others = (r.runAutomationIds ?? []).filter((id) => id !== a.id)
                return { ...r, runAutomationIds: v ? [...others, a.id] : others }
              })
            }
          />
        ))}
      {chosen !== null && (load.status === 'idle' || load.status === 'loading') && (
        <Text muted size="xs">
          {msg.loadingAutomations}
        </Text>
      )}
      {chosen !== null && load.status === 'failed' && (
        <Text muted size="xs">
          {clip(msg.automationsFailed(load.reason))}
        </Text>
      )}
    </Stack>
  )
}

function roleEditor(bridge: BridgeView, role: BridgeRole) {
  const builtIn = BUILT_IN_ROLE_IDS.includes(role.id)
  const msg = m()
  return (
    <Collapsible
      key={`role:${bridge.id}:${role.id}`}
      title={clip(role.name.trim() || role.id)}
      description={clip(roleSummary(role))}
      open={read(openRoleIds).includes(role.id)}
      onChange={(open) =>
        set(openRoleIds, open ? [...read(openRoleIds), role.id] : read(openRoleIds).filter((id) => id !== role.id))
      }
    >
      <Stack gap="sm">
        <Input
          key={`role-name:${role.id}`}
          label={msg.roleName}
          value={role.name}
          disabled={builtIn}
          onChange={(v) => updateRole(role.id, (r) => ({ ...r, name: v }))}
        />
        {role.id === FULL_ROLE_ID && (
          <Text muted size="xs">
            {msg.fullAccessNote}
          </Text>
        )}
        {role.id === STRANGER_ROLE_ID && (
          <Text muted size="xs">
            {msg.strangerNote}
          </Text>
        )}
        {/* A list item's own key only orders the list; a keyed Box around each checkbox lets the
            checkbox keep its key (Fragments are flattened into the list). */}
        {ROLE_PERMISSIONS.map((p) => (
          <Box key={p}>
            <Checkbox
              key={`perm:${role.id}:${p}`}
              label={msg.permission[p]}
              checked={role.permissions.includes(p)}
              disabled={role.id === FULL_ROLE_ID || (role.id === STRANGER_ROLE_ID && STRANGER_FORBIDDEN.includes(p))}
              onChange={(v) =>
                updateRole(role.id, (r) => ({
                  ...r,
                  permissions: ROLE_PERMISSIONS.filter((x) => (x === p ? v : r.permissions.includes(x)))
                }))
              }
            />
          </Box>
        ))}
        {role.permissions.includes('run') && runPicker(role)}
        <Textarea
          key={`prompt:${role.id}`}
          label={msg.extraPrompt}
          value={role.prompt}
          rows={3}
          onChange={(v) => updateRole(role.id, (r) => ({ ...r, prompt: v }))}
        />
        <Text muted size="xs">
          {msg.promptHelper}
        </Text>
        {!builtIn && (
          <Row>
            <Button
              key={`delete-role:${role.id}`}
              size="sm"
              variant="ghost"
              tone="danger"
              icon="delete"
              onPress={() => deleteRole(role.id)}
            >
              {msg.deleteRole}
            </Button>
          </Row>
        )}
      </Stack>
    </Collapsible>
  )
}

// Closed until opened; opening it loads Orca's automations for the run lists.
function rolesEditor(bridge: BridgeView) {
  const state = read(bridgeState)
  const others = state ? state.bridges.filter((b) => b.id !== bridge.id) : []
  const copyFrom = read(copyRolesFrom)
  const msg = m()
  return (
    <Collapsible
      key={`roles:${bridge.id}`}
      title={msg.roles}
      description={msg.rolesDescription}
      onChange={(open) => {
        if (open) void loadAutomations()
      }}
    >
      <Stack gap="sm">
        {read(rolesDraft).map((role) => roleEditor(bridge, role))}
        <Row>
          <Button size="sm" variant="outline" icon="add" onPress={addRole}>
            {msg.addRole}
          </Button>
        </Row>
        {others.length > 0 && (
          <Stack gap="xs">
            <Row gap="xs" align="end">
              <Select
                label={msg.copyRolesFrom}
                value={copyFrom}
                placeholder={msg.chooseBridge}
                options={others.map((b) => ({ value: b.id, label: clip(bridgeLabel(b, b.name)) }))}
                onChange={(v) => set(copyRolesFrom, v)}
              />
              <Button
                size="sm"
                variant="outline"
                disabled={!copyFrom}
                onPress={() => {
                  if (state) copyRoles(state)
                }}
              >
                {msg.copy}
              </Button>
            </Row>
            <Text muted size="xs">
              {msg.copyNote}
            </Text>
          </Stack>
        )}
      </Stack>
    </Collapsible>
  )
}

// The Orca bot is not chosen here: a bridge belongs to the bot it is shown for.
function bridgeEditor(bridge: BridgeView, botName: string, isBusy: boolean, confirming: boolean) {
  const accessMode = read(accessModeDraft)
  const idsError = read(allowedIdsError)
  const groupChoice = groupBehavior(read(allowGroupsDraft), read(groupModeDraft), read(groupReplyDraft))
  const followsAll = groupChoice.startsWith('all-')
  const voiceOn = read(voiceEnabledDraft)
  const voiceProvider = read(voiceProviderDraft)
  const voiceBaseUrl = read(voiceBaseUrlDraft)
  const voiceUrlProblem = voiceOn && voiceProvider === 'custom' ? parseVoiceUrl(voiceBaseUrl).problem : null
  // The worker deletes the saved key when it would go to another server.
  const voiceKeyKept =
    bridge.config.hasVoiceKey &&
    voiceKeyDestination(voiceProvider, voiceBaseUrl) ===
      voiceKeyDestination(bridge.config.voiceProvider, bridge.config.voiceBaseUrl)
  const voiceKeyTyped = read(voiceKeyDraft).trim() !== ''
  const msg = m()

  return (
    <Card
      key={`editor:${bridge.id}`}
      title={clip(msg.editTitle(bridgeLabel(bridge)))}
      description={
        bridge.config.hasToken
          ? msg.tokenStored
          : msg.tokenPaste
      }
    >
      <Stack gap="lg">
        <Stack gap="sm">
          <Heading level={3}>{msg.connection}</Heading>
          <Input
            label={msg.tokenLabel}
            type="password"
            value={read(tokenDraft)}
            placeholder={bridge.config.hasToken ? msg.tokenSavedPlaceholder : '123456:ABC...'}
            onChange={(v) => edit(tokenDraft, v)}
          />
          <Text muted size="xs">
            {clip(msg.orcaBotLine(botName || msg.theFirstOrcaBotFound))}
          </Text>
        </Stack>

        <Stack gap="sm">
          <Heading level={3}>{msg.whoCanTalk}</Heading>
          {!bridge.config.rolesReviewed && reviewRolesCallout()}
          <RadioGroup
            label={msg.whoCanTalk}
            labelHidden
            value={accessMode}
            options={accessOptions()}
            onChange={(v) => {
              edit(accessModeDraft, v as AccessMode)
              set(allowedIdsError, null)
              // Give the owner a row to type an ID in; left empty, it is skipped on Save.
              if (v === 'restricted' && read(assignmentRowsDraft).length === 0) addRow()
            }}
          />
          {accessMode === 'open' && (
            <Callout tone="warning" icon="warning" title={msg.anyoneCanUse}>
              <Text size="xs">
                {clip(msg.anyoneCanUseText(botName || msg.yourFirstOrcaBot))}
              </Text>
            </Callout>
          )}
          {accessMode === 'restricted' && read(assignmentRowsDraft).every((row) => row.id.trim() === '') && (
            <Text muted size="xs">
              {msg.nobodyYet}
            </Text>
          )}
          {assignmentRows(accessMode, idsError, bridge.knownNames)}
          {rolesEditor(bridge)}
        </Stack>

        <Stack gap="sm">
          <Heading level={3}>{msg.groups}</Heading>
          <RadioGroup
            label={msg.inGroups}
            labelHidden
            value={groupChoice}
            options={groupOptions()}
            onChange={(v) => {
              const choice = v as GroupBehavior
              edit(allowGroupsDraft, choice !== 'off')
              if (choice === 'addressed') edit(groupModeDraft, 'addressed')
              if (choice === 'all-mentioned' || choice === 'all-helpful' || choice === 'all-learn') {
                edit(groupModeDraft, 'all')
                edit(groupReplyDraft, choice === 'all-helpful' ? 'helpful' : choice === 'all-learn' ? 'learn' : 'mentioned')
              }
            }}
          />
          {followsAll && groupChoice !== 'all-learn' && (
            <Text muted size="xs">
              {msg.followsNote}
            </Text>
          )}
          {groupChoice === 'all-learn' && (
            <Stack gap="xs">
              <Input
                label={msg.learnHours}
                value={read(learnBatchHoursDraft)}
                placeholder="6"
                onChange={(v) => edit(learnBatchHoursDraft, v)}
              />
              <Text muted size="xs">
                {msg.learnNote}
              </Text>
              {/* Only for the saved setup: the worker sends what learning mode saved, not this draft. */}
              {bridge.config.allowGroups && bridge.config.groupMode === 'all' && bridge.config.groupReply === 'learn' && (
                <Row gap="xs" align="center" wrap>
                  <Button size="sm" variant="outline" disabled={isBusy} onPress={() => void sendLearnedNow(bridge.id)}>
                    {msg.sendNow}
                  </Button>
                  <Text muted size="xs">
                    {msg.sendNowNote}
                  </Text>
                </Row>
              )}
            </Stack>
          )}
          {followsAll && accessMode === 'open' && (
            <Text muted size="xs">
              {msg.allNeedsIds}
            </Text>
          )}
          {groupChoice !== 'off' && bridge.telegramCaps?.canJoinGroups === false && (
            <Callout tone="warning" icon="warning" title={msg.cannotJoin}>
              <Text size="xs">{msg.cannotJoinText}</Text>
            </Callout>
          )}
          {groupChoice !== 'off' && bridge.telegramCaps?.canReadAllGroupMessages === false && (
            <Callout tone="warning" icon="warning" title={msg.privacyOn}>
              <Stack gap="xs">
                <Text size="xs">
                  {msg.privacyText(groupChoice === 'all-learn')}
                </Text>
                <Text size="xs">{msg.privacyStep1}</Text>
                <Text size="xs">{msg.privacyStep2}</Text>
                <Text size="xs">{msg.privacyStep3}</Text>
                <Text size="xs">{msg.privacyAdmin}</Text>
              </Stack>
            </Callout>
          )}
          <Switch
            label={msg.auditNoticeLabel}
            checked={read(groupAuditNoticeDraft)}
            onChange={(v) => edit(groupAuditNoticeDraft, v)}
          />
        </Stack>

        <Stack gap="sm">
          <Heading level={3}>{msg.features}</Heading>
          <Switch
            label={msg.voiceMessages}
            checked={voiceOn}
            onChange={(v) => edit(voiceEnabledDraft, v)}
          />
          {voiceOn && (
            <Stack gap="sm">
              <Select
                label={msg.transcriptionProvider}
                value={voiceProvider}
                options={VOICE_PROVIDER_OPTIONS}
                onChange={(v) => {
                  // A model id means nothing to the other kind of server; going back restores the saved one.
                  if ((v === 'custom') !== (voiceProvider === 'custom')) {
                    set(voiceModelDraft, v === bridge.config.voiceProvider ? bridge.config.voiceModel : '')
                  }
                  edit(voiceProviderDraft, v as VoiceProvider)
                }}
              />
              {voiceProvider === 'custom' && (
                <Stack gap="xs">
                  <Input
                    label={msg.transcriptionBaseUrl}
                    value={voiceBaseUrl}
                    placeholder="http://127.0.0.1:8080/v1"
                    onChange={(v) => edit(voiceBaseUrlDraft, v)}
                  />
                  <Text muted size="xs">
                    {msg.transcriptionBaseUrlHint}
                  </Text>
                  {voiceUrlProblem && (
                    <Text tone="danger" size="xs">
                      {msg.voiceUrlProblem[voiceUrlProblem]}
                    </Text>
                  )}
                  {sendsUnencrypted(voiceBaseUrl) && (
                    <Text tone="warning" size="xs">
                      {msg.voiceUrlUnencrypted}
                    </Text>
                  )}
                  <Input
                    label={msg.transcriptionModel}
                    value={read(voiceModelDraft)}
                    placeholder={msg.customModelPlaceholder}
                    onChange={(v) => edit(voiceModelDraft, v)}
                  />
                  <Text muted size="xs">
                    {msg.customModelHint}
                  </Text>
                </Stack>
              )}
              <Input
                label={msg.transcriptionKey}
                type="password"
                value={read(voiceKeyDraft)}
                placeholder={
                  voiceKeyKept ? msg.keySavedPlaceholder : msg.voiceKeyPlaceholder[voiceProvider]
                }
                onChange={(v) => edit(voiceKeyDraft, v)}
              />
              <Text muted size="xs">
                {msg.voiceSentTo(VOICE_PROVIDER_LABEL[voiceProvider], voiceProvider === 'custom')}
              </Text>
              {bridge.config.hasVoiceKey && !voiceKeyKept && !voiceKeyTyped && (
                <Text tone="warning" size="xs">
                  {msg.savedKeyDropped}
                </Text>
              )}
              {voiceProvider !== 'custom' && !voiceKeyKept && !voiceKeyTyped && (
                <Text muted size="xs">
                  {msg.addKeyHint}
                </Text>
              )}
            </Stack>
          )}
          <Switch
            label={msg.syncOrca}
            checked={read(syncOrcaOutboundDraft)}
            onChange={(v) => edit(syncOrcaOutboundDraft, v)}
          />
          {accessMode === 'open' && read(syncOrcaOutboundDraft) && (
            <Text muted size="xs">
              {msg.syncPaused}
            </Text>
          )}
        </Stack>

        <Collapsible key={`advanced:${bridge.id}`} title={msg.advanced}>
          <Stack gap="sm">
            <Select
              label={msg.replyLanguage}
              value={read(replyLanguageDraft)}
              options={replyLanguageOptions()}
              onChange={(v) => edit(replyLanguageDraft, v as ReplyLanguageSetting)}
            />
            <Input
              label={msg.replyTimeout}
              value={read(timeoutDraft)}
              placeholder="300"
              onChange={(v) => edit(timeoutDraft, v)}
            />
            <Stack gap="xs">
              <Input
                label={msg.httpProxy}
                value={read(proxyUrlDraft)}
                onChange={(v) => edit(proxyUrlDraft, v)}
              />
              <Text muted size="xs">
                {msg.proxyHint}
              </Text>
            </Stack>
            {voiceOn && voiceProvider !== 'custom' && (
              <Input
                label={msg.transcriptionModel}
                value={read(voiceModelDraft)}
                placeholder={VOICE_DEFAULT_MODEL[voiceProvider]}
                onChange={(v) => edit(voiceModelDraft, v)}
              />
            )}
          </Stack>
        </Collapsible>

        <Stack gap="xs">
          {/* A failed save keeps the editor open; its reason belongs next to the button pressed. */}
          {read(saveError) && (
            <Text tone="danger" size="xs">
              {clip(read(saveError)!)}
            </Text>
          )}
          {confirming && (
            <Text tone="danger" size="xs">
              {msg.removingNote}
            </Text>
          )}
          <Row gap="xs" justify="between" wrap>
            <Row gap="xs">
              <Button size="sm" disabled={isBusy || voiceUrlProblem !== null} onPress={() => saveConfig(bridge, botName)}>
                {msg.save}
              </Button>
              <Button size="sm" variant="ghost" disabled={isBusy} onPress={closeEditor}>
                {msg.cancel}
              </Button>
            </Row>
            <Row gap="xs">
              <Button
                size="sm"
                variant="outline"
                disabled={isBusy || !bridge.config.hasToken}
                onPress={() => testConnection(bridge.id)}
              >
                {msg.testConnection}
              </Button>
              {confirming ? (
                <Button
                  key={`confirm-remove:${bridge.id}`}
                  size="sm"
                  tone="danger"
                  disabled={isBusy}
                  onPress={() => void removeBridge(bridge)}
                >
                  {msg.confirmRemove}
                </Button>
              ) : (
                <Button
                  key={`remove:${bridge.id}`}
                  size="sm"
                  variant="ghost"
                  tone="danger"
                  disabled={isBusy}
                  onPress={() => set(confirmRemoveId, bridge.id)}
                >
                  {msg.remove}
                </Button>
              )}
              {confirming && (
                <Button
                  key={`keep:${bridge.id}`}
                  size="sm"
                  variant="ghost"
                  disabled={isBusy}
                  onPress={() => set(confirmRemoveId, null)}
                >
                  {msg.keep}
                </Button>
              )}
            </Row>
          </Row>
        </Stack>
      </Stack>
    </Card>
  )
}

// A bridge whose Orca bot is gone shows under no bot, so the hint lists it to edit or remove. A
// bridge on '' follows the first Orca bot and is lost only while there are no bots.
function isOrphan(bridge: BridgeView, state: BridgeState): boolean {
  const bot = bridge.config.orcaBot
  return bot ? !state.bots.some((b) => b.name === bot) : state.bots.length === 0
}

// A bot's bridge is the one pinned to its name; one stored with '' (the first Orca bot found)
// shows for the first bot of the list, as the worker routes it there.
function bridgeOfBot(state: BridgeState, botName: string): BridgeView | undefined {
  return (
    state.bridges.find((b) => b.config.orcaBot === botName) ??
    (state.bots[0]?.name === botName ? state.bridges.find((b) => b.config.orcaBot === '') : undefined)
  )
}

// Each bridge's card, with its editor under it while open.
function bridgeCards(bridges: BridgeView[], botNameOf: (bridge: BridgeView) => string, isBusy: boolean) {
  const editing = read(editingBridgeId)
  const confirming = read(confirmRemoveId)
  return bridges.flatMap((bridge) => [
    bridgeCard(bridge, botNameOf(bridge), isBusy),
    ...(editing === bridge.id
      ? [bridgeEditor(bridge, botNameOf(bridge), isBusy, confirming === bridge.id)]
      : [])
  ])
}

function refreshAll(): void {
  void Promise.all([refresh(), refreshFocus()]).then(reloadAuditIfShown)
}

function panelHeader(lines: string[], isBusy: boolean) {
  return (
    <Row justify="between" align="center">
      <Stack gap="xs">
        <Heading level={2}>Telegram Bridge</Heading>
        {lines.map((line, i) => (
          <Text key={`header:${i}`} muted size="xs">
            {clip(line)}
          </Text>
        ))}
      </Stack>
      <Button size="sm" variant="ghost" disabled={isBusy} onPress={refreshAll}>
        {m().refresh}
      </Button>
    </Row>
  )
}

// `grouped` puts each bridge's chats under its name; one bridge's chats need no heading.
function chatsTab(bridges: BridgeView[], grouped: boolean) {
  const msg = m()
  const chatCount = bridges.reduce((sum, b) => sum + b.bindings.length, 0)
  return (
    <Tab value="bindings" label={msg.chatsLabel(chatCount)}>
      {chatCount === 0 ? (
        <EmptyState
          icon="bot"
          title={msg.noChatsTitle}
          description={msg.noChatsDescription}
        />
      ) : (
        <Stack gap="sm">
          {bridges.flatMap((bridge) => [
            ...(grouped
              ? [
                  <Heading key={`chats-title:${bridge.id}`} level={3}>
                    {clip(bridgeLabel(bridge, bridge.name))}
                  </Heading>
                ]
              : []),
            bridge.bindings.length === 0 ? (
              <Text key={`chats-empty:${bridge.id}`} muted size="xs">
                {msg.noChatsYet}
              </Text>
            ) : (
              <List
                key={`chats:${bridge.id}`}
                label={clip(msg.chatBindings(bridgeLabel(bridge, bridge.name)))}
              >
                {bridge.bindings.map((b) => (
                  <ListItem
                    key={b.tgChatId}
                    icon="bot"
                    title={clip(`TG ${b.tgChatId} -> ${b.botName}`)}
                    description={b.orcaChatId ? msg.orcaChat(b.orcaChatId) : msg.nextOpensNew}
                  >
                    <Row gap="xs" align="center">
                      <RelativeTime at={b.updatedAt} muted />
                      <Button
                        key={`reset:${bridge.id}:${b.tgChatId}`}
                        size="xs"
                        variant="ghost"
                        onPress={() => void resetBinding(bridge.id, b.tgChatId)}
                      >
                        {msg.reset}
                      </Button>
                    </Row>
                  </ListItem>
                ))}
              </List>
            )
          ])}
        </Stack>
      )}
    </Tab>
  )
}

// `scoped`: one bridge's entries, with no bridge filter. null: every entry, with the bridge filter.
function logsTab(state: BridgeState, scoped: BridgeLogEntry[] | null) {
  const msg = m()
  const filter = read(logFilter)
  const canExport = host.has('files.saveAs')
  const bridgeNames = scoped ? null : new Map(state.bridges.map((b) => [b.id, bridgeLabel(b, b.name)]))
  const bridgeFilterOptions = [
    { value: ALL_BRIDGES, label: msg.allBridges },
    { value: PLUGIN_LOGS, label: msg.plugin },
    ...state.bridges.map((b) => ({ value: b.id, label: clip(bridgeLabel(b, b.name)) }))
  ]
  // A persisted filter may name a bridge that was removed since.
  const storedBridgeFilter = read(logBridgeFilter)
  const bridgeFilter = bridgeFilterOptions.some((o) => o.value === storedBridgeFilter)
    ? storedBridgeFilter
    : ALL_BRIDGES
  const entries = scoped ?? state.logs.filter((entry) => matchesBridge(entry, bridgeFilter))
  const total = scoped ? scoped.length : state.logTotal
  const hasEntries = scoped ? scoped.length > 0 : state.logs.length > 0
  const shownLogs = entries.filter((entry) => matchesFilter(entry, filter))

  return (
    <Tab value="logs" label={msg.logsLabel(total)}>
      <Stack gap="xs">
        <Row gap="sm" align="end" justify="between" wrap>
          <Switch
            label={msg.debugLogging}
            checked={state.global.debugLogging}
            onChange={(v) => void setDebugLogging(v)}
          />
          <Row gap="sm" align="end" wrap>
            {!scoped && (
              <Select
                label={msg.bridge}
                value={bridgeFilter}
                options={bridgeFilterOptions}
                onChange={(v) => set(logBridgeFilter, v)}
              />
            )}
            <Select
              label={msg.logLevelFilter}
              value={filter}
              options={logFilters()}
              onChange={(v) => set(logFilter, v as LogFilter)}
            />
          </Row>
        </Row>
        <Row gap="xs" justify="end">
          {state.logs.length > 0 && (
            <Button size="xs" variant="ghost" onPress={clearLogs}>
              {msg.clearLogs}
            </Button>
          )}
          <Button
            size="xs"
            variant="outline"
            icon="download"
            disabled={!canExport}
            tooltip={canExport ? undefined : msg.exportUnavailable}
            onPress={exportLogs}
          >
            {msg.exportLogs}
          </Button>
        </Row>
        {!hasEntries ? (
          <EmptyState
            icon="info"
            title={msg.noLogsTitle}
            description={msg.noLogsDescription}
          />
        ) : (
          <Stack gap="xs">
            <Text muted size="xs">
              {msg.showingEntries(shownLogs.length, total)}
            </Text>
            {shownLogs.length === 0 ? (
              <EmptyState
                icon="filter"
                title={msg.noEntriesMatch}
                description={
                  filter === 'debug' && !state.global.debugLogging
                    ? msg.turnOnDebug
                    : scoped
                      ? msg.pickLevel
                      : msg.pickLevelOrBridge
                }
              />
            ) : (
              logBlocks(shownLogs).map((block) =>
                Array.isArray(block) ? (
                  <List key={`list-${block[0].id}`} label={msg.bridgeActivityLogs}>
                    {block.map((entry) => (
                      <ListItem
                        key={entry.id}
                        icon={levelIcon(entry.level)}
                        title={clip(entry.message)}
                        description={logMeta(entry, bridgeNames)}
                      >
                        <RelativeTime at={entry.at} muted />
                      </ListItem>
                    ))}
                  </List>
                ) : (
                  <Collapsible
                    key={`log-${block.entry.id}`}
                    title={clip(block.entry.message)}
                    description={`${logMeta(block.entry, bridgeNames)} · ${formatTime(block.entry.at)}`}
                  >
                    <CodeView code={block.details} label={msg.logDetails} wrap maxHeight="sm" />
                  </Collapsible>
                )
              )
            )}
          </Stack>
        )}
      </Stack>
    </Tab>
  )
}

function auditWho(entry: AuditEntry): string {
  if (entry.userLabel) return entry.userLabel
  if (entry.source === 'panel') return m().orcaPanel
  return entry.userId ?? m().someone
}

// "<time> · <role> · <chat>", skipping what the entry lacks; with every bridge shown, the bridge too.
function auditMeta(entry: AuditEntry, bridgeNames: Map<string, string> | null): string {
  const parts = [formatTime(entry.at)]
  if (entry.roleName) parts.push(entry.roleName)
  if (entry.chatId) parts.push(m().chatMeta(entry.chatId))
  if (bridgeNames) parts.push(bridgeNames.get(entry.bridgeId) ?? m().removedBridge)
  return clip(parts.join(' · '))
}

function setAuditFilter<T>(filter: Atom<T>, value: T): void {
  set(filter, value)
  void loadAudit()
}

// `allBridges`: Orca did not say which bot is selected, so the audit covers every bridge.
function auditTab(state: BridgeState, allBridges: boolean) {
  const msg = m()
  const load = read(audit)
  const action = read(auditActionFilter)
  const result = read(auditResultFilter)
  const filtered = action !== 'all' || result !== 'all'
  const bridgeNames = allBridges ? new Map(state.bridges.map((b) => [b.id, bridgeLabel(b, b.name)])) : null

  let body
  if (load.status === 'failed') {
    body = (
      <Callout tone="danger" title={msg.couldNotLoadAudit}>
        <Text size="xs">{clip(load.reason)}</Text>
      </Callout>
    )
  } else if (load.status !== 'ready') {
    body = (
      <Row gap="sm" align="center">
        <Spinner label={msg.loadingAudit} />
        <Text muted>{msg.loadingAudit}...</Text>
      </Row>
    )
  } else if (load.entries.length === 0) {
    body = filtered ? (
      <EmptyState icon="filter" title={msg.noEntriesMatchFilters} description={msg.pickActionOrResult} />
    ) : (
      <EmptyState icon="info" title={msg.nothingRecorded} />
    )
  } else {
    body = (
      <Stack gap="xs">
        <Text muted size="xs">
          {msg.showingOf(load.entries.length, load.total)}
        </Text>
        <List label={msg.auditEntries}>
          {load.entries.map((entry) => (
            <ListItem
              key={entry.id}
              icon={entry.source === 'panel' ? 'settings' : 'bot'}
              title={clip(`${auditWho(entry)} · ${msg.auditAction[entry.action]}${entry.target ? ` ${entry.target}` : ''}`)}
              description={auditMeta(entry, bridgeNames)}
            >
              {entry.result === 'refused' && <Badge tone="danger">{msg.auditResult.refused}</Badge>}
            </ListItem>
          ))}
        </List>
      </Stack>
    )
  }

  return (
    <Tab value="audit" label={msg.auditTab}>
      <Stack gap="xs">
        <Row gap="sm" align="end" justify="between" wrap>
          <Row gap="sm" align="end" wrap>
            <Select
              label={msg.action}
              value={action}
              options={auditActionOptions()}
              onChange={(v) => setAuditFilter(auditActionFilter, v as AuditActionFilter)}
            />
            <Select
              label={msg.result}
              value={result}
              options={auditResultOptions()}
              onChange={(v) => setAuditFilter(auditResultFilter, v as AuditResultFilter)}
            />
          </Row>
          {host.has('files.saveAs') && (
            <Button size="xs" variant="outline" icon="download" onPress={exportAudit}>
              {msg.export}
            </Button>
          )}
        </Row>
        {body}
      </Stack>
    </Tab>
  )
}

export default function Panel() {
  const state = read(bridgeState)
  const focused = read(focus)
  const isBusy = read(busy)
  const notice = read(feedback)
  const msg = m()

  if (!state || !focused) {
    if (!state && notice) {
      return (
        <Callout tone="danger" title={msg.failedToLoad}>
          <Text size="xs">{notice.text}</Text>
        </Callout>
      )
    }
    return (
      <Stack gap="md">
        <Row gap="sm" align="center">
          <Spinner label={msg.loadingPanel} />
          <Text muted>{msg.loadingPanel}...</Text>
        </Row>
      </Stack>
    )
  }

  const noticeCallout = notice && <Callout tone={notice.tone} title={clip(notice.text)} />
  const selectTab = (v: string) => {
    set(activeTab, v as PanelTab)
    if (v === 'audit') void loadAudit()
  }

  if (focused.kind === 'none') {
    const orphans = state.bridges.filter((b) => isOrphan(b, state))
    return (
      <Stack gap="md">
        <EmptyState icon="bot" title={msg.selectBotHint} />
        {orphans.length > 0 && noticeCallout}
        {orphans.length > 0 && <Heading level={3}>{msg.bridgesWithoutBot}</Heading>}
        {orphans.length > 0 && (
          <Text muted size="xs">
            {msg.orphansText}
          </Text>
        )}
        {bridgeCards(orphans, (b) => b.config.orcaBot, isBusy)}
      </Stack>
    )
  }

  // Orca did not say which bot is selected: every bridge, as before bots scoped the panel, so the
  // setup is never out of reach.
  if (focused.kind === 'unknown') {
    const connectedCount = state.bridges.filter((b) => b.status === 'connected').length
    const summary =
      state.bridges.length === 0
        ? msg.noBridgesYet
        : msg.bridgesConnected(state.bridges.length, connectedCount)
    return (
      <Stack gap="md">
        {panelHeader([summary, msg.allBridgesNote], isBusy)}
        {noticeCallout}
        <Tabs label={msg.tabsLabel} value={read(activeTab)} onChange={selectTab}>
          <Tab value="setup" label={msg.setupTab}>
            <Stack gap="sm">
              {state.bridges.length === 0 && (
                <EmptyState
                  icon="bot"
                  title={msg.noBridgesYet}
                  description={msg.noBridgesDescription}
                />
              )}
              {bridgeCards(state.bridges, (b) => b.config.orcaBot, isBusy)}
              <Row gap="xs">
                <Button size="sm" variant="outline" icon="add" disabled={isBusy} onPress={() => addBridge()}>
                  {msg.addBridge}
                </Button>
              </Row>
            </Stack>
          </Tab>
          {chatsTab(state.bridges, true)}
          {logsTab(state, null)}
          {auditTab(state, true)}
        </Tabs>
      </Stack>
    )
  }

  const { bot } = focused
  const bridge = bridgeOfBot(state, bot.name)
  const bridges = bridge ? [bridge] : []
  return (
    <Stack gap="md">
      {panelHeader([`${bot.name} · ${bridge ? statusMeta(bridge.status).label : msg.noBridgeYet}`], isBusy)}
      {noticeCallout}
      <Tabs label={msg.tabsLabel} value={read(activeTab)} onChange={selectTab}>
        <Tab value="setup" label={msg.setupTab}>
          <Stack gap="sm">
            {bridgeCards(bridges, () => bot.name, isBusy)}
            {!bridge && (
              <EmptyState
                icon="bot"
                title={clip(msg.noBridgeFor(bot.name))}
                description={msg.bridgeConnectsThisBot}
              />
            )}
            {!bridge && (
              <Row gap="xs">
                <Button
                  size="sm"
                  variant="outline"
                  icon="add"
                  disabled={isBusy}
                  onPress={() => addBridge(bot.name)}
                >
                  {msg.addBridge}
                </Button>
              </Row>
            )}
          </Stack>
        </Tab>
        {chatsTab(bridges, false)}
        {logsTab(state, bridge ? state.logs.filter((entry) => entry.bridgeId === bridge.id) : [])}
        {auditTab(state, false)}
      </Tabs>
    </Stack>
  )
}
