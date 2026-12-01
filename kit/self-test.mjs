import { makeMutants } from '../mutants/react/make.mjs';
import { fixtures } from '../tree/l0/update-queue/drive.mjs';
import { evaluateGate } from './allowed.mjs';
import { gradeFixture } from './report.mjs';

await import('../harness/generate-trace-types.mjs');
const fixture = fixtures.find(({ id }) => id === 'rebase');
for (const { mode, bundle, sha } of makeMutants()) {
  const variant = { source: 'main', mode, hostMode: 'mutation', mutatedBundle: bundle };
  const checks = await gradeFixture(variant, fixture);
  const { unexpected } = await evaluateGate(checks);
  const [check] = checks;
  if (unexpected.length !== 1 || check.finding !== 'No matching update-queue behavior' ||
      check.publications?.join('/') !== '/13/124') {
    throw new Error(`Expected a behavioral rejection of ${mode}: ${JSON.stringify(check)}`);
  }
  console.log(`PASS ${sha} ${mode}: drop-replay-copy rejected by strict gate (${check.publications.join(' → ')})`);
}
