import { readFileSync } from 'node:fs';
import '../../src/checker/specs.mjs'; // Reject obsolete engine requests at the same boundary as the CLI.

const config = [
  'INIT InputInit',
  'NEXT InputNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANT NoInvalidWordCompletes',
  '',
].join('\n');

const checked = new Map();

async function run(root, modules) {
  const { checkAsync } = await import('everystate');
  const { result } = await checkAsync({ root, modules, config });
  const status = { ok: 'success', invariant: 'invariant-violation' }[result.status] ?? result.status;
  return { status, detail: [result.name, result.message].filter(Boolean).join(': ') };
}

export async function verifyDisabledWords(leaf, model, input, rejected) {
  if (!rejected.length) return;
  const key = JSON.stringify([leaf, rejected]);
  if (checked.has(key)) return;
  const directory = new URL(`../../tree/l0/${leaf}/`, import.meta.url);
  const load = (name) => readFileSync(new URL(`${name}.tla`, directory), 'utf8');
  const words = rejected.map((word) => `<<${word.map((symbol) => JSON.stringify(symbol)).join(', ')}>>`);
  const observation = `---- MODULE GeneratedWords ----\nWords == {${words.join(',\n')}}\n====\n`;
  const result = await run(input, { [input]: load(input), [model]: load(model), GeneratedWords: observation });
  if (result.status !== 'success') {
    throw new Error(`${leaf} invalid-word check: ${result.status} ${result.detail}`);
  }
  checked.set(key, true);
}
