'use strict'

const crypto = require('crypto')
const stickerReaction = require('../lib/stickerReaction')

async function runLegacyReact(ctx) {
  let count = parseInt(ctx.args?.[0], 10)
  if (!Number.isFinite(count) || count < 1) count = 1
  return stickerReaction.manual(ctx, Math.min(count, 15))
}

async function manualStickerReaction(ctx) {
  const raw = String(ctx.args?.[0] || '').toLowerCase()
  if (raw === 'manual') return ctx.reply([
    '🎭 STICKER REACTION MENU',
    '',
    '.SR / .SR1–.SR10 — Manual Sticker React (reply to a message; sends 1–10 saved stickers)',
    '.USR — Undo Sticker React',
    '.SSR — Save Sticker For Reaction',
    '.LSR — List Saved Sticker',
    '.RSR 1–10 / ALL — Remove Saved Sticker',
    '',
    '.SRM SETTINGS — Show All Settings',
    '.SRM ALL ON/OFF — All chats',
    '.SRM PRIVATE ON/OFF — Private chats',
    '.SRM GROUPS ON/OFF — All groups',
    '.SRM GROUP GROUP_ID ON/OFF — Selected group',
    '.SRM CHAT PHONE ON/OFF — Selected private chat',
    '.SRM RESET — Reset all Sticker Reaction settings',
    '',
    '.ASR1–.ASR10 — Auto Sticker React (1–10 stickers)',
    '.SRC keyword — Add custom keyword(s)',
    '.SRCON — Turn SRC mode ON',
    '.SRCOFF — Turn SRC mode OFF without deleting keywords',
    '.SRCDEL keyword — Delete selected saved keyword(s)',
    '.SECDELALL — Delete all keywords'
  ].join('\\n'))
  if (raw === 'settings') return showSettings(ctx)
  const count = raw === '' ? 1 : Number(raw)
  if (!Number.isInteger(count) || count < 1 || count > 10) return ctx.reply('Usage: .SR [1-10] | .SR Manual | .SR Settings')
  // Manual .SR must target an existing message; never report success for an unquoted command.
  if (!ctx.quoted?.stanzaId) {
    await ctx.react('❌').catch(() => {})
    return ctx.reply('❌ Please reply to a message with .SR to send a sticker reaction.\n\nExample: Reply to someone\'s message, then type .SR.')
  }
  try {
    // Status reactions are cosmetic and must never block sticker delivery.
    await Promise.resolve(ctx.react?.('⏳')).catch(() => {})
    await stickerReaction.manual(ctx, count)
    await Promise.resolve(ctx.react?.('✅')).catch(() => {})
  } catch (e) {
    await Promise.resolve(ctx.react?.('❌')).catch(() => {})
    return ctx.reply('Sticker reaction failed: ' + (e?.message || String(e)))
  }
}

function showSettings(ctx) {
  const s = stickerReaction.settings()
  const currentJid = String(ctx.jid || '').replace(/:[0-9]+@/, '@')
  const isGroup = !!ctx.fromGroup || currentJid.endsWith('@g.us')
  const chatModes = isGroup ? (s.groupModes || {}) : (s.chatModes || {})
  const explicitMode = chatModes[currentJid]
  const globalMode = isGroup
    ? !!(s.enabled?.groups || s.enabled?.all)
    : !!(s.enabled?.private || s.enabled?.all)
  const currentEnabled = explicitMode === true || globalMode
  const activeModes = []
  if (s.enabled?.all) activeModes.push('ALL ON')
  if (s.enabled?.private) activeModes.push('Private ON')
  if (s.enabled?.groups) activeModes.push('Groups ON')
  const srmMode = activeModes.length ? activeModes.join(' / ') : 'OFF'
  const savedCount = stickerReaction.getStickers().length
  const automaticCount = Math.max(1, Math.min(10, Number(s.perMessage) || 1))
  const selectedGroups = Object.entries(s.groupModes || {})
    .filter(([, enabled]) => enabled === true)
    .map(([jid]) => jid)
  const selectedChats = Object.entries(s.chatModes || {})
    .filter(([, enabled]) => enabled === true)
    .map(([jid]) => String(jid).replace(/@s\\.whatsapp\\.net$/, ''))
  const keywords = Array.isArray(s.keywords)
    ? s.keywords.map(value => String(value).trim()).filter(Boolean)
    : []
  const empty = 'EMPTY'
  const savedLabel = savedCount ? `${savedCount} Sticker${savedCount === 1 ? '' : 's'}` : empty
  const keywordLabel = keywords.length ? keywords.join(', ') : empty

  const message = `🎭 STICKER REACTION SETTINGS

ALL : ${s.enabled?.all ? 'ON' : 'OFF'}
PRIVATE : ${s.enabled?.private ? 'ON' : 'OFF'}
GROUPS : ${s.enabled?.groups ? 'ON' : 'OFF'}

SRM Mode :
( ${srmMode} )

Current Chat :
( ${currentEnabled ? 'ON' : 'OFF'} )

Sticker Saved :
( ${savedLabel} )

Automatic Random Sticker React (ASR) :
( ${automaticCount} Sticker React )

Selected groups :
( ${selectedGroups.length ? selectedGroups.join(', ') : empty} )

Selected private chats :
( ${selectedChats.length ? selectedChats.join(', ') : empty} )

Keywords :
( ${keywordLabel} )`

  return ctx.reply(message)
}

