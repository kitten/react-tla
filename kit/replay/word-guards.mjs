import { readFileSync } from 'node:fs';
import { engine } from '../../scripts/specs.mjs';

const config = [
  'INIT InputInit',
  'NEXT InputNext',
  'CHECK_DEADLOCK FALSE',
  'INVARIANT NoInvalidWordCompletes',
  '',
].join('\n');

const checked = new Map();

// Model check with everystate, or with the tla-ts 0.0.10 API under
// REACT_TLA_ENGINE=legacy. Both report a violated invariant as
// invariant-violation.
async function run(root, modules) {
  if (engine === 'legacy') {
    const { check } = await import('tla-ts-legacy');
    const result = await check({
      source: modules[root], config, workers: 1, loadModule: (name) => modules[name],
    });
    return { status: result.status, detail: result.failure?.message ?? JSON.stringify(result.violation ?? '') };
  }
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
