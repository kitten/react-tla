import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { read } from '../checker/specs.mjs';
import { root } from './assets.mjs';
import { openPinnedFlightNode } from '../flight/shared/node-artifacts.mjs';

const cases = JSON.parse(read(join(root, 'src/models/data/incidents.json')));
const refresh = ['0130#b8', '0138#b6', 'R-096', 'R-157'];
const live = new Set([...refresh, 'R-092', 'R-100', 'R-158']);
const release = '19.3.1';
const commands = {
  'R-039': 'tree/l0/root-schedule/root-schedule.test.mjs',
  'R-158': 'kit/observed-frames.test.mjs',
  'R-207': 'tree/l3/test-selectors/selectors.test.mjs',
  'R-217': 'tree/l0/request-cache/request-cache.test.mjs',
  'R-236': 'tree/l0/element-inputs/inputs.test.mjs',
  'R-237': 'conformance/observations/store-seal/dom-witnesses.test.mjs',
  'R-242': 'tree/l4/flight-observations/flight-observations.test.mjs',
  'R-250': 'conformance/observations/store-seal/dom-witnesses.test.mjs',
  'R-291': 'tree/l3/test-output/test-output.test.mjs',
  'R-334': 'tree/l3/compiler-health/compiler-health.test.mjs',
  'R-336': 'tree/l3/compiler-tools/compiler-tools.test.mjs',
  'R-348': 'tree/l0/compiler-tools/compiler.test.mjs',
  'R-351': 'tree/l0/compiler-tools/compiler.test.mjs',
  'R-352': 'tree/l0/compiler-tools/compiler.test.mjs',
};

function record(id) {
  if (!Object.hasOwn(cases, id)) throw new Error('Unknown incident ' + id);
  return cases[id];
}

function checkout(id, source) {
  if (commands[id]) return 'pnpm exec vitest run ' + commands[id];
  if (refresh.includes(id)) return 'pnpm flight pin-refresh --mode production -- ' + source + ' .react';
  if (id === 'R-093') return 'pnpm flight collection-row-boundary --mode production -- .react';
  const target = source === 'main' ? 'pin' : 'release';
  return 'NODE_ENV=production pnpm exec node ' + cases[id].runner + ' ' + target + (id === 'R-092' ? ' forward' : '');
}

const releaseFlight = { react: release, 'react-dom': release, 'react-server-dom-webpack': release };
const installed = (id, source) => live.has(id) && (source === 'release' || !['R-092', 'R-158'].includes(id));

function route(id, source, mode) {
  const checkoutCommand = checkout(id, source);
  const available = installed(id, source);
  const dependencies = !available || source === 'main' ? {} :
    id === 'R-158' ? { react: release, 'react-dom': release } : releaseFlight;
  const requires = !available
    ? 'Source checkout only with test dependencies and the indicated prepared builds'
    : source === 'main'
      ? 'Prepared React and Flight builds at react.sha in .react under the current directory'
      : Object.entries(dependencies).map(([name, version]) => name+'@'+version).join(' ');
  const run = "import { reproduceIncident } from 'react-tla/models'; " +
    "const result = await reproduceIncident('" + id + "', {source:'" + source + "',mode:'" + mode + "'}); " +
    "console.log(result); if (!result.matched) process.exitCode = 1";
  return {
    installed: available, availability: available ? 'installed' : 'source checkout only',
    command: available ? 'pnpm exec node --input-type=module -e "' + run + '"' : checkoutCommand,
    checkoutCommand, requires, source, mode, dependencies: { ...dependencies },
  };
}

export function replayLadder() {
  return Object.entries(cases).map(([id, data]) => {
    const releaseAvailable = !['R-039', 'R-093', 'R-217', 'R-236', 'R-237', 'R-242'].includes(id);
    const entry = structuredClone(data);
    for (const report of entry.reports ?? []) report.availability = 'source checkout only';
    return {
      id, ...entry, offline: 'normalized observations',
      runnerAvailability: live.has(id) ? 'installed' : 'source checkout only',
      release: releaseAvailable ? route(id, 'release', data.mode) : null,
      main: route(id, 'main', data.mode),
    };
  });
}

// Compare the complete normalized observation and its paired control. This
// operation never imports a renderer, runs the producer or credits the gate.
export function gradeIncident(id, capture = record(id).capture) {
  const expected = record(id).capture;
  const observed = isDeepStrictEqual(capture?.observed, expected.observed);
  const control = isDeepStrictEqual(capture?.control, expected.control);
  return { id, origin: 'offline', observed, control, matched: isDeepStrictEqual(capture, expected) };
}

function requireRelease(id, manifest) {
  const load = createRequire(manifest);
  for (const [name, version] of Object.entries(releaseFlight)) {
    let installed;
    try {
      installed = load(name + '/package.json').version;
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
    if (installed !== version) throw new Error(id + ' requires ' + name + '@' + version + ' from ' + manifest);
  }
}

function project(id, result) {
  switch (id) {
    case 'R-100': {
      const [before, observed, after, , isolated] = result.samples;
      return { observed, control: [before, after, isolated] };
    }
    case 'R-092': {
      const { schedules } = result.deferredCut;
      const orders = flag => schedules.filter(row => row.entryAlias === flag).map(row => row.order);
      return { observed: orders(false), control: orders(true) };
    }
    case '0130#b8': return { observed: result.r64[0], control: result.r64[1] };
    case '0138#b6': return { observed: result.r65[1], control: result.r65[0] };
    case 'R-096': return { observed: result.r96[0], control: result.r96[1] };
    case 'R-157': return { observed: result.strings.find(row => row.name === 'large-lone') };
  }
}

export async function reproduceIncident(id, { source = 'release', mode = 'production',
  manifest = resolve('package.json'), artifacts = resolve('.react') } = {}) {
  const { capture, runner } = record(id);
  if (!['release', 'main'].includes(source) || !['development', 'production'].includes(mode)) {
    throw new TypeError('Choose release or main and development or production');
  }
  if (!installed(id, source)) {
    throw new Error('Use a prepared checkout for ' + id + ' with ' + checkout(id, source));
  }
  if (mode !== 'production' && refresh.includes(id) && id !== 'R-157') {
    throw new Error(id + ' requires production mode');
  }
  let observation;
  if (id === 'R-158') {
    const { replay } = await import('../../kit/replay/explore.mjs');
    const [run] = await Array.fromAsync(replay({ source, mode, hostMode: 'mutation' }, [capture.input]));
    observation = { observed: run.events.filter(e => e.event === 'host:queue-publication').map(e => e.value) };
  } else {
    const released = source === 'release';
    const location = resolve(released ? manifest : artifacts);
    if (released) requireRelease(id, location);
    else openPinnedFlightNode(location);
    let args;
    if (id === 'R-100') args = [join(root, runner), released ? 'release' : 'pin', 'client', location];
    else if (id === 'R-092') args = [join(root, runner), 'release', 'forward', location];
    else args = [...(released ? ['--conditions=react-server'] : []), join(root, runner), source,
      resolve(artifacts), ...(released ? [location] : [])];
    const result = JSON.parse(execFileSync(process.execPath, args, {
      env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8', timeout: 30000, maxBuffer: 16 * 1024 * 1024,
    }));
    observation = project(id, result);
  }
  const expected = id === 'R-157' && source === 'main' ? capture.control : capture.observed;
  const matched = isDeepStrictEqual(observation.observed, expected) &&
    (Object.hasOwn(observation, 'control') ? isDeepStrictEqual(observation.control, capture.control)
      : id === 'R-157' || id === 'R-158');
  return { id, origin: 'fresh', source, mode, matched, ...observation };
}
