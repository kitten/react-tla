import {checkApiCoverage} from '../../tree/l5/api-coverage/check.mjs';
import { runReport } from './report.mjs';

try {
  const apiCoverage = checkApiCoverage();
  const { checks, unexpected, unused, clean, drift } = await runReport(process.argv.slice(2), { gate: true });
  console.log(JSON.stringify({ mode: 'strict', apiCoverage, checks, unexpected, unused, drift }, null, 2));
  if (!clean || drift?.length) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ mode: 'strict', error: error.message }));
  process.exitCode = 1;
}
