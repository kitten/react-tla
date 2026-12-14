import { hash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, vi } from 'vitest';
import * as checker from '../scripts/checker.mjs';
import * as model from '../scripts/model-check.mjs';
import { checkScheduleScript } from '../tree/l0/root-schedule/host-trace.mjs';
import { checkCommitTrace } from '../tree/l0/commit-phase/host-trace.mjs';
import * as context from '../tree/l0/context/checks.mjs';
import * as effects from '../tree/l0/effects/checks.mjs';
import * as refs from '../tree/l0/refs/checks.mjs';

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
    const base = new URL('../tree/l0/' + name.toLowerCase() + '/', import.meta.url);
    const [{ steps }] = JSON.parse(readFileSync(new URL('fixtures.json', base), 'utf8'));
    const accepted = 'Error: Invariant NeverAccepted is violated.\n';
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
      expect(replay(accepted.replace('NeverAccepted', 'Other')).accepted).toBe(false);
      expect(() => replay(accepted + 'Error: Invariant WellTyped is violated.')).toThrow('Trace was not well typed');
      expect(check.mock.calls).toHaveLength(3);
      for (const [, , dir] of check.mock.calls) expect(existsSync(dir)).toBe(false);
    } finally {
      check.mockRestore();
    }
  });

test('fixture drivers mount, drain only the scheduled hosts, and stop on a failed exchange', async () => {
  const fixture = { id: 'sample', steps: [{ op: 'first' }, { op: 'last' }] };
  for (const leaf of ['context', 'effects', 'refs', 'update-queue', 'lanes', 'root-schedule']) {
    const { drive } = await import(`../tree/l0/${leaf}/drive.mjs`);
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
