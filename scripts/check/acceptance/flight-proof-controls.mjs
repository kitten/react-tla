import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

// LLP 0176, Verification and completion. Use the theorem span in the edited source.
export function proofControls(sources, modules) {
  const registry = JSON.parse(readFileSync(new URL('../../data/flight-proof-controls.json', import.meta.url)));
  assert.equal(createHash('sha256').update(JSON.stringify(registry)).digest('hex'),
    'd0fdd5a9e5cb2f03f9d43f37a65e6dffc884a3d8f25fe4cfafda6a602a05d961',
    'Review changed Flight proof controls and dependency lists against the archived registrations');
  assert.deepEqual(Object.keys(registry).sort(), modules.map(name => name + '.tla').sort());
  const originals = new Map(sources);
  const controls = [];
  for (const [file, {dependencies, edits}] of Object.entries(registry)) {
    assert(edits.length, file);
    const inputs = [file, ...dependencies].map(path => {
      assert(originals.has(path), path);
      return [path, originals.get(path)];
    });
    for (const {name, theorem, file: target, find, replace} of edits) {
      const staged = new Map(inputs);
      assert(find && find !== replace && staged.has(target), name);
      const source = staged.get(target);
      assert.equal(source.split(find).length, 2, name);
      staged.set(target, source.replace(find, () => replace));
      const lines = staged.get(file).split('\n');
      const headers = lines.flatMap((line, index) => {
        const hit = /^(?:THEOREM|LEMMA|PROPOSITION|COROLLARY)\s+(\w+)\s*==/.exec(line);
        return hit ? [{name: hit[1], line: index + 1}] : [];
      });
      const index = headers.findIndex(header => header.name === theorem);
      assert(index >= 0, name);
      const start = headers[index].line;
      const end = (headers[index + 1]?.line ?? lines.length + 1) - 1;
      controls.push({name, file, theorem, staged, start, end});
    }
  }
  assert.equal(controls.length, 199);
  assert.equal(new Set(controls.map(edit => edit.name)).size, controls.length);
  return controls;
}

export function failedTarget(error, {file, start, end}) {
  if (error.code !== 10 || error.signal) return false;
  const final = /File "\.\/(\w+\.tla)", line (\d+), [^\n]*:\n\[ERROR\]: Could not prove or check:/g;
  return [...error.stderr.matchAll(final)].some(([, module, line]) =>
    module === file && Number(line) >= start && Number(line) <= end);
}
