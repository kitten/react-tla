import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { everystatePackage } from '../scripts/specs.mjs';

const sha256 = text => createHash('sha256').update(text).digest('hex');
const checker = {
  engine: 'everystate',
  runtime: 'wasm',
  version: JSON.parse(readFileSync(join(everystatePackage, 'package.json'), 'utf8')).version,
  sha256: sha256(readFileSync(join(everystatePackage, 'wasm/everystate.wasm'))),
};

export function identity({ root, modules, config }) {
  const sources = Object.fromEntries(
    Object.keys(modules)
      .sort()
      .map(name => [name, sha256(modules[name])]),
  );
  return {
    sources,
    configHash: sha256(config),
    sha256: sha256(JSON.stringify([root, sources, config])),
  };
}

export function evidence(input, request, probes, obligations, execution = 'direct', seam) {
  const selected = Object.fromEntries(
    Object.values(input.profiles).map(p => [p.profile, sha256(p.configuration)]),
  );
  const inputs = identity(input);
  const runs = Object.fromEntries(
    obligations.map(({ name, config }) => [
      name,
      config === input.config ? inputs.configHash : sha256(config),
    ]),
  );
  const details = {
    execution,
    checker: { ...checker },
    inputs,
    selected,
    probes,
    runs,
    ...(seam && { seam }),
  };
  return {
    ...details,
    sha256: sha256(JSON.stringify({ ...details, request })),
    request: structuredClone(request),
    config: input.config,
  };
}

export function complete(result) {
  return (
    result.status === 'ok' &&
    result.exit === 0 &&
    !result.mode &&
    result.queue === 0 &&
    Number.isSafeInteger(result.distinct) &&
    result.distinct > 0 &&
    Number.isSafeInteger(result.generated) &&
    result.generated >= result.distinct
  );
}

export function violation(result, name, kind) {
  if (result.name !== name || result.mode || !result.trace?.length) return false;
  if (kind === 'PROPERTY')
    return (
      result.status === 'liveness' &&
      result.exit === 13 &&
      result.queue === 0 &&
      (result.loopTo === -1 ||
        (Number.isInteger(result.loopTo) &&
          result.loopTo >= 0 &&
          result.loopTo < result.trace.length))
    );
  return (
    result.exit === 12 && (result.status === 'invariant-init' || result.status === 'invariant')
  );
}
