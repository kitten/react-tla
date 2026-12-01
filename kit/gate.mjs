import { evaluateGate } from './allowed.mjs';
import { report } from './report.mjs';

try {
  const result = await report([...process.argv.slice(2), '--strict']);
  const { unexpected } = await evaluateGate(result.checks);
  console.log(JSON.stringify({ mode: 'strict', checks: result.checks, unexpected }, null, 2));
  if (unexpected.length) process.exitCode = 1;
} catch (error) {
  console.error(JSON.stringify({ mode: 'strict', error: error.message }));
  process.exitCode = 1;
  process.exitCode = 1;
}
