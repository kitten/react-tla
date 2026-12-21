import { spawnSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';
import { completedModelCheck, reachedTraceAcceptance, withScratch } from '../host-replay.mjs';
import * as checker from '../../src/checker/checker.mjs';
import * as model from '../../src/models/engine/model-check.mjs';
import { checkScheduleScript } from '../../tree/l0/root-schedule/host-trace.mjs';
import { checkTrace as checkLaneTrace } from '../../tree/l0/lanes/checks.mjs';
import { checkRenderTrace } from '../../tree/l0/render-phase/host-trace.mjs';
import { checkCommitTrace } from '../../tree/l0/commit-phase/host-trace.mjs';
import * as context from '../../tree/l0/context/checks.mjs';
import * as effects from '../../tree/l0/effects/checks.mjs';
import * as refs from '../../tree/l0/refs/checks.mjs';

const commit = ['prepare', 'snapshot', 'mutation', 'reset', 'layout', 'passive'];

test('the model accepts a host commit and rejects mutation before prepare', async () => {
  expect((await checkCommitTrace(commit)).accepted).toBe(true);
  expect((await checkCommitTrace(['mutation', 'prepare', 'snapshot', 'reset', 'layout', 'passive'])).accepted).toBe(false);
});

test('a commit requires an observed completion unless an earlier endpoint is explicit', async () => {
  expect((await checkCommitTrace([])).accepted).toBe(false);
  expect((await checkCommitTrace(['prepare'])).accepted).toBe(false);
  expect((await checkCommitTrace(commit.slice(0, -1))).accepted).toBe(false);
  expect((await checkCommitTrace(commit.slice(0, -1), { endAt: 'layout' })).accepted).toBe(true);
});

test.each([
  ['Context', context, 'cbcec77a9796deddae9dc87ce7b0fa00a6b03f6df5420cc96144f9bedd04ea14'],
  ['Effects', effects, '903dbf81679709dfbadc9624b89d5ca8152cde366981b656731b1c32943492d2'],
  ['Refs', refs, 'cd86c95a33bfd194cf72cf3bb642953bd619d006bc5fc4950d92b7d81661769f'],
])(
  '%s checks the staged trace and rejects ill-typed acceptance', (name, host, digest) => {
    const base = new URL('../../tree/l0/' + name.toLowerCase() + '/', import.meta.url);
    const [{ steps }] = JSON.parse(readFileSync(new URL('fixtures.json', base), 'utf8'));
    const accepted = host.checkFixture(steps).output;
    expect(host.checkFixture([]).accepted).toBe(true);
    const run = checker.checkModule;
    const check = vi.spyOn(checker, 'checkModule');
    try {
      function replay(output) {
        check.mockImplementationOnce((model, cfg, dir) => {
          expect([model, cfg]).toEqual(['Trace' + name + '.tla', 'Trace.cfg']);
          expect(readFileSync(join(dir, cfg))).toEqual(readFileSync(new URL('Trace' + name + '.trace.cfg', base)));
          expect(hash('sha256', readFileSync(join(dir, name + 'Observation.tla')))).toBe(digest);
          return { status: 12, output };
        });
        return host.checkFixture(steps);
      }
      expect(replay(accepted)).toStrictEqual({ accepted: true, output: accepted });
      expect(() => replay(accepted.replace('NeverAccepted', 'Other'))).toThrow('Other');
      expect(() => replay(accepted + 'Error: Invariant WellTyped is violated.')).toThrow('Trace was not well typed');
      expect(() => replay(accepted.split('State 2:')[0])).toThrow('NeverAccepted');
      check.mockImplementationOnce((model, cfg, dir) => {
        const file = join(dir, model);
        const source = readFileSync(file, 'utf8');
        writeFileSync(file, source.replace('cursor < Goal', 'cursor < ' + (steps.length - 1)));
        return run(model, cfg, dir);
      });
      expect(() => host.checkFixture(steps)).toThrow('NeverAccepted');
      expect(check.mock.calls).toHaveLength(5);
      for (const [, , dir] of check.mock.calls) expect(existsSync(dir)).toBe(false);
    } finally {
      check.mockRestore();
    }
  });

test('fixture drivers mount, drain only the scheduled hosts, and stop on a failed exchange', async () => {
  const fixture = { id: 'sample', steps: [{ op: 'first' }, { op: 'last' }] };
  for (const leaf of ['context', 'effects', 'refs', 'update-queue', 'lanes', 'root-schedule']) {
    const { drive } = await import(`../../tree/l0/${leaf}/drive.mjs`);
    const messages = [];
    await expect(drive(async (request, expected) => {
      messages.push([request, expected]);
      if (request.op === 'first') throw new Error('step failed');
    }, fixture)).rejects.toThrow('step failed');
    expect(messages).toStrictEqual([
      [{ op: 'mount', fixture: 'sample' }, 'mounted'],
      ...(['lanes', 'root-schedule', 'update-queue'].includes(leaf) ? [[{ op: 'drain' }, 'stepped']] : []),
      [fixture.steps[0], 'stepped'],
    ]);
  }
});

test('an ill-typed commit is rejected while a schedule checker failure is fatal', async () => {
  const check = vi.spyOn(model, 'check');
  try {
    check.mockResolvedValue({ status: 'invariant-violation', violation: { name: 'WellTyped' } });
    expect(await checkCommitTrace(['bad-phase'])).toStrictEqual({ accepted: false });
    const script = { steps: [{ op: 'update' }] };
    await expect(checkScheduleScript(script, 'main')).rejects.toThrow('Schedule trace checker invariant-violation: WellTyped');
    check.mockResolvedValue({ status: 'error', failure: { message: 'bad model' } });
    await expect(checkScheduleScript(script, 'main')).rejects.toThrow('Schedule trace checker error: bad model');
    for (const [{ config, workers }] of check.mock.calls) {
      expect(config).toBe('INIT HostInit\nNEXT HostNext\nCHECK_DEADLOCK FALSE\nINVARIANTS WellTyped NeverAccepted\n');
      expect(workers).toBe(1);
    }
  } finally {
    check.mockRestore();
  }
});

test('one-shot hosts preserve exit and diagnostic policies and clean up on failure', async () => {
  const { accept: dom } = await import('../../tree/l3/dom/conformance.mjs');
  const { accept: renderer } = await import('../../tree/l3/test/conformance.mjs');
  const { replay: noop } = await import('../../tree/l3/noop/conformance.mjs');
  const output = 'header\nError: Invariant NeverAccepted is violated.\nmore';
  const check = vi.spyOn(checker, 'checkModuleAsync');
  try {
    check.mockResolvedValue({ status: 7, output });
    await expect(dom([])).rejects.toMatchObject({ message: output });
    await expect(renderer([])).rejects.toMatchObject({ message: output.split('\n')[1] });
    await expect(noop('mutation', [])).rejects.toMatchObject({ message: output.split('\n')[1] });
    check.mockRejectedValue(new Error('checker failed'));
    await expect(renderer([])).rejects.toThrow('checker failed');
    expect(check.mock.calls).toHaveLength(4);
    for (const [, , dir] of check.mock.calls) expect(existsSync(dir)).toBe(false);
  } finally {
    check.mockRestore();
  }
});

function offlineGrade(change, afterCapture = () => {}, installed = '1'.repeat(40), supplied) {
  const guide = readFileSync(new URL('../../llp/0484-adapters-and-replay.guide.md', import.meta.url), 'utf8');
  const block = guide.split('## Recheck library observations offline\n')[1].split('```sh\n')[1];
  const input = block.split("<<'JS'\n")[1].split('\nJS\n')[0];
  const revision = '1'.repeat(40);
  const identity = [revision, readFileSync('react.sha', 'utf8').trim(), Array(7).fill('2'.repeat(64))];
  const runs = [
    [['production', 'mutation', 'selectors', 'batched'], [
      [0, { kind: 'frame', selected: [0, 0] }], [1, { kind: 'write', value: 1 }],
    ]],
    [['production', 'mutation', 'router', 'obsolete-first'], []],
    [['production', 'mutation', 'router', 'latest-first'], []],
  ];
  change(runs);
  const digest = hash('sha256', JSON.stringify([identity, runs]));
  return withScratch('react-tla-libraries-', dir => {
    // Consumer projects resolve the package but have no local react.sha.
    const pkg = join(dir, 'node_modules/@0no-co/react-tla');
    mkdirSync(pkg, { recursive: true });
    for (const path of ['kit', 'package.json', 'react.sha']) {
      cpSync(new URL('../../' + path, import.meta.url), join(pkg, path), {
        recursive: true, filter: src => !src.endsWith('/node_modules'),
      });
    }
    for (const path of ['harness', 'public', 'src', 'tree', 'node_modules']) {
      symlinkSync(fileURLToPath(new URL('../../' + path, import.meta.url)), join(pkg, path), 'dir');
    }
    writeFileSync(join(pkg, 'react-tla.sha'), installed);
    const recording = join(dir, 'recording');
    const receipt = join(dir, 'receipt');
    writeFileSync(receipt, JSON.stringify([identity, digest]));
    afterCapture(runs);
    writeFileSync(recording, JSON.stringify([identity, runs]));
    const result = spawnSync(process.execPath, ['--input-type=module', '-', revision, recording, receipt],
      { cwd: dir, input, encoding: 'utf8', env: { ...process.env, REACT_TLA_REVISION: supplied } });
    expect(result.status).toBe(1);
    expect(result.stdout).not.toContain('complete');
    return result;
  });
}

test('the offline guide accepts a legal prefix without crediting a complete workload', () => {
  const prefix = offlineGrade(() => {});
  expect(prefix.stdout).toContain('selectors batched prefix accepted 2');
  expect(prefix.stderr).toContain('actions and drains');
  const stale = offlineGrade(runs => runs[0][1].push([2, { kind: 'drained', selected: [0, 0] }]));
  expect(stale.stderr).toContain('Invariant ReplaySelectors is violated');
});

test('the offline guide distinguishes changed bytes, requested choices and event order', () => {
  const supplied = '1'.repeat(40);
  expect(offlineGrade(() => {}, undefined, '', supplied).stdout).toContain('selectors batched prefix accepted 2');
  expect(offlineGrade(() => {}, undefined, '').stderr).toContain('installed proof revision');
  expect(offlineGrade(() => {}, undefined, '3'.repeat(40), supplied).stderr).toContain('installed proof revision');
  const reorder = runs => runs[0][1].reverse();
  expect(offlineGrade(() => {}, reorder).stderr).toContain('recording changed');
  expect(offlineGrade(reorder).stderr).toContain('observation order');
  expect(offlineGrade(runs => runs.reverse()).stderr).toContain('requested runs');
});

test('swapping checker diagnostics cannot establish either host outcome', () => {
  withScratch('host-evidence-', dir => {
    writeFileSync(join(dir, 'Probe.tla'), [
      '---- MODULE Probe ----', 'VARIABLE cursor', 'Init == cursor = 0', "Next == cursor' = 1",
      'NeverAccepted == cursor = 0', 'Safe == TRUE', '====',
    ].join('\n'));
    const check = property => {
      const file = property + '.cfg';
      writeFileSync(join(dir, file), 'INIT Init NEXT Next INVARIANT ' + property + '\n');
      return checker.checkModule('Probe.tla', file, dir);
    };
    const accepted = check('NeverAccepted');
    const clean = check('Safe');
    expect(reachedTraceAcceptance(accepted, { rows: 1 })).toBe(true);
    expect(completedModelCheck(clean)).toBe(true);
    const saved = { ...accepted };
    Object.assign(accepted, clean);
    Object.assign(clean, saved);
    expect(reachedTraceAcceptance(clean, { rows: 1 })).toBe(false);
    expect(completedModelCheck(accepted)).toBe(false);
  });
});

test('host acceptance requires the first invariant diagnostic and a successful negative search must drain', () => {
  const output = effects.checkFixture([{ op: 'arrange' }]).output;
  expect(reachedTraceAcceptance({ status: 12, output })).toBe(true);
  const accepts = run => reachedTraceAcceptance(run, { rows: 1 });
  expect(accepts({ status: 12, output })).toBe(true);
  for (const run of [
    { status: 7, output },
    { status: 12, output: output.replace('State 2:', 'State 8:') },
    { status: 12, output: output + '\nError: checker failed\n' },
    { status: 12, output: output.split('Finished in ')[0] },
    { status: 12, output: 'Error: unexpected failure\n' + output },
    { status: 12, output: 'Error: Invariant Other is violated.\nx = "Invariant NeverAccepted is violated"' },
    { status: 12, output, signal: 'SIGTERM' },
  ]) expect(accepts(run)).toBe(false);
  const clean = 'Model checking completed. No error has been found.\n';
  const counts = '3 states generated, 2 distinct states found, 0 states left on queue.';
  expect(completedModelCheck({ status: 0, output: clean + counts })).toBe(true);
  for (const bad of [clean, clean + counts.replace('2 distinct', '0 distinct'),
    clean + counts.replace('0 states', '1 states'), clean + counts + ' corrupt', 'Error: interrupted\n' + clean + counts])
    expect(completedModelCheck({ status: 0, output: bad })).toBe(false);
});

test('acceptance follows the requested cursor, origin and every input, allowing queue hidden steps', () => {
  const witness = values => ({
    status: 12,
    output: ['Error: Invariant NeverAccepted is violated.', 'Error: The behavior up to this point is:',
      ...values.map((value, i) => `State ${i + 1}: <Step>\ncursor = ${value}`)].join('\n'),
  });
  const word = { rows: 2 };
  const queue = { ...word, hidden: true };
  expect(reachedTraceAcceptance(witness([1, 2, 3]), { ...word, cursorStart: 1 })).toBe(true);
  expect(reachedTraceAcceptance(witness([0, 0, 1, 1, 2]), queue)).toBe(true);
  expect(reachedTraceAcceptance(witness([0, 0, 1, 1, 2]), word)).toBe(false);
  expect(reachedTraceAcceptance(witness([0, 1, 2]), { ...word, cursor: 'index' })).toBe(false);
  const abbreviated = witness([0, 1, 2]);
  expect(reachedTraceAcceptance({ ...abbreviated, output: abbreviated.output.replace('State 2:', 'State 3:') }, queue)).toBe(false);
  for (const values of [[0, 1, 2, 2], [1, 2], [0, 2], [0, 1, 0, 1, 2], [0, 1], [0, 1, 2, 3]]) {
    expect(reachedTraceAcceptance(witness(values), queue)).toBe(false);
  }
  const initial = effects.checkFixture([]);
  expect(reachedTraceAcceptance({ status: 12, output: initial.output }, word)).toBe(false);
});

test('an early NeverAccepted violation cannot certify unconsumed host input', async () => {
  const original = model.check;
  const check = vi.spyOn(model, 'check').mockImplementation(options => original({
    ...options, source: options.source.replace(/^NeverAccepted == .*$/m, 'NeverAccepted == cursor < 0'),
  }));
  try {
    for (const run of [
      () => checkLaneTrace([{ op: 'request-sync' }]),
      () => checkScheduleScript({ steps: [{ op: 'update' }] }, 'main'),
      () => checkCommitTrace(['prepare', 'snapshot', 'mutation'], { endAt: 'mutation' }),
      () => checkRenderTrace([{ input: 'slice', log: '3', pending: 1, published: 0, fallback: 0 }]),
    ]) await expect(run()).rejects.toThrow('Incomplete acceptance trace');
  } finally {
    check.mockRestore();
  }
});
