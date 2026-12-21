// @ref LLP 0010#b5
// Replay the differing inputs independently of the scheduled generator.
// Neither the observations nor their causal controls are gate exceptions.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { withScratch } from '../../../kit/host-replay.mjs';
import { positionsFor, stepsFor, wordKey } from '../../../kit/replay/explore.mjs';
import { run } from '../../../kit/replay/run.mjs';

function readCases(final) {
  const path = final ? 'queue-five-final.tsv' : 'queue-five-publications.tsv';
  return readFileSync('conformance/' + path, 'utf8').trimEnd().split('\n').slice(1).flatMap(line => {
    const [shape, control, word, main, release, positions] = [...(final ? ['final', 'queue'] : []), ...line.split('\t')];
    const sequence = word.split('/');
    const valid = [...positionsFor(sequence)].map(input => input.position);
    return positions.split(',').map(Number).map(position => {
      assert(valid.includes(position));
      return { sequence, position, shape, control, main: JSON.parse(main), release: JSON.parse(release) };
    });
  });
}

const inputs = [...readCases(false), ...readCases(true)];
assert.equal(inputs.length, 15304);
assert.equal(new Set(inputs.map(wordKey)).size, inputs.length);

async function compare(variant, retain, clear) {
  for (let i = 0; i < inputs.length; i += 1536) {
    const batch = inputs.slice(i, i + 1536);
    const cases = batch.map(({sequence, position}) => ({position, steps: stepsFor(sequence)}));
    const { trace } = await run({ ...variant, cases, timeout: 120_000 });
    const histories = [];
    for (const event of trace) {
      if (event.event === 'host:queue-case') histories.push([]);
      if (event.event === 'host:queue-publication') histories.at(-1).push(event.value);
    }
    assert.equal(histories.length, batch.length);
    for (const [j, row] of batch.entries()) {
      const changed = row.control === 'queue' ? retain : clear;
      assert.deepEqual(histories[j], changed ? row.release : row.main, wordKey(row));
    }
  }
  console.log('PASS', variant.source, variant.mode, variant.hostMode, { retain, clear }, inputs.length);
}

for (const source of ['main', 'release']) {
  for (const mode of ['production', 'development']) {
    for (const hostMode of ['mutation', 'persistence']) {
      await compare({ source, mode, hostMode }, source === 'release', source === 'release');
    }
  }
}

await withScratch('queue-differences-', async dir => {
  const original = readFileSync('.react/source/build/node_modules/react-reconciler/cjs/react-reconciler.production.js', 'utf8');
  const mutatedBundle = join(dir, 'reconciler.js');
  for (const retain of [false, true]) for (const clear of [false, true]) {
    let code = original;
    for (const [apply, pattern, replacement] of [
      [retain, /current\.baseQueue = null/g, 'void 0'],
      [clear, /if \(!didSkipUpdateOrChangeState\) \{\s+workInProgress = current.lanes;[\s\S]*?~JSCompiler_inline_result\);\s+\}/g, 'current.lanes &= ~lanes;'],
    ]) {
      assert.equal(code.match(pattern)?.length, 1);
      if (apply) code = code.replace(pattern, replacement);
    }
    writeFileSync(mutatedBundle, code);
    await compare({ source: 'main', mode: 'production', hostMode: 'mutation', mutatedBundle }, retain, clear);
  }
});
