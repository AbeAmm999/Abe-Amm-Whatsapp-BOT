# ᝰ𝓐𝓫𝓮 𝓐𝓶𝓶⟿ WHATSAPP BOT

![ABE AMM WhatsApp Bot](assets/abe-amm-github-banner.png)

A WhatsApp multi-device bot project based on the supplied VANGUARD MD source archive.

## Project package

The project source is maintained in this repository. Keep runtime credentials and generated user data outside GitHub.

## Environment configuration

This public repository contains only `.env.example`, a template with empty values. It does not contain the private `.env` file.

For a local copy:

1. Copy `.env.example` to `.env` in the project root, beside `package.json`.
2. Set `PHONE_NUMBER` if pairing by phone number, or set `SESSION_ID` if using a session ID.
3. Keep `.env` private. Never commit or share it.
4. Install dependencies with `npm install` and start with `npm start`.

The application loads `.env` with `dotenv` at startup. The pairing code reads `PHONE_NUMBER` (or `PHONE`) and `SESSION_ID`; `PAIR_NUMBER` and `FORCE_PAIRING` are not runtime variables in the current source.

## Repository layout and security

- Keep source code, command modules, helper functions, static assets, and required documentation in GitHub.
- Keep `.env`, WhatsApp session folders, authentication credentials, local databases, logs, temporary files, and generated Sticker Reaction data out of this public repository.
- `config.json` and `defaults.js` remain in the repository because the bot uses them as configuration defaults. Personal owner phone/JID values are intentionally blank in the public defaults; the active WhatsApp session supplies its owner identity at runtime.
- `.gitignore` excludes local secrets and generated runtime data while leaving the static `data/` directory available for required project files.

If a credential or session secret was previously committed, deleting it from the latest version does not erase it from Git history. Rotate exposed credentials and invalidate any exposed WhatsApp session.

## Credits

This is a customized project package. Preserve upstream licenses and attribution notices included in the source.
