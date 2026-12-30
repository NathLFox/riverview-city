# Riverview City 1996

Two 3D cities you can walk, drive, fight and explore, alone or with friends.

**Latest: [v0.1.7, The Fairfax Update](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.7).** A whole second city, six and a half times the size of Riverview, plus police, chases, cover, a pistol and your own character. Before that, [v0.1.6, The Riverview Calling Update](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.6) rebuilt more than 3,700 buildings and put an A road through the middle of the city, [v0.1.5.7](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.5.7) gave every car and van a new look, [v0.1.3](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.3) added the lap time board and fast travel that brings your vehicle, and [v0.1.0, The Racing Update](https://github.com/NathLFox/riverview-city/releases/tag/v0.1.0) opened the raceway for time trials.

![Fairfax from above, with the river and the glass towers](docs/fairfax/fairfax.jpg)

| Folder | What's in it |
|---|---|
| `city.js`, `index.html`, `editor.js`, `map.js`, `graph.js`, `town.js` | The game. `city.js` and `index.html` are generated, so don't edit them by hand. `town.js` is Fairfax, made by `dev/town/plan.mjs` |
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
