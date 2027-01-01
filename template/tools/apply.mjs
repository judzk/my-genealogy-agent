// Applies an edit script to donnees.js: backup, load, edit, save, check. Restores the file when the check fails.
// Usage: node tools/apply.mjs <edit.mjs>
// The edit file exports default ({ F, P, S, addPerson, event }) => { ... }
//   P(id) / S(id)      existing person / source, throws when missing
//   addPerson({...})   fills the defaults, returns the new id (next free I number)
//   event(id, {...})   adds an event, level "proven" by default
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = process.env.GENEALOGY_ROOT || path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const MARKER = 'window.FAMILY = ';
const file = path.join(ROOT, 'donnees.js');
const run = (command) => execFileSync(process.execPath, [path.join(path.dirname(fileURLToPath(import.meta.url)), 'data.mjs'), command], { encoding: 'utf8' }).trim();

if (!process.argv[2]) throw new Error('Missing edit file');
const edit = (await import(pathToFileURL(path.resolve(process.argv[2])))).default;
console.log(run('backup'));

const raw = fs.readFileSync(file, 'utf8');
const at = raw.indexOf(MARKER) + MARKER.length;
const F = JSON.parse(raw.slice(at).trim().replace(/;$/, ''));
const find = (list, id) => {
  const item = list.find((x) => x.id === id);
  if (!item) throw new Error(`Unknown id ${id}`);
  return item;
};
const P = (id) => find(F.persons, id);
const S = (id) => find(F.sources, id);
const addPerson = (person) => {
  const id = `I${Math.max(0, ...F.persons.map((p) => Number(p.id.slice(1)))) + 1}`;
  F.persons.push({
    id, sosa: [], living: false, variants: [], nameLevel: 'proven', nameSources: [], events: [], notes: '', ...person,
  });
  return id;
};
const event = (id, data) => P(id).events.push({ level: 'proven', ...data });

await edit({ F, P, S, addPerson, event });
F.updated = new Date().toISOString().slice(0, 10);
fs.writeFileSync(file, `${raw.slice(0, at)}${JSON.stringify(F, null, 2)};\n`);
try {
  console.log(run('check'));
} catch (error) {
  fs.writeFileSync(file, raw);
  console.error(`${error.stderr || error.message}\nEdit cancelled: donnees.js restored.`);
  process.exit(1);
}
