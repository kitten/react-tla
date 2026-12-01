import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const checkout = new URL('.react/source/', root);
const reconciler = new URL('build/node_modules/react-reconciler/cjs/', checkout);
const output = new URL('.react/mutants/drop-replay-copy/', root);
const modes = ['development', 'production'];

export function makeMutants() {
  const pin = readFileSync(new URL('react.sha', root), 'utf8').trim();
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim();
  const built = readFileSync(new URL('.react/built.sha', root), 'utf8').trim();
  if (head !== pin || built !== pin) throw new Error('Mutants require a build of the pinned checkout');

  mkdirSync(output, { recursive: true });
  return modes.map((mode) => {
    const name = `react-reconciler.${mode}.js`;
    const original = readFileSync(new URL(name, reconciler), 'utf8');
    const start = original.indexOf('function updateReducerImpl(');
    const end = original.indexOf('function rerenderReducer(', start);
    if (start < 0 || end < 0) throw new Error('Missing hook reducer boundaries in pinned bundle');
    const body = original.slice(start, end);
    const clone = /\(newBaseQueueLast = newBaseQueueLast\.next =\s*\{\s*lane: 0,\s*revertLane: 0,\s*gesture: null,\s*action: update\.action,\s*hasEagerState: update\.hasEagerState,\s*eagerState: update\.eagerState,\s*next: null\s*\}\)/g;
    if ([...body.matchAll(clone)].length !== 1) {
      throw new Error(`Expected one hook replay copy in ${mode}`);
    }
    const bundle = new URL(name, output);
    writeFileSync(bundle, original.slice(0, start) + body.replace(clone, 'void 0') + original.slice(end));
    return { mode, sha: pin, bundle: fileURLToPath(bundle) };
  });
}
