import { basename, join } from 'node:path';
import { filesUnder, read } from './specs.mjs';

export const llpRef = /@ref LLP (\d{4})(?:#([\w-]+))?/g;
export const tlaRef = /TLA (tree\/[\w./-]+\.tla#[A-Za-z_][\w]*)/g;

function slug(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
}

export function loadLLPs(root) {
  const docs = new Map();
  for (const file of filesUnder(join(root, 'llp'))) {
    const name = basename(file);
    if (!name.endsWith('.md')) continue;
    const parts = /^(\d{4})-[\w-]+\.(explainer|guide)\.md$/.exec(name);
    if (!parts) throw new Error(`Invalid LLP filename: ${name}`);
    const [, id, kind] = parts;
    if (docs.has(id)) throw new Error(`Duplicate LLP number: ${id}`);
    const text = read(file);
    const type = kind[0].toUpperCase() + kind.slice(1);
    if (!text.includes(`**Type:** ${type}`) ||
        !/^\*\*Status:\*\* (?:Active|Draft|Deferred)\s*$/m.test(text)) {
      throw new Error(`Missing LLP type or status: ${name}`);
    }

    const anchors = new Set();
    const rules = new Map();
    let section;
    let rule;
    const invariantLines = [];
    for (const line of text.split('\n')) {
      const heading = /^(#{1,6})\s+(.+)$/.exec(line);
      if (heading) anchors.add(slug(heading[2]));
      if (heading?.[1] === '##') {
        section = slug(heading[2]);
        rule = undefined;
      }
      if (section === 'behaviour' && heading && heading[1] === '###') {
        const match = /^(B[1-9]\d*):/.exec(heading[2]);
        if (!match) throw new Error(`${name}: Behaviour heading needs a rule number`);
        const anchor = match[1].toLowerCase();
        if (rules.has(anchor)) throw new Error(`${name}: duplicate ${anchor}`);
        rule = [];
        rules.set(anchor, rule);
        anchors.add(anchor);
      }
      if (rule) rule.push(line);
      if (section === 'invariants') invariantLines.push(line);
    }
    for (const [, anchor] of text.matchAll(/<a (?:name|id)="([\w-]+)"/g)) anchors.add(anchor);
    docs.set(id, { file, text, anchors, rules, invariantLines });
  }
  return docs;
}
