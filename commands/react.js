// ============================================================
// VANGUARD MD — commands/react.js
// Manual sticker annotations + Sticker Reaction command router.
// Existing .react behaviour is intentionally retained.
// ============================================================
'use strict'

const stickerReaction = require('../lib/stickerReaction')

async function sendStickerAnnotation(sock, jid, stickerBuffer, parentKey) {
  if (!stickerBuffer?.length || stickerBuffer.length < 50) throw new Error('Invalid sticker buffer')
  if (!parentKey?.id) throw new Error('Missing parent message key')

  const fullMsg = await generateWAMessage(jid, { sticker: stickerBuffer }, {
    logger: pino({ level: 'silent' }),
    upload: sock.waUploadToServer,
    getMessage: async () => undefined
  })

  fullMsg.message.messageContextInfo = fullMsg.message.messageContextInfo || {}
  fullMsg.message.messageContextInfo.messageAssociation = {
    associationType: 11,
    parentMessageKey: {
      remoteJid: parentKey.remoteJid || jid,
      fromMe: !!parentKey.fromMe,
      id: parentKey.id,
      ...(parentKey.participant ? { participant: parentKey.participant } : {})
    }
  }
  await sock.relayMessage(jid, fullMsg.message, { messageId: fullMsg.key.id })
  return fullMsg
}

function targetMessageKey(ctx) {
  if (!ctx.quoted?.stanzaId) return ctx.msg.key
  const botNum = String(ctx.sock.user?.id || '').split(':')[0].split('@')[0]
  const senderNum = String(ctx.quoted.sender || '').split('@')[0].split(':')[0]
  return {
    remoteJid: ctx.jid,
    fromMe: !!(botNum && senderNum && botNum === senderNum),
    id: ctx.quoted.stanzaId,
    ...(ctx.quoted.sender ? { participant: ctx.quoted.sender } : {})
  }
}

async function runLegacyReact(ctx) {
  const { args = [] } = ctx
  let count = parseInt(args[0], 10)
  if (isNaN(count) || count < 1) count = 1
  count = Math.min(count, 15)
  return stickerReaction.manual(ctx, count)
}

async function manualStickerReaction(ctx) {
  const raw = String(ctx.args?.[0] || '').toLowerCase()
  if (raw === 'manual') {
    return ctx.reply('🎭 *MANUAL STICKER REACTION*\nUse .SR to attach one sticker reaction to the current message. Reply to a message and use .SR to react to it. Use .SR 1-10 for multiple reactions.')
  }
  if (raw === 'settings') return showSettings(ctx)
  const count = raw === '' ? 1 : Number(raw)
  if (!Number.isInteger(count) || count < 1 || count > 10) return ctx.reply('Usage: .SR [1-10] | .SR Manual | .SR Settings')
  try {
    await ctx.react('⏳')
    await stickerReaction.manual(ctx, count)
    await ctx.react('✅')
  } catch (e) {
    await ctx.react('❌').catch(() => {})
    return ctx.reply('Sticker reaction failed: ' + e.message)
  }
}

function showSettings(ctx) {
  const s = stickerReaction.settings()
  const groupValue = s.groupModes?.[ctx.jid]
  return ctx.reply(
    '🎭 *STICKER REACTION SETTINGS*\n' +
    'ALL: ' + (s.enabled?.all ? 'ON' : 'OFF') + '\n' +
    'PRIVATE: ' + (s.enabled?.private ? 'ON' : 'OFF') + '\n' +
    'GROUPS: ' + (s.enabled?.groups ? 'ON' : 'OFF') + '\n' +
    'Current group: ' + (groupValue === true ? 'ON' : groupValue === false ? 'OFF' : 'INHERIT') + '\n' +
    'Stickers per incoming message: ' + (s.perMessage || 1) + '\n' +
    'ALL mode count: ' + (s.allCount || 1) + '\n' +
    'Selected groups: ' + (Object.entries(s.groupModes || {}).filter(([, v]) => v === true).map(([k]) => k).join(', ') || 'None') + '\n' +
    'Selected private chats: ' + (Object.entries(s.chatModes || {}).filter(([, v]) => v === true).map(([k]) => k).join(', ') || 'None') + '\n' +
    'Keywords (required in message): ' + ((s.keywords || []).join(', ') || 'None')
  )
}

async function removeStickerReaction(ctx) {
  const target = ctx.quoted?.stanzaId || ctx.msg.key.id
  const sent = stickerReaction.read(stickerReaction.SENT)
  const keys = sent[ctx.jid]?.[target] || []
  if (!keys.length) return ctx.reply('No recorded bot sticker reactions found for that message. Reply to the original message and use .USR.')
  let removed = 0
  for (const key of keys) {
    try {
      await ctx.sock.sendMessage(ctx.jid, { delete: key })
      removed++
    } catch (_) {}
  }
  delete sent[ctx.jid][target]
  stickerReaction.write(stickerReaction.SENT, sent)
  return ctx.reply(`Removal requested for ${removed} sticker reaction(s). WhatsApp may not remove every annotation on all clients.`)
}

