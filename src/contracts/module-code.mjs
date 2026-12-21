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
  const start = definitions.search(/^[ \t]*-{4,}\s*MODULE\b/m);
  return definitions.slice(Math.max(0, start)).split(/^[ \t]*={4,}[ \t]*$/m, 1)[0];
}
