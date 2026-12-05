# VANGUARD MD — Sound Sticker

The `.sa` command is loaded automatically from `commands/sa.js` by the existing command loader.

## Usage

- Reply to an image or sticker with `.sa <text>` to create speech and attach it to the sticker.
- Send an image with caption `.sa <text>`.
- Reply to a video with `.sa` to use the video's audio.
- Reply to a visual message with `.sa`, then reply to an audio message with `.sa` (or the reverse) to combine them. The saved selection expires after one minute.
- Use `.sa cancel` to clear a saved selection.

Text-to-speech automatically selects Malay for text containing common Malay words; otherwise it uses English. Audio is converted to OGG/Opus at 48 kHz and 64 kbps, preserving the source's mono/stereo channel layout, with a 20 ms Opus frame duration, and trimmed to a maximum of 60 seconds. Video stickers are trimmed to the encoded audio duration so the visual and sound tracks stay aligned. Image-based stickers use a short, continuously looping WebP animation while the attached audio plays.

The implementation uses the existing `@whiskeysockets/baileys` alias (`@itsliaaa/baileys`) media uploader and raw-message relay APIs. Actual sound playback depends on WhatsApp client support for sound stickers and cannot be guaranteed by a static code test.


Sound Sticker output is compressed before sending. Video and image-based sticker WebP output targets 450 KB; sending is stopped with a clear error if the final sticker exceeds 500 KB.


Video sticker conversion starts at 15 FPS and reduces quality and resolution before lowering frame rate when required to fit the size budget. The conversion duration follows the actual encoded audio duration, rather than independently running for 60 seconds.
