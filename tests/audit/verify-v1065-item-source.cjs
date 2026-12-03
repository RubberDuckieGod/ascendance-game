'use strict';
// Source comparison only. Never writes the active audit reference or evidence.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'audit/workbook-v10.65-item-source-delta.json'), 'utf8'));
const bytes = fs.readFileSync(path.join(root, manifest.baseline.reference));
const blob = crypto.createHash('sha1').update(Buffer.from('blob ' + bytes.length + '\0')).update(bytes).digest('hex');
assert.equal(blob, manifest.baseline.blob, 'legacy reference changed: recompare against the supplied workbook');
const old = JSON.parse(bytes);
const norm = v => String(v ?? '').normalize('NFC').replace(/\r\n?/g, '\n').trim();
function verify(source, delta) {
  assert.deepEqual(source.userOverrides, delta.retainedUserOverrides, 'user overrides must remain explicit');
  const names = ['Hero Deck Cards', 'Equipment', 'Loot Deck'];
  assert.deepEqual(Object.keys(delta.expected), names);
  assert.deepEqual(Object.keys(delta.columns), names);
  const sheets = Object.fromEntries(names.map(name => [name, structuredClone(source.sheets[name])]));
  const touched = new Set(), fields = new Set();
  for (const change of delta.changes) {
    const row = sheets.Equipment.find(r => r['Card ID'] === change.id);
    assert.ok(row, 'unknown Equipment ID');
    assert.ok(['Ability 1', 'Ability 2', 'Design Notes'].includes(change.field), 'unexpected changed field');
    const key = change.id + ':' + change.field;
    assert.ok(!fields.has(key), 'duplicate change');
    fields.add(key);
    assert.deepEqual(row[change.field], change.before, 'stale old text for ' + key);
    assert.notEqual(change.before, change.after, 'no-op delta');
    row[change.field] = change.after;
    touched.add(change.id);
  }
  assert.deepEqual([...touched].sort(), ['EQ002','EQ040','EQ043','EQ044','EQ068','EQ071']);
  const counts = {'Hero Deck Cards':323, Equipment:144, 'Loot Deck':190};
  for (const name of names) {
    const rows = sheets[name];
    assert.equal(rows.length, counts[name]);
    assert.equal(rows.length, delta.expected[name].count);
    const ids = rows.map(r => r['Card ID']);
    assert.equal(new Set(ids).size, ids.length, 'duplicate item ID');
    assert.deepEqual(Object.keys(rows[0]), delta.columns[name], 'unexpected columns');
    for (const row of rows) assert.deepEqual(Object.keys(row), delta.columns[name], 'unexpected row schema');
    rows.sort((a,b) => norm(a['Card ID']) < norm(b['Card ID']) ? -1 : norm(a['Card ID']) > norm(b['Card ID']) ? 1 : 0);
    const projection = rows.map(row => delta.columns[name].map(field => norm(row[field])));
    const sha = crypto.createHash('sha256').update(JSON.stringify(projection), 'utf8').digest('hex');
    assert.equal(sha, delta.expected[name].sha256, name + ' differs from independently extracted workbook projection');
  }
  return sheets;
}
verify(old, manifest);
for (const mutate of [
  d => { d.changes.pop(); },
  d => { d.changes[0].before = 'stale'; },
  d => { d.changes[0].after = 'incorrect'; },
  d => { d.changes.push(d.changes[0]); },
  d => { d.retainedUserOverrides.Bleeding = 'silently replaced'; }
]) {
  const invalid = structuredClone(manifest);
  mutate(invalid);
  assert.throws(() => verify(old, invalid));
}
console.log('Source-only comparison: 657 normalized item rows; six changed Equipment IDs; five rejection checks passed. No gameplay effect certified.');
