'use strict';
const fs = require('fs');
const path = require('path');
const { generateWAMessageContent, generateWAMessageFromContent, downloadMediaMessage } = require('@whiskeysockets/baileys');
const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data', 'sticker-reaction');
const FILE = path.join(DATA, 'settings.json');
const SAVED = path.join(DATA, 'saved-stickers.json');
const SENT = path.join(DATA, 'sent-reactions.json');
const RESET_VERSION = 2;
const ensure = () => {
  fs.mkdirSync(DATA, { recursive: true });
  for (const [p, v] of [
    [FILE, { enabled: { all: false, private: false, groups: false }, groupModes: {}, chatModes: {}, perMessage: 1, keywords: [], startupResetVersion: RESET_VERSION }],
    [SAVED, {}],
    [SENT, {}]
  ]) {
    if (!fs.existsSync(p)) fs.writeFileSync(p, JSON.stringify(v, null, 2));
  }

  // Non-destructive migration: startup/deployments must never clear user data.
  // Preserve saved stickers, keywords, global modes and selected chat/group modes.
  try {
    const current = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    if (current && typeof current === 'object' && !Array.isArray(current)) {
      // Remove the retired SRM ALL quantity while preserving every other setting.
      const hadLegacyAllCount = Object.prototype.hasOwnProperty.call(current, 'allCount');
      if (hadLegacyAllCount) delete current.allCount;
      if (current.startupResetVersion !== RESET_VERSION || hadLegacyAllCount) {
        current.startupResetVersion = RESET_VERSION;
        const tmp = FILE + '.migration.tmp';
        fs.writeFileSync(tmp, JSON.stringify(current, null, 2));
        fs.renameSync(tmp, FILE);
      }
    }
  } catch (error) {
    // Do not overwrite an unreadable settings file; leave it for recovery.
    console.error('[STICKER REACTION] Settings migration skipped:', error?.message || error);
  }
};
const read = p => { ensure(); try{return JSON.parse(fs.readFileSync(p,'utf8'));}catch{return {};} };
const write = (p,v) => { ensure(); const tmp=p+'.tmp'; fs.writeFileSync(tmp,JSON.stringify(v,null,2)); fs.renameSync(tmp,p); };
const settings = () => read(FILE);
const saved = () => read(SAVED);
function unwrap(m){let x=m||{};for(let i=0;i<8;i++){const n=x.ephemeralMessage?.message||x.viewOnceMessage?.message||x.viewOnceMessageV2?.message||x.viewOnceMessageV2Extension?.message||x.documentWithCaptionMessage?.message;if(!n)break;x=n;}return x;}
function quotedSticker(ctx){const q=ctx.quoted; if(!q?.message)return null; const m=unwrap(q.message); return m.stickerMessage?{message:m.stickerMessage,quoted:q}:null;}
async function stickerBuffer(ctx, q){const envelope={key:{remoteJid:ctx.jid,id:q.quoted.stanzaId,participant:q.quoted.sender,fromMe:false},message:{stickerMessage:q.message}}; const b=await downloadMediaMessage(envelope,'buffer',{}, {logger:ctx.sock.logger||console,reuploadRequest:ctx.sock.updateMediaMessage?.bind(ctx.sock)}); if(!b?.length)throw new Error('Could not download the replied sticker.');if(!decodeSavedSticker({buffer:b.toString('base64')}))throw new Error('The replied media is not a valid WebP sticker. Please reply directly to a sticker.');return b;}
async function sendAnnotation(sock, jid, stickerBuffer, parentKey, parentMessage, relayOptions = {}) {
  const sticker = Buffer.isBuffer(stickerBuffer) ? stickerBuffer : Buffer.from(stickerBuffer || []);
  if (!decodeSavedSticker({ buffer: sticker.toString('base64') })) {
    throw new Error('Saved sticker is not a valid WebP image. Please save it again with .SSR.');
  }
  if (!sock || typeof sock.relayMessage !== 'function') {
    throw new Error('WhatsApp connection cannot send sticker annotations: relayMessage is unavailable.');
  }
  if (typeof sock.waUploadToServer !== 'function') {
    throw new Error('WhatsApp sticker upload is unavailable: waUploadToServer is missing.');
  }
  if (!parentKey?.id || !parentKey?.remoteJid) {
    throw new Error('Cannot attach sticker: target message key is incomplete.');
  }

  // Upload the WebP first. relayMessage cannot upload/encrypt media by itself.
  const content = await generateWAMessageContent(
    { sticker, mimetype: 'image/webp' },
    { upload: sock.waUploadToServer.bind(sock) }
  );
  if (!content?.stickerMessage) {
    throw new Error('WhatsApp did not return an uploaded stickerMessage.');
  }

  // Build the association in the same protobuf payload as stickerMessage.
  // Association type 11 is STICKER_ANNOTATION.
  const annotationMessage = {
    messageContextInfo: {
      messageAssociation: {
        associationType: 11,
        parentMessageKey: {
          remoteJid: parentKey.remoteJid,
          fromMe: !!parentKey.fromMe,
          id: parentKey.id,
          ...(parentKey.participant ? { participant: parentKey.participant } : {})
        }
      }
    },
    stickerMessage: content.stickerMessage
  };

  const generated = generateWAMessageFromContent(jid, annotationMessage, {
    ...(sock.user?.id ? { userJid: sock.user.id } : {}),
    ...(parentMessage?.key ? { quoted: parentMessage } : {})
  });
  if (!generated?.message || !generated?.key?.id) {
    throw new Error('WhatsApp could not generate the sticker annotation message.');
  }

  // Do not silently downgrade to a normal quoted sticker: a failed annotation
  // must be reported as a failure, not presented as a successful reaction.
  await sock.relayMessage(jid, generated.message, { messageId: generated.key.id, ...(relayOptions && typeof relayOptions === "object" ? relayOptions : {}) });
  return generated.key;
}
// Sticker Reaction uses only stickers explicitly saved with .SSR.
// Automatic reactions select saved stickers randomly; no bundled stickers are used.
function decodeSavedSticker(item){
  if(!item || typeof item.buffer !== 'string' || !item.buffer.trim()) return null;
  try {
    const encoded = item.buffer.trim();
    // Reject malformed Base64 instead of allowing Buffer.from() to silently
    // produce a partial buffer.
    if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) return null;
    const buffer = Buffer.from(encoded, 'base64');
    if (buffer.length < 12) return null;
    // A WhatsApp WebP sticker must have a RIFF/WEBP container.
    if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null;
    return buffer;
  } catch (_) { return null; }
}
function getStickers(){
  const store = saved();
  return Object.keys(store).flatMap(owner => Array.isArray(store[owner]) ? store[owner] : [])
    .map(item => ({ item, buffer: decodeSavedSticker(item) }))
    .filter(entry => !!entry.buffer);
}
function stickerIdentity(entry) {
  return String(entry.item?.id || entry.item?.savedAt || entry.buffer.toString('base64').slice(0, 80))
}
function shuffle(entries) {
  const result = entries.slice()
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
// Each chat gets a shuffled cycle: no sticker repeats until the full saved set has had a turn.
function pickRandomStickers(list, count, chatJid, s = settings()) {
  if (!list.length) return []
  const wanted = Math.max(1, Math.min(10, Number(count) || 1, list.length))
  s.randomRotation = s.randomRotation || {}
  const state = s.randomRotation[chatJid] || { remaining: [] }
  const byId = new Map(list.map(entry => [stickerIdentity(entry), entry]))
  let remaining = Array.isArray(state.remaining) ? state.remaining.filter(id => byId.has(id)) : []
  const selected = []
  while (selected.length < wanted) {
    if (!remaining.length) remaining = shuffle([...byId.keys()])
    const id = remaining.shift()
    if (!id || selected.some(entry => stickerIdentity(entry) === id)) continue
    selected.push(byId.get(id))
  }
  s.randomRotation[chatJid] = { remaining }
  return selected
}
async function manual(ctx,count) {
  const list = getStickers()
  if (!list.length) return ctx.reply('⚠️ No valid saved stickers available. Please reply to a sticker and use .SSR to save it first.')
  let target = ctx.msg.key
  if (ctx.quoted?.stanzaId) {
    const botNum = String(ctx.sock.user?.id || '').split(':')[0].split('@')[0]
    const quotedNum = String(ctx.quoted.sender || '').split('@')[0].split(':')[0]
    target = { remoteJid:ctx.jid, fromMe:!!(botNum && quotedNum && botNum === quotedNum), id:ctx.quoted.stanzaId, participant:ctx.quoted.sender }
  }
  const s = settings()
  const selected = pickRandomStickers(list, Math.min(10, Number(count) || 1), ctx.jid, s)
  const sent = read(SENT)
  sent[ctx.jid] = sent[ctx.jid] || {}
  sent[ctx.jid][target.id] = sent[ctx.jid][target.id] || []
  for (const entry of selected) {
    const key = await sendAnnotation(ctx.sock,ctx.jid,entry.buffer,target)
    sent[ctx.jid][target.id].push(key)
  }
  write(FILE,s)
  write(SENT,sent)
}
function resetAll() {
  // Reset only Sticker Reaction data; leave the sent-reaction history intact.
  write(FILE, {
    enabled: { all: false, private: false, groups: false },
    groupModes: {},
    chatModes: {},
    perMessage: 1,
    keywords: [],
    startupResetVersion: RESET_VERSION
  });
  write(SAVED, {});
}
function allowedGlobal(ctx){return !!(ctx.isOwner||ctx.isSudo||ctx.isMaster);}
function stripDeviceJid(jid) {
  return String(jid || '').trim().replace(/:[0-9]+@/, '@')
}

function normalizeOwnerJid(jid) {
  return stripDeviceJid(jid).toLowerCase()
}

async function stickerOwnerKeys(sock, sender) {
  const original = normalizeOwnerJid(sender)
  const keys = []
  const add = value => {
    const key = normalizeOwnerJid(value)
    if (key && (key.endsWith('@s.whatsapp.net') || key.endsWith('@lid')) && !keys.includes(key)) keys.push(key)
  }
  add(original)
  if (!original) return keys

  const mappings = sock?.signalRepository?.lidMapping
  const isLid = original.endsWith('@lid')
  const resolver = isLid
    ? [() => mappings?.getPNForLID?.(original), () => sock?.getPNForLID?.(original), () => sock?.getJidFromLid?.(original)]
    : original.endsWith('@s.whatsapp.net')
      ? [() => mappings?.getLIDForPN?.(original), () => sock?.getLIDForPN?.(original), () => sock?.getLidForPN?.(original)]
      : []
  for (const resolve of resolver) {
    try {
      const value = await resolve()
      const candidate = typeof value === 'string' ? value : value?.jid || value?.pn || value?.lid || value?.phoneNumber || ''
      add(candidate)
    } catch (_) {}
  }
  return keys
}

async function savedStickerOwner(sock, sender, store = saved()) {
  const keys = await stickerOwnerKeys(sock, sender)
  const existing = keys.find(key => Array.isArray(store[key]))
  return { keys, owner: existing || keys.find(key => key.endsWith('@s.whatsapp.net')) || keys[0] || normalizeOwnerJid(sender) }
}

async function resolvePrivateChatJid(sock, jid) {
  const normalized = stripDeviceJid(jid)
  if (normalized.endsWith('@s.whatsapp.net')) return normalized
  if (!normalized.endsWith('@lid')) return normalized

  // Baileys stores LID <-> phone-number mappings under signalRepository.
  // Resolve the incoming chat JID to the same PN JID used by `.SRM CHAT PHONE`.
  const resolvers = [
    () => sock?.signalRepository?.lidMapping?.getPNForLID?.(normalized),
    () => sock?.getPNForLID?.(normalized),
    () => sock?.getJidFromLid?.(normalized)
  ]
  for (const resolve of resolvers) {
    try {
      const resolved = await resolve()
      const candidate = stripDeviceJid(typeof resolved === 'string'
        ? resolved
        : resolved?.jid || resolved?.pn || resolved?.phoneNumber || '')
      if (candidate.endsWith('@s.whatsapp.net')) return candidate
    } catch (_) {}
  }
  return normalized
}

async function setMode(ctx,scope,value,target){
  const s=settings();
  if(scope==='group-current'){
    if(!ctx.fromGroup)return ctx.reply('Use this option inside a group.');
    const {isSenderAdmin}=require('./utils');
    if(!allowedGlobal(ctx)&&!(await isSenderAdmin(ctx.sock,ctx.jid,ctx.sender)))return ctx.reply('Only group admins or Owner/Sudo can change this group setting.');
    s.groupModes[stripDeviceJid(ctx.jid)]=value;
  } else {
    if(!allowedGlobal(ctx))return ctx.reply('Only Owner/Sudo can change global or selected-chat settings.');
    if(scope==='all')s.enabled.all=value;
    if(scope==='private')s.enabled.private=value;
    if(scope==='groups')s.enabled.groups=value;
    if(scope==='off'){s.enabled={all:false,private:false,groups:false};s.groupModes={};s.chatModes={};}
    if(scope==='group-target')s.groupModes[stripDeviceJid(target)]=value;
    if(scope==='chat-target')s.chatModes[stripDeviceJid(target)]=value;
  }
  write(FILE,s);
  return true;
}
function hasUserContent(message) {
  // Baileys wraps some incoming content in ephemeral/view-once containers.
  // Keep unwrapping those, then accept any actual WhatsApp message payload:
  // text, emoji, media, sticker, audio, document, poll, location, contact,
  // reaction, buttons/list replies, and future message types.
  const m = unwrap(message);
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
  const metadata = new Set([
    'messageContextInfo', 'senderKeyDistributionMessage',
    'deviceSentMessage', 'deviceSyncMessage', 'protocolMessage'
  ]);
  return Object.entries(m).some(([key, value]) =>
    !metadata.has(key) && value !== undefined && value !== null
  );
}

function findTargetMode(modeMap, jid, isGroup) {
  const normalized = stripDeviceJid(jid);
  if (Object.prototype.hasOwnProperty.call(modeMap, normalized)) return modeMap[normalized];
  if (isGroup) return undefined;

  // Private chats can arrive as LID JIDs or device-qualified PN JIDs.
  // Match configured phone targets by digits after Baileys resolves the PN.
  const digits = normalized.replace(/@.*$/, '').replace(/\D/g, '');
  if (!digits) return undefined;
  for (const [key, value] of Object.entries(modeMap)) {
    const keyDigits = String(key).replace(/@.*$/, '').replace(/\D/g, '');
    if (keyDigits && keyDigits === digits) return value;
  }
  return undefined;
}

async function processIncoming(sock,msg,jid,isGroup){
  try {
    if (msg.key?.fromMe || !hasUserContent(msg.message)) return;

    const groupChat = !!isGroup || /@g\.us$/.test(stripDeviceJid(jid));
    const chatJid = groupChat ? stripDeviceJid(jid) : await resolvePrivateChatJid(sock,jid);
    const s = settings();
    const modeMap = groupChat ? (s.groupModes || {}) : (s.chatModes || {});
    const explicit = findTargetMode(modeMap, chatJid, groupChat);

    // Match the known-working behavior: selected groups/chats are enabled
    // when explicitly set to true; global ALL/PRIVATE/GROUPS remain independent.
    // An explicit false entry does not override an enabled global mode.
    const generalEnabled = groupChat
      ? !!(s.enabled?.groups || s.enabled?.all)
      : !!(s.enabled?.private || s.enabled?.all);
    const modeEnabled = explicit === true || generalEnabled;

    // .SRC is an additional text/phrase trigger. It does not restrict normal
    // automatic modes: those react to every incoming content type.
    const m = unwrap(msg.message);
    const text = String(
      m.conversation || m.extendedTextMessage?.text ||
      m.imageMessage?.caption || m.videoMessage?.caption ||
      m.documentMessage?.caption || m.buttonsResponseMessage?.selectedDisplayText ||
      m.listResponseMessage?.title || m.templateButtonReplyMessage?.selectedDisplayText || ''
    ).trim();
    const keywords = Array.isArray(s.keywords) ? s.keywords : [];
    const keywordEnabled = s.srcEnabled !== false && !!text && keywords.some(k =>
      k && text.toLocaleLowerCase().includes(String(k).toLocaleLowerCase())
    );
    if (!modeEnabled && !keywordEnabled) return;

    const list = getStickers();
    if (!list.length) {
      s.noStickerPrompted = s.noStickerPrompted || {};
      if (!s.noStickerPrompted[chatJid]) {
        s.noStickerPrompted[chatJid] = true;
        write(FILE,s);
        await sock.sendMessage(jid, {
          text:'⚠️ No valid saved stickers available. Please reply to a sticker and use .SSR to save it first.'
        }, {quoted:msg}).catch(() => {});
      }
      return;
    }

    // .ASR is the single sticker quantity setting for every automatic
    // SRM mode: ALL, PRIVATE, GROUPS, selected GROUP and selected CHAT.
    const count = Math.max(1, Math.min(10, Number(s.perMessage) || 1));
    const parent = msg.key;
    if (!parent?.id) return;
    const selected = pickRandomStickers(list, count, chatJid, s);
    const sent = read(SENT);
    sent[jid] = sent[jid] || {};
    sent[jid][parent.id] = sent[jid][parent.id] || [];
    for (const entry of selected) {
      const key = await sendAnnotation(sock,jid,entry.buffer,parent,msg);
      sent[jid][parent.id].push(key);
    }
    write(FILE,s);
    write(SENT,sent);
  } catch(e) {
    console.error('[STICKER REACTION AUTO]',e?.stack || e?.message || e);
  }
}
module.exports={ensure,settings,saved,read,write,FILE,SAVED,SENT,quotedSticker,stickerBuffer,sendAnnotation,manual,allowedGlobal,resetAll,setMode,resolvePrivateChatJid,stickerOwnerKeys,savedStickerOwner,processIncoming,decodeSavedSticker,getStickers,pickRandomStickers};
