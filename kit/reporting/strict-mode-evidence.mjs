import { isDeepStrictEqual } from 'node:util';
import { fixtures } from '../../tree/l0/strict-mode/drive.mjs';

export function strictModeEvidence(row, id) {
  return Array.isArray(row.observed) && isDeepStrictEqual(row.observed.map(item => item.step),
    fixtures.find(f => f.id === id).steps.map(step => step.op));
}