async function saveSticker(ctx) {
  const quoted = stickerReaction.quotedSticker(ctx)
  if (!quoted) return ctx.reply('Reply directly to a sticker with .SSR to save it.')
  try {
    const buffer = await stickerReaction.stickerBuffer(ctx, quoted)
    if (!stickerReaction.decodeSavedSticker({ buffer: buffer.toString('base64') })) throw new Error('Invalid WebP sticker data. Please try saving the sticker again.')
    const saved = stickerReaction.saved()
    const list = saved[ctx.sender] || (saved[ctx.sender] = [])
    list.push({ id: String(Date.now()), buffer: buffer.toString('base64'), savedAt: new Date().toISOString() })
    stickerReaction.write(stickerReaction.SAVED, saved)
    const settings = stickerReaction.settings()
    settings.noStickerPrompted = {}
    stickerReaction.write(stickerReaction.FILE, settings)
    return ctx.reply('✅ Sticker saved. Your saved sticker count: ' + list.length)
  } catch (e) {
    return ctx.reply('Could not save sticker: ' + e.message)
  }
}

function listSavedStickers(ctx) {
  const list = stickerReaction.saved()[ctx.sender] || []
  if (!list.length) return ctx.reply('No saved stickers yet. Reply to a sticker with .SSR.')
  return ctx.reply('🎭 *YOUR SAVED STICKERS*\n' + list.map((_, i) => `Sticker ${i + 1}`).join('\n') + '\n\nUse .RSR 1-' + list.length + ' or .RSR All to remove.')
}

function removeSavedStickers(ctx) {
  const saved = stickerReaction.saved()
  const list = saved[ctx.sender] || []
  const arg = String(ctx.args?.[0] || '').toLowerCase()
  if (!list.length) return ctx.reply('You have no saved stickers.')
  if (arg === 'all') {
    saved[ctx.sender] = []
    stickerReaction.write(stickerReaction.SAVED, saved)
    return ctx.reply('All your saved stickers were removed.')
  }
  const n = Number(arg)
  if (!Number.isInteger(n) || n < 1 || n > list.length) return ctx.reply('Usage: .RSR 1-' + list.length + ' or .RSR All')
  list.splice(n - 1, 1)
  saved[ctx.sender] = list
  stickerReaction.write(stickerReaction.SAVED, saved)
  return ctx.reply(`Sticker ${n} removed. ${list.length} remaining.`)
}

function modeArg(value) {
  const v = String(value || '').toLowerCase()
  if (['on', 'enable', 'enabled', 'true', '1'].includes(v)) return true
  if (['off', 'disable', 'disabled', 'false', '0'].includes(v)) return false
  return null
}

function normalizeGroupId(value) {
  let id = String(value || '').trim().replace(/:[0-9]+@/, '@')
  if (!id) return null
  if (!id.includes('@')) id += '@g.us'
  return id.endsWith('@g.us') ? id : null
}

function normalizePhoneJid(value) {
  let raw = String(value || '').trim()
  if (raw.endsWith('@s.whatsapp.net')) raw = raw.slice(0, -'@s.whatsapp.net'.length)
  const digits = raw.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return null
  return digits + '@s.whatsapp.net'
}