async function removeStickerReaction(ctx) {
  const target = ctx.quoted?.stanzaId || ctx.msg.key.id
  const sent = stickerReaction.read(stickerReaction.SENT)
  const keys = sent[ctx.jid]?.[target] || []
  if (!keys.length) return ctx.reply('No recorded bot sticker reactions found for that message. Reply to the original message and use .USR.')
  let removed = 0
  for (const key of keys) {
    try { await ctx.sock.sendMessage(ctx.jid, { delete: key }); removed++ } catch (_) {}
  }
  delete sent[ctx.jid][target]
  stickerReaction.write(stickerReaction.SENT, sent)
  return ctx.reply('Removal requested for ' + removed + ' sticker reaction(s). WhatsApp may not remove every annotation on all clients.')
}

async function saveSticker(ctx) {
  const quoted = stickerReaction.quotedSticker(ctx)
  if (!quoted) return ctx.reply('Reply directly to a sticker with .SSR to save it.')
  try {
    const buffer = await stickerReaction.stickerBuffer(ctx, quoted)
    if (!stickerReaction.decodeSavedSticker({ buffer: buffer.toString('base64') })) throw new Error('Invalid WebP sticker data. Please try saving the sticker again.')
    const saved = stickerReaction.saved()
    const owner = await stickerReaction.savedStickerOwner(ctx.sock, ctx.sender, saved)
    const list = saved[owner.owner] || (saved[owner.owner] = [])
    const incomingHash = crypto.createHash('sha256').update(buffer).digest('hex')
    const alreadySaved = list.some(item => {
      const existingBuffer = stickerReaction.decodeSavedSticker(item)
      return !!existingBuffer &&
        crypto.createHash('sha256').update(existingBuffer).digest('hex') === incomingHash
    })
    if (alreadySaved) {
      return ctx.reply('✅ Sticker already saved! Your valid saved sticker count: ' + validUserStickers(list).length)
    }
    list.push({ id: String(Date.now()), buffer: buffer.toString('base64'), savedAt: new Date().toISOString() })
    stickerReaction.write(stickerReaction.SAVED, saved)
    const settings = stickerReaction.settings()
    settings.noStickerPrompted = {}
    stickerReaction.write(stickerReaction.FILE, settings)
    return ctx.reply('✅ Sticker saved. Your valid saved sticker count: ' + validUserStickers(list).length)
  } catch (e) {
    return ctx.reply('Could not save sticker: ' + e.message)
  }
}

function validUserStickers(list) {
  return (Array.isArray(list) ? list : [])
    .map((item, index) => ({ item, index, buffer: stickerReaction.decodeSavedSticker(item) }))
    .filter(entry => !!entry.buffer)
}

