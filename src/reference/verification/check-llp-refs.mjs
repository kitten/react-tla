import { checkLinks } from './links.mjs';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { llpRef, loadLLPs } from './llps.mjs';
import { filesUnder, read } from '../../checker/specs.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const docs = loadLLPs(root);
const indexPaths = ['docs-index', 'test-index', 'source-index'];
const citation = /`((?:Docs [\w/-]+#[\w-]+)|(?:Test [\w./-]+ "[^"\n]+")|(?:Source [\w./-]+:\d+@[0-9a-f]+))`/g;
const citations = new Set(indexPaths.flatMap((index) =>
  [...read(join(root, 'conformance', index + '.md')).matchAll(citation)].map((match) => match[1]),
));
const errors = [];
for (const { file, text } of docs.values()) {
  const path = relative(root, file);
  if (/\b(?:https?|ftp):\/\/|\]\(\/\//i.test(text)) errors.push(`${path}: external URL`);
  for (const [, anchor] of text.matchAll(citation)) {
    if (!citations.has(anchor)) errors.push(`${path}: unindexed citation: ${anchor}`);
  }
}

const roots = ['llp', 'public', 'tree', 'src', 'kit', 'harness'];
for (const dir of ['scripts', 'examples', 'conformance']) {
  if (existsSync(join(root, dir))) roots.push(dir);
}
const files = roots.flatMap(dir => filesUnder(join(root, dir)));
let count = 0;
for (const file of files.filter((name) => /\.(?:md|[cm]?[jt]s|tla|sh)$/.test(name) && !/\.test\.[cm]?[jt]s$/.test(name))) {
  for (const [ref, id, anchor] of read(file).matchAll(llpRef)) {
    const target = docs.get(id);
    if (!target || (anchor && !target.anchors.has(anchor))) {
      errors.push(`${relative(root, file)}: invalid ${ref}`);
    }
    count++;
  }
}
errors.push(...checkLinks(root, [
  'README.md', 'skills/react-tla/SKILL.md',
  ...files.filter(name => name.endsWith('.md')).map(path => relative(root, path)),
  ...indexPaths.map(name => 'conformance/' + name + '.md'),
]));
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Checked ${count} LLP references across ${docs.size} LLPs`);
}
