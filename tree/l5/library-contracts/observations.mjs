import assert from 'node:assert/strict';

// @ref LLP 0329#b4
export function readSelectors(children) {
  assert.equal(children.length, 2);
  assert.ok(children.every(child => child.type === 'selected' && !child.hidden));
  return children.map(child => child.props.value);
}

// @ref LLP 0330#b6
export function readRouter(children) {
  const visible = children.filter(child => !child.hidden);
  assert.equal(visible.length, 2);
  const [indicator, page] = visible;
  assert.equal(indicator.type, 'indicator');
  assert.ok(page.type === 'page' || page.type === 'loading');
  assert.equal(typeof indicator.props.pending, 'boolean');
  return page.type === 'page'
    ? { view: 'content', route: page.props.route, value: page.props.value, pending: indicator.props.pending }
    : { view: 'fallback', route: 0, value: 0, pending: indicator.props.pending };
}

// Independent of the producer's loops. The trace specs also accept prefixes.
// @ref LLP 0329#b4
// @ref LLP 0330#b6
export function checkCapture(pattern, order, rows) {
  const events = rows.map(row => {
    if (row.kind === 'write') return [row.kind, row.value];
    if (row.kind === 'navigate' || row.kind === 'settle') return [row.kind, row.route];
    return row.kind;
  });
  if (pattern === 'selectors') {
    assert.equal(order, 'batched');
    assert.deepEqual(events, [
      'frame', ['write', 1], 'frame', 'drained', ['write', 3], 'frame', 'drained',
      ['write', 2], ['write', 0], 'frame', 'drained', ['write', 0], 'drained',
      ['write', 3], ['write', 2], 'frame', 'drained',
    ]);
  } else {
    assert.equal(pattern, 'router');
    assert.ok(order === 'obsolete-first' || order === 'latest-first');
    const obsolete = [['settle', 2], 'drained'];
    const latest = [['settle', 3], 'frame', 'drained'];
    assert.deepEqual(events, [
      'frame', ['navigate', 2], 'peek', 'frame', 'drained', ['navigate', 3], 'peek', 'drained',
      ...(order === 'obsolete-first' ? [...obsolete, ...latest] : [...latest, ...obsolete]),
      ['navigate', 2], 'peek', 'frame', 'frame', 'drained',
    ]);
  }
}
