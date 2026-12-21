// Use everystate's WASM build on hosts without a packaged executable.
// The upstream WASM CLI is JSON-only and accepts no library directories.
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { basename, resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { libraryPaths, moduleSearch } from '../../checker/evidence.mjs';
import { moduleImports } from '../../checker/specs.mjs';

async function run(args) {
  const flags = [];
  while (args[0]?.startsWith('-DTLA-Library=')) flags.push(args.shift());
  const libraries = libraryPaths(flags);
  const [flag, count, configFlag, cfg, entry] = args;
  if (args.length !== 5 || flag !== '-workers' || !/^[1-9]\d*$/.test(count) || configFlag !== '-config') {
    throw new Error('Expected -workers N -config FILE MODULE.tla');
  }
  const root = basename(entry, '.tla');
  const find = moduleSearch(entry, process.cwd(), libraries);
  const files = [find(root) ?? resolve(entry)];
  const modules = Object.create(null);
  for (const file of files) {
    const name = basename(file, '.tla');
    if (Object.hasOwn(modules, name)) continue;
    modules[name] = readFileSync(file, 'utf8');
    for (const dep of moduleImports(modules[name])) {
      const path = find(dep);
      if (path) files.push(path);
    }
  }
  const config = readFileSync(cfg, 'utf8');
  const worker = new Worker(new URL('./everystate-worker.mjs', import.meta.url), { execArgv: [], resourceLimits: { stackSizeMb: 256 } });
  try {
    worker.postMessage({ id: 1, input: { root, modules, config } });
    const [{ error, out }] = await once(worker, 'message');
    if (error) {
      console.error('Error: ' + error.message);
      return error.exit ?? 255;
    }
    const { result: r, model } = out;
    const temporal = r.status === 'liveness';
    if (r.status === 'ok') console.log('Model checking completed. No error has been found.');
    else if (r.status === 'invariant-init') console.log('Error: Invariant ' + r.name + ' is violated by the initial state:');
    else if (['invariant', 'action-property', 'liveness'].includes(r.status) && r.name) {
      const kind = temporal ? 'Temporal property' : r.status === 'invariant' ? 'Invariant' : 'Action property';
      console.log('Error: ' + kind + ' ' + r.name + (temporal ? ' was' : ' is') + ' violated.');
      console.log(temporal ? 'Error: The following behavior constitutes a counter-example:' : 'Error: The behavior up to this point is:');
    } else console.error('Error: ' + r.status + ' ' + (r.message ?? r.name ?? ''));
    for (const [i, step] of (r.trace ?? []).entries()) {
      console.log('State ' + (i + 1) + ': <' + (step.action?.name ?? (i ? 'step' : 'Initial predicate')) + '>');
      for (const [j, v] of model.vars.entries()) console.log('/\\ ' + v.name + ' = ' + step.state[j]);
    }
    if (temporal && r.loopTo != null) console.log(r.loopTo < 0 ? 'Stuttering' : 'Back to state ' + (r.loopTo + 1));
    console.log(r.generated + ' states generated, ' + r.distinct + ' distinct states found, ' + r.queue + ' states left on queue.');
    return r.exit;
  } finally {
    await worker.terminate();
  }
}

console.log('everystate 0.4.13 (WebAssembly, one worker)');
process.exitCode = await run(process.argv.slice(2));
console.log('Finished in ' + Math.round(performance.now()) + 'ms');
