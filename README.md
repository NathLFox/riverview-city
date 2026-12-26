# Riverview City 1996

A 3D city you can walk, drive, fight and explore, alone or with friends.

**Latest: [v0.1.5.7](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.5.7).** Every car and van has a new look, and you can focus on any vehicle to walk round it and see its name, top speed and acceleration. [v0.1.5](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.5) lets you restart a lap from the grid at any time. [v0.1.3](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.3) added the lap time board, fast travel that brings your vehicle, and options. The last big one was [v0.1.0, The Racing Update](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.0).

![Five sports cars lined up past the start line](docs/racing-update/sports-cars.jpg)

| Folder | What's in it |
|---|---|
| `city.js`, `index.html`, `editor.js`, `map.js`, `graph.js` | The game. `city.js` and `index.html` are generated, so don't edit them by hand |
| `dev/parts/` | The source the game is built from |
| `dev/` | Tests (`node dev/shootrv.mjs <name>`) |
| `desktop/` | The Windows app. See its own README |
| `joincodes/` | The small Cloudflare service behind join codes, and the lap times players choose to send in |

## Building
```
node dev/parts/p36.mjs          # builds city.js and index.html
cd desktop && npm install && npm run dist   # makes the .exe in desktop/dist
```
The finished game is under **Releases**.
