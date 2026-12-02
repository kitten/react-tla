import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';
import { reportDrift } from './report-files.mjs';

try {
  const result = await report([...process.argv.slice(2), '--strict'], { fullDefault: true });
  const { unexpected } = await evaluateGate(result.checks, { variants: result.variants });
  const drift = result.scheduled || unexpected.length ? [] :
    await reportDrift(result.reports, result.variants, result.scope);
  console.log(JSON.stringify({ mode: 'strict', checks: result.checks, unexpected, drift }, null, 2));
  if (unexpected.length || drift.length) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ mode: 'strict', error: error.message }));
  process.exitCode = 1;
}
