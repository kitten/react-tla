import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { traceCheck } from '../../../../src/models/replay/trace-check.mjs';
import { compileFlightNodeProbe, flightProductionNodeBundlePath } from '../../../../src/flight/shared/node-artifacts.mjs';

// Capture loop locals, including the two temporaries renamed by Closure.
// Limit all edits to an in-memory copy and require unique anchors.
function replaceOnce(text, pattern, replacement) {
  assert.equal(text.split(pattern).length, 2, pattern);
  return text.replace(pattern, () => replacement);
}

export function instrument(load, observe) {
  const file = flightProductionNodeBundlePath(load, 'client');
  let source = readFileSync(file, 'utf8');
  const start = source.indexOf('function processBinaryChunk(');
  const end = source.indexOf('\n}', start);
  assert(start >= 0 && end > start);
  let loop = source.slice(start, end);
  const local = field => loop.match(new RegExp('([\\w$]+) = streamState\\._' + field + ';'))[1];
  const state = 'i, rowState, ' + local('rowID') + ', rowTag, rowLength, ' + local('buffer');
  loop = replaceOnce(loop, 'var lastIdx = -1;', 'observe("before", chunk, ' + state + '); try { var lastIdx = -1;');
  loop = replaceOnce(loop, '      break;\n    }\n  }\n  streamState._rowState',
    '      observe("break"); break;\n    }\n    } finally { observe("after", ' + state + '); }\n  }\n  streamState._rowState');
  source = source.slice(0, start) + loop + '\n  observe("save", streamState);' + source.slice(end);
  const row = 'function processFullBinaryRow(response, streamState, id, tag, buffer, chunk) {';
  source = replaceOnce(source, row, row + '\n  observe("row", id, tag, buffer, chunk);');
  const item = 'chunk.reason.enqueueValue(buffer)';
  const definition = 'buffer = new ReactPromise("fulfilled", buffer, null)';
  for (const [branch, role] of [[item, 'item'], [definition, 'definition']]) {
    source = replaceOnce(source, branch,
      '(observe("buffer", id, chunk?.status, buffer, "' + role + '"), ' + branch + ')');
  }
  return compileFlightNodeProbe(file, source, observe);
}

// Position witnesses use the original backing store, including retained
// windows from preceding writes. Offsets are one-based in FlightLengthFrame.
export function collector(word) {
  const bytes = view => {
    assert.equal(view.buffer, word.buffer);
    const start = view.byteOffset - word.byteOffset;
    assert(start >= 0 && start + view.byteLength <= word.byteLength);
    return Array.from(view, (c, j) => ({c, w: start + j + 1}));
  };
  const state = (rs, id, tag, len, buf) =>
    ({rs: ['id', 'tag', 'len', 'nl', 'blen'][rs], id, tag, len, buf: buf.map(bytes)});
  const steps = [];
  const owners = [];
  let current;
  let saved = state(0, 0, 0, 0, []);
  let startSlice = true;
  let slices = 0;
  function observe(event, ...args) {
    if (event === 'before') {
      const [chunk, offset, ...fields] = args;
      const st = state(...fields);
      assert.deepEqual(st, saved);
      if (startSlice) assert.equal(offset, 0);
      else {
        assert.equal(offset, current.result.i);
        assert(!current.result.brk);
        assert.deepEqual(bytes(chunk), current.chunk);
      }
      startSlice = false;
      current = {st, chunk: bytes(chunk), offset, result: {brk: false, out: []}};
    } else if (event === 'break') {
      current.result.brk = true;
    } else if (event === 'row') {
      const [id, tag, buffer, last] = args;
      current.result.out.push({k: 'row', id, tag, parts: [...buffer, last].map(bytes)});
    } else if (event === 'buffer') {
      const [id, status, buffer, route] = args;
      if (buffer instanceof ArrayBuffer && !buffer.byteLength) owners.push({pass: current, id, status: status ?? 'absent', route});
    } else if (event === 'after') {
      const [i, ...fields] = args;
      saved = state(...fields);
      Object.assign(current.result, {i, st: saved});
      steps.push(current);
    } else {
      assert.equal(event, 'save');
      const [s] = args;
      assert.deepEqual(state(s._rowState, s._rowID, s._rowTag, s._rowLength, s._buffer), saved);
      assert(current.result.brk || current.result.i === current.chunk.length);
      slices++;
      startSlice = true;
    }
  }
  return {observe, steps, owners, get slices() { return slices; }};
}

const compare = traceCheck(new URL('../../../../tree/l4/flight-wire/', import.meta.url),
  'TraceLengthFrame', ['FlightLengthFrame', 'FlightEmptyItemCore']);
export function comparePasses(batch) {
  const missing = { role: 'none', route: 'none', status: 'none', id: 0 };
  return compare(batch.map(p => ({ delivery: missing, ...p })));
}
