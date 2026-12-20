import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { tlaTraceValue as tla } from '../../../kit/host-replay.mjs';
import { replay } from '../store-registration/trace.mjs';

const capture = fileURLToPath(new URL('./capture.mjs', import.meta.url));
const builds = ['main', 'release'].flatMap(source =>
  ['development', 'production'].map(mode => ({ source, mode })));

function pathSegments(key) {
  const segments = { '0': 'Index0', '1': 'Index1', '$': 'ExplicitEmpty', '$1': 'ExplicitOne', '$-': 'ExplicitDash' };
  expect(key.startsWith('.')).toBe(true);
  return '<<' + key.slice(1).split(':').map(part => {
    expect(Object.hasOwn(segments, part)).toBe(true);
    return segments[part];
  }).join(', ') + '>>';
}

function pathWord(scenario, frames) {
  return frames.flatMap(rows => {
    const observed = rows.map(({ path, epoch, value }) => {
      expect(value).toBe(11);
      return `<<<<${pathSegments(path)}, "row">>, ${epoch}>>`;
    });
    return [
      `Submit("${scenario}")`,
      String.raw`Publish /\ visible'.children = <<${observed.join(', ')}>>`,
      'Layout',
    ];
  });
}

function refWord(scenario, frames) {
  return frames.flatMap(({ owner, host, mutation, layout, shown, value }) => [
    String.raw`Publish("${scenario}") /\ cell'.owner = ${owner} /\ cell'.value = ${value}
      /\ shown' = ${tla(shown)} /\ host' = ${tla(host)} /\ currentInstance' = ${tla(mutation)}`,
    String.raw`Finish /\ currentInstance' = ${tla(layout)}`,
  ]);
}

test.each(builds)('$source $mode projects sibling paths, dispatch and host identity', async ({ source, mode }) => {
  const traces = JSON.parse(execFileSync(process.execPath, [capture, source, mode], {
    env: { ...process.env, NODE_ENV: mode }, encoding: 'utf8',
  }));
  expect(traces.freshChild).toBe(2);
  for (const name of ['tags', 'deep']) {
    const run = (steps, accepted) => replay('CompositionChildPaths', `CONSTANT Cases = {"${name}"}`, steps, accepted);
    const frames = traces[name];
    expect(frames).toHaveLength(name === 'tags' ? 4 : 3);
    await run(pathWord(name, frames), true);
    const forged = structuredClone(frames);
    forged.at(-1).at(-1).epoch = frames[0].at(-1).epoch;
    await run(pathWord(name, forged).slice(0, -1), false);
  }
  for (const name of ['ordinary', 'replace', 'activity']) {
    const run = (steps, accepted) => replay('CompositionRefLifetimes', `CONSTANT Cases = {"${name}"}`, steps, accepted);
    const frames = traces[name];
    expect(frames).toHaveLength(name === 'activity' ? 6 : 5);
    await run(refWord(name, frames), true);
    const at = name === 'activity' ? 5 : 2;
    for (const change of [{ owner: name === 'replace' ? 3 : 1 }, { mutation: frames[at].layout }]) {
      const forged = structuredClone(frames.slice(0, at + 1));
      Object.assign(forged[at], change);
      await run(refWord(name, forged).slice(0, -1), false);
    }
  }
});
