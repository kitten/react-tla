import assert from 'node:assert/strict';
import {join} from 'node:path';
import {packages, profile, tool} from '../compiler-lint/tool.mjs';

const {observe, render, finish} = profile('l3/compiler-snap/CompilerSnap');
const previous = process.cwd();
process.chdir(join(packages, 'babel-plugin-react-compiler'));
const worker = await tool('snap', 'src/runner-worker.ts');
const input = 'export default function App({x}) { return <span>{x}</span>; }';
async function run(name, text, snapshot = null) {
  const fixture = {input: text, fixturePath: name, inputPath: name + '.jsx',
    snapshot, snapshotPath: name + '.expect.md'};
  const error = console.error;
  try {
    return await worker.transformFixture(fixture, 1, false, false);
  } finally {
    console.error = error;
  }
}
const {report} = await tool('snap', 'src/reporter.ts');
function compare(result) {
  const log = console.log;
  const lines = [];
  try {
    console.log = line => lines.push(line);
    const pass = report(new Map([[result.outputPath, result]]));
    assert.equal(lines.at(-1), pass ? '1 Tests, 1 Passed, 0 Failed' : '1 Tests, 0 Passed, 1 Failed');
    return pass;
  } finally {
    console.log = log;
  }
}
const first = await run('sample', input);
assert.equal(first.unexpectedError, null);
const output = first.actual.split('## Code')[1].split('```javascript')[1].split('```')[0];
assert.match(output, /react\/compiler-runtime/);
const html = render(output, {x: 7});
assert.equal(html, render(input, {x: 7}));
const matching = await run('sample', input, first.actual);
const changed = await run('sample', input, first.actual.replace('span', 'strong'));
observe('snapshot', {html, missing: compare(first), equal: compare(matching), changed: compare(changed)},
  {changed: true});
const wrong = await run('error.sample', input, first.actual);
const stale = await run('sample', null, first.actual);
const failed = await run('error.parse', 'function Break(');
assert.match(wrong.unexpectedError, /Expected an error/);
assert.equal(stale.actual, null);
assert.match(failed.actual, /## Error/);
observe('controls', {wrong: compare(wrong), stale: compare(stale),
  expected: compare(await run('error.parse', 'function Break(', failed.actual))}, {wrong: true});
process.chdir(previous);
finish();
