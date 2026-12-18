const propertySections = {
  INVARIANT: 'INVARIANT',
  INVARIANTS: 'INVARIANT',
  PROPERTY: 'PROPERTY',
  PROPERTIES: 'PROPERTY',
};
const directives = /^(?:INIT|NEXT|SPECIFICATION|CONSTANTS?|CONSTRAINTS?|ACTION_CONSTRAINTS?|SYMMETRY|VIEW|ALIAS|POSTCONDITION|CHECK_DEADLOCK)\b/;

export function readConfig(text) {
  const properties = new Map();
  const rest = [];
  let section;
  for (const line of text.split('\n')) {
    const [first, ...following] = line.replace(/\\\*.*$/, '').trim().split(/\s+/);
    if (!first) continue;
    if (Object.hasOwn(propertySections, first)) {
      section = propertySections[first];
      for (const name of following) properties.set(name, section);
    } else if (!section || directives.test(first)) {
      section = undefined;
      rest.push(line);
    } else {
      for (const name of [first, ...following]) properties.set(name, section);
    }
  }
  return { properties, rest };
}
