// What a Telegram message points at: the message it replies to (or the part of it the user quoted)
// and where a forwarded message came from. The Orca bot gets it next to the user's words, so a
// reply such as "this one" or a forward without a comment still makes sense (issue #29).

import {
  incomingFileOf,
  type IncomingFile,
  type TelegramChat,
  type TelegramExternalReply,
  type TelegramMessage,
  type TelegramMessageOrigin,
  type TelegramUser
} from './telegram-api'

/** Longest quoted text handed to the Orca bot; Telegram allows 4096 characters in a message. */
export const MAX_QUOTED_CHARS = 1500

export type TelegramMessageContext = {
  /** One line saying what the quoted text is, such as "Replying to @ann". */
  label: string
  /** The quoted or forwarded text, or a media label such as "[photo]"; '' when there is none. */
  text: string
  /** True for a forward: the message's own text is the forwarded content, not the sender's words. */
  forwarded: boolean
}

// Names come from Telegram users: one line each, so they cannot add lines of their own.
const oneLine = (name: string): string => name.replace(/\s+/g, ' ').trim()

function userName(user: TelegramUser): string {
  if (user.username) return `@${user.username}`
  return oneLine([user.first_name, user.last_name].filter(Boolean).join(' ')) || `user ${user.id}`
}

function chatName(chat: TelegramChat): string {
  if (chat.title) return oneLine(chat.title)
  if (chat.username) return `@${chat.username}`
  return oneLine([chat.first_name, chat.last_name].filter(Boolean).join(' ')) || `chat ${chat.id}`
}

function originName(origin: TelegramMessageOrigin): string {
  switch (origin.type) {
    case 'user':
      return userName(origin.sender_user)
    case 'hidden_user':
      return `${oneLine(origin.sender_user_name)} (hidden account)`
    case 'chat':
      return `${chatName(origin.sender_chat)}${origin.author_signature ? ` (signed ${oneLine(origin.author_signature)})` : ''}`
    case 'channel':
      return `channel ${chatName(origin.chat)}${origin.author_signature ? ` (signed ${oneLine(origin.author_signature)})` : ''}`
    default:
      return 'someone'
  }
}

function mediaLabel(msg: TelegramMessage | TelegramExternalReply): string {
  if (msg.photo && msg.photo.length > 0) return '[photo]'
  if (msg.voice) return '[voice message]'
  if (msg.audio) return '[audio]'
  const file = incomingFileOf(msg)
  return file ? fileLabel(file) : ''
}

/** How a file is named where the Orca bot does not get the file itself. */
export function fileLabel(file: IncomingFile): string {
  return `[${file.isVideo ? 'video' : 'file'}: ${file.file_name ?? 'unnamed'}]`
}

export function clipQuoted(text: string, max = MAX_QUOTED_CHARS): string {
  const trimmed = text.trim()
  return trimmed.length > max ? `${trimmed.slice(0, max).trimEnd()}…` : trimmed
}

/**
 * The reply or forward context of `msg`, or null for a plain message. `botUserId` names a reply to
 * the bot's own message as such. A plain message in a forum topic is not a reply: Telegram points
 * it at the topic's opening service message.
 */
export function telegramMessageContext(msg: TelegramMessage, botUserId: number | null): TelegramMessageContext | null {
  if (msg.forward_origin) {
    return {
      label: `Forwarded message, originally from ${originName(msg.forward_origin)}`,
      text: clipQuoted(msg.text ?? msg.caption ?? mediaLabel(msg)),
      forwarded: true
    }
  }
  const quoted = msg.quote?.text
  const partial = quoted ? ' (the part they quoted)' : ''
  const reply = msg.reply_to_message
  if (reply && !reply.forum_topic_created) {
    const who =
      botUserId !== null && reply.from?.id === botUserId
        ? 'your earlier message'
        : reply.from
          ? `a message from ${userName(reply.from)}`
          : reply.sender_chat
            ? `a message from ${chatName(reply.sender_chat)}`
            : 'an earlier message'
    return {
      label: `Replying to ${who}${partial}`,
      text: clipQuoted(quoted ?? reply.text ?? reply.caption ?? mediaLabel(reply)),
      forwarded: false
    }
  }
  if (msg.external_reply) {
    const where = msg.external_reply.chat ? ` in ${chatName(msg.external_reply.chat)}` : ''
    return {
      label: `Replying to a message from ${originName(msg.external_reply.origin)}${where}${partial}`,
      text: clipQuoted(quoted ?? mediaLabel(msg.external_reply)),
      forwarded: false
    }
  }
  return null
}