async function setReactionMode(ctx) {
  const args = (ctx.args || []).map(value => String(value).trim()).filter(Boolean)
  const option = (args[0] || '').toLowerCase()
  const requested = modeArg(args[1])
  if (!option) return ctx.reply('Usage: .SRM 1-10 | ALL [ON/OFF] | PRIVATE [ON/OFF] | GROUP [GROUP_ID] [ON/OFF] | GROUPS [ON/OFF] | CHAT PHONE [ON/OFF] | OFF')

  if (/^\d+$/.test(option)) {
    const n = Number(option)
    if (n < 1 || n > 10) return ctx.reply('Choose a number from 1 to 10.')
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can set ALL mode count.')
    const settings = stickerReaction.settings()
    settings.allCount = n
    stickerReaction.write(stickerReaction.FILE, settings)
    return ctx.reply('ALL mode reaction count set to ' + n + '.')
  }

  if (['all', 'private', 'groups'].includes(option)) {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can change ' + option.toUpperCase() + ' mode.')
    const current = !!stickerReaction.settings().enabled?.[option]
    const enabled = requested === null ? !current : requested
    await stickerReaction.setMode(ctx, option, enabled)
    return ctx.reply(option.toUpperCase() + ' Sticker Reaction is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }

  if (option === 'off') {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can disable all Sticker Reaction modes.')
    await stickerReaction.setMode(ctx, 'off', false)
    return ctx.reply('All Sticker Reaction modes are now OFF.')
  }

  if (option === 'group' && (!args[1] || modeArg(args[1]) !== null)) {
    if (!ctx.fromGroup) return ctx.reply('Use `.SRM GROUP` inside the group you want to configure.')
    const groupId = normalizeGroupId(ctx.jid)
    const current = stickerReaction.settings().groupModes?.[groupId]
    const enabled = modeArg(args[1]) === null ? current !== true : modeArg(args[1])
    await stickerReaction.setMode(ctx, 'group-current', enabled)
    return ctx.reply('Sticker Reaction for this group is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }

  if (option === 'group' && args[1]) {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can configure another group.')
    const id = normalizeGroupId(args[1])
    if (!id) return ctx.reply('Invalid group ID. Use the full group ID ending in @g.us, or its ID without the suffix.')
    const explicitState = modeArg(args[2])
    const current = stickerReaction.settings().groupModes?.[id]
    const enabled = explicitState === null ? current !== true : explicitState
    await stickerReaction.setMode(ctx, 'group-target', enabled, id)
    return ctx.reply('Sticker Reaction for group ' + id + ' is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }

  if (option === 'chat' && args[1]) {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can configure another private chat.')
    const id = normalizePhoneJid(args[1])
    if (!id) return ctx.reply('Invalid phone number. Include the country code, for example: .SRM CHAT 673XXXXXXXX.')
    const explicitState = modeArg(args[2])
    const current = stickerReaction.settings().chatModes?.[id]
    const enabled = explicitState === null ? current !== true : explicitState
    await stickerReaction.setMode(ctx, 'chat-target', enabled, id)
    return ctx.reply('Sticker Reaction for private chat ' + id + ' is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }

  return ctx.reply('Usage: .SRM GROUP GROUP_ID [ON/OFF] | .SRM CHAT PHONE [ON/OFF] | .SRM PRIVATE [ON/OFF] | .SRM GROUPS [ON/OFF] | .SRM ALL [ON/OFF] | .SRM OFF. Selected group/chat rules can run together; .SRC keywords are an additional message filter.')
}

async function setAutomaticCount(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can change ASR settings.')
  const n = Number(ctx.args?.[0])
  if (!Number.isInteger(n) || n < 1 || n > 10) return ctx.reply('Usage: .ASR 1-10')
  const settings = stickerReaction.settings()
  settings.perMessage = n
  stickerReaction.write(stickerReaction.FILE, settings)
  return ctx.reply('Automatic Sticker Reaction set to ' + n + ' saved sticker(s) per incoming message.')
}

function parseSrcKeywords(raw) {
  // No application-defined keyword-count or word-count limit. A comma is the
  // only separator: comma-delimited entries are independent triggers; without
  // commas, the entire supplied text is stored as one phrase.
  return String(raw || '').split(',').map(value => value.trim()).filter(Boolean)
}

async function addKeyword(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can add global Auto Reaction keywords.')
  const raw = (ctx.args || []).join(' ').trim()
  if (!raw) return ctx.reply('Usage: .SRC keyword one, keyword two, keyword three  |  Without commas, the full text is one phrase.')
  const additions = parseSrcKeywords(raw)
  if (!additions.length) return ctx.reply('Please provide at least one non-empty keyword or phrase.')
  const settings = stickerReaction.settings()
  settings.keywords = Array.isArray(settings.keywords) ? settings.keywords : []
  const existing = new Set(settings.keywords.map(item => String(item).trim().toLocaleLowerCase()).filter(Boolean))
  const added = []
  const duplicates = []
  for (const keyword of additions) {
    const key = keyword.toLocaleLowerCase()
    if (existing.has(key)) { duplicates.push(keyword); continue }
    settings.keywords.push(keyword)
    existing.add(key)
    added.push(keyword)
  }
  if (!added.length) return ctx.reply('Those keyword(s) already exist: ' + duplicates.join(', '))
  stickerReaction.write(stickerReaction.FILE, settings)
  let message = '✅ Added ' + added.length + ' keyword(s): ' + added.join(' | ')
  if (duplicates.length) message += '\nAlready existed: ' + duplicates.join(', ')
  message += '\nComma = separate keywords. No comma = one complete phrase.'
  return ctx.reply(message)
}

async function commandRouter(ctx) {
  const command = String(ctx.command || 'react').toLowerCase()
  switch (command) {
    case 'sr': return manualStickerReaction(ctx)
    case 'usr': return removeStickerReaction(ctx)
    case 'ssr': return saveSticker(ctx)
    case 'lsr': return listSavedStickers(ctx)
    case 'rsr': return removeSavedStickers(ctx)
    case 'srm': return setReactionMode(ctx)
    case 'asr': return setAutomaticCount(ctx)
    case 'src': return addKeyword(ctx)
    case 'react':
    default: return runLegacyReact(ctx)
  }
}

// The message listener calls this hook for incoming messages. Keeping it on
// this module ensures all Sticker Reaction behavior is owned by react.js.
commandRouter.processIncoming = stickerReaction.processIncoming
commandRouter.parseSrcKeywords = parseSrcKeywords
module.exports = commandRouter
