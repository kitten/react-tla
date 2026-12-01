import { report } from './report.mjs';

const result = await report(process.argv.slice(2));
console.log(JSON.stringify(result, null, 2));
if (result.checks.some(({ status }) => status === 'FAIL')) process.exitCode = 1;
