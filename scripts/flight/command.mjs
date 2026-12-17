import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
export const flightCases = new Map(manifest.cases.map((entry) => [entry.id, entry]));

// Use the same argument vectors for proof lookup and the focused sweep.
export function traceCommands(entry) {
  if (entry.mode !== 'external') return [[entry.id]];
  const selections = entry.id === 'action-result' ? [['--', 'pin', '.'], ['--', 'release', '.']] : [[]];
  return selections.flatMap(args => entry.modes.map(mode => [entry.id, '--mode', mode, ...args]));
}

export function flightCommand(entry, args, { mode, extraNodeArgs = [] } = {}) {
  const script = join(root, 'scripts', entry.script);
  const shell = entry.script.endsWith('.sh');
  const nodeArgs = args[0] === 'release' && entry.releaseNodeArgs
    ? entry.releaseNodeArgs : entry.nodeArgs ?? [];
  return {
    executable: shell ? 'sh' : process.execPath,
    argv: [...(shell ? [] : [...nodeArgs, ...extraNodeArgs]), script, ...(entry.scriptArgs ?? []), ...args],
    cwd: root,
    env: { ...process.env, ...(mode && { NODE_ENV: mode }) },
  };
}

export function captureFlight(id, args) {
  const { executable, argv, cwd, env } = flightCommand(flightCases.get(id), args,
    { extraNodeArgs: ['--conditions=react-server'] });
  return Buffer.from(execFileSync(executable, argv, { cwd, env, encoding: 'utf8', timeout: 8000 }), 'base64');
}
