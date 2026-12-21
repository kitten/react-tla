import { expect, test } from 'vitest';
import { tlaHostValue, tlaHostTuple, tlaTraceValue } from '../../kit/host-replay.mjs';
import { check, parseValue } from '../../src/models/engine/model-check.mjs';

const tuple = (...range) => ({ kind: 'Function', domain: range.map((_, i) => i + 1), range, functionClass: 'tuple' });

test('everystate value text parses to the tla-ts value shape', () => {
  expect(parseValue('<<<<"a", "b">>, <<>>>>')).toEqual(tuple(tuple('a', 'b'), tuple()));
  expect(parseValue('[q |-> "z", p |-> -1]'))
    .toEqual({ kind: 'Function', domain: ['p', 'q'], range: [-1, 'z'], functionClass: 'record' });
  expect(parseValue('{TRUE, FALSE}')).toEqual({ kind: 'Set', elements: [true, false] });
  expect(parseValue('(1 :> "a" @@ 2 :> m1)'))
    .toEqual({ kind: 'Function', domain: [1, 2], range: ['a', { kind: 'ModelValue', name: 'm1' }], functionClass: undefined });
  expect(() => parseValue('<<1')).toThrow();
});

const model = (name) => `---- MODULE ${name} ----
EXTENDS Naturals, Sequences, Bound
VARIABLES x, log
Init == x = 0 /\\ log = <<>>
Next == x < Limit /\\ x' = x + 1 /\\ log' = Append(log, <<"t", x>>)
Small == x < Limit
====`;
const options = {
  source: model('Counter'), config: 'INIT Init\nNEXT Next\nCHECK_DEADLOCK FALSE\nINVARIANT Small\n', workers: 1,
  loadModule: (name) => name === 'Bound' ? '---- MODULE Bound ----\nLimit == 2\n====' : undefined,
};

test('a violation reports its name, counts and last state', async () => {
  const result = await check(options);
  expect(result.status).toBe('invariant-violation');
  expect(result.violation.name).toBe('Small');
  expect([result.generatedStates, result.distinctStates]).toEqual([3, 3]);
  const state = result.violation.trace.at(-1).state;
  expect(state.x).toBe(2);
  expect(state.log.range.map((entry) => entry.range)).toEqual([['t', 0], ['t', 1]]);
});

test('worker replay follows only active module imports, including transitive ones', async () => {
  const requested = [];
  const source = options.source.replace(', Bound', ', (* INSTANCE Ghost *) Bound\nLabel == "INSTANCE Ghost"');
  const result = await check({ ...options, source, loadModule(name) {
    requested.push(name);
    if (name === 'Bound') return '---- MODULE Bound ----\nEXTENDS (* bound *) Count\n====\nINSTANCE Ghost';
    if (name === 'Count') return '---- MODULE Count ----\nLimit == 2\n====';
  } });
  expect(requested).not.toContain('Ghost');
  expect(result.status).toBe('invariant-violation');
  expect(result.violation.name).toBe('Small');
  expect(result.distinctStates).toBe(3);
});

test('rejects a request to switch checkers', async () => {
  await expect(check({ ...options, legacy: 'test' })).rejects.toThrow(/legacy checker/);
});

test('a module that does not resolve throws', async () => {
  await expect(check({ ...options, loadModule: () => undefined })).rejects.toThrow();
});

test('an evaluation error is a failure, not a throw', async () => {
  const result = await check({ ...options, source: options.source.replace('x < Limit /\\', 'x < Limit /\\ log[5] = 0 /\\') });
  expect(result.status).toBe('error');
  expect(result.failure.message).toBeTruthy();
});

test('an inconsistent initial predicate cannot satisfy every invariant vacuously', async () => {
  const result = await check({ ...options, source: options.source.replace('x = 0', 'x \\in {}') });
  expect(result.distinctStates).toBe(0);
  expect(result.status).toBe('error');
  expect(result.failure.message).toContain('nonempty');
});

test('a counterexample preserves control characters and literal escape sequences separately', async () => {
  const value = 'a\nb\tc\rd\fe\\n"';
  const source = model('Counter').replace('log = <<>>', 'log = <<' + JSON.stringify(value) + '>>');
  const result = await check({ ...options, source });
  expect(result.status).toBe('invariant-violation');
  expect(result.violation.trace[0].state.log.range).toEqual([value]);
});

test('observation strings round trip or reject unsupported TLA+ escapes before checking', async () => {
  const values = ['\n\t\r\f', '\\b', '\\u0000', '\\', '"', '🍐'];
  for (const render of [tlaTraceValue, tlaHostTuple, tlaHostValue]) {
    for (const bad of ['\b', '\0', '\v', '\x1f', '\ud800', '\udfff'])
      expect(() => render([bad])).toThrow('Unsupported character');
    const source = model('Counter').replace('log = <<>>', () => 'log = ' + render(values));
    const result = await check({ ...options, source });
    expect(result.violation.trace[0].state.log.range).toEqual(values);
  }
});
