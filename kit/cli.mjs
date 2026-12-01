import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';
import { writeCommittedReports } from './report-files.mjs';

const { reports, checks, variants, writeReports } = await report(process.argv.slice(2));
const { unexpected } = await evaluateGate(checks, { variants });
if (writeReports && unexpected.length === 0) await writeCommittedReports(reports);
console.log(JSON.stringify({ reports, unexpected }, null, 2));
if (unexpected.length) process.exitCode = 1;
