// Runs the template tools on the fictional family, in a temporary folder: node --test tests/tools.test.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const template = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'template');

function project(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'genealogy-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const data = path.join(root, 'donnees.js');
  fs.copyFileSync(path.join(template, 'donnees.exemple.js'), data);
  const run = (tool, ...args) => spawnSync(process.execPath, [path.join(template, 'tools', tool), ...args], {
    encoding: 'utf8', env: { ...process.env, GENEALOGY_ROOT: root, TMPDIR: root, TEMP: root, TMP: root },
  });
  const edit = (body) => {
    const file = path.join(root, 'edit.mjs');
    fs.writeFileSync(file, `export default ({ F, P, S, addPerson, event }) => { ${body} };\n`);
    return run('apply.mjs', file);
  };
  return { root, data, run, edit };
}

test('the fictional family is valid and its documents are generated', (t) => {
  const { root, run } = project(t);
  assert.equal(run('data.mjs', 'check').status, 0);
  assert.equal(run('data.mjs', 'docs').status, 0);
  assert.match(fs.readFileSync(path.join(root, 'docs', 'ancetres.md'), 'utf8'), /MODÈLE/);
  assert.match(run('data.mjs', 'registers', 'fictif').stdout, /1 registre/);
});

test('a valid edit is saved after a backup', (t) => {
  const { root, data, edit } = project(t);
  const result = edit("event('I1', { type: 'occupation', text: 'Horloger.', level: 'testimony', sources: ['S2'] });");
  assert.equal(result.status, 0, result.stderr);
  assert.match(fs.readFileSync(data, 'utf8'), /Horloger/);
  assert.equal(fs.readdirSync(path.join(root, 'sauvegardes')).length, 1);
});

test('a proven claim without a record is refused and the data restored', (t) => {
  const { data, edit } = project(t);
  const before = fs.readFileSync(data, 'utf8');
  const result = edit("event('I1', { type: 'occupation', text: 'Horloger.', sources: ['S2'] });");
  assert.equal(result.status, 1);
  assert.match(result.stderr, /sans acte/);
  assert.equal(fs.readFileSync(data, 'utf8'), before);
});

test('an implausible date is a warning, not an error', (t) => {
  const { edit } = project(t);
  const result = edit("event('I1', { type: 'death', date: '1840', sources: ['S1'] });");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /mort avant sa naissance/);
});

test('the blind review list hides names', (t) => {
  const { root, run, edit } = project(t);
  const file = 'Sources/1850-03-12 Acte de naissance - MODÈLE Jean - Villefictive.jpg';
  fs.mkdirSync(path.join(root, 'Sources'));
  fs.writeFileSync(path.join(root, file), 'not a real image');
  assert.equal(edit(`S('S1').file = ${JSON.stringify(file)};`).status, 0);
  const result = run('blind.mjs', 'S1');
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /A01 : Acte de naissance, 1850, Villefictive/);
  assert.doesNotMatch(result.stdout, /MODÈLE/);
});
