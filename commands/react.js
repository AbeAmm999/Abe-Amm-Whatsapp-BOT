
// ============================================================
//  VANGUARD MD — commands/react.js
// ============================================================

const fs = require('fs')
const path = require('path')
const pino = require('pino')
const { generateWAMessage } = require('@whiskeysockets/baileys')

// Helper: sends the sticker with the messageAssociation payload so WhatsApp
// treats it as a reaction rather than a normal chat message.
async function sendStickerAnnotation(sock, jid, stickerBuffer, parentKey) {
  if (!stickerBuffer?.length || stickerBuffer.length < 50) throw new Error("Invalid sticker buffer")
  if (!parentKey?.id) throw new Error("Missing parent message key")

  const fullMsg = await generateWAMessage(
    jid,
    { sticker: stickerBuffer },
    {
      logger: pino({ level: "silent" }),
      upload: sock.waUploadToServer,
      getMessage: async () => undefined
    }
  )

  fullMsg.message.messageContextInfo = fullMsg.message.messageContextInfo || {}
  fullMsg.message.messageContextInfo.messageAssociation = {
    associationType: 11, // STICKER_ANNOTATION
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

module.exports = async (ctx) => {
  const { sock, msg, jid, args, quoted, reply, react } = ctx

  // 1. Resolve the target message to react to
  let targetKey = msg.key
  
  // If the user replied to a message, react to that message instead
  if (quoted && quoted.stanzaId) {
    targetKey = {
      remoteJid: jid,
      fromMe: false, 
      id: quoted.stanzaId,
      participant: quoted.sender
    }
    
    // Check if the quoted message was actually sent by the bot itself
    const botId = sock.user?.id?.split(':')[0].split('@')[0]
    const senderNum = quoted.sender?.split('@')[0].split(':')[0]
    if (botId && senderNum && botId === senderNum) {
        targetKey.fromMe = true
    }
  }

  // 2. Parse the amount argument (defaults to 1)
  let count = parseInt(args[0], 10)
  if (isNaN(count) || count < 1) count = 1
  if (count > 15) count = 15 // Safety cap to avoid spamming

  // 3. Read the sticker directory
  const stickerDir = path.join(__dirname, '..', 'assets', 'stickers')
  let stickerFiles = []
  
  try {
    if (fs.existsSync(stickerDir)) {
      stickerFiles = fs.readdirSync(stickerDir).filter(f => f.endsWith('.webp'))
    }
  } catch (e) {
    console.error("[React Command] Directory read error:", e)
  }

  if (stickerFiles.length === 0) {
    return reply("❌ No `.webp` stickers found in `assets/stickers`.")
  }

  // 4. Send the sticker reactions
  try {
    await react("⏳")

    for (let i = 0; i < count; i++) {
      // Pick a random sticker
      const randomFile = stickerFiles[Math.floor(Math.random() * stickerFiles.length)]
      const filePath = path.join(stickerDir, randomFile)
      const buffer = fs.readFileSync(filePath)

      await sendStickerAnnotation(sock, jid, buffer, targetKey)

      // Small delay between stickers if count > 1
      if (i < count - 1) {
        await new Promise(r => setTimeout(r, 400))
      }
    }

    await react("✅")
  } catch (e) {
    console.error("[React Command]", e)
    await react("❌")
    reply(`❌ Failed to send sticker reaction: ${e.message}`)
  }
}

