'use strict';

const fs = require('node:fs');
const path = require('node:path');

function summarize(problems, description, rows) {
 if (!rows.length) return;
 const sample = rows.slice(0, 8).join('; ');
 problems.push(`${description} (${rows.length}): ${sample}${rows.length > 8 ? '; …' : ''}`);
}

function collectCases(report, label, problems) {
 const cases = new Map();
 const duplicates = [];
 const invalid = [];

 function visit(suite) {
  for (const spec of suite.specs ?? []) {
   const { id, file, line, column, title, tests } = spec;
   const name = `${file}:${line}:${column} › ${title}`;
   if (typeof id !== 'string' || !id || typeof file !== 'string' || !file || typeof title !== 'string' || !title ||
       !Number.isSafeInteger(line) || !Number.isSafeInteger(column) || !Array.isArray(tests) || tests.length !== 1) {
    invalid.push(name);
    continue;
   }
   if (cases.has(id)) duplicates.push(`${name} [${id}]`);
   else cases.set(id, { name, test: tests[0] });
  }
  for (const child of suite.suites ?? []) visit(child);
 }

 if (!Array.isArray(report?.suites)) problems.push(`${label} has no Playwright suites array.`);
 else visit(report);
 summarize(problems, `Invalid case entries in ${label}`, invalid);
 summarize(problems, `Duplicate case IDs in ${label}`, duplicates);
 if (!Array.isArray(report?.errors)) problems.push(`${label} has no Playwright errors array.`);
 else summarize(problems, `Playwright errors in ${label}`, report.errors.map(error => error?.message ?? String(error)));
 return cases;
}

function verifyReports(expectedReport, mergedReport) {
 const problems = [];
 const expected = collectCases(expectedReport, 'the test list', problems);
 const merged = collectCases(mergedReport, 'the merged report', problems);
 if (!expected.size) problems.push('The Playwright test list is empty.');

 const missing = [];
 const unexpected = [];
 const changed = [];
 const unsuccessful = [];
 for (const [id, expectedCase] of expected) {
  const actual = merged.get(id);
  if (!actual) missing.push(expectedCase.name);
  else if (actual.name !== expectedCase.name) changed.push(`${expectedCase.name} → ${actual.name}`);
 }
 for (const [id, { name, test }] of merged) {
  if (!expected.has(id)) unexpected.push(name);
  const attempts = Array.isArray(test?.results) ? test.results : [];
  const [first] = attempts;
  if (test?.expectedStatus !== 'passed' || test.status !== 'expected' || attempts.length !== 1 ||
      first?.status !== 'passed' || first.retry !== 0 || first.error || first.errors?.length) {
   const states = attempts.map(attempt => attempt?.status ?? 'missing status').join(', ') || 'no attempts';
   unsuccessful.push(`${name} (${test?.status ?? 'unknown'}, expected ${test?.expectedStatus ?? 'unknown'}, ${states})`);
  }
 }
 summarize(problems, 'Missing browser cases', missing);
 summarize(problems, 'Unexpected browser cases', unexpected);
 summarize(problems, 'Different case location or title for the same ID', changed);
 summarize(problems, 'Browser cases without one normal passing attempt', unsuccessful);

 const stats = mergedReport?.stats;
 if (stats?.expected !== expected.size || stats?.unexpected !== 0 || stats?.skipped !== 0 || stats?.flaky !== 0) {
  problems.push(`Merged browser totals must contain ${expected.size} expected passes and zero unexpected, skipped or flaky cases. Received ${JSON.stringify(stats ?? null)}.`);
 }
 return { count: expected.size, problems };
}

function verifyArtifacts(directory, source, count) {
 const problems = [];
 const entries = new Map(fs.readdirSync(directory, { withFileTypes: true }).map(entry => [entry.name, entry]));
 for (let number = 1; number <= count; number++) {
  const name = `mechanics-browser-${number}`;
  const entry = entries.get(name);
  entries.delete(name);
  if (!entry?.isDirectory()) {
   problems.push(`Missing shard directory: ${name}.`);
   continue;
  }

  const shard = path.join(directory, name);
  const files = fs.readdirSync(shard, { withFileTypes: true });
  if (!files.some(file => file.name === 'source.txt' && file.isFile())) problems.push(`${name} is missing its source.txt checkout marker.`);
  else if (fs.readFileSync(path.join(shard, 'source.txt'), 'utf8').trim() !== source) problems.push(`${name} checkout SHA differs from ${source}.`);

  const reports = files.filter(file => file.name.endsWith('.zip'));
  if (reports.length !== 1 || reports[0].name !== 'report.zip' || !reports[0].isFile() ||
      fs.statSync(path.join(shard, 'report.zip')).size === 0) {
   problems.push(`${name} must contain one nonempty report.zip.`);
  }
 }
 summarize(problems, 'Unexpected shard artifacts', [...entries.keys()].sort());
 return problems;
}

function main([expectedPath, mergedPath, shardDir, source, shardCount, ...extra]) {
 const count = Number(shardCount);
 if (!expectedPath || !mergedPath || !shardDir || !/^[0-9a-f]{40}$/.test(source ?? '') ||
     !Number.isSafeInteger(count) || count < 1 || extra.length) {
  throw Error('Usage: node tests/audit/verify-sharded-results.cjs EXPECTED_JSON MERGED_JSON SHARD_DIRECTORY GIT_SHA SHARD_COUNT');
 }
 const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
 const verified = verifyReports(read(expectedPath), read(mergedPath));
 const problems = [...verifyArtifacts(shardDir, source, count), ...verified.problems];
 if (problems.length) throw Error(problems.join('\n'));
 console.log(`Verified ${count} browser shards and ${verified.count} passing cases for ${source}.`);
}

if (require.main === module) {
 try {
  main(process.argv.slice(2));
 } catch (error) {
  console.error(`Shard verification failed:\n${error.message}`);
  process.exitCode = 1;
 }
}

module.exports = { verifyArtifacts, verifyReports };
