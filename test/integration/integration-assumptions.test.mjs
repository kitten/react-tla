import '../../scripts/integration/benchmarks/engines.mjs';
import { check } from 'everystate';
import { expect, test } from 'vitest';
import { assumptionChecks } from '../../src/integration/integration-assumptions.mjs';
import { machine, profile } from '../../src/integration/integration-profiles.mjs';

test('Flight checks its client assumptions through the concrete slot binding', () => {
  const sources = new Map();
  const bridge = machine(profile('FlightSuspenseBridge'), sources, new Map());
  const original = sources.get('FlightClientContract');
  for (const [guard, status] of [
    ['MaxSlots = 2', 'ok'],
    ['MaxSlots = 3', 'assumption'],
    ['FALSE', 'assumption'],
  ]) {
    const changed = original.replace('ASSUME MaxSlots', 'ASSUME ' + guard + ' /\\ MaxSlots');
    sources.set('FlightClientContract', changed);
    const [probe] = assumptionChecks(bridge, sources);
    expect(sources.get('FlightClientContract')).toBe(changed);
    expect(check(probe).result).toMatchObject({ status, exit: status === 'ok' ? 0 : 10 });
  }
});

function nested(binding) {
  const sources = new Map(
    Object.entries({
      LimitRule: String.raw`---- MODULE LimitRule ----
EXTENDS Naturals
CONSTANT Limit
ASSUME /\ Limit \in Nat
       /\ Limit <= 3
ASSUME NonZero == Limit > 0
====`,
      Inherited: `---- MODULE Inherited ----
EXTENDS LimitRule
====`,
      Middle: `---- MODULE Middle ----
EXTENDS Naturals
CONSTANT Input
Child == INSTANCE Inherited WITH Limit <- Input + 1
====`,
      Top: `---- MODULE Top ----
VARIABLE n
First == INSTANCE Middle WITH Input <- 1
${binding}
====`,
    }),
  );
  return assumptionChecks({ name: 'Top', cfg: { rawConstants: [] }, variables: ['n'] }, sources)[0];
}

test('all paths through two instances of the same module retain inherited assumptions', () => {
  const valid = nested('Second == INSTANCE Middle WITH Input <- 2');
  expect(check(valid).result).toMatchObject({ status: 'ok', distinct: 1 });
  const invalid = nested('Second == INSTANCE Middle WITH Input <- 3');
  expect(check(invalid).result).toMatchObject({ status: 'assumption', exit: 10 });
  const zero = nested('Second == INSTANCE Inherited WITH Limit <- 0');
  expect(check(zero).result).toMatchObject({ status: 'assumption', exit: 10 });
});

test('a state-dependent substitution cannot be validated by the dummy initial value', () => {
  const unresolved = nested('Second == INSTANCE Middle WITH Input <- n');
  expect(check(unresolved).result.status).toBe('error');
});

test('an unaddressable assumption cannot be silently skipped', () => {
  expect(() => nested('Second == INSTANCE Missing')).toThrow(/Missing assumption source/);
  expect(() => nested('LOCAL Second == INSTANCE Middle WITH Input <- 4')).toThrow(
    /Unsupported assumption binding/,
  );
  expect(() => nested('Second(k) == INSTANCE Middle WITH Input <- k')).toThrow(
    /Unsupported assumption binding/,
  );
  expect(() =>
    nested('Local == LET X == INSTANCE Middle WITH Input <- 4 IN X!Child!NonZero'),
  ).toThrow(/Unsupported assumption scope/);
});
