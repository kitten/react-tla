import { readFile } from 'node:fs/promises';
import { report } from './report.mjs';

try {
  const allowed = JSON.parse(await readFile(new URL('../conformance/allowed.json', import.meta.url)));
  const { checks } = await report(process.argv.slice(2));
  const failures = checks.filter(({ status }) => status === 'FAIL');
  const unexpected = failures.filter(({ id }) => !allowed.some((entry) => entry.id === id));
  console.log(JSON.stringify({ mode: 'lenient', checks, unexpected: unexpected.map(({ id }) => id) }, null, 2));
} catch (error) {
  console.error(JSON.stringify({ mode: 'lenient', error: error.message }));
}
