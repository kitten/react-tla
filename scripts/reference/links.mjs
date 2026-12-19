import { readFileSync, statSync, readdirSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';

function headings(lines) {
  const ids = new Set();
  for (const line of lines) {
    for (const [, id] of line.matchAll(/<(?:a|h[1-6])\s+[^>]*?(?:id|name)=["']([^"']+)["']/gi)) ids.add(id);
    const title = /^#{1,6}\s+(.+)/.exec(line)?.[1];
    if (!title) continue;
    const slug = title.trim().replace(/\[([^\]]*)\]\([^)]+\)/g, '$1').toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-');
    let id = slug;
    for (let suffix = 1; ids.has(id); suffix++) id = slug + '-' + suffix;
    ids.add(id);
  }
  return ids;
}

function markdown(text) {
  let fence;
  return text.split('\n').map(line => {
    const delimiter = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (delimiter) {
      if (fence && delimiter.startsWith(fence)) fence = undefined;
      else if (!fence) fence = delimiter;
      return '';
    }
    return fence ? '' : line;
  });
}

// With a tar manifest the source files supply bytes, never missing destinations.
export function checkLinks(root, documents, packed) {
  const errors = [], cache = new Map(), entries = new Map();
  const visible = path => {
    if (path === '..' || path.startsWith('../') || posix.isAbsolute(path)) return false;
    if (packed) return packed.has('package/' + path) || [...packed].some(f => f.startsWith('package/' + path + '/'));
    let parent = root;
    for (const part of path.split('/')) {
      if (!entries.has(parent)) entries.set(parent, new Set(readdirSync(parent)));
      if (!entries.get(parent).has(part)) return false;
      parent = join(parent, part);
    }
    return true;
  };
  const data = name => {
    if (!cache.has(name)) {
      const lines = markdown(readFileSync(join(root, name), 'utf8'));
      cache.set(name, { lines, ids: headings(lines) });
    }
    return cache.get(name);
  };
  for (const name of documents) {
    const { lines } = data(name);
    for (const [i, line] of lines.entries()) {
      const refs = /\]\(\s*<?([^\s)>]+)>?(?:\s+"[^"]*")?\)|^\s{0,3}\[[^\]]+\]:\s*<?([^\s>]+)>?|<(?:a|img)\s+[^>]*?(?:href|src)=["']([^"']+)["']/gi;
      for (const match of line.replace(/`+[^`]*?`+/g, 'code').matchAll(refs)) {
        const href = match[1] ?? match[2] ?? match[3];
        if (/^(?:[a-z]+:|\/\/)/i.test(href)) continue;
        const error = why => errors.push(name + ':' + (i+1) + ' ' + why + ' ' + href);
        let path, id;
        try {
          [path, id] = href.split('#').map(decodeURIComponent);
        } catch { error('bad encoding'); continue; }
        const dest = path ? posix.join(dirname(name), path.split('?')[0]).replace(/\/$/, '') : name;
        if (!visible(dest)) { error('missing'); continue; }
        if (!id) continue;
        const range = /^L(\d+)(?:-L?(\d+))?$/.exec(id);
        if (statSync(join(root, dest)).isDirectory()) error('fragment on directory');
        else if (range) {
          const first = Number(range[1]), last = Number(range[2] ?? first);
          const list = data(dest).lines;
          if (first < 1 || last < first || last > list.length - Number(list.at(-1) === '')) error('line range');
        } else if (!data(dest).ids.has(id)) error('unknown heading');
      }
    }
  }
  return errors;
}
