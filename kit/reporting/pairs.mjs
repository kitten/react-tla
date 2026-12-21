import { isDeepStrictEqual } from 'node:util';
import { runWorker } from '../replay/run.mjs';

// Scheduled exploration has no committed five-operation reference. Keep
// the worker's measured result separate from the mutable reporting rows.
const scheduled = new WeakMap();

export async function runPair(options) {
  const groups = await runWorker('./pair-worker.mjs', 'Pair worker', options);
  if (options.scheduled && !options.adapterHref) {
    for (const rows of groups) for (const row of rows) {
      if (row.id.startsWith('update-queue/generated/')) scheduled.set(row, structuredClone(row));
    }
  }
  return groups;
}

export function matchesScheduledPair(row) {
  const original = scheduled.get(row);
  if (!original) return false;
  // Cross-build replays are attached in the parent after worker completion
  // and graded separately. All original observations must still match.
  const counterexamples = row.counterexamples.map(({ replays, ...witness }) => witness);
  return isDeepStrictEqual(original, { ...row, counterexamples });
}
