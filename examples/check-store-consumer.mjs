import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {
  auditPublicBoundary, captureReleaseTrace, checkModule, consumerVerdict,
  replayStoreTrace, stageProfile, withScratch,
} from '@0no-co/react-tla';

const read = path => readFileSync(new URL(import.meta.resolve('@0no-co/react-tla/' + path)), 'utf8');
const source = read('tree/l0/external-store/StorePublication.tla');
const helpers = {
  'ExternalStoreContract.tla': read('contracts/external-store.tla'),
  'ExternalStoreEnvironment.tla': read('environments/external-store.tla'),
};
const config = read('tree/l0/external-store/StorePublication.cfg')
  .replace(/INVARIANTS .*/, 'INVARIANT PublishedProjection');

// @ref LLP 0444#b2
let version = 0;
const listeners = new Set();
const subscribe = listener => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const labels = ['server', 'client'];
const artifact = 'store-fixture-v1';
const capture = captureReleaseTrace({
  artifact,
  component(R) {
    const selected = labels[version];
    R.useSyncExternalStore(subscribe, () => 'v' + version);
    return selected;
  },
  steps({drain, input}) {
    drain();
    input('advance', () => {
      version++;
      for (const notify of listeners) notify();
    });
  },
});
// @ref LLP 0450#state-mapping-worksheet
// The observer never reads the component's label table or the current store.
const expected = new Map([['v0', 'server'], ['v1', 'client']]);
function project(token) {
  assert.ok(expected.has(token), 'Unmapped snapshot ' + token);
  return expected.get(token);
}
const drains = capture.rows.filter(row => row.kind === 'drained');
assert.deepEqual(drains.map(row => [row.snapshot, row.text]), [...expected]);
assert.equal(listeners.size, 0);
const reactTlaRevision = process.env.REACT_TLA_REVISION;
const replay = replayStoreTrace({...capture, project, reactTlaRevision});
assert.ok(replay.accepted && replay.rejectedTampered, replay.reason);
const stale = replayStoreTrace({...capture, project: () => 'server', reactTlaRevision});
assert.equal(stale.accepted, false);
assert.match(stale.reason, /StoreAgreement/);
withScratch('store-projection-', dir => {
  const run = (label, model, cfg = config) => {
    const home = join(dir, label);
    const file = stageProfile(home, 'StorePublication', model, cfg, helpers);
    assert.deepEqual(auditPublicBoundary([file]).requiredPremises, []);
    return {file, result: checkModule('StorePublication.tla', 'StorePublication.cfg', home)};
  };
  const pristine = run('control', source);
  const fault = run('stale', source.replace("Env!Publish(text')", 'Env!Publish(Project(sampled))'));
  const witness = run('witness', source.replace('====', 'NeverClient == text # "client"\n===='),
    config.replace('PublishedProjection', 'NeverClient'));
  const mapping = {model: 'StorePublication', observer: 'StoreReplay',
    property: 'StoreAgreement', artifact, inputs: ['advance']};
  const gradeWith = supplied => consumerVerdict({
    pristine: pristine.result, pristineConfig: config, modelFiles: [pristine.file],
    properties: [{name: 'PublishedProjection', statement: 'Each drained text matches its version.'}],
    faults: {PublishedProjection: fault.result}, witnesses: [{name: 'NeverClient', run: witness.result}],
    projection: 'drained', replay,
    replayMapping: {PublishedProjection: supplied},
  });
  const grade = gradeWith(mapping);
  const mislabeled = gradeWith({...mapping, inputs: ['skip']});
  assert.match(mislabeled.claim.correspondence.warnings.join(' '), /Unmatched replay.*input schedule/);
  assert(grade.pass, grade.expected);
  const warnings = grade.claim.reactTlaRevision === null
    ? ['Unmatched replay for PublishedProjection (revision)'] : [];
  assert.deepEqual(grade.claim.correspondence.warnings, warnings);
  assert.equal(grade.claim.evidence, 'model + real trace replay');
  assert.equal(grade.claim.traceOrigin, 'captured in this process');
  console.log(JSON.stringify({rows: capture.rows, claim: grade.claim}));
});
