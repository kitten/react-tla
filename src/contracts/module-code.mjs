export function moduleCode(source) {
  const lines = source.split(/\r?\n/);
  const code = [];
  const token = /\\\*[^\n]*|"|\(\*/g;
  const block = /\(\*|\*\)/g;
  const string = /\\.|"/g;
  let quoted = false;
  let depth = 0;
  for (const line of lines) {
    let clean = '';
    let offset = 0;
    // Inside nested block comments only the comment delimiters matter.
    while (offset < line.length) {
      const pattern = depth ? block : quoted ? string : token;
      pattern.lastIndex = offset;
      const match = pattern.exec(line);
      if (!depth && !quoted) clean += line.slice(offset, match?.index) + ' ';
      if (!match) break;
      if (match[0] === '"') quoted = !quoted;
      if (match[0] === '(*') depth++;
      if (match[0] === '*)') depth--;
      offset = pattern.lastIndex;
    }
    code.push(clean);
  }
  const definitions = code.join('\n');
  const header = /^[ \t]*-{4,}\s*MODULE\b/m;
  const start = definitions.search(header);
  // A reader can ignore arbitrary preamble prose before the module.
  // An unmatched quote or comment there must not swallow the imports.
  // Prefer the visible header when an example module is commented out.
  if (start < 0) {
    const raw = source.search(header);
    if (raw > 0) return moduleCode(source.slice(raw));
  }
  const body = definitions.slice(Math.max(0, start));
  // A nested module's footer leaves the containing module in scope.
  // Callers also pass fragments that omit the opening header.
  let modules = start < 0 ? 1 : 0;
  // Module delimiters are tokens, including after another declaration
  // on the same line. Strings and comments have already been removed.
  for (const marker of body.matchAll(/(-{4,}\s*MODULE\b|={4,})/g)) {
    if (marker[1].startsWith('-')) modules++;
    else if (--modules === 0) return body.slice(0, marker.index);
  }
  return body;
}
