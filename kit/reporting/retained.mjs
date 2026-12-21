import { createHash } from 'node:crypto';

// The package omits the checkout's full reports. Keep a compact reference
// to fixed observations, independent of the report submitted for grading.
// Preserve array order (including empty steps), but ignore object key order.
function ordered(_key, value) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]));
}

export function retainedDigests(checks) {
  const areas = new Map();
  for (const row of checks) {
    const [area, fixture] = row.id.split('/');
    if (fixture === 'generated') continue;
    const key = [row.source, row.mode, row.hostMode, area].join('/');
    if (!areas.has(key)) areas.set(key, []);
    const { id, observed, walks, slices, flushes } = row;
    areas.get(key).push({ id, observed, walks, slices, flushes });
  }
  return Object.fromEntries([...areas.keys()].sort().map(key => {
    const rows = areas.get(key).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return [key, createHash('sha256').update(JSON.stringify(rows, ordered)).digest('hex')];
  }));
}
