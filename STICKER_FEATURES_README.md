# Sticker feature integration

This project contains:
- `.sticker` / `.s` / `.stiker`: existing image/video sticker command.
- `.sa`: sound-sticker command and its helpers under `lib/stickeraudio/`.
- `.stickercircle` / `.scircle`: circular sticker command.

The circular sticker command uses the configured `APIKEY` and the `api-autoresbot` package.
The bot's existing command loader reads JavaScript files from `commands/`, so no main.js or
WhatsApp connection changes are needed for these commands to be discovered.

Install dependencies with `npm install` (or your host's normal build process).
FFmpeg must be available on the host for sound sticker media conversion.


### `.SRC` capacity
There is no hard-coded limit on keyword count or words per phrase. Commas delimit independent triggers; without commas, the full text is one phrase. Only platform message-size and available storage limits apply.
