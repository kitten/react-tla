import assert from 'node:assert/strict';
import {checkHookOrder} from './release-capture.mjs';

// @ref LLP 0443#b3
const source = process.argv[2] ?? 'release';
const trace = [];
const schedules = {
  observer: ['observable', 'function'],
  suspense: ['skip', 'read'],
  useObservable: ['omit', 'deps'],
  useObserve: ['omit', 'deps'],
  For: ['missing', 'list', 'empty'],
};
for (const [name, values] of Object.entries(schedules)) {
  for (const before of values) for (const after of values) {
    for (const remount of before === after ? [false] : [false, true]) {
      const listeners = new Set();
      const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
      const result = checkHookOrder({
        source, before, after, remount,
        component(R, input) {
          if (name === 'For' && input === 'missing') return null;
          if (name !== 'For') R.useRef(0);
          if (input === 'function' || input === 'read') R.useMemo(() => 1, []);
          if (input === 'deps') R.useRef([1]);
          if (name === 'useObserve') R.useEffect(() => {}, []);
          return String(R.useSyncExternalStore(subscribe, () => input === 'empty' ? 0 : 1));
        },
      });
      const changes = before !== after && (name !== 'For' || [before, after].includes('missing'));
      assert.equal(result.pass, remount || !changes, JSON.stringify({name, before, after, remount, result}));
      if (name === 'For' && before === 'missing' && !remount && changes) {
        assert.equal(result.exceptions.length, 0);
        assert.match(result.diagnostics.join(' '), /static flag/);
        assert.equal(result.commits.at(-1).text, after === 'empty' ? '0' : '1');
      }
      if (result.pass) assert.deepEqual(result.attempts.filter(a => a.completed).map(c => c.step), [0, 1]);
      if (result.pass) assert.equal(listeners.size, 0);
      trace.push({name, before, after, remount, remaining: listeners.size, ...result});
    }
  }
}
const ready = {status: 'fulfilled', value: 'ok', then() {}};
assert(checkHookOrder({source, before: false, after: true, component: (R, yes) => yes ? R.use(ready) : null}).pass);
console.log(JSON.stringify(trace));
