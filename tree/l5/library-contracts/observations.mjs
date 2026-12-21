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
