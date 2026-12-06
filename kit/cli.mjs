import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';
import { writeCommittedReports } from './report-files.mjs';

const { reports, checks, variants, writeReports } = await report(process.argv.slice(2), { fullDefault: process.argv.includes('--write-reports') });
const { unexpected, unused } = await evaluateGate(checks, { reports, variants, complete: writeReports });
if (writeReports && unexpected.length === 0 && unused.length === 0) await writeCommittedReports(reports);
console.log(JSON.stringify({ reports, unexpected, unused }, null, 2));
if (unexpected.length || unused.length) process.exitCode = 1;
