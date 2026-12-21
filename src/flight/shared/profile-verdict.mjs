import assert from 'node:assert/strict';
import {readConfig} from '../../checker/parse-config.mjs';
import {assertListedViolation, headline, modelVerdict, mutantVerdict, stateCounts} from '../../checker/check-report.mjs';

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
  if (!first.endsWith(' by the initial state:')) {
    const banner = first.startsWith('Error: Temporal ')
      ? 'Error: The following behavior constitutes a counter-example:'
      : 'Error: The behavior up to this point is:';
    const errors = output.match(/^[ \t]*Error:.*$/gm);
    assert.deepEqual(errors, [first, banner], label);
    const trace = output.slice(output.indexOf(banner) + banner.length);
    assert(/^Finished in /m.test(trace) && /^State 1: .+\r?\n(?:\/\\ )?\w+ = \S/m.test(trace), label);
  }
  if (expected.startsWith('action ')) {
    // Record-yield selects one action refinement. Everystate reports the
    // source location of its expansion in the certificate module.
    const origin = first.match(/^Error: Action property line .+ of module (\w+) is violated\.$/);
    assert.equal(properties.size, 1, label);
    assert.equal(origin?.[1], expected.slice(7), label);
    const [[property, section]] = properties;
    assert(mutantVerdict(run, property, section).pass, label);
    return;
  }
  const section = properties.get(expected);
  assert(section, label + ' did not check ' + expected);
  assert.equal(result.status, section === 'INVARIANT' ? 12 : 13, label);
  if (first.startsWith('Error: Temporal properties ')) {
    assertListedViolation(result.status, output, expected, label);
    const counts = stateCounts(output);
    assert(Number.isSafeInteger(counts.generated) && Number.isSafeInteger(counts.distinct) &&
      counts.distinct > 0 && counts.generated >= counts.distinct, label);
    return;
  }
  assert(first.startsWith('Error: Invariant ') || first.startsWith('Error: Temporal property ') ||
    first.startsWith('Error: Action property ' + expected + ' '), label);
  assert(mutantVerdict(run, expected, section).pass, label);
}
