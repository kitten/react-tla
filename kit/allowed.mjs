import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);

export async function evaluateGate(checks) {
  const [allowed, rulings, decisions] = await Promise.all([
    readFile(new URL('conformance/allowed.json', root), 'utf8').then(JSON.parse),
    readFile(new URL('docs/support/rulings.md', root), 'utf8'),
    readFile(new URL('docs/decisions.md', root), 'utf8'),
  ]);
  const citations = new Set([
    ...[...rulings.matchAll(/^## (R-\d+)\b/gm)].map(([, id]) => id),
    ...[...decisions.matchAll(/^\| (Q\d+[a-z]?|NS|Driver) \|/gm)].map(([, id]) => id),
  ]);
  const exceptions = new Map();
  if (!Array.isArray(allowed)) throw new Error('Expected an allow-list array');
  for (const { id, reason, citation } of allowed) {
    if (typeof id !== 'string' || !id.trim() || exceptions.has(id) ||
        typeof reason !== 'string' || !reason.trim() || !citations.has(citation)) {
      throw new Error(`Invalid allow-list entry for ${id}`);
    }
    exceptions.set(id, citation);
  }
  const unexpected = checks.filter(({ id, status, ruling, counterexamples }) => {
    if (status !== 'FAIL') return false;
    if (id.startsWith('update-queue/generated/')) {
      return !counterexamples?.length || counterexamples.some(({ ruling: classification }) =>
        !/^R-\d+$/.test(classification ?? '') || exceptions.get(classification) !== classification);
    }
    return !exceptions.has(id) || (exceptions.get(id).startsWith('R-') && exceptions.get(id) !== ruling);
  }).map(({ id }) => id);
  return { unexpected };
}
