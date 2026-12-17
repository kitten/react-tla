import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {expectDispatch} from './conformance.mjs';

const script = fileURLToPath(new URL('./conformance.mjs', import.meta.url));

test('the dispatch oracle keeps NaN, signed zero, lanes, and render-phase apart', () => {
  expect(expectDispatch('event', 'eqNum', 'none')).toEqual({
    eager: true, entered: false, published: false, value: 'one',
  });
  expect(expectDispatch('event', 'nanNan', 'none').eager).toBe(true);
  expect(expectDispatch('event', 'negPos', 'none')).toMatchObject({
    eager: false, entered: true, published: true, value: 'pos0',
  });
  expect(expectDispatch('event', 'posNeg', 'none').value).toBe('neg0');
  expect(expectDispatch('event', 'eqNum', 'lane')).toEqual({
    eager: false, entered: true, published: false, value: 'one',
  });
  expect(expectDispatch('event', 'upEq', 'queued')).toEqual({
    eager: false, entered: true, published: true, value: 'nine',
  });
  expect(expectDispatch('layout', 'zeroZero', 'none').eager).toBe(true);
  expect(expectDispatch('passive', 'eqNum', 'queued')).toMatchObject({
    eager: false, published: false, value: 'one',
  });
  expect(expectDispatch('render', 'eqNum', 'none')).toEqual({
    eager: false, entered: true, published: true, value: 'one',
  });
  expect(expectDispatch('render', 'upNeq', 'queued').value).toBe('ten');
});

test.each([
  ['main', 'development', 'mutation'],
  ['main', 'production', 'mutation'],
  ['main', 'production', 'persistence'],
  ['release', 'development', 'mutation'],
  ['release', 'production', 'mutation'],
  ['release', 'production', 'persistence'],
])('useState bailout trace %s %s %s', (source, mode, hostMode) => {
  const result = spawnSync(process.execPath, [script, source, mode, hostMode], {
    env: {...process.env, NODE_ENV: mode},
    encoding: 'utf8',
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain('"cells":110');
});