async function listSavedStickers(ctx) {
  const store = stickerReaction.saved()
  const owner = await stickerReaction.savedStickerOwner(ctx.sock, ctx.sender, store)
  const stored = store[owner.owner]
  const raw = Array.isArray(stored) ? stored : []
  const valid = validUserStickers(raw)
  if (!valid.length) {
    const invalidCount = Array.isArray(raw) ? raw.length : 0
    return ctx.reply(invalidCount
      ? '⚠️ No valid saved stickers found. ' + invalidCount + ' stored record(s) are invalid or unreadable. Your stored data has not been deleted. Reply to a sticker and use .SSR to save a valid sticker.'
      : 'No saved stickers yet. Reply to a sticker with .SSR.')
  }
  const invalidCount = raw.length - valid.length
  const suffix = invalidCount ? '\n\n⚠️ ' + invalidCount + ' invalid record(s) hidden; they have not been deleted.' : ''
  return ctx.reply('🎭 YOUR VALID SAVED STICKERS (' + valid.length + ')\n' +
    valid.map((_, i) => 'Sticker ' + (i + 1)).join('\n') +
    suffix + '\n\nUse .RSR 1-' + valid.length + ' or .RSR All to remove.')
}

async function removeSavedStickers(ctx) {
  const saved = stickerReaction.saved()
  const owner = await stickerReaction.savedStickerOwner(ctx.sock, ctx.sender, saved)
  const stored = saved[owner.owner]
  const list = Array.isArray(stored) ? stored : []
  const valid = validUserStickers(list)
  const arg = String(ctx.args?.[0] || '').toLowerCase()
  if (!list.length) return ctx.reply('You have no saved stickers.')
  if (arg === 'all') {
    saved[owner.owner] = []
    stickerReaction.write(stickerReaction.SAVED, saved)
    return ctx.reply('All your saved sticker records were removed.')
  }
  const n = Number(arg)
  if (!Number.isInteger(n) || n < 1 || n > valid.length) {
    return ctx.reply('Usage: .RSR 1-' + valid.length + ' or .RSR All. Only valid stickers are numbered by .LSR.')
  }
  const selected = valid[n - 1]
  list.splice(selected.index, 1)
  saved[owner.owner] = list
  stickerReaction.write(stickerReaction.SAVED, saved)
  return ctx.reply('Sticker ' + n + ' removed. ' + (valid.length - 1) + ' valid sticker(s) remaining.')
}

