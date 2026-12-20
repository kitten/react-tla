import { basename, join } from 'node:path';
import { filesUnder, read } from '../../checker/specs.mjs';

// Keep run order independent of filenames. The table uses the last run
// for each profile (R-158), while explain shows the complete history.
export const ledgers = [
  'baseline-bound-evidence.ndjson',
  'class-components-bound-evidence.ndjson',
  'core-api-bound-evidence.ndjson',
  'element-and-scalar-bound-evidence.ndjson',
  'pin-refresh-bound-evidence.ndjson',
  'devtools-bound-evidence.ndjson',
  'library-contracts-bound-evidence.ndjson',
  'composition-bound-evidence.ndjson',
  'projection-kernel-bound-evidence.ndjson',
  'public-bound-evidence.ndjson',
];

export const llpRef = /@ref LLP (\d{4})(?:#([\w-]+))?/g;
export const tlaRef = /TLA ((?:tree|public)\/[\w./-]+\.tla#[A-Za-z_][\w]*)/g;

export const tlaTargets = text => [...text.matchAll(tlaRef)].map(match => match[1]);

export function propertyRefs(comment) {
  return {
    rules: [...comment.matchAll(llpRef)].map(([, id, anchor]) => ({ id, anchor })),
    invariants: [...comment.matchAll(/@invariant (INV-[A-Z]+)\b/g)].map(match => match[1]),
  };
}

function slug(heading) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').trim().replace(/\s+/g, '-');
}

export function loadLLPs(root, rulings) {
  const docs = new Map();
  const directory = join(root, 'llp');
  for (const file of filesUnder(directory, join(directory, 'private'))) {
    const name = basename(file);
    if (!name.endsWith('.md')) continue;
    const parts = /^(\d{4})-[\w-]+\.(explainer|guide)\.md$/.exec(name);
    if (!parts) throw new Error(`Invalid LLP filename: ${name}`);
    const [, id, kind] = parts;
    if (docs.has(id)) throw new Error(`Duplicate LLP number: ${id}`);
    const text = read(file);
    if (rulings) {
      for (const section of text.split(/^## /m).slice(1)) {
        const ruling = /^(R-\d+)\n/.exec(section)?.[1];
        if (!ruling) continue;
        if (rulings.has(ruling)) throw new Error(`Duplicate ruling ${ruling} in ${file} and ${rulings.get(ruling).file}`);
        rulings.set(ruling, { file, section });
      }
    }
    const type = kind[0].toUpperCase() + kind.slice(1);
    if (!text.includes(`**Type:** ${type}`) ||
        !/^\*\*Status:\*\* (?:Active|Draft|Deferred)\s*$/m.test(text)) {
      throw new Error(`Missing LLP type or status: ${name}`);
    }

    const anchors = new Set();
    const spans = new Map();
    let section;
    let rule;
    const invariantLines = [];
    for (const [i, line] of text.split('\n').entries()) {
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
        if (spans.has(anchor)) throw new Error(`${name}: duplicate ${anchor}`);
        rule = { line: i + 1, heading: line, lines: [] };
        spans.set(anchor, rule);
        anchors.add(anchor);
      }
      if (rule) rule.lines.push(line);
      if (section === 'invariants') invariantLines.push(line);
    }
    const rules = new Map();
    for (const [anchor, { line, heading, lines }] of spans) {
      const prose = lines.join('\n');
      rules.set(anchor, { line, heading, prose, targets: tlaTargets(prose), proseOnly: /\bprose-only\b/i.test(prose) });
    }
    for (const [, anchor] of text.matchAll(/<a (?:name|id)="([\w-]+)"/g)) anchors.add(anchor);
    docs.set(id, { file, text, anchors, rules, invariantLines });
  }
  return docs;
}
