import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { flightCases, flightCommand } from './command.mjs';
import { readFlightPin } from './shared/node-artifacts.mjs';

export function compareFlight(artifacts) {
  const reports = [];
  for (const mode of ['development', 'production']) {
    for (const source of ['main', 'release']) {
      const { executable, argv, env } = flightCommand(flightCases.get('pin-refresh'),
        [source, resolve(artifacts)], { mode });
      // Resolve the caller's isolated dependencies for the release side.
      if (source === 'release') argv.push(resolve('package.json'));
      const result = execFileSync(executable, argv, {
        env, encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'inherit'],
      });
      reports.push({ source, mode, ...JSON.parse(result) });
    }
  }
  return { pin: readFlightPin(), release: '19.3.1', ruling: 'R-157', reports };
}
