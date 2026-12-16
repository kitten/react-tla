// Protocol 1 example for the update-queue fixtures. This runtime ignores priorities.
import assert from 'node:assert/strict';
import { createInterface } from 'node:readline';

const [source, mode, hostMode] = process.argv.slice(2);
const input = createInterface({ input: process.stdin })[Symbol.asyncIterator]();
const next = async () => JSON.parse((await input.next()).value);
const send = message => process.stdout.write(JSON.stringify(message) + '\n');
let seq = 0;
function emit(name, fields) {
  send({ op: 'event', event: 'host:queue-' + name, seq: seq++, fields });
}

assert.equal(source, 'release');
assert.equal(mode, process.env.NODE_ENV);
assert.deepEqual(await next(), { op: 'hello', protocol: 1 });
send({ op: 'ready', protocol: 1, source, mode, hostMode, version: 'sequential-1', events: 'ndjson' });
const mount = await next();
assert.ok(mount.op === 'mount' && mount.fixture !== 'empty');
send({ op: 'mounted' });

let value = '';
let published;
let adjustment;
let calls = 0;
const pending = [];

function run() {
  emit('run');
  for (const { id, kind } of pending) {
    if (kind === 'value') value = String(id);
    else if (kind !== 'identity') value += id;
  }
  pending.length = 0;
  if (adjustment && !value.includes(String(adjustment.id)) &&
      (!adjustment.unless || !value.includes(adjustment.unless))) {
    emit('adjustment', { id: ++calls, label: adjustment.id });
    value += adjustment.id;
  }
  if (published !== value) {
    published = value;
    emit('publication', { value });
  }
}

for await (const line of input) {
  const step = JSON.parse(line);
  switch (step.op) {
    case 'update':
      emit('request', { id: ++calls, label: step.id, priority: step.priority, kind: step.kind ?? 'append' });
      pending.push(step);
      break;
    case 'adjust':
      adjustment = step;
      break;
    case 'clear-adjustment':
      adjustment = undefined;
      break;
    case 'yield':
    case 'commit':
      run();
      emit('yield');
      break;
    case 'drain':
      run();
      emit('drain', { value });
      break;
    default:
      throw new Error('Unsupported queue step: ' + step.op);
  }
  send({ op: 'stepped' });
}
