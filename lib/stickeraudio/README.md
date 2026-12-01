# VANGUARD MD — Sound Sticker

The `.sa` command is loaded automatically from `commands/sa.js` by the existing command loader.

## Usage

- Reply to an image or sticker with `.sa <text>` to create speech and attach it to the sticker.
- Send an image with caption `.sa <text>`.
- Reply to a video with `.sa` to use the video's audio.
- Reply to a visual message with `.sa`, then reply to an audio message with `.sa` (or the reverse) to combine them. The saved selection expires after one minute.
- Use `.sa cancel` to clear a saved selection.

Audio is converted to mono OGG/Opus and trimmed to a maximum of 60 seconds. Image-based stickers are converted to animated WebP so they can carry sound-sticker audio.

The implementation uses the existing `@whiskeysockets/baileys` alias (`@itsliaaa/baileys`) media uploader and raw-message relay APIs. Actual sound playback depends on WhatsApp client support for sound stickers and cannot be guaranteed by a static code test.


Sound Sticker output is compressed before sending. Video and image-based sticker WebP output targets 450 KB; sending is stopped with a clear error if the final sticker exceeds 500 KB.


Video sticker conversion starts at 15 FPS for up to 60 seconds. It reduces quality and resolution before lowering frame rate, then progressively lowers FPS only when required to fit the size budget. Frame rate is reduced only as a last resort, down to 1 FPS only for oversized clips.
