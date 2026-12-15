export function longFieldText(first, middle, last) {
  return first + '|' + (middle === null ? 'null' : 'unexpected middle') + last;
}

export function positionalRenderer({ createElement: h, Suspense, use }) {
  function Position({ chunk, kind }) {
    const result = use(chunk);
    let value;
    if (kind === 'array') value = String(result.value[0]);
    if (kind === 'number') value = String(result.value);
    if (kind === 'record') value = String(result.value.leaf);
    if (kind === 'xy') value = result.value.x + '|' + result.value.y;
    if (kind === 'string') value = result.value;
    if (kind === 'one-field' || kind === 'two-fields') {
      value = longFieldText(result.value.first, result.value.middle,
        kind === 'two-fields' ? '|' + result.value.last : '');
    }
    return h('p', null, (result.done ? 'done:' : 'yield:') + (kind === 'undefined' ? '' : value));
  }

  return function App({ C, kinds }) {
    return h('main', null, C.map((chunk, i) =>
      h(Suspense, { key: i, fallback: h('i', null, 'waiting') }, h(Position, { chunk, kind: kinds[i] }))));
  }
}
