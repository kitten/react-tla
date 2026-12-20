// @ref LLP 0450#compare-a-rewrite
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {parseModule} from 'tla-ts';
import {
  auditPublicBoundary, captureReleaseTrace, checkModule, modelVerdict, moduleIndex,
  moduleLibraries, mutantVerdict, stageProfile, stateCounts, tlaTraceValue, tree, withScratch,
} from '@0no-co/react-tla';

// Each driver gets its own root. Keep the raw publications even for a drain-only comparison.
function observe(coalesce) {
  let submit;
  const inputs = [], bodies = [];
  const {rows, reactVersion} = captureReleaseTrace({
    mode: 'production',
    component(React) {
      const [value, send] = React.useReducer((n, delta) => n + delta, 0);
      submit = send;
      bodies.push(value);
      return String(value);
    },
    steps(steps) {
      steps.drain();
      steps.input('two edits', () => {
        for (const delta of [1, 1]) {
          inputs.push(delta);
          steps.dispatch('sync', () => submit(delta));
          if (!coalesce) steps.flush();
        }
      });
    },
  });
  return {reactVersion, inputs, bodies, rows};
}

function project(trace, kind) {
  assert.deepEqual(trace.inputs, [1, 1]);
  assert.equal(trace.reactVersion, '19.3.1');
  assert.equal(trace.rows.at(-1)?.kind, 'drained');
  const frames = trace.rows.filter(row => row.kind === 'frame').map(row => row.text);
  assert.deepEqual(frames, trace.bodies.map(String));
  const values = trace.rows.filter(row => row.kind === kind).map(row => row.text);
  assert.ok(values.length >= 2 && values.every(x => /^(0|1|2)$/.test(x)));
  return values.map(Number);
}

function model(expected, actual) {
  return String.raw`---- MODULE Rewrite ----
EXTENDS Naturals, Sequences
VARIABLE cursor
Identity(x) == x
Add(x,y) == x+y
Hook == INSTANCE UseReducerContract WITH Initialize <- Identity, Reduce <- Add
Reference == ${tlaTraceValue(expected)}
Observed == ${tlaTraceValue(actual)}
Init == cursor = 1
Next == cursor < Len(Observed) /\ cursor' = cursor+1
Spec == Init /\ [][Next]_cursor /\ WF_cursor(Next)
Agreement ==
  /\ Hook!Mount(0,FALSE,<<>>,Observed[1])
  /\ cursor <= Len(Reference) /\ Observed[cursor] = Reference[cursor]
  /\ cursor = Len(Observed) => cursor = Len(Reference)
Finished == <>(cursor = Len(Observed))
====`;
}
const index = moduleIndex(tree);
const config = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Agreement\nPROPERTY Finished\n';

withScratch('compare-rewrite-', dir => {
  function run(name, source) {
    parseModule(source);
    const home = join(dir, name);
    const file = stageProfile(home, 'Rewrite', source, config);
    const libraries = moduleLibraries(tree, index, file);
    assert.deepEqual(auditPublicBoundary([file]).requiredPremises, []);
    const result = checkModule('Rewrite.tla', 'Rewrite.cfg', home, 1, libraries);
    return result;
  }
  function pass(result, length) {
    assert.ok(modelVerdict(result).pass, result.output);
    assert.equal(stateCounts(result.output).distinct, length);
  }
  const expected = {frame: [0, 1, 2], drained: [0, 2]};
  const reference = observe(false);
  for (const [kind, values] of Object.entries(expected)) {
    pass(run('reference-' + kind, model(values, project(reference, kind))), values.length);
  }
  const matching = observe(false), merged = observe(true);
  const outcomes = {};
  for (const kind of Object.keys(expected)) {
    const target = project(reference, kind);
    pass(run('matching-' + kind, model(target, project(matching, kind))), target.length);
    const result = run('merged-' + kind, model(target, project(merged, kind)));
    if (kind === 'frame') assert.ok(mutantVerdict(result, 'Agreement', 'INVARIANT').pass, result.output);
    else pass(result, target.length);
    outcomes[kind] = modelVerdict(result).pass ? 'pass' : 'Agreement violated';
  }

  const valid = model(expected.frame, expected.frame);
  assert.throws(() => run('syntax', valid.replace('cursor = 1', 'cursor = )')), /Unexpected/);
  assert.throws(() => run('missing', valid.replace('UseReducerContract', 'MissingContract')), /unresolved/);
  const semantic = run('semantic', valid.replace('cursor = 1', 'cursor = UndefinedValue'));
  assert.match(semantic.output, /UndefinedValue/);
  assert.equal(mutantVerdict(semantic, 'Agreement', 'INVARIANT').pass, false);
  assert.throws(() => project({...matching, inputs: []}, 'frame'));
  const unfair = run('unfair', valid.replace(' /\\ WF_cursor(Next)', ''));
  assert.ok(mutantVerdict(unfair, 'Finished', 'PROPERTY').pass, unfair.output);
  console.log(JSON.stringify({reference, matching, merged, outcomes}));
});
