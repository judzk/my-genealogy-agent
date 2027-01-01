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

test('ancestors above a hypothetical filiation are marked as uncertain', (t) => {
  const { root, run, edit } = project(t);
  const result = edit(`const add = (sosa, given, sex) => addPerson({ sosa: [sosa], surname: 'FICTIF', given, sex, nameSources: ['S1'] });
    const link = (id) => ({ id, level: 'proven', sources: ['S1'] });
    P('I2').father = link(add(4, 'Zéphyr', 'M'));
    const father = add(6, 'Yves', 'M');
    P('I3').father = link(father);
    P(father).father = link(add(12, 'Xavier', 'M'));`);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(run('data.mjs', 'docs').status, 0);
  const text = fs.readFileSync(path.join(root, 'docs', 'ancetres.md'), 'utf8');
  const row = (name) => text.split('\n').find((line) => line.startsWith('|') && line.includes(name));
  for (const name of ['Yves', 'Xavier']) assert.match(row(name), /lignée incertaine depuis 3(?!\d)/);
  // The hypothetical link itself and the other branch are not marked.
  for (const name of ['Anne', 'Zéphyr', 'Paul']) assert.doesNotMatch(row(name), /lignée incertaine/);
  assert.match(text, /\(2 lignes\)/);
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

test('a burial is used when there is no death date', (t) => {
  const { edit } = project(t);
  const result = edit("event('I1', { type: 'burial', date: '1840', sources: ['S1'] });");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /mort avant sa naissance/);
});

test('a marriage missing on one side is a warning', (t) => {
  const { run, edit } = project(t);
  assert.doesNotMatch(run('data.mjs', 'check').stdout, /réciproque/);
  const result = edit("P('I3').events = [];");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /I2 MODÈLE Paul, Mariage ~1848 : pas de mariage réciproque chez I3/);
});

test('an undated marriage missing on one side is a warning too', (t) => {
  const { edit } = project(t);
  const result = edit("P('I3').events = []; delete P('I2').events[0].date;");
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /I2 MODÈLE Paul, Mariage sans date : pas de mariage réciproque chez I3/);
});

test('a birth and a baptism a few days apart may be the same person', (t) => {
  for (const [date, expected] of [['1850-03-13', true], ['1850-03-20', true], ['1850-03-01', false], ['1850-12-20', false]]) {
    const { edit } = project(t);
    const result = edit(`const id = addPerson({ surname: 'MODÈLE', given: 'Jean', sex: 'M', nameSources: ['S1'] });
      event(id, { type: 'baptism', date: '${date}', sources: ['S1'] });`);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(/doublon possible/.test(result.stdout), expected, date);
  }
});

test('the baptism delay applies whichever person comes first', (t) => {
  const { edit } = project(t);
  const result = edit(`P('I1').events[0].type = 'baptism';
    const id = addPerson({ surname: 'MODÈLE', given: 'Jean', sex: 'M', nameSources: ['S1'] });
    event(id, { type: 'birth', date: '1850-03-02', sources: ['S1'] });`);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /doublon possible/);
});

test('a possible duplicate is a warning, a namesake born later is not', (t) => {
  const { edit } = project(t);
  const add = (date) => edit(`const id = addPerson({ surname: 'Modele', given: 'Jean', sex: 'M', nameSources: ['S1'] });
    event(id, { type: 'baptism', date: '${date}', sources: ['S1'] });`);
  assert.doesNotMatch(add('1853-05-02').stdout, /doublon/);
  assert.match(add('~1851').stdout, /I1 et I5 Modele Jean : même nom et naissance compatible/);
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
