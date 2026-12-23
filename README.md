# Riverview City 1996

A 3D city you can walk, drive, fight and explore, alone or with friends.

**Latest: [v1.5.0, The Racing Update](https://github.com/NathLFox/riverview-city/releases/tag/v1.5.0).** Time trials at Mitchell Park Raceway, a second Formula 1 car and 13 new vehicle models.

![Five sports cars lined up past the start line](docs/racing-update/sports-cars.jpg)

| Folder | What's in it |
|---|---|
| `city.js`, `index.html`, `editor.js`, `map.js`, `graph.js` | The game. `city.js` and `index.html` are generated, so don't edit them by hand |
| `dev/parts/` | The source the game is built from |
| `dev/` | Tests (`node dev/shootrv.mjs <name>`) |
| `desktop/` | The Windows app. See its own README |
| `joincodes/` | The small Cloudflare service behind join codes |

## Building
```
node dev/parts/p36.mjs          # builds city.js and index.html
cd desktop && npm install && npm run dist   # makes the .exe in desktop/dist
```
The finished game is under **Releases**.
