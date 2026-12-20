import { expect, test } from 'vitest';
import { compile } from '../../src/models/run/generate.mjs';

const counter = `
/** @noDeadlock */
type Snapshot = { n: number; saved: number };
let n = 0;
let saved = 0;
const advance = () => n + 1;
export const step = (save: boolean) => {
  if (n >= 2) return;
  n = advance();
  if (save) saved = advance();
};
export const Bounded = () => n <= 2;
/** @always */
export const Increases = (before: Snapshot) => n >= before.n;
/** @actionConstraint */
export const Within = (before: Snapshot) => saved <= before.n + 2;
`;

test('generates guarded transitions with sequential reads, branch framing and snapshot checks', () => {
  const { name, source, config } = compile(counter, 'counter.ts');
  expect(name).toBe('Counter');
  expect(source).toContain('/\\ ~(n >= 2)');
  expect(source).toContain("saved' = advance + 1");
  expect(source).toContain('UNCHANGED <<saved>>');
  expect(source).toContain('\\E save \\in BOOLEAN : step(save)');
  expect(source).toContain("[][n' >= n]_vars");
  expect(source).toContain("saved' <= (n + 2)");
  expect(config).toBe([
    'SPECIFICATION Spec', 'INVARIANTS Bounded', 'PROPERTIES Increases',
    'ACTION_CONSTRAINTS Within', 'CHECK_DEADLOCK FALSE',
  ].join('\n'));
  const mutant = compile(counter.replace('n + 1', 'n - 1'), 'counter.ts');
  expect(mutant.source).toContain("saved' = advance - 1");
});

test('derives finite domains and converts sequence callback indices to zero-based positions', () => {
  const { source } = compile(`
    type Key = "a" | "b";
    let first: 0 | 1;
    let used = new Set<Key>();
    const keys: Key[] = ["a", "b"];
    export const choose = (subset: Set<Key>) => { first = first === 0 ? 1 : 0; used = subset; };
    export const Present = () => keys.every((key, i) => i !== first || used.has(key));
  `, 'keys.ts');
  expect(source).toContain('first \\in {0, 1}');
  expect(source).toContain('subset \\in SUBSET {"a", "b"}');
  expect(source).toContain('\\A index \\in DOMAIN keys : ((index - 1) # first) \\/ (keys[index] \\in used)');
});

test('emits recursive helper declarations and keeps shadowed parameters distinct', () => {
  const { source } = compile(`
    let n = 0;
    const sum = (n: number): number => n === 0 ? 0 : n + sum(n - 1);
    export const compute = (i: 1 | 2) => { n = sum(i); };
    export const Small = () => n <= 3;
  `, 'sums.ts');
  expect(source).toContain('RECURSIVE sum(_)');
  expect(source).toContain('sum(n_1) ==\n  IF n_1 = 0 THEN 0 ELSE n_1 + sum(n_1 - 1)');
  expect(source).toContain("n' = sum(i)");
});

test('rejects TypeScript names that break TLA+ parsing or lose a configured property', () => {
  expect(() => compile(counter.replace('Bounded', 'CASE'), 'counter.ts')).toThrow(/CASE/);
  expect(() => compile(counter.replace('Bounded', 'PROPERTIES'), 'counter.ts')).toThrow(/Counter: invariants/);
});

test.each([
  ['save: boolean', 'save: number'],
  ['if (n >= 2)', 'if (n)'],
  ['n = advance()', 'n++'],
  ['n = advance()', 'n = Math.random()'],
  ['n = advance()', 'n = "text"'],
  ['@always', '@unknown'],
  ['n + 1', 'n * 2'],
])('fails closed on unsupported input %s → %s', (find, replace) => {
  expect(() => compile(counter.replace(find, replace), 'counter.ts')).toThrow(/counter\.ts:\d+/);
});
