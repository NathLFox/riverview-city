import fs from 'node:fs'; export default async ({ ev }) => console.log('world', JSON.stringify(await ev(fs.readFileSync('desktop/nettest/worldid.js', 'utf8').replace(/^\/\/.*\n/, ''))));
