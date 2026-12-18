// @ref LLP 0450#b2
// Internal experiment. One encoder owns all reference identities for the complete word.
export function tagWord() {
  const refs = new Map();
  return function tag(value, path = '$') {
    if (value === null) return 'null:';
    switch (typeof value) {
      case 'undefined': return 'undefined:';
      case 'number': return 'number:' + (Object.is(value, -0) ? '-0' : String(value));
      case 'boolean': return 'boolean:' + value;
      case 'string': return 'string:' + value;
      case 'bigint': return 'bigint:' + value;
      case 'object':
      case 'function':
        if (!refs.has(value)) refs.set(value, refs.size);
        return 'ref:' + refs.get(value);
      default: throw new TypeError(path + ': unsupported ' + typeof value);
    }
  };
}
