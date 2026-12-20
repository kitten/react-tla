import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {finished} from 'node:stream/promises';
import {setImmediate as turn} from 'node:timers/promises';
import {checkObservations} from '../../../src/models/replay/check-observations.mjs';

function identity() {
  const ids = new Map();
  return value => {
    if (!ids.has(value)) ids.set(value, ids.size + 1);
    return ids.get(value);
  };
}

async function overlap({React, renderToPipeableStream, createFromNodeStream}, outcomes, first) {
  const key = {};
  const objectId = identity(), errorId = identity(), signalId = identity();
  let misses = 0;
  const cached = React.cache((input, fail) => {
    assert.equal(input, key);
    misses++;
    if (fail) throw new Error('cached exception');
    return {};
  });
  function exception() {
    try {
      cached(key, true);
    } catch (error) {
      assert.equal(error.message, 'cached exception');
      return error;
    }
    assert.fail('missing cached exception');
  }

  async function start(id) {
    const gate = Promise.withResolvers(), started = Promise.withResolvers();
    const failure = new Error('stop ' + id);
    const reads = [], events = [], errors = [];
    let signal, reply = 'pending';
    function App() {
      const current = React.cacheSignal();
      assert(current instanceof AbortSignal && !current.aborted);
      if (!signal) {
        signal = current;
        current.addEventListener('abort', () => events.push(current.reason));
      }
      const value = cached(key, false), error = exception();
      assert.equal(cached(key, false), value);
      assert.equal(exception(), error);
      reads.push([objectId(value), errorId(error), signalId(current)]);
      started.resolve();
      return React.use(gate.promise);
    }
    const sink = new PassThrough();
    const drained = finished(sink);
    const root = createFromNodeStream(sink, {moduleMap: {}, serverModuleMap: null, moduleLoading: null});
    const decoded = Promise.resolve(root).then(value => { reply = value; }, error => {
      assert.equal(error.digest, 'failure-' + id);
      reply = 'error';
    });
    const stream = renderToPipeableStream(React.createElement(App), {}, {
      onError(error) { errors.push(error); return 'failure-' + id; },
    });
    stream.pipe(sink);
    await started.promise;
    return {
      reads,
      reply: () => reply,
      reason() {
        assert.equal(events.length, signal.aborted ? 1 : 0);
        if (!signal.aborted) return 'live';
        if (events[0] === failure) return 'caller';
        assert.match(events[0].message, /render completed successfully/);
        return 'complete';
      },
      async finish() {
        const outcome = outcomes[id - 1];
        if (outcome === 'abort') stream.abort(failure);
        else if (outcome === 'reject') gate.reject(failure);
        else gate.resolve(id);
        await Promise.all([drained, decoded]);
        if (outcome === 'abort') gate.resolve(id);
        await turn();
        assert.equal(errors.length, outcome === 'fulfill' ? 0 : 1);
        if (errors.length) assert.equal(errors[0], failure);
      },
    };
  }

  const requests = [await start(1), await start(2)];
  const trace = [];
  function record() {
    assert.equal(React.cacheSignal(), null);
    assert.equal(misses, 4);
    trace.push({state: {outcomes, first, finished: trace.length,
      reads: structuredClone(requests.map(r => r.reads)),
      reasons: requests.map(r => r.reason()), replies: requests.map(r => r.reply())}});
  }
  record();
  for (const id of [first, 3 - first]) {
    await requests[id - 1].finish();
    record();
  }
  return trace;
}

export async function checkOverlap(pair) {
  const outcomes = ['fulfill', 'reject', 'abort'];
  const traces = [];
  for (const a of outcomes) {
    for (const b of outcomes) {
      for (const first of [1, 2]) traces.push(await overlap(pair, [a, b], first));
    }
  }
  const rejects = [
    t => { t[0].state.reads[1][0][0] = 1; },
    t => { t[1].state.reads[0][1][1] = 2; },
    t => { t[1].state.reasons[1] = 'caller'; },
    t => { t[2].state.replies.reverse(); },
  ].map(change => {
    const bad = structuredClone(traces[0]);
    change(bad);
    return bad;
  });
  const aborted = structuredClone(traces.find(([{state}]) =>
    state.first === 2 && state.outcomes[1] === 'abort'));
  aborted[1].state.reads[1].push([2, 2, 2]);
  rejects.push(aborted);
  checkObservations('l0/request-cache/OverlappingRequests', traces, {rejects});
  return {traces: traces.length, controls: rejects.length};
}
