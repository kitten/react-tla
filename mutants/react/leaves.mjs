import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../../', import.meta.url);
const reconciler = new URL('.react/source/build/node_modules/react-reconciler/cjs/', root);
const scheduler = new URL('.react/source/build/node_modules/scheduler/cjs/', root);
const modes = ['development', 'production'];

function plant(sourceDir, name, find, replace, directory, extension = 'js') {
  const output = new URL(directory, root);
  mkdirSync(output, { recursive: true });
  return modes.map((mode) => {
    const file = `${name}.${mode}.${extension}`;
    const original = readFileSync(new URL(`${name}.${mode}.js`, sourceDir), 'utf8');
    if (original.split(find).length !== 2) {
      throw new Error(`Expected one ${directory} site in ${mode}`);
    }
    const bundle = new URL(file, output);
    writeFileSync(bundle, original.replace(find, replace));
    return { mode, bundle: fileURLToPath(bundle) };
  });
}

export function makeLeafMutants() {
  return {
    lanes: plant(
      reconciler, 'react-reconciler',
      'nextTransitionUpdateLane <<= 1',
      'nextTransitionUpdateLane',
      '.react/mutants/lanes/',
    ),
    'root-schedule': plant(
      reconciler, 'react-reconciler',
      '0 === (suspendedLanes & 3) ||',
      'true ||',
      '.react/mutants/root-schedule/',
    ),
    scheduler: plant(
      scheduler, 'scheduler-unstable_mock',
      '!(currentTask.expirationTime > initialTime) ||',
      'false ||',
      '.react/mutants/scheduler/',
      'cjs',
    ),
  };
}
