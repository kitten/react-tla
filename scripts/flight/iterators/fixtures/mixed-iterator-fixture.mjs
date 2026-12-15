const long = 'é'.repeat(1366);
const record = { leaf: '$' + 'a'.repeat(1365) };
export const profiles = {
  'x-main': [
    { items: [record, ''], ret: { leaf: long }, calls: [4] },
    { items: [long], ret: 42, calls: [3] },
  ],
  'x-alt': [
    { items: [record], calls: [3] },
    { items: [], ret: long, calls: [2] },
    { items: [''], calls: [2] },
  ],
  'X-main': [
    { repeat: true, items: [11], ret: 12, calls: [3, 3, 1] },
    { items: [21], ret: 22, calls: [3] },
  ],
  'X-alt': [
    { repeat: true, items: [11, 12], ret: 13, calls: [1, 4] },
    { items: [], calls: [2] },
  ],
};

// The owed and serviced programs name the long repeatable alternate reader first.
export const owedProfiles = {
  ...profiles,
  'X-alt': [{ ...profiles['X-alt'][0], calls: [4, 1] }, profiles['X-alt'][1]],
};

export function fixture(handles) {
  const rows = [];
  let nextId = handles.length + 1;
  const push = (id, tag, body) => rows.push({
    id, tag: tag ? tag.charCodeAt(0) : 0, body,
    bytes: Buffer.from(id.toString(16) + ':' + (tag === 'T' ?
      'T' + Buffer.byteLength(body).toString(16) + ',' + body : tag + body + '\n')),
  });
  const model = (id, value) => push(id, '', JSON.stringify(value));
  handles.forEach((h, i) => push(i + 1, h.repeat ? 'X' : 'x', ''));
  model(0, Object.fromEntries(handles.map((_, i) => ['f' + (i + 1), '$' + (i + 1).toString(16)])));
  const rootLength = rows.length;
  const blocks = handles.map(({ items, ret }, i) => {
    const id = i + 1;
    const counts = [];
    for (const item of items) {
      if (typeof item === 'object') {
        const def = nextId++;
        push(def, 'T', item.leaf);
        model(id, { leaf: '$' + def.toString(16) });
        counts.push(2);
      } else {
        if (typeof item === 'string') push(id, 'T', item);
        else model(id, item);
        counts.push(1);
      }
    }
    if (ret === undefined) {
      push(id, 'C', '');
      counts.push(1);
    } else {
      const writer = nextId++;
      if (typeof ret === 'object' || typeof ret === 'string') {
        const def = nextId++;
        push(def, 'T', ret.leaf ?? ret);
        const ref = '$' + def.toString(16);
        model(writer, typeof ret === 'string' ? ref : { leaf: ref });
        counts.push(3);
      } else {
        model(writer, ret);
        counts.push(2);
      }
      push(id, 'C', JSON.stringify('$' + writer.toString(16)));
    }
    return counts;
  });
  return { rows, rootLength, blocks };
}
