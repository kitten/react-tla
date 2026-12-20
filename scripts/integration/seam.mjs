import { checkBuilt } from '../../public/integration-seam.mjs';
import { decision } from './reduction.mjs';

// Compare the production path, including its retries, with the direct oracle.
export async function seamProduct(input, execute, options) {
  const { report, ...metrics } = await checkBuilt(input, execute, options);
  return {
    ...metrics,
    mode: report.evidence.execution === 'seam' ? 'seam' : 'oracle',
    decision: decision(report),
  };
}