function modeArg(value) {
  const v = String(value || '').toLowerCase()
  if (['on','enable','enabled','true','1'].includes(v)) return true
  if (['off','disable','disabled','false','0'].includes(v)) return false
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
  const args = (ctx.args || []).map(v => String(v).trim()).filter(Boolean)
  const option = (args[0] || '').toLowerCase()
  const requested = modeArg(args[1])
  if (option === 'settings') return showSettings(ctx)
  if (option === 'reset') {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can reset Sticker Reaction settings.')
    stickerReaction.resetAll()
    return ctx.reply('Sticker Reaction has been reset to defaults. All saved stickers and .SRC keywords were deleted; all modes are OFF and ASR count is set to 1.')
  }
  if (!option) return ctx.reply('Usage: .SRM RESET | ALL [ON/OFF] | PRIVATE [ON/OFF] | GROUP [GROUP_ID] [ON/OFF] | GROUPS [ON/OFF] | CHAT PHONE [ON/OFF] | OFF')
  if (['all','private','groups'].includes(option)) {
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
    if (!ctx.fromGroup) return ctx.reply('Use .SRM GROUP inside the group you want to configure.')
    const id = normalizeGroupId(ctx.jid)
    const current = stickerReaction.settings().groupModes?.[id]
    const enabled = modeArg(args[1]) === null ? current !== true : modeArg(args[1])
    await stickerReaction.setMode(ctx, 'group-current', enabled)
    return ctx.reply('Sticker Reaction for this group is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }
  if (option === 'group' && args[1]) {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can configure another group.')
    const id = normalizeGroupId(args[1])
    if (!id) return ctx.reply('Invalid group ID. Use the full group ID ending in @g.us, or its ID without the suffix.')
    const explicit = modeArg(args[2])
    const current = stickerReaction.settings().groupModes?.[id]
    const enabled = explicit === null ? current !== true : explicit
    await stickerReaction.setMode(ctx, 'group-target', enabled, id)
    return ctx.reply('Sticker Reaction for group ' + id + ' is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }
  if (option === 'chat' && args[1]) {
    if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can configure another private chat.')
    const id = normalizePhoneJid(args[1])
    if (!id) return ctx.reply('Invalid phone number. Include country code, e.g. .SRM CHAT 673XXXXXXXX.')
    const explicit = modeArg(args[2])
    const current = stickerReaction.settings().chatModes?.[id]
    const enabled = explicit === null ? current !== true : explicit
    await stickerReaction.setMode(ctx, 'chat-target', enabled, id)
    return ctx.reply('Sticker Reaction for private chat ' + id + ' is now ' + (enabled ? 'ON' : 'OFF') + '.')
  }
  return ctx.reply('Usage: .SRM GROUP GROUP_ID [ON/OFF] | .SRM CHAT PHONE [ON/OFF] | .SRM PRIVATE [ON/OFF] | .SRM GROUPS [ON/OFF] | .SRM ALL [ON/OFF] | .SRM OFF.')
}

async function setAutomaticCount(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can change ASR settings.')
  const command = String(ctx.command || '').toLowerCase()
  const match = command.match(/^asr([1-9]|10)$/)
  if (!match) return ctx.reply('Usage: .ASR1 hingga .ASR10 (tanpa jarak).')
  const n = Number(match[1])
  if (!Number.isInteger(n) || n < 1 || n > 10) return ctx.reply('Usage: .ASR1 hingga .ASR10 (tanpa jarak).')
  const s = stickerReaction.settings(); s.perMessage = n
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('Automatic Sticker Reaction set to ' + n + ' saved sticker(s) per incoming message.')
}

async function setRandomReactionCount(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can change random Sticker Reaction quantity.')
  const n = Number(ctx.args?.[0])
  if (!Number.isInteger(n) || n < 1 || n > 10) return ctx.reply('Usage: .SRR 1-10')
  const s = stickerReaction.settings()
  s.randomCount = n
  s.randomRotation = {}
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('🎲 Random Sticker Reaction set to ' + n + ' different saved sticker(s) per incoming message. Stickers rotate without repeating until the saved collection has been used.')
}

function parseSrcKeywords(raw) {
  const input = String(raw || '').trim()
  if (!input) return []
  // A comma is the only delimiter; spaces remain part of a phrase.
  return input.split(',').map(value => value.trim()).filter(Boolean)
}
async function addKeyword(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can manage global Auto Reaction keywords.')
  const raw = (ctx.args || []).join(' ').trim()
  const action = String(ctx.args?.[0] || '').toLowerCase()
  if (action === 'delall' || action === 'clearall') {
    const s = stickerReaction.settings()
    const removedCount = Array.isArray(s.keywords) ? s.keywords.length : 0
    s.keywords = []
    s.srcEnabled = false
    stickerReaction.write(stickerReaction.FILE, s)
    return ctx.reply('✅ All .SRC keywords deleted (' + removedCount + '). Saved stickers and other Sticker Reaction settings were kept.')
  }
  if (action === 'del' || action === 'delete' || action === 'remove') {
    const requested = parseSrcKeywords((ctx.args || []).slice(1).join(' '))
    if (!requested.length) return ctx.reply('Usage: .SRC DEL keyword')
    const s = stickerReaction.settings()
    const current = Array.isArray(s.keywords) ? s.keywords : []
    const removeSet = new Set(requested.map(value => value.toLocaleLowerCase()))
    const removed = current.filter(value => removeSet.has(String(value).trim().toLocaleLowerCase()))
    if (!removed.length) return ctx.reply('No matching .SRC keyword found.')
    s.keywords = current.filter(value => !removeSet.has(String(value).trim().toLocaleLowerCase()))
    stickerReaction.write(stickerReaction.FILE, s)
    return ctx.reply('Deleted .SRC keyword(s): ' + removed.join(' | '))
  }
  if (!raw) return ctx.reply('Usage: .SRC keyword one, keyword two | .SRC DEL keyword')
  const additions = parseSrcKeywords(raw)
  const s = stickerReaction.settings()
  s.keywords = Array.isArray(s.keywords) ? s.keywords : []
  s.srcEnabled = true
  const existing = new Set(s.keywords.map(v => String(v).trim().toLowerCase()).filter(Boolean))
  const added = []
  for (const keyword of additions) {
    const key = keyword.toLowerCase()
    if (!existing.has(key)) { s.keywords.push(keyword); existing.add(key); added.push(keyword) }
  }
  stickerReaction.write(stickerReaction.FILE, s)
  if (!added.length) return ctx.reply('SRC mode is ON. Those keyword(s) already exist.')
  return ctx.reply('✅ SRC mode is ON. Added keywords: ' + added.join(' | '))
}

async function turnSrcOn(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can manage global Auto Reaction keywords.')
  const s = stickerReaction.settings()
  const keywords = Array.isArray(s.keywords) ? s.keywords.map(value => String(value).trim()).filter(Boolean) : []
  if (!keywords.length) return ctx.reply('No .SRC keywords are saved. Add keywords first with .SRC keyword one, keyword two.')
  s.srcEnabled = true
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('✅ SRC mode is ON. Existing keywords are active again: ' + keywords.join(' | '))
}

async function turnSrcOff(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can manage global Auto Reaction keywords.')
  const s = stickerReaction.settings()
  s.srcEnabled = false
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('✅ SRC mode is OFF. All keywords are kept and can be reactivated by using .SRC with keywords.')
}

async function deleteSrcKeywords(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can manage global Auto Reaction keywords.')
  const requested = parseSrcKeywords((ctx.args || []).join(' '))
  if (!requested.length) return ctx.reply('Usage: .SRCDEL keyword')
  const s = stickerReaction.settings()
  const current = Array.isArray(s.keywords) ? s.keywords : []
  const removeSet = new Set(requested.map(value => value.toLocaleLowerCase()))
  const removed = current.filter(value => removeSet.has(String(value).trim().toLocaleLowerCase()))
  if (!removed.length) return ctx.reply('No matching .SRC keyword found.')
  s.keywords = current.filter(value => !removeSet.has(String(value).trim().toLocaleLowerCase()))
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('Deleted .SRC keyword(s): ' + removed.join(' | '))
}

async function deleteAllSrcKeywords(ctx) {
  if (!stickerReaction.allowedGlobal(ctx)) return ctx.reply('Only Owner/Sudo can manage global Auto Reaction keywords.')
  const s = stickerReaction.settings()
  const removedCount = Array.isArray(s.keywords) ? s.keywords.length : 0
  s.keywords = []
  s.srcEnabled = false
  stickerReaction.write(stickerReaction.FILE, s)
  return ctx.reply('All .SRC keywords deleted (' + removedCount + '). SRC mode is OFF. Saved stickers and other settings were kept.')
}

async function commandRouter(ctx) {
  const command = String(ctx.command || 'react').toLowerCase()
  if (/^sr(?:[1-9]|10)$/.test(command)) return manualStickerReaction({ ...ctx, args: [command.slice(2)] })
  if (/^asr(?:[1-9]|10)$/.test(command)) return setAutomaticCount({ ...ctx, args: [command.slice(3)] })
  switch (command) {
    case 'sr': return manualStickerReaction(ctx)
    case 'usr': return removeStickerReaction(ctx)
    case 'ssr': return saveSticker(ctx)
    case 'lsr': return listSavedStickers(ctx)
    case 'rsr': return removeSavedStickers(ctx)
    case 'srm': return setReactionMode(ctx)
    case 'asr': return setAutomaticCount(ctx)
    case 'srr': return setRandomReactionCount(ctx)
    case 'src': return addKeyword(ctx)
    case 'srcdel': return deleteSrcKeywords(ctx)
    case 'secdelall': return deleteAllSrcKeywords(ctx)
    case 'srcon': return turnSrcOn(ctx)
    case 'srcoff': return turnSrcOff(ctx)
    case 'react':
    default: return runLegacyReact(ctx)
  }
}
commandRouter.processIncoming = stickerReaction.processIncoming
commandRouter.parseSrcKeywords = parseSrcKeywords
module.exports = commandRouter
