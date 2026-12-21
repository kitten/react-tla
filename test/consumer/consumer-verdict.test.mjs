import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { checkModule } from '../../src/checker/checker.mjs';
import { consumerVerdict, mutantVerdict, stageProfile } from '../../src/checker/check-report.mjs';
import { readConfig } from '../../src/checker/specs.mjs';
import { reactTlaRevision, withScratch } from '../../kit/host-replay.mjs';
import { auditPublicBoundary } from '../../src/contracts/public-contracts.mjs';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

function makePristine(distinct, { generated = distinct * 2, left = 0, extra = '' } = {}) {
  return {
    status: 0,
    output: [
      'Model checking completed. No error has been found.',
      `${generated} states generated, ${distinct} distinct states found, ${left} states left on queue.`,
      extra,
      'Finished in 00s',
    ].filter(Boolean).join('\n'),
  };
}

function makeViolation(property, {
  kind = 'Invariant',
  status = kind === 'Invariant' ? 12 : 13,
  states = 2,
  stutter = false,
  extraError = '',
} = {}) {
  if (states === 1 && kind === 'Invariant' && !stutter) {
    return {
      status,
      output: [
        'Error: Invariant ' + property + ' is violated by the initial state:',
        'x = 0',
        extraError,
        'Finished in 00s',
      ].filter(Boolean).join('\n'),
    };
  }
  const verb = kind === 'Temporal property' ? 'was' : 'is';
  const banner = kind === 'Temporal property'
    ? 'Error: The following behavior constitutes a counter-example:'
    : 'Error: The behavior up to this point is:';
  const trace = [];
  for (let i = 1; i <= states; i += 1) {
    trace.push(`State ${i}: ${i === 1 ? '<Initial predicate>' : '<Next>'}\nx = ${i - 1}`);
  }
  if (stutter) trace.push(`State ${states + 1}: Stuttering`);
  return {
    status,
    output: [
      `Error: ${kind} ${property} ${verb} violated.`,
      banner,
      ...trace,
      extraError,
      `${states + 1} states generated, ${states} distinct states found, 0 states left on queue.`,
      'Finished in 00s',
    ].filter(Boolean).join('\n'),
  };
}

const catalogue = JSON.parse(readFileSync(join(repoRoot, 'public/contract-catalogue.json'), 'utf8'));
const exclusions = name => catalogue.contracts.find(entry => entry.module === name).nonGuarantees;
const revision = reactTlaRevision();
const modelCaveats = ['model only', 'single profile'];
if (revision === null) modelCaveats.push('react-tla revision unknown');
const unauditedClaim = {
  reactPin: catalogue.reactPin,
  reactTlaRevision: revision,
  statements: {},
  nonGuarantees: {},
  premises: [],
  notices: [],
  projection: 'not stated',
  evidence: 'model only',
  traceOrigin: 'none',
  profiles: 1,
  caveats: ['boundary not audited', ...modelCaveats],
};

// Synthetic checker output has no corresponding model files.
const gradeSynthetic = options => consumerVerdict({ ...options, skipBoundaryAudit: true });

