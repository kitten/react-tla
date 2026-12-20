import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { observeJson, modelTraceAccepted } from '../../../kit/host-replay.mjs';
import { check } from '../../../src/models/engine/model-check.mjs';

const script = fileURLToPath(new URL('./observe-attempts.mjs', import.meta.url));
for (const source of ['main', 'release']) {
  test.each(['development','production'])(source + ' %s resource witnesses and store tickets', async mode => {
    const {terminal, holds, policies, replacements, groups, preview} = await observeJson(script, [source, mode], mode);
    expect(terminal.map(item => JSON.parse(item.payload))).toEqual([0, false, '', null, 'ready', 'failed']);
    expect(holds.map(item => JSON.parse(item.payload))).toEqual([0, false, '', null, 'ready']);
    expect(policies.map(p => p.report)).toEqual(['inner','outer','root','none','none']);
    for (const {commits, before} of replacements) {
      expect(commits.slice(before)).toEqual([[]]);
      expect(commits[before - 1]).toEqual(['fresh']);
    }
    expect(groups).toHaveLength(8);
    expect(preview.after).toEqual({...preview.before, view:'fallback', input:1, pending:true});
  }, 20000);
}

test('invalidated visible content can be settled without resource readiness', async () => {
  const run = await check({
    source: String.raw`---- MODULE VisibleInvalidation ----
EXTENDS Naturals
VARIABLES screen, ready, pending, steps
V == INSTANCE SuspenseEnvironment WITH Identities <- {1}, MaxSteps <- 3
Init == V!Init
Next == CASE steps = 0 -> V!Settle [] steps = 1 -> V!Reveal(1) [] OTHER -> V!Invalidate
NeverAccepted == ~(steps = 3 /\ V!Settled /\ ~ready)
====`,
    config: 'INIT Init\nNEXT Next\nINVARIANT NeverAccepted\nCHECK_DEADLOCK FALSE',
    loadModule(name) {
      const path = {SuspenseEnvironment:'environments', SuspenseContract:'contracts'}[name];
      if (path) return readFileSync(new URL('../../../public/' + path + '/' + name + '.tla', import.meta.url), 'utf8');
    },
  });
  expect(modelTraceAccepted(run)).toBe(true);
});
