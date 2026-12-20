import { expect, test } from 'vitest';
import { checkTrace, record } from './trace.mjs';

for (const source of ['main', 'release']) {
  test.each([1, 2, 4, 6])(`${source} width %i publishes actual store readings`, width => {
    const trace = record(source, width);
    checkTrace(trace);
    if (process.env.STORE_WIDTH_EVIDENCE) console.log(JSON.stringify(trace));
    if (width !== 4) return;

    for (const { rows } of trace.events.filter(event => event.kind === 'publish')) {
      for (const { read, slot, value } of rows) {
        expect(trace.events[read + 1]).toMatchObject({ kind: 'read', slot, value, callInHook: 2 });
      }
    }
    const controls = [
      [rows => { rows[0].read++; }, 'first actual getter read'],
      [rows => rows.push({ ...rows.at(-1), slot: 5 }), 'ordered slot inventory'],
      [rows => rows.pop(), 'ordered slot inventory'],
      [rows => { rows[1].read = rows[0].read; }, 'actual getter read'],
      [rows => rows.forEach(row => { row.value++; }), 'actual getter read'],
    ];
    for (const [alter, diagnostic] of controls) {
      const changed = structuredClone(trace);
      const publish = changed.events.findLast(event => event.kind === 'publish');
      alter(publish.rows);
      expect(new Set(publish.rows.map(row => row.value)).size).toBe(1);
      expect(() => checkTrace(changed)).toThrow(diagnostic);
    }
    const stale = structuredClone(trace);
    const first = stale.events.find(event => event.kind === 'publish');
    const last = stale.events.findLast(event => event.kind === 'publish');
    last.rows = first.rows;
    expect(() => checkTrace(stale)).toThrow('read in publication interval');
  });
}
