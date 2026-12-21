import assert from 'node:assert/strict';

export function storeViews(trace) {
  return trace.filter(e => e.event === 'host:external-store').map(({ seq, step, op, payload }) => {
    const fields = JSON.parse(payload);
    assert.ok(fields && typeof fields === 'object' && !Array.isArray(fields) &&
      !['seq', 'step', 'op'].some(key => Object.hasOwn(fields, key)), 'Invalid store observation payload');
    return { seq, step, op, ...fields };
  });
}

// Each reviewed fixture has one yielding candidate. A failed first mount
// retries both readers, while a passing review admits the final publication.
export function checkStoreReview(trace, views, retry) {
  const reads = views.filter(e => e.op === 'read');
  const candidate = retry ? reads[1] : reads.at(-1);
  const next = views[views.indexOf(candidate) + 1];
  const evidence = trace.filter(e => e.event === 'react:store-consistency' ||
    e.event === 'react:store-consistency-sample');
  assert.equal(evidence[0]?.event, 'react:store-consistency', 'Missing store review before comparisons');
  assert.ok(candidate?.reader === 1 && candidate.step === 'flush' && next?.step === 'flush' &&
    (retry ? next.op === 'read' && next.reader === 0 : next.op === 'publish') &&
    candidate.seq < evidence[0].seq && evidence.at(-1).seq < next.seq,
    'Store review must follow the candidate and precede retry or publication');
}

export function checkStoreInputs(inputs, views) {
  const writeInputs = ['notify', 'bump', 'silent', 'mount-gap'];
  let cursor = 0, version = 0;
  let reads = [];
  let mounted = false;
  const listeners = new Map();
  const subscribe = ['subscribe', 'subscribe'];
  const unsubscribe = ['unsubscribe', 'unsubscribe'];
  for (const input of inputs) {
    const start = cursor;
    let wrote = false, restarted = false;
    const handoff = [];
    while (cursor < views.length && views[cursor].step === input) {
      const event = views[cursor];
      // Adjacent bumps share a step label. Each begins with its own write.
      if (wrote && event.op === 'write') break;
      cursor++;
      if (handoff.length) assert.equal(event.op, handoff.shift(), 'Incorrect store subscription handoff');
      else if (event.op === 'subscribe' || event.op === 'unsubscribe' || event.op === 'notify') {
        throw new Error('Store subscription outside a publication handoff');
      }
      switch (event.op) {
        case 'write':
          assert.ok(writeInputs.includes(input));
          if (input !== 'notify') version++;
          assert.equal(event.notify, Number(input !== 'silent'));
          if (event.notify) handoff.push(...Array(listeners.size).fill('notify'));
          wrote = true;
          break;
        case 'read':
          assert.equal(event.value, version);
          if (event.reader === 0 && reads.length) {
            assert.ok(input === 'flush' && !restarted, 'Unexpected reader restart');
            restarted = true;
            reads = [];
          }
          assert.equal(event.reader, reads.length);
          reads.push(event.value);
          break;
        case 'publish':
          assert.equal(reads.length, input === 'unmount' ? 0 : 2, 'Missing store reader before publication');
          assert.deepEqual(JSON.parse(event.values), reads);
          if (input === 'unmount') handoff.push(...unsubscribe);
          else if (input === 'replace') handoff.push(...unsubscribe, ...subscribe);
          else if (!mounted) {
            if (input === 'mount-gap') handoff.push('write');
            handoff.push(...subscribe);
          }
          mounted = input !== 'unmount';
          reads = [];
          break;
        case 'notify':
          assert.ok(wrote && listeners.has(event.reader) && listeners.get(event.reader) === event.key,
            'Store notification must target a live listener');
          break;
        case 'subscribe':
          assert.ok(!listeners.has(event.reader), 'Duplicate store subscription');
          listeners.set(event.reader, event.key);
          continue;
        case 'unsubscribe':
          assert.ok(listeners.has(event.reader) && listeners.get(event.reader) === event.key,
            'Missing store subscription');
          listeners.delete(event.reader);
          continue;
        default: throw new Error(`Unknown store observation: ${event.op}`);
      }
      assert.equal(event.version, version, 'Store observation differs from requested version');
    }
    assert.equal(handoff.length, 0, 'Incomplete store subscription handoff');
    assert.ok(cursor > start, `Missing store input: ${input}`);
    assert.equal(wrote, writeInputs.includes(input));
    if (input === 'slice') {
      assert.equal(cursor - start, 1);
      assert.equal(views[start].op, 'read');
      assert.equal(views[start].reader, 0);
    }
  }
  assert.equal(cursor, views.length, 'Unexpected store input');
  assert.equal(reads.length, 0, 'Unpublished store reads');
}
