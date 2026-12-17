import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {expect, test} from 'vitest';
import {expectContext, expectDeferred, expectOptimistic, expectReducer} from './equality-conformance.mjs';

const script = fileURLToPath(new URL('./equality-conformance.mjs', import.meta.url));

test('the reducer oracle renders an Object.is value and does not publish it', () => {
  expect(expectReducer('event', 'eqNum', 'none')).toEqual({
    eager: false, entered: true, published: false, value: 'one',
  });
  expect(expectReducer('event', 'nanNan', 'none').published).toBe(false);
  expect(expectReducer('event', 'negPos', 'none')).toMatchObject({
    eager: false, entered: true, published: true, value: 'pos0',
  });
  expect(expectReducer('event', 'posNeg', 'none').value).toBe('neg0');
  expect(expectReducer('event', 'eqNum', 'lane').published).toBe(false);
  expect(expectReducer('event', 'upEq', 'queued')).toEqual({
    eager: false, entered: true, published: true, value: 'nine',
  });
  expect(expectReducer('render', 'eqNum', 'none')).toEqual({
    eager: false, entered: true, published: true, value: 'one',
  });
});

test('the deferred, optimistic, and context oracles keep NaN and signed zero apart', () => {
  expect(expectDeferred('urgent', 'nanNan')).toEqual({shown: 'NaN', follow: false, final: 'NaN'});
  expect(expectDeferred('urgent', 'negPos')).toEqual({shown: 'neg0', follow: true, final: 'pos0'});
  expect(expectDeferred('background', 'posNeg')).toEqual({shown: 'neg0', follow: false, final: 'neg0'});
  expect(expectOptimistic('none', 'nanNan')).toEqual({ran: false, shown: 'NaN'});
  expect(expectOptimistic('keep', 'negPos')).toEqual({ran: true, shown: 'pos0'});
  expect(expectOptimistic('replace', 'eqNum')).toEqual({ran: false, shown: 'nine'});
  expect(expectOptimistic('replace', 'negPos')).toEqual({ran: true, shown: 'nine'});
  expect(expectContext('nanNan')).toEqual({ran: false, reading: 'NaN'});
  expect(expectContext('negPos')).toEqual({ran: true, reading: 'pos0'});
  expect(expectContext('zeroZero')).toEqual({ran: false, reading: 'pos0'});
});

test.each([
  ['reducer', 'main', 'development', 'mutation', '"cells":110'],
  ['reducer', 'main', 'production', 'mutation', '"cells":110'],
  ['reducer', 'main', 'production', 'persistence', '"cells":110'],
  ['reducer', 'release', 'development', 'mutation', '"cells":110'],
  ['reducer', 'release', 'production', 'mutation', '"cells":110'],
  ['reducer', 'release', 'production', 'persistence', '"cells":110'],
  ['deferred', 'main', 'development', 'mutation', '"cells":16'],
  ['deferred', 'main', 'production', 'mutation', '"cells":16'],
  ['deferred', 'release', 'development', 'mutation', '"cells":16'],
  ['deferred', 'release', 'production', 'mutation', '"cells":16'],
  ['optimistic', 'main', 'development', 'mutation', '"cells":24'],
  ['optimistic', 'main', 'production', 'mutation', '"cells":24'],
  ['optimistic', 'release', 'development', 'mutation', '"cells":24'],
  ['optimistic', 'release', 'production', 'mutation', '"cells":24'],
  ['context', 'main', 'development', 'mutation', '"cells":8'],
  ['context', 'main', 'production', 'mutation', '"cells":8'],
  ['context', 'release', 'development', 'mutation', '"cells":8'],
  ['context', 'release', 'production', 'mutation', '"cells":8'],
])('equality trace %s %s %s %s', (which, source, mode, hostMode, cells) => {
  const result = spawnSync(process.execPath, [script, which, source, mode, hostMode], {
    env: {...process.env, NODE_ENV: mode},
    encoding: 'utf8',
  });
  expect(result.status, result.stderr || result.stdout).toBe(0);
  expect(result.stdout).toContain(cells);
});
