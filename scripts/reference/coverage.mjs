// Read the same coverage rows a reviewer sees. Only explicit rule links
// in the disposition confer a route to a check. A shared LLP is insufficient.
const inventory = 'tree/l5/api-coverage/coverage-gap-inventory.md';
const packageMap = 'tree/l5/api-coverage/react-package-coverage.md';
const plain = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/ \(llp\/[^)]+\)/g, '')
    .replaceAll('`', '');

function entries(lines, file, pattern, width) {
  const rows = new Map();
  for (const [i, line] of lines(file).entries()) {
    if (!pattern.test(line)) continue;
    const fields = line.slice(2, -2).split(' | ');
    const key = plain(fields[0]);
    const source = file + ':' + (i + 1);
    if (fields.length !== width || rows.has(key)) throw new Error('Invalid coverage row at ' + source);
    rows.set(key, { fields, source });
  }
  return rows;
}

export function coverageIndex(lines, workspace, ruleCommands) {
  const explain = workspace ? 'pnpm check explain' : 'pnpm exec react-tla explain';
  const gaps = entries(lines, inventory, /^\| G\d+ \| /, 8);
  const packages = entries(lines, packageMap, /^\| `/, 3);
  const index = new Map();
  const groups = new Map();
  const apiGaps = new Map();
  const identity = [];
  for (const [name, { fields, source }] of packages) {
    const [, entry, scope] = fields;
    index.set(name, [
      'Package  ' + name,
      'Scope  ' + plain(scope),
      'Entry  ' + plain(entry),
      'Source  ' + source,
    ]);
  }
  for (const [id, { fields, source }] of gaps) {
    const [, location, , gap, group, , disposition, why] = fields;
    const label =
      /`([^`]+)` row/.exec(location)?.[1] ??
      /^llp\/(\d{4}-[^,]+)\.\w+\.md/.exec(location)?.[1] ??
      plain(location.split(';')[0]);
    const summary = id + '  ' + label + '  [' + disposition + ']';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(summary);

    const keys = new Set();
    const commands = new Set();
    for (const [, file, number, anchor] of why.matchAll(
      /\]\((?:\.\.\/)+(llp\/(\d{4})-[^ )]+\.md)#(b\d+)\)/g
    )) {
      const key = number + '#' + anchor;
      keys.add(key);
      for (const command of ruleCommands(key, file, disposition === 'closed')) commands.add(command);
    }
    if (group === 'identity') identity.push(id + '  ' + plain(gap) + ' · ' + plain(why));
    const checks = [...commands].map((command) => 'Replay  ' + command);
    if (checks.length && !workspace)
      checks.unshift('Run replays in the react-tla workspace.');
    const proofs = [...keys].map((key) => `Proof  ${explain} '${key}'`);
    index.set(id, [
      'Gap  ' + id + ' · ' + group + ' · ' + disposition,
      'Scope  ' + plain(gap),
      'Basis  ' + plain(why),
      ...checks,
      ...proofs,
      'Location  ' + plain(location),
      'Source  ' + source,
      'Browse  ' + explain + ' coverage/' + group,
    ]);
    if (location.startsWith(packageMap + ',')) {
      const pkg = index.get(label);
      if (!pkg) throw new Error('Unknown package at ' + source);
      pkg.push('Gap  ' + explain + ' ' + id, ...checks, ...proofs);
    } else if (/^tree\/l5\/api-coverage\/(react|renderer)-api-coverage\.md,/.test(location)) {
      if (!apiGaps.has(label)) apiGaps.set(label, []);
      apiGaps.get(label).push('  Gap  ' + explain + ' ' + id);
    }
  }

  const browse = [
    'Coverage  ' + gaps.size + ' gaps · ' + packages.size + ' packages',
    'Closed entries cover the stated scope. A ruled-out entry can still have open work beyond its checked scope.',
    'Browse  ' + explain + ' coverage/packages',
  ];
  for (const [group, rows] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
    const key = 'coverage/' + group;
    browse.push('Browse  ' + explain + ' ' + key + '  # ' + rows.length + ' gaps');
    index.set(key, [
      'Coverage  ' + group + ' · ' + rows.length + ' gaps',
      'Open a row with ' + explain + ' ' + rows[0].split(' ')[0],
      ...rows,
    ]);
  }
  index.set('coverage', [...browse, 'Examples  ' + explain + ' G61 · ' + explain + ' react-devtools-core']);
  index.set('coverage/packages', [
    'Packages  ' + packages.size,
    'Open a package with ' + explain + ' react-devtools-core',
    ...packages.keys(),
  ]);
  return { index, apiGaps, identity };
}
