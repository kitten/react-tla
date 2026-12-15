import { runReport } from './report.mjs';

const { reports, unexpected, unused, clean } = await runReport(process.argv.slice(2));
console.log(JSON.stringify({ reports, unexpected, unused }, null, 2));
if (!clean) process.exitCode = 1;
