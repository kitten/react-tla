import { readFileSync } from 'node:fs';
import { check } from 'tla-ts';

const config = [
  'INIT InputInit',
  'NEXT InputNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANT NoInvalidWordCompletes',
  '',
].join('\n');

const checked = new Map();

export async function verifyDisabledWords(leaf, model, input, rejected) {
  if (!rejected.length) return;
  const key = JSON.stringify([leaf, rejected]);
  if (checked.has(key)) return;
  const directory = new URL(`../tree/l0/${leaf}/`, import.meta.url);
  const load = (name) => readFileSync(new URL(`${name}.tla`, directory), 'utf8');
  const words = rejected.map((word) => `<<${word.map((symbol) => JSON.stringify(symbol)).join(', ')}>>`);
  const observation = `---- MODULE GeneratedWords ----\nWords == {${words.join(',\n')}}\n====\n`;
  const result = await check({
    source: load(input), config, workers: 1,
    loadModule: (name) => ({ [model]: () => load(model), GeneratedWords: () => observation })[name]?.(),
  });
  if (result.status !== 'success') {
    throw new Error(`${leaf} invalid-word check: ${result.status} ${result.failure?.message ??
      JSON.stringify(result.violation ?? '')}`);
  }
  checked.set(key, true);
}
