# HoYoPass Celestial

Community fork of [HoYoPass](https://chromewebstore.google.com/) by **zyanpoyo** (MIT), a Chromium extension that runs daily check-ins and redeems codes for Genshin Impact, Honkai: Star Rail, Zenless Zone Zero, Petit Planet and Arknights: Endfield. The original extension was removed from the Chrome Web Store; this fork keeps it alive.

## Changes from upstream 1.3.8

- Telemetry (Google Analytics) permanently disabled.
- Web Store review prompt removed.
- Store `key`/`update_url` removed so it loads as an independent unpacked extension.
- **Petit Planet**: HoYoLAB daily check-in (`act_id e202611201450041`, `x-rpc-signgame: hyg`).
- **Arknights: Endfield**: SKPORT daily check-in using your Gryphline web login (OAuth grant → cred → signed attendance).
- **Petit Planet codes**: redeemed automatically through the official web redemption API (`sg-public-api.hoyoverse.com/common/apicdkey/api/webExchangeCdkey`, `game_biz=hyg_global`, same as planet.hoyoverse.com/redeem); the code list comes from Pocket Tactics.
- **Endfield codes** (in-game only): there is no web redemption, so the extension polls a public code list every 15 minutes, notifies you about new codes, and shows them in the popup — click a code to copy it and mark it as used.
- Login errors retry hourly instead of every 24 h; catch-up also runs on every background wake.
- Reloads itself once if the browser keeps an outdated background worker after an update.

## Install

1. Download or clone this repo.
2. Open `chrome://extensions`, enable **Developer mode**.
3. **Load unpacked** and select the repo folder.

## Sources

- Petit Planet check-in values: [torikushiii/hoyolab-auto](https://github.com/torikushiii/hoyolab-auto).
- SKPORT flow: [vermilion10/akef-checkin](https://github.com/vermilion10/akef-checkin), [torikushiii/endfield-auto](https://github.com/torikushiii/endfield-auto).
- Code lists: [Pocket Tactics](https://www.pockettactics.com/) (parsed from the public page).

## License

MIT. Original copyright (c) 2026 zyanpoyo is kept in `LICENSE` and `NOTICE`. Unofficial fan tool, not affiliated with HoYoverse / COGNOSPHERE or Hypergryph / Gryphline.
