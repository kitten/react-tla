import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const manifest = JSON.parse(readFileSync(new URL('../flight-cases.json', import.meta.url), 'utf8'));
export const flightCases = new Map(manifest.cases.map((entry) => [entry.id, entry]));

export function flightCommand(entry, args, { mode, extraNodeArgs = [] } = {}) {
  const script = join(root, 'scripts', entry.script);
  const shell = entry.script.endsWith('.sh');
  const nodeArgs = args[0] === 'release' && entry.releaseNodeArgs
    ? entry.releaseNodeArgs : entry.nodeArgs ?? [];
  return {
    executable: shell ? 'sh' : process.execPath,
    argv: [...(shell ? [] : [...nodeArgs, ...extraNodeArgs]), script, ...args],
    cwd: root,
    env: { ...process.env, ...(mode && { NODE_ENV: mode }), REACT_TLA_FLIGHT_DISPATCH: '1' },
  };
}

export function captureFlight(id, args) {
  const { executable, argv, cwd, env } = flightCommand(flightCases.get(id), args,
    { extraNodeArgs: ['--conditions=react-server'] });
  return Buffer.from(execFileSync(executable, argv, { cwd, env, encoding: 'utf8', timeout: 8000 }), 'base64');
}
