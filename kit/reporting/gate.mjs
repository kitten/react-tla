import { checkBounds } from '../../src/reference/verification/check-bounds.mjs';
import { runCompositionGate } from '../../src/reference/composition.mjs';
import {checkApiCoverage} from '../../tree/l5/api-coverage/check.mjs';
import { formatReportSummary, runReport } from './report.mjs';

try {
  checkBounds();
  const composition = runCompositionGate();
  const apiCoverage = checkApiCoverage();
  const { checks, unexpected, unused, clean, drift, summary } = await runReport(process.argv.slice(2), { gate: true });
  console.error(formatReportSummary(summary, checks));
  console.log(JSON.stringify({ mode: 'strict', composition, apiCoverage, checks, unexpected, unused, drift, summary }, null, 2));
  if (!clean || drift?.length) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ mode: 'strict', error: error.message }));
  process.exitCode = 1;
}
