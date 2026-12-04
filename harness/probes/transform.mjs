import { readFileSync } from 'node:fs';

const manifest = JSON.parse(readFileSync(new URL('./manifest.json', import.meta.url)));

export function instrument(source, { keyedChildren = false } = {}) {
  if (keyedChildren) {
    const head = 'function placeChild(newFiber, lastPlacedIndex, newIndex) {';
    if (source.split(head).length !== 2) throw new Error('Expected one keyed placement function');
    // Placement is bit 2 in both pinned bundles. Read it before commit clears it.
    source = source.replace(head, `function placeChild(newFiber, lastPlacedIndex, newIndex) {
      const next = rtlaPlaceChild(newFiber, lastPlacedIndex, newIndex);
      if (newFiber.key !== null && newFiber.pendingProps.rtlaChild === true) {
        globalThis.__rtlaProbe?.("child-placement", {
          key: newFiber.key, index: newIndex + 1,
          old: newFiber.alternate === null ? 0 : newFiber.alternate.index + 1,
          place: (newFiber.flags & 2) !== 0,
        });
      }
      return next;
    }
    function rtlaPlaceChild(newFiber, lastPlacedIndex, newIndex) {`);
  }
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
