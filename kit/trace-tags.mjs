// @ref LLP 0457#b2
export const traceCodecVersion = 1;
// Only the fixed store model has a known literal screen column.
export const storeText = Symbol('store text');

// JSON escape sequences such as backspace and \u0000 are not TLA
// escapes. Encode those strings as code units, including lone surrogates.
function stringTag(value) {
  return /[\x00-\x1f"\\\ud800-\udfff\u2028\u2029]/u.test(value)
    ? 'string16:' + Buffer.from(value, 'utf16le').toString('hex')
    : 'string:' + value;
}

// Reference numbers belong to one word, including its negative control.
function encoder(refs, next) {
  return function tag(value, path = '$') {
    if (value === null) return 'null:';
    switch (typeof value) {
      case 'undefined': return 'undefined:';
      case 'number': return 'number:' + (Object.is(value, -0) ? '-0' : String(value));
      case 'boolean': return 'boolean:' + value;
      case 'string': return stringTag(value);
      case 'bigint': return 'bigint:' + value;
      case 'object':
      case 'function':
        if (!refs.has(value)) refs.set(value, 'ref:' + next++);
        return refs.get(value);
      default: throw new TypeError(path + ': unsupported ' + typeof value);
    }
  };
}

export function tagWord() {
  return encoder(new WeakMap(), 0);
}

const recorded = new WeakMap();
export function rememberCodec(rows, codec) {
  recorded.set(rows, codec);
}
export function recordedCodec(rows) {
  return recorded.get(rows);
}

function legacyTag(tag, value, path) {
  if (['throws', 'unset', 'none'].includes(value)) {
    throw new TypeError(path + ': ambiguous legacy marker "' + value + '" may denote a status or payload, recapture with codec v1');
  }
  if (typeof value === 'boolean' || typeof value === 'string' ||
      Number.isSafeInteger(value) && value !== 0) return tag(value, path);
  const collision = value === 0 ? '-0 and 0' : 'non-integers (including NaN and 1.5), nullish values or references';
  throw new TypeError(path + ': ambiguous legacy word for Object.is (' + collision + '), recapture with codec v1');
}

// JSON erases the sign of zero, replaces nonfinite numbers and array
// undefined entries with null and drops undefined record fields.
export function restoreValue(value, encoded) {
  if (value === 0 && encoded === 'number:-0') return -0;
  if (value === null) {
    if (encoded === 'undefined:') return undefined;
    if (encoded === 'number:NaN') return NaN;
    if (encoded === 'number:Infinity') return Infinity;
    if (encoded === 'number:-Infinity') return -Infinity;
  }
  return value;
}

function validateTag(tag, value, encoded, path) {
  // Normalize earlier v1 string slots before emitting solver literals.
  if (typeof value === 'string' && encoded === 'string:' + value) return stringTag(value);
  const valid = typeof value === 'object' && value !== null
    ? typeof encoded === 'string' && /^ref:(0|[1-9]\d*)$/.test(encoded) && Number.isSafeInteger(Number(encoded.slice(4)))
    : encoded === tag(restoreValue(value, encoded), path);
  if (!valid) throw new TypeError(path + ': missing or inconsistent trace value tag');
  return encoded;
}

function mapField(row, field, convert) {
  if ((field === 'snapshots' || field === 'gap') && Array.isArray(row[field])) {
    return row[field].map((value, index) => convert(value, index));
  }
  if (field === 'gapTrace' && Array.isArray(row[field])) {
    return row[field].map(([op, value], index) =>
      [op, op === 'render' || op === 'publish' ? convert(value, index) : value]);
  }
  return convert(row[field]);
}

// A legacy store may use ordinary strings as its entire snapshot domain.
// Preserve their equivalence classes through the TLA literal parser.
export function legacyStoreStrings(rows) {
  return rows.map(row => {
    const copy = {...row};
    for (const field of ['snapshot', 'snapshots', 'gap', 'gapTrace']) {
      if (Object.hasOwn(row, field)) {
        copy[field] = mapField(row, field, value => typeof value === 'string' ? stringTag(value) : value);
      }
    }
    return copy;
  });
}

// Only a top-level payload has an identity token. If a nested value
// cannot be expressed by tlaTraceValue, carry that token instead.
function structuralValue(value, path = new Set()) {
  if (typeof value === 'boolean' || typeof value === 'string') return true;
  if (typeof value === 'number') return Number.isSafeInteger(value) && !Object.is(value, -0);
  if (!value || typeof value !== 'object' || path.has(value)) return false;
  path.add(value);
  const complete = Array.isArray(value)
    ? Array.from(value).every(item => structuralValue(item, path))
    : Object.keys(value).length > 0 &&
      Object.entries(value).every(([key, item]) => /^[a-zA-Z_]\w*$/.test(key) && structuralValue(item, path));
  path.delete(value);
  return complete;
}

// Replay serializes the whole row, including payloads the property
// never reads. Keep each ordinary TLA column in its original domain.
// If a slot cannot be represented, use tags throughout that column.
function inspectColumns(rows, codec, fields) {
  function inspect(row, index) {
    for (const field of Object.keys(row)) {
      if (field === 'kind' || fields.has(field)) continue;
      mapField(row, field, (value, slot) => {
        const tags = codec?.rows[index]?.[field];
        const token = slot === undefined ? tags : tags?.[slot];
        if (!structuralValue(value) || token === 'number:-0') fields.add(field);
        return value;
      });
    }
    // JSON drops own undefined fields from records.
    for (const [field, tag] of Object.entries(codec?.rows[index] ?? {})) {
      if (tag === 'undefined:' && !Object.hasOwn(row, field)) fields.add(field);
    }
  }
  rows.forEach(inspect);
}

function validateCodec(rows, codec) {
  if (codec !== undefined) {
    if (codec?.version !== traceCodecVersion) throw new TypeError('Unsupported trace codec version ' + codec?.version);
    if (!Array.isArray(codec.rows) || codec.rows.length !== rows.length) throw new TypeError('Trace codec row count mismatch');
    if (recorded.has(rows) && recorded.get(rows) !== codec) throw new TypeError('Trace codec does not belong to captured rows');
  }
}

// A field is a payload slot. The recorder also owns three sequences of
// payload slots. Keep operations, callback names and row structure intact.
export function replayValues({rows, codec = recorded.get(rows), valueFields = [], tamperedRows, tamperedCodec, store = false}, serialize = false) {
  validateCodec(rows, codec);
  if (tamperedCodec !== undefined) {
    if (!codec) throw new TypeError('A tampered codec requires a versioned original word');
    validateCodec(tamperedRows, tamperedCodec);
  }
  if (!Array.isArray(valueFields) || valueFields.some(field => typeof field !== 'string' || !field || field === 'kind')) {
    throw new TypeError('valueFields must name trace payload fields');
  }
  const requested = new Set(valueFields);
  const fields = new Set(requested);
  if (serialize) {
    inspectColumns(rows, codec, fields);
    if (tamperedRows) inspectColumns(tamperedRows, tamperedCodec ?? codec, fields);
  }
  if (!fields.size) return {rows, tamperedRows};

  const refs = new WeakMap();
  let next = 0;
  const tag = tagWord();
  function project(row, i, sidecar, mutate) {
    const result = {...row};
    for (const field of fields) {
      const path = 'rows[' + i + '].' + field;
      const tags = sidecar?.rows[i];
      // Keep the recorded tag for unchanged slots, even after a lossy JSON round trip.
      if (mutate && rows[i] && Object.hasOwn(row, field) === Object.hasOwn(rows[i], field) &&
          Object.is(row[field], rows[i][field])) {
        if (Object.hasOwn(projected[i], field)) result[field] = projected[i][field];
        continue;
      }
      if (!Object.hasOwn(row, field) && (mutate || !tags || !Object.hasOwn(tags, field))) {
        if (!['snapshots', 'gap', 'gapTrace'].includes(field)) result[field] = 'missing:';
        continue;
      }
      const encoded = mapField(row, field, (value, index) => {
        const location = index === undefined ? path : path + '[' + index + ']';
        if (mutate) {
          // JSON copies arrays even when the payload slots did not change.
          const original = rows[i]?.[field];
          if (index !== undefined && Array.isArray(original) && index < original.length) {
            if (field === 'gapTrace') {
              if (original[index][0] === row[field][index][0] && Object.is(original[index][1], value)) {
                return projected[i][field][index][1];
              }
            } else if (Object.is(original[index], value)) return projected[i][field][index];
          }
          return mutate(value, location);
        }
        // The recorder's committed text is literal, never a status marker.
        const committedText = store && field === 'text' && typeof value === 'string';
        if (!codec) return requested.has(field) && !committedText
          ? legacyTag(tag, value, location) : tag(value, location);
        const slot = tags?.[field];
        const token = validateTag(tag, value, index === undefined ? slot : slot?.[index], location);
        if (token.startsWith('ref:')) {
          if (refs.has(value) && refs.get(value) !== token) throw new TypeError(location + ': inconsistent reference');
          refs.set(value, token);
          next = Math.max(next, Number(token.slice(4)) + 1);
        }
        return token;
      });
      Object.defineProperty(result, field, {value: encoded, enumerable: true, writable: true, configurable: true});
    }
    return result;
  }
  const projected = rows.map((row, i) => project(row, i, codec));
  // Explicit tags resolve a collision in the raw negative word after JSON.
  // Otherwise match unchanged slots and assign new identities to mutations.
  const mutate = tamperedCodec ? undefined : encoder(refs, next);
  return {rows: projected, tamperedRows: tamperedRows?.map((row, i) => project(row, i, tamperedCodec, mutate))};
}

export function traceValues({rows, codec}, valueFields) {
  return replayValues({rows, codec, valueFields}).rows;
}