describe('consumerVerdict', () => {
  test('requires model files or an explicit boolean skip, never both', () => {
    const base = {
      pristine: makePristine(3), properties: ['Safe'],
      faults: [makeViolation('Safe')], witnesses: [makeViolation('Witness')],
    };
    for (const options of [base, { ...base, skipBoundaryAudit: false }]) {
      expect(consumerVerdict(options)).toMatchObject({
        pass: false, verdict: 'failed', reasons: [expect.stringMatching(/modelFiles.*skipBoundaryAudit: true/)],
      });
    }
    expect(consumerVerdict(Object.assign(Object.create({ skipBoundaryAudit: true }), base)).pass).toBe(false);
    const skipped = consumerVerdict({ ...base, skipBoundaryAudit: true });
    expect(skipped.pass).toBe(true);
    expect(skipped.claim.caveats).toContain('boundary not audited');
    const modelFiles = [join(repoRoot, 'tree/l0/suspense/SuspenseEnvironmentCheck.tla')];
    expect(consumerVerdict({ ...base, modelFiles, skipBoundaryAudit: false }).pass).toBe(true);
    expect(consumerVerdict({ ...base, modelFiles, skipBoundaryAudit: true })).toMatchObject({
      pass: false, reasons: [expect.stringMatching(/skipBoundaryAudit.*modelFiles/)],
    });
    for (const skipBoundaryAudit of [undefined, null, 0, 'true']) {
      expect(consumerVerdict({ ...base, modelFiles, skipBoundaryAudit })).toMatchObject({
        pass: false, reasons: ['skipBoundaryAudit must be a boolean'],
      });
    }
  });

  test('passes with "checked at bounds" when pristine, property faults and multi-state witnesses all hold', () => {
    const result = gradeSynthetic({
      pristine: makePristine(5),
      properties: ['SafeRead', { name: 'EventuallyDone', section: 'PROPERTY' }],
      faults: [
        makeViolation('SafeRead', { kind: 'Invariant', states: 1 }),
        makeViolation('EventuallyDone', { kind: 'Temporal property', states: 2, stutter: true }),
      ],
      witnesses: [
        makeViolation('ReachedGoal', { kind: 'Invariant', states: 3 }),
        { name: 'ReachedOther', run: makeViolation('ReachedOther', { kind: 'Invariant', states: 2 }) },
      ],
      minStates: 5,
    });
    expect(result).toEqual({
      pass: true,
      verdict: 'checked at bounds',
      states: { generated: 10, distinct: 5 },
      minStates: 5,
      properties: [
        { name: 'SafeRead', kind: 'Invariant', status: 12, states: 1 },
        { name: 'EventuallyDone', kind: 'Temporal property', status: 13, states: 2 },
      ],
      witnesses: [
        { property: 'ReachedGoal', status: 12, states: 3 },
        { property: 'ReachedOther', status: 12, states: 2 },
      ],
      reasons: [],
      claim: {
        ...unauditedClaim,
        verdict: 'checked at bounds',
        kind: 'safety + progress',
        states: { generated: 10, distinct: 5 },
      },
    });

    const mapped = gradeSynthetic({
      pristine: makePristine(3),
      properties: ['SafeRead'],
      faults: { SafeRead: makeViolation('SafeRead', { states: 2 }) },
      witnesses: [makeViolation('Witness', { states: 2 })],
    });
    expect(mapped.pass).toBe(true);
    expect(mapped.verdict).toBe('checked at bounds');
    expect(mapped.claim).toEqual({
      ...unauditedClaim,
      verdict: 'checked at bounds',
      kind: 'safety',
      states: { generated: 6, distinct: 3 },
    });
  });

  test('counts profiles and fails a bad alternate by index, including missing configured properties', () => {
    const base = {
      pristine: makePristine(3),
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness')],
    };
    const single = gradeSynthetic(base);
    expect(single.pass).toBe(true);
    expect(single.claim.profiles).toBe(1);
    expect(single.claim.caveats).toContain('single profile');

    const clean = { ...makePristine(4), config: readConfig('INVARIANT Safe') };
    const pair = gradeSynthetic({ ...base, alternates: [clean] });
    expect(pair.pass).toBe(true);
    expect(pair.claim.profiles).toBe(2);
    expect(pair.claim.caveats).not.toContain('single profile');
    for (const run of [makeViolation('Safe'), makePristine(4, { left: 1 }), null,
      { ...clean, config: 'INVARIANT Other' }, { ...clean, config: 'PROPERTY Safe' }]) {
      const failed = gradeSynthetic({ ...base, alternates: [clean, run] });
      expect(failed.verdict).toBe('failed');
      expect(failed.expected).toContain('alternates[1]');
    }
    expect(gradeSynthetic({ ...base, alternates: clean }).pass).toBe(false);
  });

  test('reports model-only evidence and rejects malformed replays and unsupported projections', () => {
    const base = {
      pristine: makePristine(3),
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness')],
    };
    const model = gradeSynthetic(base);
    expect(model.claim.evidence).toBe('model only');
    expect(model.claim.caveats).toContain('model only');
    for (const replay of [null, true, {}, { accepted: true }, { accepted: 'true' }]) {
      const failed = gradeSynthetic({ ...base, replay });
      expect(failed.verdict).toBe('failed');
      expect(failed.expected).toContain('replay');
      expect(failed.claim.evidence).toBe('model only');
    }
    expect(gradeSynthetic({ ...base, projection: 'all' }).pass).toBe(false);
    expect(gradeSynthetic({ ...base, declaredPremises: { drainedProjectionOnly: true } }).pass).toBe(false);
  });

  test('checks replay versions, final state counts and the tampered-word run', () => {
    const version = JSON.parse(readFileSync(join(repoRoot, 'harness/package.json'), 'utf8')).peerDependencies.react;
    const grade = replay => gradeSynthetic({
      pristine: makePristine(5),
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness')],
      replay,
    });
    const run = makePristine(3, { generated: 4 });
    const metadata = {
      accepted: true, rows: 2, lastKind: 'drained', drainedCount: 1,
      reactVersion: version, expectedReactVersion: version, reactTlaRevision: 'a'.repeat(40),
      states: { generated: 4, distinct: 3 },
    };
    const acceptance = makeViolation('LibraryReplayPending', {states: 3});
    acceptance.output = acceptance.output.replaceAll('x = ', 'cursor = ');
    const library = { ...metadata, ...run, acceptance };
    const word = {
      ...metadata, cursor: 'x', cursorStart: 0, verdict: { pass: true,
        properties: [{ name: 'Ready', kind: 'Invariant', status: 12, states: 2 }],
        witnesses: [{ property: 'NeverAccepted', status: 12, states: 3 }],
      }, versionMatch: true, loadedReactVersion: version,
      rejectedTampered: true, runs: { pristine: run, rejected: makePristine(2),
        accepted: makeViolation('NeverAccepted', {states: 3}), faults: [makeViolation('Ready')] },
    };
    const wrongVersion = { reactVersion: '0.0.0', expectedReactVersion: '0.0.0' };
    const wrongStates = { generated: 9, distinct: 8 };
    const reject = replay => {
      expect(grade(replay)).toMatchObject({
        pass: false, reasons: [expect.stringContaining('replay')], claim: { evidence: 'model only' },
      });
    };
    const qualified = {
      ...word,
      verdict: {...word.verdict, properties: [{...word.verdict.properties[0], name: 'Panel!Store!Ready'}]},
      runs: {...word.runs, faults: [makeViolation('Panel!Store!Ready')]},
    };
    expect(grade(qualified).pass).toBe(true);
    reject({...qualified, runs: word.runs});
    reject({...library, acceptance: undefined});
    reject({...library, acceptance: {...acceptance, output: acceptance.output.replace('cursor = 2', 'cursor = 1')}});
    reject({...word, verdict: {...word.verdict, properties: [...word.verdict.properties, ...word.verdict.properties]}});
    reject({...word, verdict: {...word.verdict, witnesses: [...word.verdict.witnesses, ...word.verdict.witnesses]}});
    reject({...word, runs: {...word.runs, faults: Object.create({Ready: makeViolation('Ready')})}});
    reject({...word, runs: {...word.runs, faults: [...word.runs.faults, makePristine(2)]}});
    reject({...word, runs: {...word.runs, faults: {Ready: makeViolation('Ready'), Extra: makePristine(2)}}});
    reject({...word, cursor: 'absent'});
    reject({...word, cursorStart: 1});
    for (const change of ['x = 1', 'x = 3', 'x = 0', 'other = 2']) {
      const accepted = {...word.runs.accepted, output: word.runs.accepted.output.replace('x = 2', change)};
      reject({...word, runs: {...word.runs, accepted}});
    }
    reject({ ...library, ...wrongVersion, states: wrongStates });
    reject({ ...library, ...wrongVersion });
    reject({ ...library, reactVersion: '0.0.0' });
    reject({ ...library, expectedReactVersion: '0.0.0' });
    for (const replay of [library, word]) {
      const handmade = grade({ ...replay, traceOrigin: 'captured in this process' });
      expect(handmade).toMatchObject({
        pass: true, claim: { evidence: 'model + real trace replay', traceOrigin: 'supplied by caller' },
      });
      expect(handmade.claim.caveats).toContain('trace origin not verified');
      reject({ ...replay, states: { generated: 9, distinct: 3 } });
      reject({ ...replay, states: { generated: 4, distinct: 8 } });
    }
    const earlier = '9 states generated, 8 distinct states found, 0 states left on queue.\n';
    reject({ ...library, states: wrongStates, output: earlier + run.output });
    for (const controls of [
      {accepted: undefined}, {accepted: makeViolation('NeverAccepted')},
      {accepted: makeViolation('Wrong', {states: 3})},
      {faults: []}, {faults: undefined}, {faults: {Ready: makeViolation('Other')}},
    ]) reject({...word, runs: {...word.runs, ...controls}});
    for (const rejected of [
      undefined, makeViolation('NeverAccepted'), makePristine(2, { left: 1 }),
      makePristine(2, { extra: ' Error: stray' }), { ...run, signal: 'SIGTERM' },
      { ...run, error: new Error('spawn failed') }, { ...run, output: run.output.split('Finished')[0] },
      { ...run, output: run.output.replace('queue.', 'queue. extra') },
    ]) {
      reject({ ...word, runs: { ...word.runs, rejected } });
    }
  });

  test('enforces pristine completion, at least two distinct states and the caller minimum', () => {
    const base = {
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness', { states: 2 })],
    };

    const oneState = gradeSynthetic({ ...base, pristine: makePristine(1), minStates: 1 });
    expect(oneState.pass).toBe(false);
    expect(oneState.verdict).toBe('failed');
    expect(oneState.expected).toContain('need at least 2');

    const belowCallerMin = gradeSynthetic({ ...base, pristine: makePristine(4), minStates: 5 });
    expect(belowCallerMin.pass).toBe(false);
    expect(belowCallerMin.expected).toContain('need at least 5');

    for (const badMin of [0, -2, 1.5, Number.NaN, '2']) {
      expect(gradeSynthetic({ ...base, pristine: makePristine(4), minStates: badMin }).pass).toBe(false);
    }

    for (const badPristine of [
      { ...makePristine(4), status: 12 },
      { ...makePristine(4), error: new Error('spawn ENOENT') },
      { ...makePristine(4), signal: 'SIGTERM' },
      makePristine(4, { left: 1 }),
      makePristine(4, { extra: 'Error: stray' }),
      { status: 0, output: 'Model checking completed. No error has been found.' },
    ]) {
      const verdict = gradeSynthetic({ ...base, pristine: badPristine });
      expect(verdict.pass).toBe(false);
      expect(verdict.verdict).toBe('failed');
    }
  });

  test('requires every named property to be violated by a valid fault run', () => {
    const pristine = makePristine(4);
    const witnesses = [makeViolation('Witness', { states: 2 })];

    expect(gradeSynthetic({ pristine, properties: [], faults: [], witnesses }).pass).toBe(false);
    expect(gradeSynthetic({ pristine, properties: ['Safe', 'Safe'], faults: [makeViolation('Safe')], witnesses }).pass).toBe(false);
    expect(gradeSynthetic({ pristine, properties: ['Bad Name'], faults: [], witnesses }).pass).toBe(false);

    const missingSecond = gradeSynthetic({
      pristine,
      properties: ['Safe', 'Fresh'],
      faults: [makeViolation('Safe')],
      witnesses,
    });
    expect(missingSecond.pass).toBe(false);
    expect(missingSecond.expected).toContain('Fresh');

    const wrongSection = gradeSynthetic({
      pristine,
      properties: [{ name: 'Safe', section: 'PROPERTY' }],
      faults: [makeViolation('Safe', { kind: 'Invariant' })],
      witnesses,
    });
    expect(wrongSection.pass).toBe(false);

    for (const badFault of [
      makePristine(4),
      makeViolation('Other'),
      makeViolation('Safe', { status: 151 }),
      makeViolation('Safe', { status: 13 }),
      makeViolation('Safe', { extraError: 'Error: Invariant Extra is violated.' }),
      { status: 12, output: 'Error: Invariant Safe is violated.\nError: The behavior up to this point is:\nFinished in 00s' },
    ]) {
      expect(gradeSynthetic({ pristine, properties: ['Safe'], faults: [badFault], witnesses }).pass).toBe(false);
      expect(gradeSynthetic({ pristine, properties: ['Safe'], faults: { Safe: badFault }, witnesses }).pass).toBe(false);
    }
  });

  test('requires every witness run to exit 12 with a trace longer than one state', () => {
    const base = {
      pristine: makePristine(4),
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
    };

    const oneStateWitness = gradeSynthetic({
      ...base,
      witnesses: [makeViolation('Witness', { states: 1 })],
    });
    expect(oneStateWitness.pass).toBe(false);
    expect(oneStateWitness.expected).toContain('more than 1');

    const stutterOnlyWitness = gradeSynthetic({
      ...base,
      witnesses: [makeViolation('Witness', { states: 1, stutter: true })],
    });
    expect(stutterOnlyWitness.pass).toBe(false);

    const nonContiguousWitness = {
      status: 12,
      output: [
        'Error: Invariant Witness is violated.',
        'Error: The behavior up to this point is:',
        'State 2: <Next>',
        'x = 1',
        'State 3: <Next>',
        'x = 2',
        '3 states generated, 2 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(gradeSynthetic({ ...base, witnesses: [nonContiguousWitness] }).pass).toBe(false);

    for (const badWitness of [
      makePristine(4),
      makeViolation('Witness', { kind: 'Temporal property', status: 13, states: 2 }),
      makeViolation('Witness', { kind: 'Action property', status: 13, states: 2 }),
      makeViolation('Witness', { status: 151, states: 2 }),
      { name: 'ExpectedWitness', run: makeViolation('OtherWitness', { states: 2 }) },
    ]) {
      expect(gradeSynthetic({ ...base, witnesses: [badWitness] }).pass).toBe(false);
    }

    expect(gradeSynthetic({ ...base, witnesses: 'not-an-array' }).pass).toBe(false);

    const emptyWitnesses = gradeSynthetic({ ...base, witnesses: [] });
    expect(emptyWitnesses.pass).toBe(false);
    expect(emptyWitnesses.verdict).toBe('failed');
    expect(emptyWitnesses.expected).toContain('at least one');

    const omittedWitnesses = gradeSynthetic(base);
    expect(omittedWitnesses.pass).toBe(false);
    expect(omittedWitnesses.expected).toContain('at least one');
  });

  test('verifies pristineConfig declarations and the modelFiles boundary audit', () => {
    const base = {
      pristine: makePristine(4),
      properties: ['Safe', { name: 'Live', section: 'PROPERTY' }],
      faults: [
        makeViolation('Safe', { kind: 'Invariant', states: 2 }),
        makeViolation('Live', { kind: 'Temporal property', states: 2, stutter: true }),
      ],
      witnesses: [makeViolation('Witness', { states: 2 })],
    };

    const completeCfg = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\nPROPERTY Live\n';
    expect(gradeSynthetic({ ...base, pristineConfig: completeCfg }).pass).toBe(true);
    expect(gradeSynthetic({ ...base, pristineConfig: readConfig(completeCfg) }).pass).toBe(true);
    expect(gradeSynthetic({
      ...base,
      pristine: { ...base.pristine, config: completeCfg },
    }).pass).toBe(true);

    const missingProp = gradeSynthetic({
      ...base,
      pristineConfig: 'SPECIFICATION Spec\nINVARIANT Safe\n',
    });
    expect(missingProp.pass).toBe(false);
    expect(missingProp.expected).toContain('pristine config did not declare property Live');

    const wrongSection = gradeSynthetic({
      ...base,
      pristineConfig: 'SPECIFICATION Spec\nINVARIANT Safe\nINVARIANT Live\n',
    });
    expect(wrongSection.pass).toBe(false);
    expect(wrongSection.expected).toContain('declared Live as INVARIANT, expected PROPERTY');

    const bareFaultMismatch = gradeSynthetic({
      pristine: makePristine(4),
      properties: ['Safe'],
      faults: [makeViolation('Safe', { kind: 'Invariant', states: 2 })],
      witnesses: [makeViolation('Witness', { states: 2 })],
      pristineConfig: 'SPECIFICATION Spec\nPROPERTY Safe\n',
    });
    expect(bareFaultMismatch.pass).toBe(false);
    expect(bareFaultMismatch.expected).toContain('declared Safe as PROPERTY, but fault run violated it as INVARIANT');

    const missingCfgFile = gradeSynthetic({
      ...base,
      pristineConfig: join(repoRoot, 'nonexistent-pristine.cfg'),
    });
    expect(missingCfgFile.pass).toBe(false);
    expect(missingCfgFile.expected).toContain('pristineConfig file not found');

    expect(gradeSynthetic({ ...base, pristineConfig: 42 }).pass).toBe(false);

    const library = {
      pristine: makePristine(4),
      properties: [{ name: 'Live', section: 'PROPERTY' }],
      faults: [makeViolation('Live', { kind: 'Temporal property', states: 2, stutter: true })],
      witnesses: [makeViolation('Witness', { states: 2 })],
      modelFiles: [join(repoRoot, 'tree/l0/update-queue/UpdateQueueLibrary.tla')],
    };
    const missing = consumerVerdict(library);
    expect(missing.verdict).toBe('failed');
    expect(missing.reasons).toEqual([expect.stringContaining('noFinishedIdentityNoops: Consumer')]);
    const withBoundary = consumerVerdict({ ...library, declaredPremises: ['noFinishedIdentityNoops'] });
    expect(withBoundary.pass).toBe(true);
    expect(withBoundary.claim).toEqual({
      verdict: 'checked at bounds',
      kind: 'progress',
      states: { generated: 8, distinct: 4 },
      assumptions: ['UpdateQueueContract'],
      premises: ['noFinishedIdentityNoops'],
      notices: [],
      projection: 'not stated',
      evidence: 'model only',
      traceOrigin: 'none',
      profiles: 1,
      caveats: modelCaveats,
      reactPin: catalogue.reactPin,
      reactTlaRevision: revision,
      statements: {},
      nonGuarantees: { UpdateQueueContract: exclusions('UpdateQueueContract') },
    });

    const badBoundary = consumerVerdict({
      ...base,
      modelFiles: [join(repoRoot, 'tree/l0/strict-mode/StrictMode.tla')],
    });
    expect(badBoundary.pass).toBe(false);
    expect(badBoundary.expected).toContain('public boundary check failed');

    const emptyModelFiles = consumerVerdict({ ...base, modelFiles: [] });
    expect(emptyModelFiles.pass).toBe(false);
    expect(emptyModelFiles.expected).toContain('modelFiles must be');

    // Action property stays safety rather than progress.
    const actionOnly = gradeSynthetic({
      pristine: makePristine(4),
      properties: [{ name: 'StepSafe', section: 'PROPERTY' }],
      faults: [makeViolation('StepSafe', { kind: 'Action property', status: 13, states: 2 })],
      witnesses: [makeViolation('Witness', { states: 2 })],
    });
    expect(actionOnly.pass).toBe(true);
    expect(actionOnly.claim.kind).toBe('safety');
  });

  test('records catalogue exclusions, notices, revisions and plain statements by property', () => {
    withScratch('strict-consumer-', dir => {
      const file = join(dir, 'Consumer.tla');
      writeFileSync(file, [
        '---- MODULE Consumer ----',
        'VARIABLE observation',
        'Strict == INSTANCE StrictModeContract WITH MaxEffects <- 0, Values <- {1}',
        'Boundary == INSTANCE SuspenseContract WITH Identities <- {1}',
        '====',
      ].join('\n'));
      const statement = 'The published value agrees with the completed render.';
      const base = {
        pristine: makePristine(3),
        properties: [{ name: 'Safe', statement }],
        faults: [makeViolation('Safe')],
        witnesses: [makeViolation('Witness')],
        modelFiles: [file],
        declaredPremises: {
          multiContractComposition: 'The caller couples these observations.',
          noReplayWindowWrites: 'No external store writes during the replay.',
        },
        projection: 'every frame',
      };
      const missing = consumerVerdict({ ...base, declaredPremises: { noReplayWindowWrites: false } });
      expect(missing.pass).toBe(false);
      expect(missing.reasons).toEqual([expect.stringContaining('noReplayWindowWrites')]);
      const { pass, claim } = consumerVerdict(base);
      expect(pass).toBe(true);
      expect(claim.assumptions).toEqual(['StrictModeContract', 'SuspenseContract']);
      expect(claim.nonGuarantees).toEqual({
        StrictModeContract: exclusions('StrictModeContract'),
        SuspenseContract: exclusions('SuspenseContract'),
      });
      expect(claim.nonGuarantees.StrictModeContract.join(' ')).toContain('LLP 0024 B6 checks a layout write');
      expect(claim.notices).toEqual([expect.objectContaining({ id: 'multiContractComposition', declared: true })]);
      expect(claim.premises).toEqual(['multiContractComposition', 'noReplayWindowWrites']);
      expect(claim.projection).toBe('every frame');
      expect(claim.reactPin).toBe(catalogue.reactPin);
      expect(claim.reactTlaRevision).toBe(revision);
      expect(claim.statements).toEqual({ Safe: statement });
      for (const invalid of ['', '   ', null, 42]) {
        const result = consumerVerdict({ ...base, properties: [{ name: 'Safe', statement: invalid }] });
        expect(result.verdict).toBe('failed');
        expect(result.expected).toContain('statement for Safe');
      }
    });
  });

  test('counts only queue references in module code, allowing whitespace around !', () => {
    withScratch('queue-names-', dir => {
      const file = join(dir, 'Counter.tla');
      const grade = (body, declaredPremises = ['noRenderAdjustments', 'noFinishedIdentityNoops']) => {
        writeFileSync(file, '---- MODULE Counter ----\nEnv == INSTANCE UpdateQueueEnvironment\n' + body + '\n====\n');
        return consumerVerdict({
          pristine: makePristine(3),
          properties: ['Safe'],
          faults: [makeViolation('Safe')],
          witnesses: [makeViolation('Witness')],
          modelFiles: [file],
          declaredPremises,
          projection: 'every frame',
        });
      };
      const drain = 'Step == Env!Drain(3, <<>>)';
      for (const body of [
        drain + '\nNote == "Env!Publish"',
        drain + '\n====\nEnv!Publish',
        'Step == Env ! Drain(3, <<>>)',
        drain + '\n(* nested (* comment *) Env!Publish *)',
      ]) {
        expect(grade(body), body).toMatchObject({
          pass: false, reasons: [expect.stringContaining('drainedProjectionOnly')],
        });
      }
      expect(grade('Note == "Env!Calculate"\nOther == "Env!AcknowledgeNoops"', [])).toMatchObject({
        pass: false,
        reasons: [expect.stringContaining('noRenderAdjustments'), expect.stringContaining('noFinishedIdentityNoops')],
      });
      expect(grade([
        drain, 'Show == Env ! PublishAny(3, <<>>)', 'Adjust == Env ! Calculate(<<>>)',
        'Finish == Env ! AcknowledgeNoops({})',
      ].join('\n'), []).pass).toBe(true);
    });
  });

  test('requires the omitted queue transitions and restricts a Drain-only append reducer to drained claims', () => {
    withScratch('queue-consumer-', dir => {
      const helpers = {
        'UpdateQueueContract.tla': readFileSync(join(repoRoot, 'public/contracts/UpdateQueueContract.tla')),
        'UpdateQueueEnvironment.tla': readFileSync(join(repoRoot, 'public/environments/UpdateQueueEnvironment.tla')),
      };
      const source = String.raw`---- MODULE AppendQueue ----
EXTENDS Naturals, Sequences
VARIABLES requests, acknowledged, value, calculations
Reduce(items, call) == Append(items, call.id)
Env == INSTANCE UpdateQueueEnvironment WITH
  InitialValue <- <<>>, Apply <- Reduce, DeferredClasses <- {"slow"}
Submit ==
  \/ /\ Len(requests) = 0
     /\ Env!SubmitDeferred([id |-> 1], "slow")
  \/ /\ Len(requests) = 1
     /\ Env!SubmitUrgent([id |-> 2])
PublishStep == Env!Drain(3, <<>>)
Next == Submit \/ PublishStep
Spec == Env!Behavior(Next)
Prefix == value = [i \in DOMAIN value |-> i]
NeverDrained == value # <<1, 2>>
====
`;
      const config = 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Prefix\n';
      const run = (sub, model, cfg = config) => {
        const home = join(dir, sub);
        const file = stageProfile(home, 'AppendQueue', model, cfg, helpers);
        return checkModule(file, join(home, 'AppendQueue.cfg'), home);
      };
      const options = {
        pristine: run('pristine', source),
        pristineConfig: config,
        properties: ['Prefix'],
        faults: { Prefix: run('fault', source.replace('Append(items, call.id)', 'Append(items, 0)')) },
        witnesses: [run('witness', source, config.replace('Prefix', 'NeverDrained'))],
        modelFiles: [join(dir, 'pristine/AppendQueue.tla')],
      };
      const { requiredPremises } = auditPublicBoundary(options.modelFiles);
      expect(requiredPremises.map(p => p.id)).toEqual([
        'noRenderAdjustments', 'noFinishedIdentityNoops', 'drainedProjectionOnly',
      ]);
      expect(requiredPremises[2]).toMatchObject({
        operator: 'Publish', modules: ['AppendQueue'], contracts: ['UpdateQueueEnvironment'],
        rule: 'LLP 0483 Rule 3', ref: '0005#b6',
      });
      const missing = consumerVerdict(options);
      expect(missing.verdict).toBe('failed');
      expect(missing.reasons).toEqual(requiredPremises.map(p => `${p.id}: ${p.reason}`));

      const declaredPremises = new Set(['noFinishedIdentityNoops', 'drainedProjectionOnly']);
      const drained = () => consumerVerdict({ ...options, declaredPremises, projection: 'drained' });
      expect(drained().reasons).toEqual([expect.stringContaining('noRenderAdjustments')]);
      declaredPremises.add('noRenderAdjustments');
      for (const projection of [undefined, 'every frame', 'other']) {
        const result = consumerVerdict({ ...options, declaredPremises, projection });
        expect(result.verdict).toBe('failed');
        expect(result.expected).toContain('drainedProjectionOnly requires projection "drained"');
      }
      expect(drained()).toMatchObject({
        pass: true, verdict: 'checked at bounds',
        claim: { premises: [...declaredPremises].sort(), projection: 'drained' },
      });

      const overtaking = run('all', source.replace('Env!Drain(3, <<>>)', 'Env!PublishAny(3, <<>>)'));
      expect(overtaking.status, overtaking.output).toBe(12);
      expect(overtaking.output).toContain('Invariant Prefix is violated');
    });
  });

  test.each([
    ['UpdateQueueEnvironment', 'callerChosenClassSets',
      'Env!Publish(Env!Classes, 3, <<>>)', 'Env!PublishAny(3, <<>>)'],
    ['UpdateQueueClassSelection', 'callerChosenReservation',
      'Env!Reserve(IF 1 \\in acknowledged THEN {"second"} ELSE {"first"}, {})', 'Env!ReserveAny'],
  ])('%s exposes a non-prefix frame hidden by %s', (target, id, fixed, any) => {
    withScratch('queue-choices-', dir => {
      const selection = target === 'UpdateQueueClassSelection';
      const model = choice => String.raw`---- MODULE AppendQueue ----
EXTENDS Naturals, Sequences, FiniteSets
VARIABLES requests, acknowledged, value, calculations${selection ? ', reserved' : ''}
Reduce(items, call) == Append(items, call.id)
Env == INSTANCE ${target} WITH
  InitialValue <- <<>>, Apply <- Reduce, DeferredClasses <- {"first", "second"}
Next ==
  \/ /\ Len(requests) = 0
     /\ Env!SubmitDeferred([id |-> 1], "first")
  \/ /\ Len(requests) = 1
     /\ Env!SubmitDeferred([id |-> 2], "second")
  \/ Env!Calculate(<<>>)
  \/ Env!AcknowledgeNoops({})
  \/ ${choice}
${selection ? '  \\/ Env!Publish(3, <<>>)' : ''}
Spec == Env!Behavior(Next)
Prefix == value = [i \in DOMAIN value |-> i]
SubmittedOnly == \A i \in DOMAIN value : value[i] \in DOMAIN requests
NeverDrained == value # <<1, 2>>
====
`;
      const config = property => 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT ' + property + '\n';
      function run(sub, source, property) {
        const home = join(dir, sub);
        const file = stageProfile(home, 'AppendQueue', source, config(property));
        return checkModule(file, join(home, 'AppendQueue.cfg'), home, 1,
          [join(repoRoot, 'public/contracts'), join(repoRoot, 'public/environments')]);
      }
      function claim(label, choice, property) {
        const source = model(choice);
        return {
          pristine: run(label, source, property),
          pristineConfig: config(property),
          properties: [property],
          faults: { [property]: run(label + '-fault', source.replace('Append(items, call.id)', 'Append(items, 0)'), property) },
          witnesses: [run(label + '-witness', source, 'NeverDrained')],
          modelFiles: [join(dir, label, 'AppendQueue.tla')],
          projection: 'every frame',
        };
      }

      const restricted = claim('fixed', fixed, 'Prefix');
      expect(restricted.pristine.status, restricted.pristine.output).toBe(0);
      expect(consumerVerdict(restricted)).toMatchObject({
        pass: false, reasons: [expect.stringContaining(id)],
      });
      expect(consumerVerdict({ ...restricted, declaredPremises: { [id]: fixed } })).toMatchObject({
        pass: true, claim: { premises: [id] },
      });

      const overtaking = run('overtaking', model(any), 'Prefix');
      expect(overtaking.status, overtaking.output).toBe(12);
      expect(overtaking.output).toContain('Invariant Prefix is violated');
      expect(consumerVerdict(claim('all', any, 'SubmittedOnly'))).toMatchObject({
        pass: true, claim: { premises: [] },
      });
    });
  });

  test('grades real checkModule outputs from the pinned checker engine', () => {
    const dir = mkdtempSync(join(tmpdir(), 'consumer-verdict-'));
    try {
      const model = join(dir, 'Counter.tla');
      const faultModel = join(dir, 'CounterFault.tla');
      const pristineCfg = join(dir, 'pristine.cfg');
      const faultSafeCfg = join(dir, 'fault-safe.cfg');
      const faultLiveCfg = join(dir, 'fault-live.cfg');
      const witnessCfg = join(dir, 'witness.cfg');
      const oneStateWitnessCfg = join(dir, 'witness-init.cfg');

      writeFileSync(model, [
        '---- MODULE Counter ----',
        'EXTENDS Integers',
        'VARIABLE x',
        'Init == x = 0',
        'Next == x < 2 /\\ x\' = x + 1',
        'Spec == Init /\\ [][Next]_x /\\ WF_x(Next)',
        'Safe == x <= 2',
        'Live == <>(x = 2)',
        'ReachedTwo == x # 2',
        'InitZero == x # 0',
        '====',
      ].join('\n'));
      writeFileSync(faultModel, [
        '---- MODULE CounterFault ----',
        'EXTENDS Integers',
        'VARIABLE x',
        'Init == x = 0',
        'Next == x < 3 /\\ x\' = x + 1',
        'Spec == Init /\\ [][Next]_x',
        'Safe == x <= 2',
        'Live == <>(x = 2)',
        '====',
      ].join('\n'));
      writeFileSync(pristineCfg, 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\nPROPERTY Live\n');
      writeFileSync(faultSafeCfg, 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT Safe\n');
      writeFileSync(faultLiveCfg, 'SPECIFICATION Spec\nCHECK_DEADLOCK FALSE\nPROPERTY Live\n');
      writeFileSync(witnessCfg, 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT ReachedTwo\n');
      writeFileSync(oneStateWitnessCfg, 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT InitZero\n');

      const pristine = checkModule(model, pristineCfg, dir);
      const faultSafe = checkModule(faultModel, faultSafeCfg, dir);
      const faultLive = checkModule(faultModel, faultLiveCfg, dir);
      const witness = checkModule(model, witnessCfg, dir);
      const oneStateWitness = checkModule(model, oneStateWitnessCfg, dir);

      const ok = consumerVerdict({
        modelFiles: [model],
        pristine,
        properties: [{ name: 'Safe', section: 'INVARIANT' }, { name: 'Live', section: 'PROPERTY' }],
        faults: [faultSafe, faultLive],
        witnesses: [witness],
        minStates: 3,
        pristineConfig: pristineCfg,
      });
      expect(ok.pass).toBe(true);
      expect(ok.verdict).toBe('checked at bounds');
      expect(ok.states.distinct).toBe(3);
      expect(ok.witnesses).toEqual([{ property: 'ReachedTwo', status: 12, states: 3 }]);
      expect(ok.claim).toEqual({
        ...unauditedClaim,
        assumptions: [],
        caveats: modelCaveats,
        verdict: 'checked at bounds',
        kind: 'safety + progress',
        states: { generated: 3, distinct: 3 },
      });

      for (const reused of [faultSafe, {...faultSafe}, checkModule(faultModel, faultSafeCfg, dir)]) {
        const unobserved = consumerVerdict({
          modelFiles: [model], pristine, pristineConfig: pristineCfg,
          properties: ['Safe'], faults: {Safe: faultSafe}, witnesses: [{name: 'Safe', run: reused}],
        });
        expect(unobserved.pass).toBe(false);
        expect(unobserved.expected).toContain('separate reachability invariant');
      }

      const reusedFault = consumerVerdict({
        modelFiles: [model],
        pristine,
        properties: ['Safe', 'Live'],
        faults: { Safe: faultSafe, Live: faultSafe },
        witnesses: [witness],
      });
      expect(reusedFault.reasons).toEqual([
        'fault run for Live did not violate Live alone with a trace. Use one fault run per property with a config that names only Live.',
      ]);

      const missingFromCfg = consumerVerdict({
        modelFiles: [model],
        pristine,
        properties: [{ name: 'Safe', section: 'INVARIANT' }, { name: 'Live', section: 'PROPERTY' }],
        faults: [faultSafe, faultLive],
        witnesses: [witness],
        minStates: 3,
        pristineConfig: faultSafeCfg,
      });
      expect(missingFromCfg.pass).toBe(false);
      expect(missingFromCfg.expected).toContain('pristine config did not declare property Live');

      const badWitness = consumerVerdict({
        modelFiles: [model],
        pristine,
        properties: ['Safe'],
        faults: [faultSafe],
        witnesses: [oneStateWitness],
        minStates: 3,
      });
      expect(badWitness.pass).toBe(false);
      expect(badWitness.expected).toContain('more than 1');

      const tooFewStates = consumerVerdict({
        modelFiles: [model],
        pristine,
        properties: ['Safe'],
        faults: [faultSafe],
        witnesses: [witness],
        minStates: 4,
      });
      expect(tooFewStates.pass).toBe(false);
      expect(tooFewStates.expected).toContain('need at least 4');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('requires the final counts line itself to be drained and accepts comma formatting', () => {
    const base = {
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness', { states: 2 })],
      minStates: 4,
    };

    const earlierDrainedFinalUndrained = {
      status: 0,
      output: [
        '2 states generated, 2 distinct states found, 0 states left on queue.',
        'Model checking completed. No error has been found.',
        '10 states generated, 8 distinct states found, 3 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(gradeSynthetic({ ...base, pristine: earlierDrainedFinalUndrained }).pass).toBe(false);

    const commaUndrained = {
      status: 0,
      output: [
        '2 states generated, 2 distinct states found, 0 states left on queue.',
        'Model checking completed. No error has been found.',
        '1,000 states generated, 800 distinct states found, 5 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(gradeSynthetic({ ...base, pristine: commaUndrained }).pass).toBe(false);

    const progressOnlyDrained = {
      status: 0,
      output: [
        'Model checking completed. No error has been found.',
        'Progress(3): 1,000 states generated, 50 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(gradeSynthetic({ ...base, pristine: progressOnlyDrained }).pass).toBe(false);

    for (const badCountsLine of [
      '10 states generated, 8 distinct states found, 0,000 states left on queue.',
      '10 states generated, 8 distinct states found, 00 states left on queue.',
      '10 states generated, 8 distinct states found, , states left on queue.',
      '10 states generated, 8 distinct states found',
      '10 states generated, 8 distinct states found,  0 states left on queue.',
      ' 10 states generated, 8 distinct states found, 0 states left on queue.',
    ]) {
      const bad = {
        status: 0,
        output: [
          '2 states generated, 2 distinct states found, 0 states left on queue.',
          'Model checking completed. No error has been found.',
          badCountsLine,
          'Finished in 00s',
        ].join('\n'),
      };
      expect(gradeSynthetic({ ...base, pristine: bad }).pass, badCountsLine).toBe(false);
    }

    const commaDrained = {
      status: 0,
      output: [
        'Model checking completed. No error has been found.',
        '1,000 states generated, 50 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    const ok = gradeSynthetic({ ...base, pristine: commaDrained });
    expect(ok.pass).toBe(true);
    expect(ok.verdict).toBe('checked at bounds');
    expect(ok.states).toEqual({ generated: 1000, distinct: 50 });
  });

  test('ignores inherited prototype run properties on fault and witness entries', () => {
    const valid = makeViolation('Safe', { states: 2 });
    const protoFault = Object.assign(Object.create({ run: valid }), makePristine(4));
    const protoWitness = Object.assign(Object.create({ run: valid }), makeViolation('InitOnly', { states: 1 }));
    expect(gradeSynthetic({
      pristine: makePristine(4),
      properties: ['Safe'],
      faults: [protoFault],
      witnesses: [protoWitness],
    }).pass).toBe(false);

    Object.defineProperty(Object.prototype, 'run', { value: valid, configurable: true, writable: true });
    try {
      const verdict = gradeSynthetic({
        pristine: makePristine(4),
        properties: ['Safe'],
        faults: [makePristine(4)],
        witnesses: [makeViolation('InitOnly', { states: 1 })],
      });
      expect(verdict.pass).toBe(false);
      expect(verdict.verdict).toBe('failed');
    } finally {
      delete Object.prototype.run;
    }
  });

  test('isolated and consumer verdicts require ordered state bindings after the violation banner', () => {
    const good = makePristine(4);
    const baseTail = '3 states generated, 3 distinct states found, 1 states left on queue.\nFinished in 00s';
    const valid = makeViolation('NotifyOK');
    const shapes = [
      {...valid, output: valid.output.replace('x = 1', '')},
      {...valid, output: valid.output.replace('x = 0', 'x = ')},
      {...valid, output: valid.output.replace('3 states generated', '1 states generated')},
      {status: 12, output: 'Error: Invariant NotifyOK is violated by the initial state:\nFinished in 00s'},
      {
        status: 12,
        output: [
          'State 1: <Initial predicate>',
          'Error: Invariant NotifyOK is violated.',
          'Error: The behavior up to this point is:',
          baseTail,
        ].join('\n'),
      },
      {
        status: 12,
        output: [
          'Error: Invariant NotifyOK is violated.',
          'Error: The behavior up to this point is:',
          'State 1: Stuttering',
          baseTail,
        ].join('\n'),
      },
      {
        status: 12,
        output: [
          'Error: Invariant NotifyOK is violated.',
          'Error: The behavior up to this point is:',
          'State 1: <Initial predicate>',
          'State 3: <Next>',
          baseTail,
        ].join('\n'),
      },
    ];
    const validWitness = makeViolation('Witness', { states: 2 });
    for (const target of shapes) {
      expect(mutantVerdict([good, target, { ...good }], 'NotifyOK', 'INVARIANT').pass).toBe(false);
      const verdict = gradeSynthetic({
        pristine: good,
        properties: ['NotifyOK'],
        faults: [target],
        witnesses: [validWitness],
      });
      expect(verdict.pass).toBe(false);
      expect(verdict.expected).toContain('fault run 0');
    }
  });
});
