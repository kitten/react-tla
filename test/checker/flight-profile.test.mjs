import {expect, test} from 'vitest';
import {assertFlightProfile} from '../../src/flight/shared/profile-verdict.mjs';

const drained = '2 states generated, 2 distinct states found, 0 states left on queue.';
const pass = 'Model checking completed. No error has been found.\n' + drained;
const violation = [
  'Error: Invariant Ready is violated.',
  'Error: The behavior up to this point is:',
  'State 1: <Initial predicate>', 'x = 0',
  'State 2: <Advance>', 'x = 1', drained, 'Finished in 00s',
].join('\n');

test('standalone Flight profiles require the final nonempty drained search', () => {
  const check = (log, result = {status: 0}) => assertFlightProfile(result, log, 'INVARIANT Ready', null, 'baseline');
  check(pass);
  for (const bad of [pass.split('\n')[0], pass + '\nError: aborted',
    pass.replaceAll('2 ', '0 '), pass + '\n' + drained.replace('0 states left', '1 states left')]) {
    expect(() => check(bad)).toThrow();
  }
  expect(() => check(pass, {status: 0, signal: 'SIGTERM'})).toThrow();
  expect(() => check(pass, {status: 0, error: new Error('timeout')})).toThrow();
});

test('standalone Flight controls need the configured property, diagnostic and exit together', () => {
  const check = (log, status = 12, cfg = 'INVARIANT Ready', expected = 'Ready') =>
    assertFlightProfile({status}, log, cfg, expected, 'control');
  check(violation);
  for (const bad of [violation.replace('State 2', 'State 4'), violation.replace('x = 1', ''),
    violation.replace('State 2: <Advance>\nx = 1\n', ''), 'Finished in 00s\n' + violation.split('Finished')[0]]) {
    expect(() => check(bad)).toThrow();
  }
  expect(() => check(violation, 13)).toThrow();
  expect(() => check(violation, 12, 'PROPERTY Ready')).toThrow();
  for (const bad of [violation.replace('Ready', 'NotReady'), 'Error: unrelated\n' + violation,
    pass + '\n' + violation, violation.replace('x = 0', ''), violation.split('Finished')[0]]) {
    expect(() => check(bad)).toThrow();
  }
  const action = violation.replace('Invariant Ready', 'Action property line 1, col 2 to line 3, col 4 of module Guard');
  check(action, 13, 'PROPERTY Refines', 'action Guard');
  expect(() => check(action, 13, 'PROPERTIES Refines Other', 'action Guard')).toThrow();
  expect(() => check(action, 13, 'PROPERTY Refines', 'action Other')).toThrow();
  expect(() => check(action, 13, 'PROPERTY Refines', 'Refines')).toThrow();
  const multiple = violation.replace('Invariant Ready is', 'Temporal properties Start and Ready were')
    .replace('The behavior up to this point is', 'The following behavior constitutes a counter-example')
    .replace(drained, 'State 3: Stuttering\n' + drained);
  check(multiple, 13, 'PROPERTIES Start Ready');
  expect(() => check(action.replace('line 1, col 2', 'line foo'), 13, 'PROPERTY Refines', 'action Guard')).toThrow();
  expect(() => check(multiple, 13, 'PROPERTY Ready')).toThrow();
  expect(() => check(multiple.replace('0 states left', '1 states left'), 13, 'PROPERTIES Start Ready')).toThrow();
  const stale = multiple.replace('Temporal properties Start and Ready were', 'Temporal property Other was');
  expect(() => check(stale, 13, 'PROPERTY Complete', 'Complete')).toThrow();
  expect(() => check(multiple, 13, 'PROPERTIES Start Other', 'Other')).toThrow();
});
