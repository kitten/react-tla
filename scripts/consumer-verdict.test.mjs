import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { checkModule } from './checker.mjs';
import { consumerVerdict, mutantVerdict } from './check-report.mjs';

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

describe('consumerVerdict', () => {
  test('passes with "checked at bounds" when pristine, property faults and multi-state witnesses all hold', () => {
    const result = consumerVerdict({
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
    });

    const mapped = consumerVerdict({
      pristine: makePristine(3),
      properties: ['SafeRead'],
      faults: { SafeRead: makeViolation('SafeRead', { states: 2 }) },
      witnesses: [makeViolation('Witness', { states: 2 })],
    });
    expect(mapped.pass).toBe(true);
    expect(mapped.verdict).toBe('checked at bounds');
  });

  test('enforces pristine completion, at least two distinct states and the caller minimum', () => {
    const base = {
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
      witnesses: [makeViolation('Witness', { states: 2 })],
    };

    const oneState = consumerVerdict({ ...base, pristine: makePristine(1), minStates: 1 });
    expect(oneState.pass).toBe(false);
    expect(oneState.verdict).toBe('failed');
    expect(oneState.expected).toContain('need at least 2');

    const belowCallerMin = consumerVerdict({ ...base, pristine: makePristine(4), minStates: 5 });
    expect(belowCallerMin.pass).toBe(false);
    expect(belowCallerMin.expected).toContain('need at least 5');

    for (const badMin of [0, -2, 1.5, Number.NaN, '2']) {
      expect(consumerVerdict({ ...base, pristine: makePristine(4), minStates: badMin }).pass).toBe(false);
    }

    for (const badPristine of [
      { ...makePristine(4), status: 12 },
      { ...makePristine(4), error: new Error('spawn ENOENT') },
      { ...makePristine(4), signal: 'SIGTERM' },
      makePristine(4, { left: 1 }),
      makePristine(4, { extra: 'Error: stray' }),
      { status: 0, output: 'Model checking completed. No error has been found.' },
    ]) {
      const verdict = consumerVerdict({ ...base, pristine: badPristine });
      expect(verdict.pass).toBe(false);
      expect(verdict.verdict).toBe('failed');
    }
  });

  test('requires every named property to be violated by a valid fault run', () => {
    const pristine = makePristine(4);
    const witnesses = [makeViolation('Witness', { states: 2 })];

    expect(consumerVerdict({ pristine, properties: [], faults: [], witnesses }).pass).toBe(false);
    expect(consumerVerdict({ pristine, properties: ['Safe', 'Safe'], faults: [makeViolation('Safe')], witnesses }).pass).toBe(false);
    expect(consumerVerdict({ pristine, properties: ['Bad Name'], faults: [], witnesses }).pass).toBe(false);

    const missingSecond = consumerVerdict({
      pristine,
      properties: ['Safe', 'Fresh'],
      faults: [makeViolation('Safe')],
      witnesses,
    });
    expect(missingSecond.pass).toBe(false);
    expect(missingSecond.expected).toContain('Fresh');

    const wrongSection = consumerVerdict({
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
      expect(consumerVerdict({ pristine, properties: ['Safe'], faults: [badFault], witnesses }).pass).toBe(false);
      expect(consumerVerdict({ pristine, properties: ['Safe'], faults: { Safe: badFault }, witnesses }).pass).toBe(false);
    }
  });

  test('requires every witness run to exit 12 with a trace longer than one state', () => {
    const base = {
      pristine: makePristine(4),
      properties: ['Safe'],
      faults: [makeViolation('Safe')],
    };

    const oneStateWitness = consumerVerdict({
      ...base,
      witnesses: [makeViolation('Witness', { states: 1 })],
    });
    expect(oneStateWitness.pass).toBe(false);
    expect(oneStateWitness.expected).toContain('more than 1');

    const stutterOnlyWitness = consumerVerdict({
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
    expect(consumerVerdict({ ...base, witnesses: [nonContiguousWitness] }).pass).toBe(false);

    for (const badWitness of [
      makePristine(4),
      makeViolation('Witness', { kind: 'Temporal property', status: 13, states: 2 }),
      makeViolation('Witness', { kind: 'Action property', status: 13, states: 2 }),
      makeViolation('Witness', { status: 151, states: 2 }),
      { name: 'ExpectedWitness', run: makeViolation('OtherWitness', { states: 2 }) },
    ]) {
      expect(consumerVerdict({ ...base, witnesses: [badWitness] }).pass).toBe(false);
    }

    expect(consumerVerdict({ ...base, witnesses: 'not-an-array' }).pass).toBe(false);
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
        pristine,
        properties: [{ name: 'Safe', section: 'INVARIANT' }, { name: 'Live', section: 'PROPERTY' }],
        faults: [faultSafe, faultLive],
        witnesses: [witness],
        minStates: 3,
      });
      expect(ok.pass).toBe(true);
      expect(ok.verdict).toBe('checked at bounds');
      expect(ok.states.distinct).toBe(3);
      expect(ok.witnesses).toEqual([{ property: 'ReachedTwo', status: 12, states: 3 }]);

      const badWitness = consumerVerdict({
        pristine,
        properties: ['Safe'],
        faults: [faultSafe],
        witnesses: [oneStateWitness],
        minStates: 3,
      });
      expect(badWitness.pass).toBe(false);
      expect(badWitness.expected).toContain('more than 1');

      const tooFewStates = consumerVerdict({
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
    expect(consumerVerdict({ ...base, pristine: earlierDrainedFinalUndrained }).pass).toBe(false);

    const commaUndrained = {
      status: 0,
      output: [
        '2 states generated, 2 distinct states found, 0 states left on queue.',
        'Model checking completed. No error has been found.',
        '1,000 states generated, 800 distinct states found, 5 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(consumerVerdict({ ...base, pristine: commaUndrained }).pass).toBe(false);

    const progressOnlyDrained = {
      status: 0,
      output: [
        'Model checking completed. No error has been found.',
        'Progress(3): 1,000 states generated, 50 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    expect(consumerVerdict({ ...base, pristine: progressOnlyDrained }).pass).toBe(false);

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
      expect(consumerVerdict({ ...base, pristine: bad }).pass, badCountsLine).toBe(false);
    }

    const commaDrained = {
      status: 0,
      output: [
        'Model checking completed. No error has been found.',
        '1,000 states generated, 50 distinct states found, 0 states left on queue.',
        'Finished in 00s',
      ].join('\n'),
    };
    const ok = consumerVerdict({ ...base, pristine: commaDrained });
    expect(ok.pass).toBe(true);
    expect(ok.verdict).toBe('checked at bounds');
    expect(ok.states).toEqual({ generated: 1000, distinct: 50 });
  });

  test('ignores inherited prototype run properties on fault and witness entries', () => {
    const valid = makeViolation('Safe', { states: 2 });
    const protoFault = Object.assign(Object.create({ run: valid }), makePristine(4));
    const protoWitness = Object.assign(Object.create({ run: valid }), makeViolation('InitOnly', { states: 1 }));
    expect(consumerVerdict({
      pristine: makePristine(4),
      properties: ['Safe'],
      faults: [protoFault],
      witnesses: [protoWitness],
    }).pass).toBe(false);

    Object.defineProperty(Object.prototype, 'run', { value: valid, configurable: true, writable: true });
    try {
      const verdict = consumerVerdict({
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

  test('isolatedVerdict keeps db9dd5cd behaviour on synthetic trace shapes', () => {
    const good = makePristine(4);
    const baseTail = '3 states generated, 3 distinct states found, 1 states left on queue.\nFinished in 00s';
    const shapes = [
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
    for (const target of shapes) {
      expect(mutantVerdict([good, target, { ...good }], 'NotifyOK', 'INVARIANT').pass).toBe(true);
      expect(consumerVerdict({
        pristine: good,
        properties: ['NotifyOK'],
        faults: [target],
      }).pass).toBe(false);
    }
  });
});
