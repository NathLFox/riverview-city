# Riverview City 1996 — desktop build

A Windows program made from the same files as the artifact. It runs offline: three.js and the fonts are kept in `vendor/`, and internet requests are refused, except to the join code service (and the direct connections between players it sets up) when you play together, and when a player says yes to sending in a lap time.

- `dist/Riverview City 1996.exe` — the single file to share or keep. Double-click to play (it unpacks itself each time, so the first few seconds are slower).
- `dist/win-unpacked/` — the same program as a folder; `Riverview City 1996.exe` inside starts faster.
- F11 toggles full screen.

## Playing together
Press Play together, then Host. Friends type your join code (anywhere) or your address (home network). Everyone needs the same build. The code service lives in `../joincodes` (a Cloudflare Worker): `npx wrangler deploy` there uploads it, `node test.mjs` checks it. Its address is `JOIN` in `main.js`.

## Lap times
Before each release: `npm run laps` here puts your own best laps into `dev/parts/laps.json`, which ships with the game. When a player beats the times that ship with the game, or sets one in a vehicle that has none, the game asks if they'd like to send theirs in. `node joincodes/laps.mjs` (from the folder above) lists what has come in, `add 1` puts number 1 into the game, `drop 1` throws it away. It needs the owner's key. `node joincodes/laps-test.mjs` tests the service locally.

## World edits
Saved to `%APPDATA%\Riverview City 1996\edits.json`. The first run starts from `seed-edits.json` (the artifact's edits as of 2026-12-21). Edits made here stay on this computer and don't go back to the artifact.

## Rebuilding after the game changes
From this folder: `npm run dist`. It copies the game files from the folder above (`build.mjs`), swaps the web links for the local copies, and makes both outputs in `dist/`.
`npm start` runs it without packaging. A self-test: set `RV_SELFTEST` to a path ending in `.json` and run the exe; it writes a report and a picture there, then quits.
