import { readFileSync } from 'node:fs';
import { tlaTraceValue } from '../../../kit/host-replay.mjs';
import { check } from '../engine/model-check.mjs';

// Bind the trace template's Witness to observations from this run.
// The same template and configuration grade the positive and altered traces.
export function traceCheck(base, template, dependencies) {
  const read = file => readFileSync(new URL(file, base), 'utf8');
  const modules = new Map([template, ...dependencies].map(name => [name, read(name + '.tla')]));
  const config = read(template + '.trace.cfg');
  return observations => {
    if (typeof observations !== 'object' || !observations || !Object.keys(observations).length) {
      throw new TypeError(template + ' requires nonempty observations');
    }
    const source = [
      '---- MODULE Probe ----',
      'EXTENDS ' + template,
      'Witness == ' + tlaTraceValue(observations),
      '====',
    ].join('\n');
    return check({ source, config, loadModule: name => modules.get(name) });
  };
}
