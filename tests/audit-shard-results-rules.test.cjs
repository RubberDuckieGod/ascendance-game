'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { verifyArtifacts, verifyReports } = require('./audit/verify-sharded-results.cjs');

function browserCase(id, file, title = 'same title', statuses = []) {
 const results = statuses.map((status, retry) => ({ status, retry, errors: [] }));
 return {
  id, file, title, line: 12, column: 1,
  tests: [{ expectedStatus: 'passed', status: results.length ? 'expected' : 'skipped', results }],
 };
}

function report(specs, stats = {}) {
 return {
  suites: [{ suites: [{ specs }] }], errors: [],
  stats: { expected: specs.length, skipped: 0, unexpected: 0, flaky: 0, ...stats },
 };
}

test('sharded audit accepts reordered unique passing IDs even when two files have the same title', () => {
 const expected = report([browserCase('aa', 'one.spec.cjs'), browserCase('bb', 'two.spec.cjs')], { expected: 0, skipped: 2 });
 const merged = report([browserCase('bb', 'two.spec.cjs', 'same title', ['passed']), browserCase('aa', 'one.spec.cjs', 'same title', ['passed'])]);
 assert.deepEqual(verifyReports(expected, merged), { count: 2, problems: [] });
 merged.stats.unexpected = 1;
 assert.match(verifyReports(expected, merged).problems.join('\n'), /Merged browser totals/);
});

test('sharded audit rejects missing, duplicate, salted, and replaced browser case identities', () => {
 const expected = report([browserCase('aa', 'one.spec.cjs'), browserCase('bb', 'two.spec.cjs')]);
 const present = browserCase('aa', 'different.spec.cjs', 'same title', ['passed']);
 const merged = report([present, structuredClone(present), browserCase('aa1', 'one.spec.cjs', 'same title', ['passed'])]);
 const errors = verifyReports(expected, merged).problems.join('\n');
 assert.match(errors, /Duplicate case IDs.*different\.spec\.cjs/);
 assert.match(errors, /Missing browser cases.*two\.spec\.cjs/);
 assert.match(errors, /Unexpected browser cases.*one\.spec\.cjs/);
 assert.match(errors, /Different case location or title.*one\.spec\.cjs.*different\.spec\.cjs/);
});

test('sharded audit rejects incomplete runs, expected failures, and flaky retries even when IDs and totals match', () => {
 const names = ['failed', 'skipped', 'flaky', 'unstarted'];
 const expected = report(names.map(name => browserCase(name, `${name}.spec.cjs`, name)));
 const failed = browserCase('failed', 'failed.spec.cjs', 'failed', ['failed']);
 failed.tests[0].expectedStatus = 'failed';
 const skipped = browserCase('skipped', 'skipped.spec.cjs', 'skipped', ['skipped']);
 const flaky = browserCase('flaky', 'flaky.spec.cjs', 'flaky', ['failed', 'passed']);
 const unstarted = browserCase('unstarted', 'unstarted.spec.cjs', 'unstarted');
 const merged = report([failed, skipped, flaky, unstarted]);
 merged.errors.push({ message: 'Early stop' });
 const errors = verifyReports(expected, merged).problems.join('\n');
 assert.match(errors, /without one normal passing attempt \(4\)/);
 assert.match(errors, /failed, passed/);
 assert.match(errors, /no attempts/);
 assert.match(errors, /Early stop/);
 assert.doesNotMatch(errors, /Missing browser cases|Unexpected browser cases|Different case location|Merged browser totals/);
});

test('sharded audit requires every exact artifact directory, source marker and nonempty report', t => {
 const dir = fs.mkdtempSync(path.join(tmpdir(), 'audit-shard-validation-'));
 t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
 const source = 'a'.repeat(40);
 const shard = number => path.join(dir, `mechanics-browser-${number}`);
 for (const number of [1, 2]) {
  fs.mkdirSync(shard(number));
  fs.writeFileSync(path.join(shard(number), 'source.txt'), `${source}\n`);
  fs.writeFileSync(path.join(shard(number), 'report.zip'), 'report');
 }
 assert.deepEqual(verifyArtifacts(dir, source, 2), []);

 fs.renameSync(shard(2), shard(3));
 fs.writeFileSync(path.join(shard(1), 'source.txt'), 'b'.repeat(40));
 fs.writeFileSync(path.join(shard(1), 'report.zip'), '');
 const errors = verifyArtifacts(dir, source, 2).join('\n');
 assert.match(errors, /mechanics-browser-1 checkout SHA differs/);
 assert.match(errors, /mechanics-browser-1 must contain one nonempty report\.zip/);
 assert.match(errors, /Missing shard directory: mechanics-browser-2/);
 assert.match(errors, /Unexpected shard artifacts.*mechanics-browser-3/);
});
