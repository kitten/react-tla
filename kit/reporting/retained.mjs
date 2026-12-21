import { createHash } from 'node:crypto';
import { snapshotCheck } from './report-files.mjs';

// The package omits the checkout's full reports. Keep a compact reference
// to recorded observations, independent of the report submitted for grading.
// Preserve array order (including empty steps), but ignore object key order.
function ordered(_key, value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
}

export function retainedDigests(checks, scheduled = false) {
  const areas = new Map();
  for (const row of checks) {
    const [area, fixture] = row.id.split('/');
    // Only the scheduled queue changes its grammar beyond the recorded bound.
    if (scheduled && area === 'update-queue' && fixture === 'generated') continue;
    const group = fixture === 'generated' ? area + '/generated' : area;
    const key = [row.source, row.mode, row.hostMode, group].join('/');
    if (!areas.has(key)) areas.set(key, []);
    areas.get(key).push(snapshotCheck(row));
  }
  return Object.fromEntries([...areas.keys()].sort().map(key => {
    const rows = areas.get(key).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return [key, createHash('sha256').update(JSON.stringify(rows, ordered)).digest('hex')];
  }));
}

// A selected job may contain only one fixture of an area. Bind the
// driver's whole observation without depending on unselected siblings.
export function observationDigest(observed) {
  return createHash('sha256').update(JSON.stringify(observed, ordered)).digest('hex');
}

export function observationReferences(current, historical) {
  const refs = {};
  for (const row of current) {
    if (row.observed !== undefined) refs['observed/' + row.id] = observationDigest(row.observed);
  }
  for (const row of historical) {
    if (row.observed === undefined) continue;
    const digest = observationDigest(row.observed);
    if (refs['observed/' + row.id] !== digest) refs['historical/' + row.id] = digest;
  }
  return Object.fromEntries(Object.entries(refs).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}
