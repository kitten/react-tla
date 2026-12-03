import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url)));

export function instrument(source) {
  for (const { fn, event, args, optional, scope = [] } of manifest) {
    const head = new RegExp(String.raw`\bfunction ${fn}\s*\(([^)]*)\)\s*\{`, 'g');
    const matches = [...source.matchAll(head)];
    if (matches.length === 0 && optional) continue;
    if (matches.length !== 1) {
      throw new Error(`Probe ${fn}: expected one function, found ${matches.length}`);
    }
    const [header, parameters] = matches[0];
    const names = parameters.split(',').map((name) => name.trim());
    const missing = args.filter((name) => !names.includes(name));
    if (missing.length) throw new Error(`Probe ${fn}: missing parameters ${missing.join(', ')}`);
    const offset = matches[0].index + header.length;
    const call = `globalThis.__rtlaProbe?.(${JSON.stringify(event)}, {${[...args, ...scope].join(', ')}});`;
    source = source.slice(0, offset) + call + source.slice(offset);
  }
  const sample = 'if (!objectIs(getSnapshot(), check)) return !1;';
  if (source.split(sample).length !== 2) throw new Error('Expected one store consistency comparison');
  return source.replace(sample, `var rtlaSnapshot = getSnapshot();
              globalThis.__rtlaProbe?.("store-consistency-sample", {before: check, current: rtlaSnapshot});
              if (!objectIs(rtlaSnapshot, check)) return !1;`);
}
