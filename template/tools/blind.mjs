// Prepares a blind review: copies record images under neutral names, so that a second reader
// sees neither the file name, nor the transcription, nor the conclusions of the first one.
// Usage: node tools/blind.mjs S1 S2 ...   (or a number: that many records, picked at random)
// Prints the list to give to the reviewer. The key (which image is which source) stays outside the folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.GENEALOGY_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'donnees.js'), 'utf8'), context);
const readable = context.window.FAMILY.sources.filter((s) => s.kind === 'record' && /\.(jpe?g|png)$/i.test(s.file || ''));

const args = process.argv.slice(2);
if (!args.length) throw new Error('Usage: node tools/blind.mjs <source ids> | <number>');
const picked = /^\d+$/.test(args[0])
  ? readable.map((s) => [Math.random(), s]).sort((a, b) => a[0] - b[0]).slice(0, Number(args[0])).map((x) => x[1])
  : args.map((id) => readable.find((s) => s.id === id) || (() => { throw new Error(`${id}: no image`); })());

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'relecture-'));
const folder = path.join(work, 'images');
fs.mkdirSync(folder);
const key = {};
picked.forEach((s, i) => {
  const code = `A${String(i + 1).padStart(2, '0')}`;
  // File names read "date type - persons - place": keep the type, the year and the place only.
  const parts = path.parse(s.file).name.split(' - ');
  const [, year, type] = parts[0].match(/^(\d{4})\S*\s+(.*)$/) || [, '?', parts[0]];
  fs.copyFileSync(path.join(ROOT, s.file), path.join(folder, code + path.extname(s.file).toLowerCase()));
  key[code] = s.id;
  console.log(`${code} : ${type}, ${year}, ${parts.length > 2 ? parts.at(-1) : 'lieu non précisé'}`);
});
fs.writeFileSync(path.join(work, 'key.json'), JSON.stringify(key, null, 2));
console.log(`\nImages : ${folder}\nKey (not for the reviewer) : ${path.join(work, 'key.json')}`);
