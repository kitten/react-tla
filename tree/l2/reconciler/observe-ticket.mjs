import {captureReleaseTrace} from '../../../kit/release-capture.mjs';
import assert from 'node:assert/strict';

// @ref LLP 0451#b1
export function observeTicket(source, mode, depth, strict) {
  const log = [];
  let set, Node;
  const ref = value => {log.push([value ? 'attach' : 'detach', 1]);};
  const capture = captureReleaseTrace({
    source, mode, strict,
    component(R) {
      const [version, update] = R.useState(1);
      set = update;
      Node ??= function Node({id, version}) {
        function effect(kind) {
          return () => {
            log.push([kind + '-setup', id]);
            return () => { log.push([kind + '-clean', id]); };
          };
        }
        R.useLayoutEffect(effect('layout'), [version]);
        R.useEffect(effect('passive'), [version]);
        return R.createElement('row', {ref: id === 1 ? ref : null},
          id === depth ? String(version) : R.createElement(Node, {id: id+1, version}));
      };
      return version === 3 ? null : R.createElement(Node, {id: 1, version});
    },
    read() {return {events: log.slice()};},
    steps(s) {
      s.drain();
      s.input('update', () => set(2));
      s.drain();
      s.input('remove', () => set(3));
    },
  });
  const frames = capture.rows.filter(r => r.kind === 'frame');
  assert.deepEqual(frames.map(f => f.text), ['1','2','']);
  let offset = 0;
  return capture.rows.filter(r => r.kind === 'drained').map((row, i) => {
    const events = row.events.slice(offset);
    offset = row.events.length;
    return {id:i+1, text:row.text, events};
  });
}
if (process.argv[1]?.endsWith('observe-ticket.mjs')) {
  const [source, mode] = process.argv.slice(2);
  console.log(JSON.stringify([1,2].flatMap(d => [false,true].map(strict => {
    const rows = observeTicket(source,mode,d,strict);
    validateTicket(rows,d,strict && mode === 'development');
    return rows;
  }))));
}

// Reconstruct the complete callback word from the requested chain and dependency changes.
export function validateTicket(rows, depth, replay) {
  const ids = Array.from({length:depth}, (_,i)=>i+1);
  const order = (kind, deleting = false) => (deleting ? ids : ids.toReversed()).map(i=>[kind,i]);
  const mount = [...order('layout-setup'), ...order('passive-setup')];
  mount.splice(depth-1, 0, ['attach',1]);
  const update = [...order('layout-clean'), ...order('layout-setup'), ...order('passive-clean'), ...order('passive-setup')];
  const remove = [...order('layout-clean', true), ...order('passive-clean', true)];
  remove.splice(1,0,['detach',1]);
  assert.deepEqual(rows, [
    {id:1, text:'1', events:replay ? [...mount, ...remove, ...mount] : mount},
    {id:2, text:'2', events:update},
    {id:3, text:'', events:remove},
  ]);
}
