import {expect, test} from 'vitest';
import {spawnSync} from 'node:child_process';
import {tlaTraceValue} from './host-replay.mjs';
import {captureReleaseTrace, captureReleaseTraceAsync} from './release-capture.mjs';
import {tagWord} from './trace-tags.mjs';

test.each(['main', 'release'])('development hook controls and changes on %s', source => {
  const run = spawnSync(process.execPath, ['kit/hook-schedules.mjs', source], {encoding: 'utf8'});
  expect(run.status, run.stderr).toBe(0);
  const rows = JSON.parse(run.stdout);
  expect(rows.filter(r => r.pass)).toHaveLength(27);
  expect(rows.filter(r => r.exceptions.length)).toHaveLength(8);
  expect(rows.filter(r => !r.exceptions.length && r.diagnostics.length)).toHaveLength(2);
  expect(rows.filter(r => r.remaining === 1 && r.changed && !r.diagnostics.length)).toHaveLength(2);
});

test('value tags preserve Object.is classes without changing the existing encoder', () => {
  const tag = tagWord();
  const ref = {};
  const values = [0, -0, NaN, 1.5, false, null, undefined, '', 'throws', 'none', 'unset', ref, {}, 'ref:0', 0n];
  expect(new Set(values.map(tag)).size).toBe(values.length);
  expect(tag(ref)).toBe(tag(ref));
  expect(tag(NaN)).toBe(tag(NaN));
  expect(() => tag(Symbol(), 'rows[2].value')).toThrow('rows[2].value');
  expect(tlaTraceValue(0)).toBe(tlaTraceValue(-0));
  expect(tlaTraceValue(tag(0))).not.toBe(tlaTraceValue(tag(-0)));
  expect(tlaTraceValue(NaN)).toBe(tlaTraceValue(1.5));
  expect(() => tlaTraceValue(null)).toThrow();
  expect(() => tlaTraceValue(undefined)).toThrow();
});

test.each(['main', 'release'])('explicit interval and teardown receipts on %s', async source => {
  const events = [];
  let value = 0;
  let active = 0;
  const observed = await captureReleaseTraceAsync({
    source, observe: e => events.push(e),
    component(R) {
      R.useEffect(() => {
        active++;
        return () => { active--; throw new Error('broken teardown'); };
      }, []);
      return String(value);
    },
    async steps(s) {
      s.drain();
      await s.input('write', () => Promise.resolve().then(() => { value++; }));
      // Even a quiet final input needs a fresh drain at finish.
    },
  });
  expect(value).toBe(1);
  expect(active).toBe(0);
  expect(observed.rows.map(r => r.text)).toEqual(['0','0','0']);
  expect(events.filter(e => e.kind === 'drained').map(e => e.input)).toEqual([0,1]);
  expect(events.find(e => e.kind === 'uncaught').message).toContain('broken teardown');
  expect(events.at(-1)).toMatchObject({kind:'closed',text:''});
  const caught = [];
  captureReleaseTrace({source, observe: e => caught.push(e), component(R) {
    return R.createElement(R.ErrorBoundary, {fallback: 'error'}, R.createElement(() => { throw Error('caught'); }));
  }});
  expect(caught.some(e => e.kind === 'caught')).toBe(true);
});

test.each(['main', 'release'])('bounded microtasks and explicit child removal on %s', async source => {
  const events = [];
  const active = new Set();
  const subscribe = cb => { active.add(cb); return () => active.delete(cb); };
  let value = 0, remove, Child;
  const result = await captureReleaseTraceAsync({
    source, observe: e => events.push(e), maxRounds: 12,
    component(R) {
      const [visible, set] = R.useState(true);
      remove = () => set(false);
      Child ??= () => String(R.useSyncExternalStore(subscribe, () => value));
      return visible ? R.createElement(Child) : null;
    },
    async steps(s) {
      s.drain();
      await s.input('notify', async () => {
        await Promise.resolve();
        value++;
        for (const cb of active) cb();
      });
      s.drain();
      s.input('remove', remove);
      s.drain();
      expect(active.size).toBe(0);
    },
  });
  expect(result.rows.filter(row => row.kind === 'drained').map(row => row.text)).toEqual(['0','1','']);
  expect(events.at(-1)).toMatchObject({kind:'closed', input:2});
});

for (const source of ['main','release']) for (const mode of ['production','development']) {
  test('record a recoverable retry without crediting uncaught failures ' + source + ' ' + mode, () => {
    const events = [];
    let failed = false;
    const component = () => {
      if (!failed) { failed = true; throw Error('retry once'); }
      return 'recovered';
    };
    const {rows} = captureReleaseTrace({source, mode, component, observe: e => events.push(e.kind)});
    expect(rows.map(row => [row.kind, row.text])).toEqual([['frame','recovered'],['drained','recovered']]);
    expect(events).toContain('recoverable');
    expect(events).not.toContain('uncaught');
    failed = false;
    expect(() => captureReleaseTrace({source, mode, component})).toThrow();
    expect(() => captureReleaseTrace({source, mode, observe:e=>events.push(e.kind),
      component() { throw Error('uncaught'); }})).toThrow('uncaught');
    expect(events).toContain('uncaught');
  });
}
