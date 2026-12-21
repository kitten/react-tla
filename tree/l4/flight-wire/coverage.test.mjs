import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { check } from '../../../src/models/engine/model-check.mjs';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
function loadModule(name) {
  const file = new URL(name + '.tla', import.meta.url);
  if (existsSync(file)) return readFileSync(file, 'utf8');
}

// Exhaust the unmodified properties before asking for a counterexample
// to the absence of the particular event that makes the check meaningful.
async function exercise(model, config, event) {
  const source = [
    '---- MODULE Coverage ----',
    'EXTENDS ' + model,
    'Missing == ~(' + event + ')',
    '====',
  ].join('\n');
  const baseline = await check({ source, config, loadModule });
  expect(baseline.status).toBe('success');
  expect(baseline.queuedStates).toBe(0);
  const witness = await check({ source, config: config + '\nINVARIANT Missing\n', loadModule });
  expect(witness.status).toBe('invariant-violation');
  expect(witness.violation.name).toBe('Missing');
}

for (const model of ['FlightOrdinaryHintsFlush', 'FlightIteratorHintsFlush']) {
  test(model + ' checks the regular entry limit with another hint queued', async () => {
    const config = read(model + '.cfg').replace('HDirect = {3}', 'HDirect = {1}');
    const entries = model === 'FlightOrdinaryHintsFlush' ? 'RPart' : 'RIds';
    await exercise(model, config, 'hq # <<>> /\\ fl = "end" /\\ Len(' + entries + '(sub)) = 1');
  });
}

for (const [profile, event] of [
  ['one-record', 'Records /\\ reg = "granted" /\\ slot = 1'],
  ['long-distinct', 'Long /\\ rows >= L!Rows!Writer /\\ rows < Last /\\ cells[2] = Pending'],
]) {
  test('FlightDemandRender checks readiness for ' + profile, async () => {
    const config = read('FlightDemandRender.cfg').replace('"hint"', '"' + profile + '"');
    await exercise('FlightDemandRender', config, event);
  }, 30_000);
}

test('FlightDemandRender rejects an invalid record reader focus for scalar delivery', async () => {
  const source = read('FlightDemandRender.tla').replace(
    'Profile <- IF Records THEN RenderProfile ELSE "mixed"',
    'Profile <- RenderProfile',
  );
  const result = await check({ source, config: read('FlightDemandRender.alt.cfg'), loadModule });
  expect(result.status).toBe('assumption-violation');
});
