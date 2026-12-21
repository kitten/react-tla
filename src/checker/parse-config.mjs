const propertySections = {
  INVARIANT: 'INVARIANT',
  INVARIANTS: 'INVARIANT',
  PROPERTY: 'PROPERTY',
  PROPERTIES: 'PROPERTY',
};
const directives = /^(?:INIT|NEXT|SPECIFICATION|CONSTANTS?|CONSTRAINTS?|ACTION_CONSTRAINTS?|SYMMETRY|VIEW|ALIAS|POSTCONDITION|CHECK_DEADLOCK)\b/;

// everystate accepts several directives per line and nested block comments.
// Preserve strings verbatim when removing comments and property selections.
function configLines(text) {
  const token = /"(?:[^"\\]|\\.)*"|\\\*[^\n]*|\(\*/g;
  const block = /\(\*|\*\)/g;
  let depth = 0;
  return text.split('\n').map(line => {
    let clean = '';
    let offset = 0;
    while (offset < line.length) {
      const pattern = depth ? block : token;
      pattern.lastIndex = offset;
      const match = pattern.exec(line);
      if (!depth) clean += line.slice(offset, match?.index);
      if (!match) break;
      if (match[0] === '(*') {
        if (!depth) clean += ' ';
        depth++;
      } else if (match[0] === '*)') depth--;
      else if (match[0].startsWith('"')) clean += match[0];
      offset = pattern.lastIndex;
    }
    return clean;
  });
}

export function readConfig(text) {
  const properties = new Map();
  const rest = [];
  let section;
  for (const line of configLines(text)) {
    let start = section ? null : 0;
    for (const match of line.matchAll(/"(?:[^"\\]|\\.)*"|[^\s"]+/g)) {
      const word = match[0];
      if (Object.hasOwn(propertySections, word)) {
        if (start !== null && line.slice(start, match.index).trim()) rest.push(line.slice(start, match.index).trimEnd());
        start = null;
        section = propertySections[word];
      } else if (section && directives.test(word)) {
        start = match.index;
        section = undefined;
      } else if (section) {
        properties.set(word, section);
      }
    }
    if (start !== null && line.slice(start).trim()) rest.push(line.slice(start));
  }
  return { properties, rest };
}
