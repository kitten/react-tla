import {checkApiCoverage} from '../tree/l5/api-coverage/check.mjs';
import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';
import { reportDrift, writeCommittedReports } from './report-files.mjs';

try {
  const apiCoverage = checkApiCoverage();
  const result = await report([...process.argv.slice(2), '--strict'], { fullDefault: true });
  const { unexpected, unused } = await evaluateGate(result.checks, {
    reports: result.reports, variants: result.variants, complete: result.scope === null,
  });
  const clean = unexpected.length === 0 && unused.length === 0;
  const drift = result.scheduled || result.writeReports ? null :
    await reportDrift(result.reports, result.variants, result.scope);
  if (result.writeReports && clean) await writeCommittedReports(result.reports);
  console.log(JSON.stringify({ mode: 'strict', apiCoverage, checks: result.checks, unexpected, unused, drift }, null, 2));
  if (!clean || drift?.length) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ mode: 'strict', error: error.message }));
  process.exitCode = 1;
}
