import assert from 'node:assert/strict';

export function storeViews(trace) {
  return trace.filter(e => e.event === 'host:external-store').map(({ seq, step, op, payload }) => {
    const fields = JSON.parse(payload);
    assert.ok(fields && typeof fields === 'object' && !Array.isArray(fields) &&
      !['seq', 'step', 'op'].some(key => Object.hasOwn(fields, key)), 'Invalid store observation payload');
    return { seq, step, op, ...fields };
  });
}

export function checkStoreInputs(inputs, views) {
  const writeInputs = ['notify', 'bump', 'silent', 'mount-gap'];
  let cursor = 0, version = 0;
  let reads = [];
  for (const input of inputs) {
    const start = cursor;
    let wrote = false, restarted = false;
    while (cursor < views.length && views[cursor].step === input) {
      const event = views[cursor];
      // Adjacent bumps share a step label. Each begins with its own write.
      if (wrote && event.op === 'write') break;
      cursor++;
      switch (event.op) {
        case 'write':
          assert.ok(writeInputs.includes(input));
          if (input !== 'notify') version++;
          assert.equal(event.notify, Number(input !== 'silent'));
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
          reads = [];
          break;
        case 'notify':
          assert.ok(wrote, 'Store listener notified before the write');
          break;
        case 'subscribe':
        case 'unsubscribe':
          continue;
        default: throw new Error(`Unknown store observation: ${event.op}`);
      }
      assert.equal(event.version, version, 'Store observation differs from requested version');
    }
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
