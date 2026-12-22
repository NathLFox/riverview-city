import fs from 'node:fs'; const F = 'C:/Users/NathL/riverview-city/city.js'; let s = fs.readFileSync('city-before-lurch.js', 'utf8');
const r = (a, b) => { if (s.split(a).length !== 2) throw Error(a); s = s.replace(a, () => b); };
// the street along its north side runs at an angle, so the market sits a little further south and is a little shallower
r("let [x, z] = MARKET; claim(x, z, 92, 66, 0); for (const s of [-1, 1]) { B(x + s * 26, z, 34, 62, 13, 1, '#a4543c'); gable(x + s * 26, 13, z, PI / 2, 63, 7, 35, '#5a4a46', '#a4543c'); } B(x, z - 4, 18, 50, 11, 0, '#5f6e7c'); gable(x, 11, z - 4, PI / 2, 50, 6, 18.4, '#9fc0cc', '#a4543c');",
  "let [x, z] = MARKET; claim(x, z + 5, 92, 56, 0); for (const s of [-1, 1]) { B(x + s * 26, z + 5, 34, 52, 13, 1, '#a4543c'); gable(x + s * 26, 13, z + 5, PI / 2, 53, 7, 35, '#5a4a46', '#a4543c'); } B(x, z + 2, 18, 44, 11, 0, '#5f6e7c'); gable(x, 11, z + 2, PI / 2, 44, 6, 18.4, '#9fc0cc', '#a4543c');");
r("for (const s of [-1, 1]) shopSigns(x + s * 26, z, 0, 32, 62);", "for (const s of [-1, 1]) shopSigns(x + s * 26, z + 5, 0, 32, 52);");
fs.writeFileSync(F, s);
