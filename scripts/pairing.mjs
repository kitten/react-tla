import { join, relative } from 'node:path';
import { annotation, configuredSpecs } from './specs.mjs';
import { llpRef, loadLLPs, tlaRef } from './llps.mjs';

const invRef = /\bINV-[A-Z]+\b/g;
const targets = (text) => [...text.matchAll(tlaRef)].map((match) => match[1]);

export function checkPairing(root) {
  const docs = loadLLPs(root);
  const specs = configuredSpecs(join(root, 'tree'));
  const backlinks = new Map();
  const invariants = new Map();
  const errors = [];
  for (const { tla, source, properties } of specs) {
    for (const property of properties.keys()) {
      const label = `${relative(root, tla)}#${property}`;
      const comment = annotation(source, property);
      const refs = [...comment.matchAll(llpRef)];
      if (!refs.length) errors.push(`${label}: missing LLP rule reference`);
      const mapped = new Set();
      const invIds = [...comment.matchAll(/@invariant (INV-[A-Z]+)\b/g)].map((match) => match[1]);
      for (const [, id, anchor] of refs) {
        const doc = docs.get(id);
        const rule = doc?.rules.get(anchor)?.join('\n');
        if (!rule || !targets(rule).includes(label)) {
          errors.push(`${label}: LLP ${id}#${anchor} does not name the property`);
          continue;
        }
        mapped.add(`${id}#${anchor}`);
        for (const inv of invIds) {
          if (!doc.invariantLines.some((line) => line.includes(inv) && targets(line).includes(label))) {
            errors.push(`${label}: LLP ${id} does not list ${inv} for the property`);
          }
        }
      }
      backlinks.set(label, mapped);
      invariants.set(label, new Set(invIds));
    }
  }

  for (const [id, { rules, invariantLines }] of docs) {
    for (const [anchor, lines] of rules) {
      const rule = lines.join('\n');
      const refs = targets(rule);
      const label = `${id}#${anchor}`;
      if (!refs.length && !/\bprose-only\b/i.test(rule)) errors.push(`LLP ${label}: unpaired rule`);
      for (const ref of refs) {
        if (!backlinks.get(ref)?.has(label)) errors.push(`LLP ${label}: missing backlink from ${ref}`);
      }
    }
    for (const line of invariantLines) {
      if (/\bprose-only\b/i.test(line)) continue;
      for (const [inv] of line.matchAll(invRef)) {
        const refs = targets(line);
        if (!refs.length || refs.some((ref) => !invariants.get(ref)?.has(inv) ||
          ![...backlinks.get(ref)].some((label) => label.startsWith(id + '#')))) {
          errors.push(`LLP ${id}: ${inv} has no matching check`);
        }
      }
    }
  }
  return { errors, propertyCount: backlinks.size, llpCount: docs.size };
}
