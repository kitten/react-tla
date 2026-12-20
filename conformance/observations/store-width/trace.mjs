import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { classHost } from '../../../harness/adapter/class-host.mjs';

const pin = 'bd1b10d8245dafb4aa78bd459ea546464fd0faa0';

function verifyPin() {
  for (const file of ['react.sha', '.react/built.sha']) {
    assert.equal(readFileSync(new URL('../../../' + file, import.meta.url), 'utf8').trim(), pin);
  }
  const checkout = new URL('../../../.react/source/', import.meta.url);
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim(), pin);
  return pin;
}

export function record(source, width) {
  assert.ok(Number.isSafeInteger(width) && width > 0);
  const revision = source === 'main' ? verifyPin() : null;
  const { react, reconciler, host, root, sync, flush } = classHost({
    source, mode: 'development', hostMode: 'mutation', instrumentMain: false,
  });
  assert.equal(react.version, source === 'main' ? '19.3.0' : '19.3.1');
  const slots = Array.from({ length: width }, (_, i) => i + 1);
  const events = [];
  const listeners = new Set();
  let current = 0;
  let publication = 0;

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function Reader({ slot }) {
    const [getSnapshot] = react.useState(() => () => {
      const row = { kind: 'read', slot, value: current, read: events.length };
      events.push(row);
      return row.value;
    });
    const read = events.length;
    const value = react.useSyncExternalStore(subscribe, getSnapshot);
    const calls = events.slice(read);
    assert.ok(calls.length > 0);
    for (const [index, row] of calls.entries()) {
      assert.equal(row.slot, slot);
      assert.equal(row.value, value);
      row.callInHook = index + 1;
    }
    return react.createElement('reader', { slot, value, read });
  }

  host.setCommitObserver(phase => {
    if (phase !== 'publish') return;
    const rows = host.container.children.map(({ props: { slot, value, read } }) => ({ slot, value, read }));
    events.push({ kind: 'publish', id: ++publication, rows });
  });

  sync(() => reconciler.updateContainer(slots.map(slot =>
    react.createElement(Reader, { key: slot, slot })), root, null, null));
  flush();
  assert.equal(listeners.size, width);
  current++;
  events.push({ kind: 'write', value: current, listeners: listeners.size });
  for (const listener of listeners) listener();
  flush();
  return { source, revision, version: react.version, slots, events };
}

export function checkTrace({ slots, events }) {
  let start = 0;
  let current = 0;
  let id = 0;
  for (const [index, event] of events.entries()) {
    if (event.kind === 'write') current = event.value;
    if (event.kind !== 'publish') continue;
    assert.equal(event.id, ++id, 'publication ordinal');
    assert.deepEqual(event.rows.map(row => row.slot), slots, 'ordered slot inventory');
    for (const row of event.rows) {
      assert.ok(row.read >= start && row.read < index, 'read in publication interval');
      assert.deepEqual(events[row.read], { kind: 'read', ...row, callInHook: 1 }, 'first actual getter read');
      assert.equal(row.value, current, 'source at publication');
    }
    start = index + 1;
  }
  assert.equal(id, 2, 'mount and notified update');
}
