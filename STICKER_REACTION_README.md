# Sticker Reaction commands

All Sticker Reaction command handling is routed through `commands/react.js`. The command aliases are registered to that same module by `index.js`; there are no separate Sticker Reaction command files. Supporting persistence and sticker-media helpers remain in `lib/stickerReaction.js`.

## Commands
- `.react [1-15]` — existing manual sticker annotation command (preserved).
- `.SR` / `.SR 1-10` — manually attach saved sticker reactions only to the current message or replied message.
- `.SR Manual` — show manual usage.
- `.USR` — request deletion of bot sticker-reaction messages recorded for the replied message.
- `.SSR` — save a replied sticker for the current user's saved collection.
- `.LSR` — list the current user's saved stickers.
- `.RSR 1-10` / `.RSR All` — remove saved stickers from the current user's collection.
- `.SRM 1-10` — set the reaction count used when ALL mode is enabled.
- `.SRM ALL [ON/OFF]`, `.SRM PRIVATE [ON/OFF]`, `.SRM GROUPS [ON/OFF]` — toggle or explicitly set global scopes (Owner/Sudo).
- `.SRM GROUP [ON/OFF]` — toggle or explicitly set the current group (group admins or Owner/Sudo).
- `.SRM GROUP GROUP_ID [ON/OFF]` — toggle or explicitly set one selected group (Owner/Sudo). The `@g.us` suffix is optional.
- `.SRM CHAT PHONE [ON/OFF]` — toggle or explicitly set one selected private chat (Owner/Sudo). Enter the phone number with country code.
- `.SRM OFF` — disable all automatic Sticker Reaction scopes.
- `.ASR 1-10` — set the automatic reaction count for non-ALL scopes (Owner/Sudo).
- `.SRC word / phrase / emoji` — add global keyword trigger(s) (Owner/Sudo). Commas separate multiple keywords: `.SRC hi, hello, why` stores three independent keywords. Without commas, the full text is one phrase: `.SRC hi hello why` stores one phrase. This works together with selected group and private-chat targets; it is not a replacement for either target.
- `.SR SETTINGS` — display current settings.

## Access model
Global and selected-chat settings are Owner/Sudo controlled. A group admin may toggle the current group. Sticker saving and personal saved-sticker management are available to users.

## Automatic behavior
Incoming messages can be activated by either an enabled ALL/PRIVATE/GROUPS scope or a matching `.SRC` keyword. `.SRC` is independent of the broad PRIVATE and GROUPS switches: a matching keyword can trigger in a private chat or group even when those master switches are OFF. An explicit OFF for that exact group or private chat remains a hard block. Selected group IDs and selected private phone numbers remain independent allow-rules and can both be enabled at the same time. Private-chat matching normalizes device JIDs and resolves WhatsApp LID addresses to phone JIDs through Baileys `signalRepository.lidMapping.getPNForLID` when available. When keywords exist, messages must still contain at least one keyword for automatic reaction. Therefore `.SRM GROUP GROUP_ID ON`, `.SRM CHAT PHONE ON`, and `.SRC custom chat` work together without overwriting one another; `.SRC` can also trigger independently of the broad PRIVATE/GROUPS switches. Manual and automatic Sticker Reaction use saved stickers only. Bundled assets and random sticker selection are never used. If no sticker has been saved, the bot asks the user to save one with `.SSR` before reactions can run. The legacy emoji Auto React path remains separate.

## Notes
The bot must be connected and able to download the sticker being saved. Sticker reaction annotation depends on Baileys/WhatsApp support. `.USR` sends deletion requests for the bot annotation messages recorded by this feature; WhatsApp may not support removing every annotation in every client/version.

## v15 sticker-data validation fix
- `.SSR` now rejects media unless the downloaded bytes have a valid RIFF/WEBP container.
- Manual and automatic reaction paths decode and validate saved sticker data before sending.
- Invalid Base64 and non-WebP placeholder records are ignored, never sent.
- If no valid saved sticker remains, the bot sends a clear `.SSR` reminder; no bundled or random sticker fallback is used.
- The invalid `fake-webp` placeholder present in the supplied v14 saved-stickers file was removed. Save a real sticker again with `.SSR` before testing reactions.


## v17 SRC comma-separated keywords
- `.SRC hi, hello, why` adds three independent keyword triggers.
- `.SRC hi hello why` adds one phrase trigger containing all three words in that order.
- Leading/trailing spaces are trimmed; empty comma segments are ignored; duplicate keywords are not added (case-insensitive).


## v18 SRC keyword capacity clarification
- `.SRC` has no application-defined limit on the number of comma-separated keywords or the number of words in an individual phrase.
- A comma separates independent keyword/phrase entries. Without commas, all supplied text is stored as one complete phrase.
- The practical limits are the WhatsApp command/message size and available settings-file storage; there is no hard-coded keyword or word count in the command handler.
- Examples are illustrative only; users may supply any words, phrases, or text.
