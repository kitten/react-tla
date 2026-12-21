import assert from 'node:assert/strict';
import {readConfig} from '../../checker/parse-config.mjs';
import {drained, headline, modelVerdict, parseViolation} from '../../checker/check-report.mjs';

// Flight runners also check action coverage, liveness and specific initial
// counts. Those checks supplement the verdict on the whole invocation.
export function assertFlightProfile(result, output, config, expected, label) {
  const run = {...result, output};
  assert.ifError(result.error);
  assert(!result.signal, label);
  if (!expected) {
    assert(modelVerdict(run).pass, label);
    return;
  }
  const properties = readConfig(config).properties;
  const first = headline(output);
  // Normalize the two native diagnostics that do not name one configured
  // property, after checking attribution against this invocation's config.
  let property = expected;
  if (expected.startsWith('action ')) {
    const origin = first.match(/^Error: Action property line [1-9]\d*, col [1-9]\d* to line [1-9]\d*, col [1-9]\d* of module (\w+) is violated\.$/);
    assert.equal(properties.size, 1, label);
    assert.equal(origin?.[1], expected.slice(7), label);
    [property] = properties.keys();
    run.output = output.replace(first, 'Error: Action property ' + property + ' is violated.');
  } else if (first.startsWith('Error: Temporal properties ')) {
    const plural = first.match(/^Error: Temporal properties (.+) were violated\.$/);
    const names = plural?.[1].split(/,? and |, /);
    assert(names?.length > 1 && new Set(names).size === names.length && names.includes(property) &&
      names.every(name => properties.get(name) === 'PROPERTY'), label);
    run.output = output.replace(first, 'Error: Temporal property ' + property + ' was violated.');
  }
  const violation = parseViolation(run);
  assert.equal(violation?.property, property, label);
  assert.equal(violation.section, properties.get(property), label);
  if (violation.kind === 'Temporal property') assert.match(output, drained, label);
}
