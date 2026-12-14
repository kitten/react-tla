// Verdicts and progress lines for scripts/check.mjs.

const lastMatch = (output, pattern) => [...output.matchAll(pattern)].at(-1);
const number = (text) => Number(text.replaceAll(',', ''));

// The final counts line, or the last progress line on an early violation.
export function stateCounts(output) {
  const match = lastMatch(output, /([\d,]+) states generated, ([\d,]+) distinct states found/g);
  return match ? { generated: number(match[1]), distinct: number(match[2]) } : {};
}

// The first error line, or the last non-empty line when there is none.
export function headline(output) {
  const lines = output.split('\n').map((line) => line.trim()).filter(Boolean);
  return lines.find((line) => /^Error:/.test(line)) ?? lines.at(-1) ?? '(no output)';
}

export function modelVerdict({ status, output }) {
  if (status === 0 && output.includes('No error has been found')) return { pass: true };
  return { pass: false, expected: 'exit 0 and "No error has been found"' };
}

export function mutantVerdict({ status, output }, property, section) {
  const named = new RegExp(`Error: (?:Invariant|Action property|Temporal property) ${property}\\b[^\\n]*violated`);
  const unnamed = section === 'PROPERTY' &&
    /Error: (?:Action property line [^\n]+ is violated|Temporal properties were violated)/.test(output);
  if (status !== 0 && (named.test(output) || unnamed)) return { pass: true };
  return { pass: false, expected: `nonzero exit and a violation of ${property}` };
}

// Collect results in input order, or call done in completion order.
// A reporting consumer receives task failures as { error } and keeps going.
export async function pool(items, width, task, done) {
  const results = done ? undefined : new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      let result;
      try {
        result = await task(items[index], index);
      } catch (error) {
        if (!done) throw error;
        result = { error };
      }
      if (done) done(items[index], result, index);
      else results[index] = result;
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, items.length) }, () => worker()));
  return results;
}

export function detail(result) {
  const { generated, distinct } = stateCounts(result.output ?? '');
  const parts = [`exit ${result.status ?? '-'}`];
  if (generated !== undefined) parts.push(`${generated} generated`, `${distinct} distinct`);
  if (result.seconds !== undefined) parts.push(`${result.seconds.toFixed(1)}s`);
  return parts.join(', ');
}

// A failure block: what was expected, what happened, how to rerun it, and
// the full checker output.
export function failureReport({ label, key, expected }, result) {
  const output = result.error ? String(result.error.stack ?? result.error) : result.output;
  return [
    `FAIL ${label}`,
    `  key: ${key}`,
    `  expected: ${expected}`,
    `  got: ${detail(result)}; ${headline(output)}`,
    `  rerun: node scripts/check.mjs --only '${key}' --timings`,
    `----- ${key} output -----`,
    output.trimEnd(),
    `----- end ${key} -----`,
  ].join('\n');
}
