// @ref LLP 0010#b5
// Replay the differing inputs independently of the scheduled generator.
// Neither the observations nor their causal controls are gate exceptions.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { withScratch } from '../../../kit/host-replay.mjs';
import { positionsFor, sequences, stepsFor, wordKey } from '../../../kit/replay/explore.mjs';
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

// The original R-407 search batched whole words. Its 6,144-position
// groups cannot be reconstructed by concatenating today's replay shards.
function verifySamples() {
  const historical = new Set();
  const unseen = [];
  let occupied = 0, group = 0, positions = 0;
  for (const sequence of sequences(5)) {
    const size = [...positionsFor(sequence)].length;
    if (occupied + size > 6144) {
      group++;
      occupied = 0;
    }
    occupied += size;
    if (sequence.length < 5) continue;
    if (group < 466 && group !== 459 && group !== 464) {
      historical.add(sequence.join('/'));
      positions += size;
    } else unseen.push(sequence);
  }
  assert.deepEqual([historical.size, positions, unseen.length], [255013, 2372983, 504362]);
  const expected = new Map(inputs.map(row => [wordKey(row), row]));
  const partial = inputs.filter(row => historical.has(row.sequence.join('/')));
  assert.equal(partial.length, 2647);
  const original = new Set();
  for (const line of readFileSync('conformance/queue-five.tsv', 'utf8').trimEnd().split('\n').slice(1)) {
    const [shape, control, word, main, release, positions] = line.split('\t');
    assert(historical.has(word));
    for (const position of positions.split(',').map(Number)) {
      const key = wordKey({ sequence: word.split('/'), position });
      assert(!original.has(key));
      original.add(key);
      const row = expected.get(key);
      if (shape === 'same') {
        assert(!row && main === release && control === 'limit');
      } else {
        assert.deepEqual([row.shape, row.control, row.main, row.release], [shape, control, JSON.parse(main), JSON.parse(release)]);
      }
    }
  }
  assert.equal(original.size, 3247);
  assert(partial.every(row => original.has(wordKey(row))));

  let counter = 0;
  const counts = {};
  for (let drawn = 0; drawn < 3000;) {
    const n = createHash('sha256').update('R-407/885690ff/' + counter++).digest().readUInt32BE();
    if (n >= 2 ** 32 - (2 ** 32 % unseen.length)) continue;
    const index = n % unseen.length;
    const sequence = unseen[index];
    unseen[index] = unseen.at(-1);
    unseen.pop();
    drawn++;
    for (const input of positionsFor(sequence)) {
      const shape = expected.get(wordKey(input))?.shape ?? 'same';
      counts[shape] = (counts[shape] ?? 0) + 1;
      if (shape === 'final') assert.equal(wordKey(input), '9:urgent-adjust/deferred-identity/adjust/yield/deferred-identity');
    }
  }
  assert.deepEqual(counts, { same: 27956, trailing: 45, midcopy: 9, final: 1 });
}

verifySamples();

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
