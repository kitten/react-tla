import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkProofIndex, conformanceHints, proofRun } from '../../../kit/reporting/proof.mjs';
import { flightCases, traceCommands } from '../../flight/command.mjs';
import { contracts as publicContracts, environments, jointGroups, jointProfile, operatorPremises } from '../../contracts/public-contracts.mjs';
import { asyncCaptureAPIs, shellCommand } from './discovery.mjs';
import { bindNavigation, navigationFor } from './navigation.mjs';
import { coverageIndex } from './coverage.mjs';
import { ledgers, loadLLPs, propertyRefs } from '../verification/llps.mjs';
import { annotation, configuredSpecs, filesUnder, isManualConfig, moduleImports, publicDir, read, readConfig } from '../../checker/specs.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const local = file => relative(root, file);
const lines = file => read(join(root, file)).trimEnd().split('\n');
const table = 'conformance/bound-table.tsv';
const index = 'README.md';
const ledger = 'llp/0479-historical-limits.explainer.md';
const decisions = 'llp/0486-ruling-catalogue.explainer.md';
const provenanceNote = 'This project assigns source tags and ruling categories independently of the React team (LLP 0486 B1, 0486#b1).';
const catalogueFile = 'public/contract-catalogue.json';
const apiMaps = [
  'tree/l5/api-coverage/react-api-coverage.md',
  'tree/l5/api-coverage/renderer-api-coverage.md',
];

// A shared suite can cover several rules. Each recipe in a list names
// its owners so unrelated tests and their build requirements stay out.
function verificationReplays(text, key) {
  const section = text.split(/^## Verification and completion$/m)[1]?.split(/^## /m, 1)[0] ?? '';
  const lines = section.split('\n').filter(line => line.includes('`pnpm exec vitest run '));
  const anchor = key.split('#')[1].toUpperCase();
  const commands = [];
  for (const line of lines) {
    const owners = /^- (B\d+(?:, B\d+)*) — /.exec(line);
    if (lines.length > 1 && !owners) throw new Error('Missing replay owners for ' + key);
    if (owners && !owners[1].split(', ').includes(anchor)) continue;
    const recipe = /`(pnpm exec vitest run [\w./-]+\.test\.mjs(?: -t (?:[\w.-]+|'[\w ().|-]+'))?)`/.exec(line);
    if (!recipe) throw new Error('Invalid Vitest replay for ' + key);
    commands.push(recipe[1]);
  }
  if (!commands.length) throw new Error('Missing Vitest replay for ' + key);
  return commands;
}

function append(map, key, value) {
  if (!map.has(key)) map.set(key, []);
  map.get(key).push(value);
}

async function mutantLocations(files) {
  const targets = new Map();
  for (const spec of configuredSpecs(join(root, 'tree'), files)) {
    targets.set(spec.cfg, spec);
    if (!spec.alternate && !spec.trace) targets.set(spec.source, spec);
  }
  const result = new Map();
  for (const file of files.filter(f => f.endsWith('.mutants.mjs'))) {
    const { default: edits } = await import(pathToFileURL(file).href);
    for (const edit of edits) {
      const spec = targets.get(resolve(dirname(file), edit.config ?? edit.module ?? edit.file));
      append(result, local(spec.tla) + '#' + edit.property, local(file) + ':' + edit.name);
    }
  }
  return result;
}

function reviewMentions() {
  const result = new Map();
  const text = lines(ledger);
  const start = text.indexOf('## Pairing review rulings');
  if (start < 0) throw new Error('Missing pairing review in ' + ledger);
  for (let i = start + 1; i < text.length && !text[i].startsWith('## '); i++) {
    // Identify evidence rows by structure so descriptive register names can change.
    if (!/^(?:\| [^|]*\d[^|]*\||\d+\. \*\*)/.test(text[i])) continue;
    // Count the reviewed LLPs in the text, not the owners in link destinations.
    for (const [, first, last = first] of text[i].replace(/\]\([^)]+\)/g, ']').matchAll(/\b(0\d{3})(?:–(0\d{3}))?\b/g)) {
      for (let n = Number(first); n <= Number(last); n++) append(result, String(n).padStart(4, '0'), i + 1);
    }
  }
  return result;
}

// Include supporting evidence cited by LLPs, without collecting arbitrary
// conformance links (for example reports or the gate policy).
const evidencePaths = [
  /^queue-five(?:-final|-publications)?\.tsv$/,
  /^[\w-]+-index\.md$/,
  /^external-store-r001\/trace-uses(?:-silent)?\.ndjson$/,
  /^flight\/flight-date-roundtrip\/(?:pin|release)\.json$/,
  /^flight\/flight-(?:blob-render|promise-rejection|demand-render)\/replay\.mjs$/,
  /^flight\/flight-demand-render\/mixed-framing\.mjs$/,
];

function evidenceLocations(file, text, mentions) {
  const commands = [], files = [], historical = [], revisions = new Map(), links = new Set();
  const command = /\b(?:pnpm|react-tla (?:check|compare-flight|conformance|explain|find)|(?:node|sh|bash) [\w@./$"-]+\.(?:mjs|sh|js)|git (?:archive|worktree|show|checkout)|REACT_TLA_ENGINE=|NODE_ENV=)\b/;
  let start;
  for (const [i, line] of text.entries()) {
    if (/^\s*```sh\s*$/.test(line)) start = i + 1;
    if (/Flight case: [\w-]+/.test(line)) historical.push(i + 1);
    if (start && /^\s*```\s*$/.test(line)) {
      commands.push(start + '–' + (i + 1));
      start = undefined;
    } else if (!start && command.test(line)) {
      commands.push(i + 1);
    } else if (!start && /\b(?:src|scripts|harness|examples|conformance|test)\/\S+\.(?:sh|mjs)\b/.test(line)) {
      const refs = /\bscripts\/check-flight-/.test(line) ? historical : files;
      refs.push(i + 1);
    }
    for (const [ref] of line.matchAll(/(?<![\w-])[\da-f]{7,40}(?![\w-])\^?/g)) {
      if (/[a-f]/.test(ref)) append(revisions, ref, i + 1);
    }
    for (const [, path] of line.matchAll(/source checkout\]\([^)]+\) `(conformance\/[^`]+)`/g)) {
      if (evidencePaths.some(pattern => pattern.test(path.slice('conformance/'.length)))) links.add(path);
    }
    for (const [, path] of line.matchAll(/\]\((?:\.\.\/)?(conformance\/[^)]+|\d{4}-[\w.-]+\.md#[\w-]+)\)/g)) {
      if (path.startsWith('conformance/')) {
        const file = path.slice('conformance/'.length).split('#')[0];
        if (!ledgers.includes(file) && !evidencePaths.some(pattern => pattern.test(file))) continue;
      }
      const link = path.includes('/') ? path : 'llp/' + path;
      if (link === decisions + '#decisions') continue;
      links.add(link);
    }
  }
  const locations = [];
  if (commands.length) locations.push('LLP command references  ' + file + ':' + commands.join(', '));
  if (files.length) locations.push('LLP file references (check cited checkout and pin)  ' + file + ':' + files.join(', '));
  if (historical.length) locations.push('Historical script references (check cited checkout and pin)  ' + file + ':' + historical.join(', '));
  const refs = [...revisions].map(([ref, occurrences]) => ref + ' at ' + occurrences.join(', '));
  if (refs.length) locations.push('Revision and pin references  ' + file + '  ' + refs.join(' · '));
  if (mentions) locations.push('Pairing review mentions  ' + ledger + ':' + [...new Set(mentions)].join(', '));
  for (const link of links) {
    if (!existsSync(join(root, link.split('#')[0]))) locations.push('Source checkout only  ' + file);
    locations.push('Cited  ' + link);
  }
  return locations;
}

function documentIndex(rulings) {
  const reviews = reviewMentions();
  const docs = loadLLPs(root, rulings);
  const addonSuites = new Map([...docs.get('0487').text.matchAll(
    /^\| (\w+) \| `(pnpm check devtools[\w-]*)`/gm,
  )].map(([, name, command]) => [name, command]));
  const entries = lines(index);
  const start = entries.indexOf('## LLP index');
  const end = entries.indexOf('## Proof evidence', start + 1);
  if (start < 0 || end < 0) throw new Error('Missing LLP index or proof evidence in ' + index);
  const rules = new Map(), citations = new Map(), recipes = new Map(), focused = new Map();
  for (const [number, doc] of docs) {
    const file = local(doc.file);
    // Historical reviews and rulings can cite recipes owned by other LLPs.
    const body = doc.text.split(/^## Decisions$|^<!-- Ruling records -->$/m, 1)[0];
    const text = body.split('\n');
    const entry = entries.findIndex((line, i) => i > start && i < end &&
      line.startsWith(`- [${number} · `) && line.includes(`](${file})`)) + 1;
    if (!entry) throw new Error(`Missing LLP ${number} in ${index}`);
    const sections = text.flatMap((line, i) => line.startsWith('## ') && line !== '## Intent and status'
      ? [line.slice(3) + ' ' + (i + 1)] : []);
    const guide = `${index}:${entry} · LLP lines: ${sections.join(', ')}`;
    const context = evidenceLocations(file, text, reviews.get(number));
    const libraries = body.includes('pnpm check libraries');
    for (const [anchor, { line, targets }] of doc.rules) {
      const key = number + '#' + anchor;
      const location = file + ':' + line;
      const suites = new Set(libraries ? ['pnpm check libraries'] : []);
      for (const target of targets) {
        if (!target.startsWith('tree/addons/devtools/')) continue;
        const name = basename(target.split('#')[0], '.tla');
        const command = addonSuites.get(name) ?? (name.startsWith('Trace') ? null : 'pnpm check devtools');
        if (command) suites.add(command);
      }
      const details = [`LLP ${key}  ${location}`, guide, ...[...suites].map(command => 'Suite  ' + command), ...context];
      rules.set(key, { props: [...targets], suites, details });
    }
    function cite(id, kind, location) {
      if (!citations.has(id)) citations.set(id, new Map());
      const groups = citations.get(id);
      if (!groups.has(number)) groups.set(number, { guide, context, recipes: [], historical: [] });
      groups.get(number)[kind].push(location);
    }
    for (const [i, line] of text.entries()) {
      const location = file + ':' + (i + 1);
      const command = /^pnpm exec sh (scripts\/model\/controls\/check-[a-z-]+\.sh) "\$report_dir"$/.exec(line);
      if (command) append(focused, command[1], { command: line, location });
      for (const [, id] of line.matchAll(/\bflight\s+(?:--describe\s+)?([a-z][\w-]*)\b/g)) {
        if (line.includes('pnpm')) cite(id, 'recipes', location);
      }
      for (const [, id] of line.matchAll(/`react-tla explain ([\w-]+)`/g)) {
        if (flightCases.has(id) && id !== 'pin-refresh') cite(id, 'recipes', location);
      }
      for (const [, id] of line.matchAll(/Flight case: ([\w-]+)/g)) cite(id, 'historical', location);
      for (const [, id] of line.matchAll(/\bcheck-flight-([\w-]+)\.(?:sh|mjs)/g)) {
        cite(id, 'historical', location);
      }
      for (const [cfg] of line.matchAll(/tree\/[\w./-]+\/manual-configs\/[\w.-]+\.cfg/g)) append(recipes, cfg, location);
    }
  }

  return { docs, rules, citations, recipes, focused };
}


const categoryAliases = new Map([
  ['MODEL-ERROR', 'MODEL-CORRECTION'],
  ['CONTRACT-VIOLATION', 'CALLER-CONTRACT-BREACH'],
]);

function retiredRulings(docs) {
  const ids = docs.get('0486').text.matchAll(/^Retired ruling ID (R-\d+)\./gm);
  return new Set(Array.from(ids, match => match[1]));
}

function rulingCategories(docs, rulings) {
  for (const id of retiredRulings(docs)) {
    if (rulings.has(id)) throw new Error('Cannot reuse retired ruling ID ' + id);
  }
  const categories = new Map();
  const all = docs.get('0486').text.split('\n');
  const start = all.indexOf('### Category counts');
  const glossary = all.slice(all.indexOf('### Resolution status'), start).join('\n');
  const statuses = new Set([...glossary.matchAll(/^\| ([A-Z-]+) \| \d+ \| /gm)].map(match => match[1]));
  let category;
  for (let i = start + 1; i < all.length; i++) {
    const line = all[i];
    if (line.startsWith('## ')) break;
    if (line.startsWith('### ')) {
      category = line.slice(4).trim();
      continue;
    }
    if (!category || !line.startsWith('| [R-')) continue;
    const row = /^\| \[(R-\d+)\]\(([^)]+)\) \| ([^|]+) \| ([^|]+) \| ([A-Z-]+) \|$/.exec(line);
    if (!row || !statuses.has(row[5])) throw new Error(`Invalid ruling or status at ${decisions}:${i + 1}`);
    const [, id, link, scope, disposition, status] = row;
    if (categories.has(id)) throw new Error('Duplicate ledger entry for ' + id);
    const evidence = 'llp/' + link;
    const owner = rulings.get(id);
    if (!owner || evidence !== 'llp/' + basename(owner.file) + '#' + id.toLowerCase()) {
      throw new Error('Incorrect ruling evidence for ' + id);
    }
    categories.set(id, { id, category, status, scope, disposition, evidence, line: i + 1 });
  }
  for (const id of rulings.keys()) {
    if (!categories.has(id)) throw new Error('Missing ruling in ledger: ' + id);
  }
  return categories;
}

export function listRulings({ category, status } = {}) {
  const rulings = new Map();
  const docs = loadLLPs(root, rulings);
  const entries = rulingCategories(docs, rulings);
  const canonical = categoryAliases.get(category) ?? category;
  return [...entries.values()].filter(entry =>
    (canonical === undefined || entry.category === canonical) &&
    (status === undefined || entry.status === status));
}

function rulingIndex(rulings, categories, byRuling) {
  const result = new Map();
  for (const [id, { file, section }] of rulings) {
    const rel = local(file);
    const all = read(file).split('\n');
    const headingLine = all.findIndex(line => line.trim() === `## ${id}`) + 1;
    const out = [
      `Ruling  ${id}  ${rel}${headingLine ? ':' + headingLine : ''}`,
      `Anchor  ${rel}#${id.toLowerCase()}`,
    ];
    const meta = categories.get(id);
    if (meta) {
      out.push(`Category  ${meta.category}  ${decisions}:${meta.line}`);
      out.push(`Status  ${meta.status}`);
      if (meta.scope) out.push(`Scope  ${meta.scope}`);
      if (meta.disposition) out.push(`Disposition  ${meta.disposition}`);
    }
    const body = section.split('\n').slice(1).join('\n').trim();
    if (body) {
      for (const line of body.split('\n')) {
        if (line.trim()) out.push('  ' + line.trim());
      }
    }
    for (const citation of evidenceLocations(rel, body.split('\n'))) {
      if (citation.startsWith('Cited  conformance/')) out.push(citation);
    }
    for (const prop of byRuling.get(id) ?? []) {
      out.push(`Property  ${prop}`);
    }
    result.set(id, out);
  }
  return result;
}

const apiMapLegends = {
  'tree/l5/api-coverage/react-api-coverage.md': 'tree/l5/api-coverage/react-api-coverage.md:10-19',
  'tree/l5/api-coverage/renderer-api-coverage.md': 'tree/l5/api-coverage/renderer-api-coverage.md:3-9',
};
const storeBoundary = {
  label: 'Standard environment', module: 'StoreBoundaryEnvironment',
  path: 'public/environments/StoreBoundaryEnvironment.tla',
  exportPath: '@0no-co/react-tla/environments/store-boundary.tla',
};
const contractEnvironments = {
  ExternalStoreContract: [{
    label: 'Standard environment', module: 'ExternalStoreEnvironment',
    path: 'public/environments/ExternalStoreEnvironment.tla',
    exportPath: '@0no-co/react-tla/environments/external-store.tla',
  }, storeBoundary],
  TransitionsContract: [{
    label: 'Standard environment', module: 'TransitionSchedule',
    path: 'public/environments/TransitionSchedule.tla',
    exportPath: '@0no-co/react-tla/environments/transition-schedule.tla',
  }],
  UpdateQueueContract: [
    {
      label: 'Standard environment',
      module: 'UpdateQueueEnvironment',
      path: 'public/environments/UpdateQueueEnvironment.tla',
      exportPath: '@0no-co/react-tla/environments/update-queue.tla',
    },
    {
      label: 'Class-selection relation',
      module: 'UpdateQueueClassSelection',
      path: 'public/environments/UpdateQueueClassSelection.tla',
      exportPath: '@0no-co/react-tla/environments/update-queue-class-selection.tla',
    },
  ],
  SuspenseContract: [
    {
      label: 'Standard environment',
      module: 'SuspenseEnvironment',
      path: 'public/environments/SuspenseEnvironment.tla',
      exportPath: '@0no-co/react-tla/environments/suspense.tla',
    },
    storeBoundary,
  ],
  SuspenseTransitionsContract: [
    {
      label: 'Standard environment',
      module: 'SuspenseTransitionsEnvironment',
      path: 'public/environments/SuspenseTransitionsEnvironment.tla',
      exportPath: '@0no-co/react-tla/environments/suspense-transitions.tla',
    },
  ],
  ReconcilerContract: [
    {
      label: 'Standard environment',
      module: 'RootEnvironment',
      path: 'public/environments/RootEnvironment.tla',
      exportPath: '@0no-co/react-tla/environments/root.tla',
    },
  ],
};
const provenanceRulingCategories = new Set(['OBSERVED', 'UNDOCUMENTED', 'REACT-BUG']);

function profileSelector(cfg) {
  return cfg.replace(/^tree\/(?:addons\/([\w-]+)\/)?/, (_, addon) =>
    addon ? `--addon ${addon} --only ` : '--only ');
}

// Prefer a checked profile for the named API over a shared prerequisite.
const primaryProfiles = new Map(Object.entries({
  useActionState: 'ActionQueueCheck', useState: 'UseStateBailout', useReducer: 'UseReducerBailout',
  useContext: 'ContextObjectIs', useDeferredValue: 'DeferredObjectIs', useRef: 'ClientWrappers',
  useOptimistic: 'OptimisticPassthrough', memo: 'MemoRows',
  flushSync: 'DOMEntry', useLayoutEffect: 'DOMEntry', useEffect: 'RenderCommit',
  Suspense: 'Suspense', Activity: 'ActivityContract', StrictMode: 'StrictModeResiduals',
  useSyncExternalStore: 'StorePublication', useTransition: 'TransitionScheduleCheck',
}));

const passiveReplay = [
  '  Passive order  0040#b4 · live-update and delete-subtree · R-073',
  '  Release  react-tla conformance --source release --mode production --host mutation --leaf render-commit',
];

function apiSummary(name, list, contracts, ruleKeys, rulingIds, properties, gapLinks) {
  const scopes = new Set(list.map(item => item.scope));
  const profiles = new Set(properties.flatMap(row => row.checkedProfiles));
  const runnable = [...profiles].filter(cfg => !isManualConfig(cfg) && !cfg.endsWith('.trace.cfg'));
  const first = runnable.find(cfg => basename(cfg) === primaryProfiles.get(name) + '.cfg') ?? runnable[0];
  const command = first ? 'check ' + profileSelector(first) : `explain '${ruleKeys[0] ?? [...rulingIds][0]}'`;
  const none = ruleKeys.length
    ? 'none (no mapped contract is a public library interface)'
    : 'none (no paired LLP rule)';
  const environments = contracts.flatMap(entry => contractEnvironments[entry.module] ?? []);
  const observations = {
    useSyncExternalStore: ['StoreAttemptEnvironment'], Suspense: ['ResourceAttemptEnvironment', 'LifetimeEnvironment'],
    useTransition: ['ResourceAttemptEnvironment'], useActionState: ['ActionQueueEnvironment'],
    StrictMode: ['CommitObservationEnvironment'], Activity: ['CommitObservationEnvironment'],
    useState: ['HookObservationEnvironment'], useReducer: ['HookObservationEnvironment'],
    useRef: ['CacheObservationEnvironment'], useOptimistic: ['ActionQueueEnvironment'],
  };
  const modules = [...environments.map(env => env.module), ...(observations[name] ?? [])];
  const count = (n, label) => `${n} ${label}${n === 1 ? '' : 's'}`;
  return [
    `Summary  ${name}`,
    `  Scope  ${[...scopes].join(' ')}`,
    `  Public contract  ${contracts.map(entry => entry.module).join(', ') || none}`,
    `  Standard environment  ${modules.join(', ') || 'none'}`,
    `  Evidence  ${count(ruleKeys.length, 'rule')} · ${count(rulingIds.size, 'ruling')} · ${count(profiles.size, 'profile')} checked at bounds`,
    `  Run  react-tla ${command}`,
    ...(name === 'useRef' ? [
      '  Retained cell or remount  react-tla explain CacheObservationEnvironment#RefCell',
      '  Commit attachment and cleanup  react-tla explain RefsContract',
    ] : []),
    ...(asyncCaptureAPIs.includes(name)
      ? ['  Async actions  react-tla explain captureReleaseTraceAsync'] : []),
    ...(['useLayoutEffect', 'flushSync'].includes(name) ? ['  Layout flushSync  0407#b2 · DOMEntry#FlushCallback'] : []),
    ...(name === 'useEffect' ? passiveReplay : []),
    ...(name === 'useSyncExternalStore' ? [
      '  Model and release replay  node node_modules/@0no-co/react-tla/examples/check-store-consumer.mjs',
      '  Verify projection, hook order and replay gap  node node_modules/@0no-co/react-tla/kit/capture-fixtures.mjs release',
    ] : []),
    ...(name === 'Suspense' ? ['  Falsy payloads and handled rejection  react-tla check --only StoreBoundary'] : []),
    ...(['Activity', 'Fragment', 'lazy', 'memo', 'createPortal'].includes(name)
      ? ['  Identity  react-tla explain key'] : []),
    ...(name === 'Suspense' ? ['  Replacement  react-tla check --only l2/reconciler/ChildLifetimeSuspense.cfg'] : []),
    ...(name === 'useSyncExternalStore' ? [
      '  Store attempts and listeners  react-tla check --only StoreAttempts',
      '  0019#b6 · SSR and transfer  react-tla check --only ServerSnapshot --only HydrationOwnership',
      '  0024#b6 · Strict Mode  react-tla check --only StrictModeResiduals',
    ] : []),
    ...(name === 'StrictMode' ? ['  Complete mount word  CommitObservationEnvironment!StrictWord · react-tla check --only CommitTicket'] : []),
    ...(name === 'useTransition' ? ['  Scope  TransitionsContract!Scope · react-tla check --only TransitionsContract',
      '  Cohorts  ResourceAttemptEnvironment!Cohort · react-tla check --only ResourceAttempt'] : []),
    ...(name === 'useActionState' ? ['  Serial cohort  ActionQueueEnvironment!ActionWord · TransitionsContract!ActionFailure · client actions only'] : []),
    ...(name === 'Suspense' ? ['  Owned wake and serviced outcomes  react-tla check --only ResourceAttempt'] : []),
    ...gapLinks.map(line => line.replaceAll('pnpm check explain', 'react-tla explain')),
    '',
  ];
}

function evidenceRow(rows, id) {
  const row = rows.get(id);
  if (!row) throw new Error('Missing evidence for ' + id + ' in ' + table + '. Check the paired profile and its recorded result.');
  return row;
}

function apiIndex(rulings, rules, rows, catalogue, categories, apiGaps) {
  const pubByLlp = new Map();
  for (const entry of catalogue.contracts ?? []) {
    if (!entry.publicLibraryInterface) continue;
    for (const llpId of entry.llps ?? []) {
      append(pubByLlp, llpId, entry);
    }
  }

  const entries = new Map();
  for (const mapFile of apiMaps) {
    const all = lines(mapFile);
    let surface = '';
    for (let i = 0; i < all.length; i++) {
      const line = all[i];
      if (line.startsWith('## ')) {
        surface = line.slice(3).trim();
        continue;
      }
      const row = /^\|\s*`([^`]+)`\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|\s*([^|]*?)\s*\|$/.exec(line);
      if (!row) continue;
      const [, name, targetEntries, rawRules, scope, rawRuling] = row;
      const ruleKeys = [...rawRules.matchAll(/\b(\d{4}#b\d+)\b/g)].map(match => match[1]);
      const rulingIds = rawRuling.match(/\bR-\d+\b/g) ?? [];
      append(entries, name, {
        mapFile,
        surface,
        location: `${mapFile}:${i + 1}`,
        entries: targetEntries.trim(),
        ruleKeys,
        scope: scope.trim(),
        rulingIds,
      });
    }
  }

  const result = new Map();
  for (const [name, list] of entries) {
    const seenRules = new Set();
    for (const item of list) {
      for (const rk of item.ruleKeys) seenRules.add(rk);
    }
    const validRules = [...seenRules].filter(rk => rules.has(rk));
    const matchedPublic = [];
    const seenPublic = new Set();
    for (const rk of seenRules) {
      const llpId = rk.split('#')[0];
      for (const entry of pubByLlp.get(llpId) ?? []) {
        if (!entry.premises?.includes(rk)) continue;
        if (!seenPublic.has(entry.module)) {
          seenPublic.add(entry.module);
          matchedPublic.push(entry);
        }
      }
    }

    const propIds = [...new Set(validRules.flatMap(rk => rules.get(rk).props))];
    const properties = propIds.map(id => evidenceRow(rows, id));
    const rulingIds = new Set(list.flatMap(item => item.rulingIds));
    for (const rk of validRules) {
      for (const detail of rules.get(rk).details) {
        const cited = /^Cited  .+#(r-\d+)$/i.exec(detail);
        if (cited) rulingIds.add(cited[1].toUpperCase());
      }
    }
    for (const { ruling } of properties) {
      if (ruling.startsWith('R-')) rulingIds.add(ruling);
    }
    const out = apiSummary(name, list, matchedPublic, validRules, rulingIds, properties, apiGaps.get(name) ?? []);

    if (matchedPublic.length) {
      for (const item of list) {
        out.push(`API  ${name} (${item.surface})  ${item.location}`);
        if (item.scope) out.push(`  Scope  ${item.scope}`);
        for (const rulingId of item.rulingIds) {
          const ref = rulings.has(rulingId)
            ? `${local(rulings.get(rulingId).file)}#${rulingId.toLowerCase()}`
            : decisions;
          out.push(`  Ruling  ${rulingId}  ${ref}`);
        }
      }
      for (const entry of matchedPublic) {
        const exportSuffix = entry.packageExport ? `  (export: ${entry.packageExport})` : '';
        out.push(`  Public contract  ${entry.module}  ${entry.path}${exportSuffix}`);
        out.push('  Public relations  ' + entry.admittedRelations.join(', '));
        for (const env of contractEnvironments[entry.module] ?? []) {
          const envExport = env.exportPath ? `  (export: ${env.exportPath})` : '';
          out.push(`  ${env.label}  ${env.module}  ${env.path}${envExport}`);
        }
      }
      const legends = [...new Set(list.map(item => apiMapLegends[item.mapFile]).filter(Boolean))];
      for (const legend of legends) out.push(`  Entries legend  ${legend}`);

      const nonDocContracts = matchedPublic
        .filter(entry => entry.sourceTag && entry.sourceTag !== 'DOCUMENTED')
        .map(entry => `${entry.module} (${entry.sourceTag})`);
      const nonDocTags = new Set();
      for (const id of propIds) {
        const rawTag = rows.get(id)?.sourceTag ?? 'untagged';
        const base = rawTag.replace(/\s*\(contract catalogue\)$/, '');
        for (const token of base.split(/,\s*/)) {
          if (token && token !== 'DOCUMENTED') nonDocTags.add(token);
        }
      }
      const flaggedRulings = new Map();
      for (const id of rulingIds) {
        const category = categories.get(id)?.category;
        if (provenanceRulingCategories.has(category)) flaggedRulings.set(id, category);
      }
      const provParts = [];
      if (nonDocContracts.length) provParts.push(`contract: ${nonDocContracts.join(', ')}`);
      if (nonDocTags.size) provParts.push(`tags: ${[...nonDocTags].join(', ')}`);
      if (flaggedRulings.size) {
        provParts.push(`rulings: ${[...flaggedRulings].map(([id, cat]) => `${id} (${cat})`).join(', ')}`);
      }
      if (provParts.length) out.push(`  Non-DOCUMENTED provenance  ${provParts.join(' · ')}`);

      for (const item of list) {
        if (item.entries) out.push(`  Entries  ${item.entries}`);
        if (item.ruleKeys.length) out.push(`  Rules  ${item.ruleKeys.join(', ')}`);
        else out.push('  Unbound: no paired LLP rule');
      }
    } else {
      for (const item of list) {
        out.push(`API  ${name} (${item.surface})  ${item.location}`);
        if (item.entries) out.push(`  Entries  ${item.entries}`);
        if (item.scope) out.push(`  Scope  ${item.scope}`);
        for (const rulingId of item.rulingIds) {
          const ref = rulings.has(rulingId)
            ? `${local(rulings.get(rulingId).file)}#${rulingId.toLowerCase()}`
            : decisions;
          out.push(`  Ruling  ${rulingId}  ${ref}`);
        }
        if (item.ruleKeys.length) out.push(`  Rules  ${item.ruleKeys.join(', ')}`);
        else out.push('  Unbound: no paired LLP rule');
      }
    }

    if (validRules.length) {
      out.push(...new Set(validRules.flatMap(rk => rules.get(rk).details)));
      if (!propIds.length) out.push('Prose-only: no configured property');
      else out.push(...propIds.flatMap(id => evidenceRow(rows, id).result));
    }
    result.set(name, out);
  }
  return result;
}

function findOperatorLine(all, operator) {
  const escaped = operator.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^\\s*${escaped}(?:\\(.*\\))?\\s*==`);
  let inBlock = false;
  for (let i = 0; i < all.length; i++) {
    let line = all[i];
    if (inBlock) {
      const end = line.indexOf('*)');
      if (end < 0) continue;
      line = line.slice(end + 2);
      inBlock = false;
    }
    while (line.includes('(*')) {
      const start = line.indexOf('(*');
      const end = line.indexOf('*)', start + 2);
      if (end >= 0) {
        line = line.slice(0, start) + ' ' + line.slice(end + 2);
      } else {
        line = line.slice(0, start);
        inBlock = true;
        break;
      }
    }
    const comment = line.indexOf('\\*');
    if (comment >= 0) line = line.slice(0, comment);
    if (pattern.test(line)) return i + 1;
  }
  return 0;
}

const validSourceTags = new Set(['DOCUMENTED', 'TESTED', 'COMMENTED', 'OBSERVED', 'DERIVED']);
const cfgKeywords = new Set([
  'SPECIFICATION', 'INIT', 'NEXT', 'INVARIANT', 'INVARIANTS',
  'PROPERTY', 'PROPERTIES', 'CONSTANT', 'CONSTANTS',
  'CONSTRAINT', 'CONSTRAINTS', 'ACTION_CONSTRAINT', 'ACTION_CONSTRAINTS',
  'SYMMETRY', 'VIEW', 'CHECK_DEADLOCK', 'ALIAS', 'POSTCONDITION',
]);

function stripTlaComments(source) {
  return source.replace(/\(\*[\s\S]*?\*\)/g, ' ').replace(/\\\*[^\n]*/g, ' ');
}

function parseCfgConstants(text) {
  const cleaned = text.replace(/\(\*[\s\S]*?\*\)/g, ' ').replace(/\\\*[^\n]*/g, '');
  const raw = [];
  let inConst = false;
  for (const rawLine of cleaned.split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    const first = line.split(/\s+/)[0];
    if (first === 'CONSTANT' || first === 'CONSTANTS') {
      inConst = true;
      const rest = line.slice(first.length).trim();
      if (rest) raw.push(rest);
      continue;
    }
    if (cfgKeywords.has(first)) {
      inConst = false;
      continue;
    }
    if (inConst) raw.push(line);
  }
  const joined = raw.join(' ').replace(/\s+/g, ' ').trim();
  if (!joined) return [];
  const starts = [...joined.matchAll(/(?:^|\s)([A-Za-z_]\w*\s*(?:=|<-))/g)];
  if (!starts.length) return [joined];
  const items = [];
  for (let i = 0; i < starts.length; i++) {
    const from = starts[i].index + (starts[i][0].startsWith(' ') ? 1 : 0);
    const to = i + 1 < starts.length ? starts[i + 1].index : joined.length;
    items.push(joined.slice(from, to).trim());
  }
  return items;
}

function readCfgMeta(cfg, cache) {
  const rel = cfg.split('#')[0];
  if (cache.has(rel)) return cache.get(rel);
  const full = join(root, rel);
  if (!existsSync(full)) {
    const empty = { constants: [], properties: new Map() };
    cache.set(rel, empty);
    return empty;
  }
  const text = read(full);
  const meta = { constants: parseCfgConstants(text), properties: readConfig(text).properties };
  cache.set(rel, meta);
  return meta;
}

function readTla(relPath, cache) {
  if (cache.has(relPath)) return cache.get(relPath);
  const full = join(root, relPath);
  const text = existsSync(full) ? read(full) : '';
  const entry = {
    text,
    clean: text ? stripTlaComments(text) : '',
    imports: text ? moduleImports(text) : [],
  };
  cache.set(relPath, entry);
  return entry;
}

function operatorBody(clean, name) {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(
    `^[ \\t]*${escaped}(?:\\(.*\\))?\\s*==([\\s\\S]*?)(?=\\n[ \\t]*[A-Za-z_]\\w*(?:\\(.*\\))?\\s*==|\\n====|$(?![\\s\\S]))`,
    'm',
  ).exec(clean);
  return match ? match[1] : '';
}

function propertySafetyOrProgress(relTla, property, profileList, cfgCache, tlaCache) {
  let isTemporal = false;
  for (const cfg of profileList) {
    if (readCfgMeta(cfg, cfgCache).properties.get(property) === 'PROPERTY') {
      isTemporal = true;
      break;
    }
  }
  if (!isTemporal) return 'safety';
  const { clean } = readTla(relTla, tlaCache);
  if (!clean) return 'safety';
  const body = operatorBody(clean, property);
  const hasProgress = text => /~>|(?<!<)<>(?!>)|!Progress\b/.test(text);
  if (hasProgress(body)) return 'progress';
  for (const [, ref] of body.matchAll(/\b([A-Z][A-Za-z0-9_]*)\b/g)) {
    if (ref === property) continue;
    if (hasProgress(operatorBody(clean, ref))) return 'progress';
  }
  return 'safety';
}

function sourceTags(comment) {
  const tags = new Set();
  for (const [, list] of comment.matchAll(/@source\s+([A-Z]+(?:[\s,]+[A-Z]+)*)/g)) {
    for (const token of list.trim().split(/[\s,]+/)) {
      if (validSourceTags.has(token)) tags.add(token);
    }
  }
  return [...tags].join(', ');
}

function inlineSourceTag(relTla, property, sourcesByTla, catByModule) {
  const candidates = [...(sourcesByTla.get(relTla) ?? [])];
  const tlaFull = join(root, relTla);
  if (!candidates.includes(tlaFull) && existsSync(tlaFull)) candidates.push(tlaFull);
  for (const source of candidates) {
    const tags = sourceTags(annotation(source, property));
    if (tags) return tags;
  }
  const catEntry = catByModule?.get(basename(relTla, '.tla'));
  if (catEntry && catEntry.path === relTla && catEntry.sourceTag) {
    return `${catEntry.sourceTag} (contract catalogue)`;
  }
  return 'untagged';
}

function hardcodedSourceBounds(relTla, sourcesByTla, tlaCache, cache) {
  if (cache.has(relTla)) return cache.get(relTla);
  const bounds = [];
  const seenNames = new Set();
  const { clean } = readTla(relTla, tlaCache);
  if (clean) {
    for (const [, name, value] of clean.matchAll(/^[ \t]*([A-Z]\w*(?:Limit|Bound)|Max[A-Z]\w*|StandaloneMax[A-Z]\w*|Limit)[ \t]*==[ \t]*\n?[ \t]*(\d+)[ \t]*$/gm)) {
      if (seenNames.has(name)) continue;
      seenNames.add(name);
      bounds.push(`${name} == ${value} (${relTla})`);
    }
  }
  for (const source of sourcesByTla.get(relTla) ?? []) {
    if (!source.endsWith('.ts') || !existsSync(source)) continue;
    const relSource = local(source);
    const ts = read(source).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' ');
    for (const [, name, value] of ts.matchAll(/^[ \t]*(?:export[ \t]+)?(?:type|const)[ \t]+([A-Z]\w*(?:Limit|Bound)|Max[A-Z]\w*|StandaloneMax[A-Z]\w*|Limit)[ \t]*=[ \t]*(\d+)[ \t]*;/gm)) {
      if (seenNames.has(name)) continue;
      seenNames.add(name);
      bounds.push(`${name} = ${value} (${relSource})`);
    }
  }
  cache.set(relTla, bounds);
  return bounds;
}

function formatPremise(ref, docs) {
  const [id, anchor] = ref.split('#');
  const doc = docs.get(id);
  return doc && anchor ? `${local(doc.file)}#${anchor}` : ref;
}

function premisesForModule(relTla, catByModule, tlaByName, docs, tlaCache) {
  const mod = basename(relTla, '.tla');
  const matched = [];
  const seen = new Set();
  const add = entry => {
    if (!entry || seen.has(entry.module)) return;
    seen.add(entry.module);
    matched.push(entry);
  };

  if (catByModule.has(mod)) {
    add(catByModule.get(mod));
  } else {
    let frontier = readTla(relTla, tlaCache).imports.map(imp => [imp, dirname(relTla)]);
    const visited = new Set([mod]);
    while (frontier.length && !matched.length) {
      const next = [];
      for (const [imp, fromDir] of frontier) {
        if (visited.has(imp)) continue;
        visited.add(imp);
        if (catByModule.has(imp)) {
          add(catByModule.get(imp));
          continue;
        }
        const sameDir = join(fromDir, `${imp}.tla`);
        const target = existsSync(join(root, sameDir)) ? sameDir : tlaByName.get(imp);
        if (target) {
          const targetDir = dirname(target);
          for (const child of readTla(target, tlaCache).imports) next.push([child, targetDir]);
        }
      }
      frontier = next;
    }
  }

  const anchors = [];
  const seenAnchors = new Set();
  for (const entry of matched) {
    for (const ref of entry.premises ?? []) {
      const formatted = formatPremise(ref, docs);
      if (!seenAnchors.has(formatted)) {
        seenAnchors.add(formatted);
        anchors.push(formatted);
      }
    }
  }
  return anchors;
}

function operatorProvenance(all, defLine, entry, docs, rows, categories) {
  const before = all.slice(0, Math.max(0, defLine - 1)).join('\n').trimEnd();
  const comment = before.match(/\(\*(?:(?!\(\*|\*\))[\s\S])*\*\)$/)?.[0]
    ?? before.match(/(?:^|\n)(?:[ \t]*\\\*[^\n]*\n?)+$/)?.[0] ?? '';
  const tags = sourceTags(comment);
  const out = [];
  if (tags) {
    const line = before.slice(0, before.length - comment.length + comment.indexOf('@source')).split('\n').length;
    out.push(`Operator source tag  ${tags}  ${entry.path}:${line}`);
  }
  out.push(`Contract source tag  ${entry.sourceTag ?? 'untagged'}  ${catalogueFile}`);
  for (const { id, anchor } of propertyRefs(comment).rules) {
    const doc = docs.get(id);
    const rule = doc?.rules.get(anchor);
    if (!rule) continue;
    const key = id + '#' + anchor;
    out.push(`Rule  ${key}  ${local(doc.file)}:${rule.line}`);
    // Restrict citations to this behaviour and its own source bullets. Other
    // rules in the same LLP can describe different operator guarantees.
    const sources = doc.text.split(/^## Sources$/m)[1]?.split(/^## /m)[0] ?? '';
    const bullets = sources.split(/^- /m).filter(item => item.startsWith(anchor.toUpperCase() + ','));
    const cited = new Set([rule.prose, ...bullets].join('\n').match(/\bR-\d+\b/g));
    const bounds = new Set(rule.targets.map(target => rows.get(target)?.ruling));
    for (const ruling of new Set([...cited, ...bounds])) {
      const meta = categories.get(ruling);
      if (!meta) continue;
      const label = cited.has(ruling) ? 'Ruling' : 'Bound ruling';
      out.push(`  ${label}  ${ruling} (${meta.category})  ${decisions}:${meta.line}`);
    }
  }
  return out;
}

function operatorIndex(docs, catalogue, cfgCache, rows, categories) {
  const guidePath = catalogue.proseGuide ?? 'llp/0331-contract-catalogue.guide.md';
  const guideLines = lines(guidePath);
  const result = new Map();

  for (const entry of catalogue.contracts ?? []) {
    if (!Array.isArray(entry.callableRelations) || !entry.callableRelations.length) continue;
    const guideRow = guideLines.findIndex(line => line.startsWith(`| \`${entry.module}\` |`)) + 1;
    const llpRefs = (entry.llps ?? [])
      .map(id => (docs.has(id) ? `${id}  ${local(docs.get(id).file)}` : id));
    const premiseLinks = (entry.premises ?? []).map(ref => formatPremise(ref, docs));
    const configBounds = (entry.configs ?? [])
      .map(cfg => [cfg, readCfgMeta(cfg, cfgCache).constants])
      .filter(([, constants]) => constants.length);
    const all = lines(entry.path);
    for (const op of entry.callableRelations) {
      const defLine = findOperatorLine(all, op);
      const signature = entry.operatorSignatures?.[op];
      const out = [
        `Operator  ${entry.module}#${op}  ${entry.path}${defLine ? ':' + defLine : ''}`,
        ...(signature ? [`Signature  ${signature}`] : []),
        `Contract  ${entry.path}  ${catalogueFile}`,
        `Guide  ${guidePath}${guideRow ? ':' + guideRow : ''}`,
      ];
      if (['Review', 'Optimistic', 'Continuity', 'Fault'].includes(op) &&
          rows.has(entry.path + '#Public' + op)) {
        out.push('Checked property  react-tla explain ' + entry.module + '#Public' + op);
      }
      if (catalogue.publicAllowList) out.push(`Public allow-list  ${catalogue.publicAllowList}`);
      if (entry.packageExport) out.push(`Export  ${entry.packageExport}`);
      if (entry.shape) out.push(`Shape  ${entry.shape}`);
      if (entry.directionOfUse) out.push(`Direction  ${entry.directionOfUse}`);
      if (entry.safetyOrProgress) out.push(`Kind  ${entry.safetyOrProgress} · checked at bounds`);
      out.push(...operatorProvenance(all, defLine, entry, docs, rows, categories));
      if (premiseLinks.length) out.push(`Premises  ${premiseLinks.join(', ')}`);
      for (const item of entry.nonGuarantees ?? []) out.push(`Non-guarantees  ${item}`);
      for (const [cfg, constants] of configBounds) out.push(`Bounds  ${cfg}  ${constants.join('; ')}`);
      for (const llpRef of llpRefs) out.push(`Owning LLP  ${llpRef}`);
      result.set(`${entry.module}#${op}`, out);
      result.set(`${entry.path}#${op}`, out);
    }
  }
  result.set('SuspenseContract#Wait', [
    'Internal relation  SuspenseContract#Wait · use SuspenseEnvironment!Suspend for a stable boundary',
    'Checked property  react-tla explain SuspenseContract#PublicWait',
    'Run  react-tla check --only SuspenseContract',
  ]);
  return result;
}

// A profile importing an environment witnesses use of the module, not
// necessarily a check of every operator in that environment.
function indexPublicModules(entries, specs, tlaCache, docs) {
  // LLP 0481 is rechecked against auditPublicBoundary in the repository.
  const examples = new Map([...docs.get('0481').text.matchAll(/^\| (\w+) \| (\d+) \| (\d+) \|$/gm)]
    .map(([, name, notices, premises]) => [name, Number(notices) + Number(premises)]));
  const pkg = JSON.parse(read(join(root, 'package.json')));
  const paths = new Map(Object.entries(pkg.exports)
    .filter(([key]) => /^\.\/(contracts|environments)\//.test(key))
    .map(([key, file]) => [basename(file, '.tla'), pkg.name + key.slice(1)]));
  const callers = new Map();
  for (const { cfg, tla, alternate, trace } of specs) {
    if (alternate || trace) continue;
    for (const dependency of new Set(readTla(local(tla), tlaCache).imports)) {
      if (paths.has(dependency)) append(callers, dependency, local(cfg));
    }
  }
  for (const [name, [, operators]] of Object.entries({ ...publicContracts, ...environments })) {
    const environment = Object.hasOwn(environments, name);
    const file = paths.get(name);
    const summary = [
      (environment ? 'Standard environment  ' : 'Public contract  ') + name,
      'Export  ' + file,
      'Admitted relations  ' + operators.join(', '),
      'Lookup  react-tla explain ' + name + '#' + operators[0],
      'Guide  llp/0331-contract-catalogue.guide.md',
      ...(name === 'SchedulerEnvironment' ? ['LLP 0456  Safety and conditional progress under weak fairness'] : []),
      ...(name === 'CacheObservationEnvironment' ? ['LLP 0455  Bounded observations only. React may evict caches outside the checked cases.'] : []),
      ...Object.entries(operatorPremises[name] ?? {}).map(([op, ids]) => 'Premises  ' + op + '  ' + ids),
      ...(callers.get(name) ?? []).map(cfg => {
        const caller = basename(cfg, '.cfg');
        const label = Object.hasOwn(jointGroups, caller) ? 'Joint profile' :
          examples.has(caller) ? 'Example caller' : 'Internal profile';
        const note = examples.get(caller) ? '  (see LLP 0481 for notices or premises)' : '';
        return label + '  react-tla check ' + profileSelector(cfg) + note;
      }),
    ];
    entries.set(name, summary);
    entries.set(file, summary);
    if (!environment) continue;
    const path = 'public/environments/' + name + '.tla';
    const source = lines(path);
    for (const op of operators) {
      const location = findOperatorLine(source, op);
      const details = [
        'Operator  ' + name + '#' + op + '  ' + path + (location ? ':' + location : ''),
        ...(location ? ['Signature  ' + source[location - 1].split('==')[0].trim()] : []),
        ...summary,
      ];
      entries.set(name + '#' + op, details);
      entries.set(path + '#' + op, details);
    }
  }
}

function recordedRuns() {
  const evidence = new Map();
  for (const name of ledgers) {
    const file = 'conformance/' + name;
    for (const [i, line] of lines(file).entries()) {
      const record = JSON.parse(line);
      const { cfg, verdict, status, property, generated, distinct, ruling } = record;
      const counts = `${generated} generated, ${distinct} distinct`;
      const outcome = `${verdict}${property ? ' ' + property : ''} exit ${status}`;
      const run = `${outcome}  ${counts}${ruling ? ' ' + ruling : ''}  ${file}:${i + 1}`;
      const profile = cfg.replace(/^docs\/support\/flight-collection-row-boundary\/actual\.cfg(?=$|#(?:identity|registered)$)/,
        'conformance/flight/flight-collection-row-boundary/actual.cfg');
      append(evidence, profile, { run, property, record, ledger:file });
    }
  }
  return evidence;
}

function manualLaunchers(focused, recipes, workspace) {
  const routes = new Map(), models = new Map();
  const controls = JSON.parse(read(join(root, 'src/models/data/controls.json')));
  for (const [file, commands] of focused) {
    for (const cfg of controls[file] ?? []) {
      for (const { command, location } of commands) {
        if (workspace) append(routes, cfg, command + '  ' + location);
        else append(recipes, cfg, `Source checkout only · ${location}  Run ${file} with sh and a new report directory.`);
      }
    }
  }
  for (const [id, { model, manualConfigs }] of flightCases) {
    if (model) models.set(id, model);
    for (const cfg of manualConfigs ?? []) append(routes, cfg, 'pnpm flight --describe ' + id);
  }
  return { routes, models };
}

function flightContext(key, model, rules, rulings) {
  if (model) {
    const prefix = 'tree/l4/flight-wire/' + model + '.tla#';
    return [...rules.values()].filter(rule => rule.props.some(id => id.startsWith(prefix)))
      .map(rule => 'Related model evidence  ' + rule.details[0]);
  }
  const anchor = '#' + key;
  for (const [ruling, { file, section }] of rulings) {
    if (section.includes('](' + basename(file) + anchor + ')')) {
      return [`Related evidence  ${ruling}  ${local(file)}#${ruling.toLowerCase()}  ${local(file)}${anchor}`];
    }
  }
  return [];
}

const keyKinds = 'Accepted keys: coverage, coverage/group, gap ID, package name, React API, public module, Module#Operator, NNNN#bN, Module#Property or path/Module.tla#Property, R-NNN, rulings, ruling category, Flight case ID, full conformance check ID.';

function editDistance(a, b, limit) {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1,
        previous[j - 1] + Number(a[i - 1] !== b[j - 1]));
      best = Math.min(best, current[j]);
    }
    if (best > limit) return Infinity;
    previous = current;
  }
  return previous[b.length];
}

function nearKeys(key, indexes) {
  if (!key.length) return [];
  const input = key.toLowerCase();
  const limit = input.length < 5 ? 1 : 2;
  const matches = [];
  for (const index of indexes) {
    for (const candidate of index.keys()) {
      const distance = editDistance(input, candidate.toLowerCase(), limit);
      if (distance > limit || indexes.some(other => other !== index && other.has(candidate))) continue;
      matches.push({ candidate, distance });
    }
  }
  return matches.sort((a, b) => a.distance - b.distance || a.candidate.localeCompare(b.candidate))
    .slice(0, 5).map(match => match.candidate);
}

export async function proofLookup(options = {}) {
  const rulings = new Map();
  const { docs, rules, citations, recipes, focused } = documentIndex(rulings);
  const treeDir = join(root, 'tree');
  const files = filesUnder(treeDir);
  const pub = publicDir(treeDir);
  const specs = configuredSpecs(treeDir, files);
  const sourcesByTla = new Map();
  for (const spec of specs) {
    const rel = local(spec.tla);
    if (!sourcesByTla.has(rel)) sourcesByTla.set(rel, []);
    if (!sourcesByTla.get(rel).includes(spec.source)) sourcesByTla.get(rel).push(spec.source);
  }
  const catalogue = options.catalogue ?? JSON.parse(read(join(root, catalogueFile)));
  const catByModule = new Map();
  for (const entry of catalogue.contracts ?? []) {
    catByModule.set(entry.module, entry);
  }
  const tlaByName = new Map();
  const tlaCounts = new Map();
  for (const file of pub ? [...files, ...filesUnder(pub)] : files) {
    if (!file.endsWith('.tla')) continue;
    const name = basename(file, '.tla');
    tlaCounts.set(name, (tlaCounts.get(name) ?? 0) + 1);
    tlaByName.set(name, local(file));
  }
  for (const [name, count] of tlaCounts) {
    if (count > 1) tlaByName.delete(name);
  }
  const cfgCache = new Map();
  const tlaCache = new Map();
  const dependencies = new Map();
  const usedBy = new Map();
  for (const file of tlaByName.values()) {
    const direct = [...new Set(readTla(file, tlaCache).imports)].map(name => tlaByName.get(name)).filter(Boolean);
    dependencies.set(file, direct);
    for (const target of direct) append(usedBy, target, file);
  }
  const sourceBoundsCache = new Map();
  const mutants = await mutantLocations(files);
  const { routes: launchers, models } = manualLaunchers(focused, recipes, options.workspace);
  const evidence = recordedRuns();
  const flightTraces = new Map();
  for (const entry of flightCases.values()) {
    // A runtime replay can belong to a prose rule without a trace template.
    if (entry.replayRule) {
      const [number, anchor] = entry.replayRule.split('#');
      const source = docs.get(number)?.rules.get(anchor);
      const rule = rules.get(entry.replayRule);
      if (!rule || !source?.proseOnly || !source.prose.includes('`pnpm flight ' + entry.id + '`')) {
        throw new Error('Missing Flight replay recipe for ' + entry.replayRule + ': ' + entry.id);
      }
      for (const args of traceCommands(entry)) {
        const command = 'pnpm flight ' + args.join(' ');
        rule.suites.add(command);
        rule.details.push('Launcher  ' + command);
      }
    }
    for (const name of entry.traceTemplates ?? []) {
      const path = tlaByName.get(name);
      if (!path || flightTraces.has(path)) throw new Error('Missing or ambiguous Flight trace: ' + name);
      flightTraces.set(path, entry);
    }
  }
  const rows = new Map(), reverse = new Map(), related = new Map(), byRuling = new Map();
  for (const [i, line] of lines(table).entries()) {
    if (!i) continue;
    const [id, refs, profiles, passing, controls, disposition] = line.split('\t');
    const [module, property] = id.split('#');
    const profileList = profiles.split(', ');
    const owners = refs ? refs.split(', ') : [];
    const paired = owners.some(key => rules.get(key).props.includes(id));
    for (const key of owners) if (!rules.get(key).props.includes(id)) rules.get(key).props.push(id);
    const ruling = disposition.split(':')[0];
    if (ruling.startsWith('R-') && !rulings.has(ruling)) throw new Error(`Unknown ruling for ${id}: ${ruling}`);
    if (ruling.startsWith('R-')) append(byRuling, ruling, `${id}  ${table}:${i + 1}`);
    const authority = (ruling.startsWith('R-') ? local(rulings.get(ruling).file) : decisions) + '#' + ruling.toLowerCase();
    const safetyOrProgress = propertySafetyOrProgress(module, property, profileList, cfgCache, tlaCache);
    const sourceTag = inlineSourceTag(module, property, sourcesByTla, catByModule);
    const premiseLinks = premisesForModule(module, catByModule, tlaByName, docs, tlaCache);
    const commands = [];
    const result = [
      `${paired ? 'Model' : 'Standalone'}  ${id}  ${table}:${i + 1}`,
      `${disposition}  ${authority}`,
      `  Kind  ${safetyOrProgress} · checked at bounds`,
      `  Source tag  ${sourceTag}`,
      ...(premiseLinks.length ? [`  Premises  ${premiseLinks.join(', ')}`] : []),
    ];
    for (const cfg of profileList) {
      const boundary = module === 'conformance/flight/flight-collection-row-boundary/FlightCollectionRowBoundary.tla';
      const manual = isManualConfig(cfg) || boundary;
      const trace = cfg.endsWith('.trace.cfg');
      const kind = manual ? 'Manual' : trace ? 'Trace template' : cfg.includes('Caller') ? 'Caller' : 'Profile';
      result.push(`  ${kind}  ${cfg}${controls.split(', ').includes(cfg) ? ' (control)' : ''}`);
      const { constants } = readCfgMeta(cfg, cfgCache);
      if (constants.length) {
        result.push(`    Bounds  ${constants.join('; ')}`);
      } else if (!trace) {
        const sourceBounds = hardcodedSourceBounds(module, sourcesByTla, tlaCache, sourceBoundsCache);
        if (sourceBounds.length) result.push(`    Bounds  ${sourceBounds.join('; ')}`);
      }
      for (const { run, property: target } of evidence.get(cfg) ?? []) {
        const label = paired && target && target !== property ? `Configuration association only for ${property} · ` : '';
        result.push('    ' + label + run);
        for (const owner of owners) append(related, owner.split('#')[0], `  ${cfg}  ${run}`);
      }
      if (trace && flightTraces.has(module)) {
        for (const args of traceCommands(flightTraces.get(module))) {
          const command = 'pnpm flight ' + args.join(' ');
          commands.push(command);
          result.push('    Launcher  ' + command);
        }
      }
      for (const loc of recipes.get(cfg) ?? []) result.push('    Recipe  ' + loc);
      for (const command of launchers.get(cfg) ?? []) result.push('    Launcher  ' + command);
      if (manual && !boundary && !recipes.has(cfg) && !launchers.has(cfg)) {
        result.push('    Recipe  see LLP Verification and completion');
      }
      if (boundary) result.push('    Recipe  ' + local(rulings.get('R-093').file) + '#collection-row-boundary');
      if (!trace && !manual) {
        const command = (options.workspace ? 'pnpm check ' : 'react-tla check ') + profileSelector(cfg);
        commands.push(command);
        result.push('    ' + command);
      }
    }
    if (module === 'tree/l4/schedule-reduction/ScheduleReductionContract.tla') {
      const controls = {
        LocalDiamond: 'gate, history, wrong-local',
        CertifiedCommits: 'wrong',
        FixtureDrains: 'stall',
      };
      if (controls[property]) result.push(`  Focused shell controls for ${property}  ${controls[property]}  scripts/model/controls/check-schedule-reduction.sh`);
    }
    for (const control of mutants.get(id) ?? []) result.push('  Mutant  ' + control);
    const imports = dependencies.get(module) ?? [];
    const callers = usedBy.get(module) ?? [];
    if (imports.length) result.push('  Imports  ' + imports.join(', '));
    if (callers.length) result.push('  Used by  ' + callers.slice(0, 3).join(', ') +
      (callers.length > 3 ? ' and ' + (callers.length - 3) + ' more' : ''));
    const checkedProfiles = passing.split(', ').filter(cfg => evidence.has(cfg));
    rows.set(id, { owners, result, commands, sourceTag, ruling, checkedProfiles, premiseLinks, safetyOrProgress });
    append(reverse, basename(module, '.tla') + '#' + property, id);
  }

  const categories = rulingCategories(docs, rulings);
  const rulingEntries = rulingIndex(rulings, categories, byRuling);
  const operatorEntries = operatorIndex(docs, catalogue, cfgCache, rows, categories);
  indexPublicModules(operatorEntries, specs, tlaCache, docs);
  for (const [name, group] of Object.entries(jointGroups)) {
    const profile = jointProfile(name);
    const path = 'tree/' + profile.path + '.tla';
    const details = [
      'Joint profile  ' + name + '  ' + path,
      'Export  @0no-co/react-tla/' + path,
      'Conditional operators  ' + profile.operators.join(', '),
      'Scope  Requires the exact binding, premises and bounds of this joint profile.',
      'Premises  ' + group.premises.join(', '),
      'Bounds  ' + profile.bound + ' or ' + jointProfile(name, true).bound,
      'Guide  llp/0458-joint-profiles.guide.md',
      'Example caller  node node_modules/@0no-co/react-tla/examples/check-joint-consumer.mjs',
      'Check  react-tla check --only ' + profile.path + '.cfg',
    ];
    operatorEntries.set('@0no-co/react-tla/' + path, details);
    operatorEntries.set(name, details);
    for (const operator of profile.operators) {
      const source = lines(path);
      const page = ['Operator  ' + name + '#' + operator + '  ' + path + ':' + findOperatorLine(source, operator), ...details];
      operatorEntries.set(name + '#' + operator, page);
      operatorEntries.set(path + '#' + operator, page);
    }
  }
  operatorEntries.set('operatorPremises', ['Consumer  operatorPremises',
    'Use react-tla explain CacheObservationEnvironment or SchedulerEnvironment for the required premise IDs.']);
  for (const name of ['jointProfile', 'jointGroups', 'auditPublicBoundary']) {
    operatorEntries.set(name, ['Consumer  ' + name,
      'Guide  llp/0458-joint-profiles.guide.md',
      'Profiles  ' + Object.keys(jointGroups).join(', '),
      'Example  node node_modules/@0no-co/react-tla/examples/check-joint-consumer.mjs']);
  }
  for (const name of ['traceValues', 'tagWord', 'traceCodecVersion', 'checkCaptureEvents']) {
    operatorEntries.set(name, ['Consumer  ' + name,
      'Guide  llp/0457-trace-capture.guide.md',
      'Use captureEvents to opt in and requiredEvents to check an event list.',
      'Use valueFields for identity-sensitive slots. Ambiguous legacy payloads require recapture for those properties.']);
  }

  const { index: coverage, apiGaps, identity: identityCases } = coverageIndex(lines, options.workspace, (key, file, closed) => {
    const rule = rules.get(key);
    const doc = docs.get(key.slice(0, 4));
    if (!rule || local(doc.file) !== file) throw new Error('Unknown coverage rule: ' + key);
    const commands = [...rule.suites, ...rule.props.flatMap(id => rows.get(id)?.commands ?? [])];
    if (closed) commands.push(...verificationReplays(doc.text, key));
    return commands;
  });

  const apiEntries = apiIndex(rulings, rules, rows, catalogue, categories, apiGaps);

  function flightResult(key) {
    const entry = flightCases.get(key);
    const result = key === 'pin-refresh' && !options.workspace
      ? ['Flight  pin-refresh · R-157', ...flightComparison]
      : [
          'Flight  ' + key + '  ' + (options.workspace ? '' : 'Source checkout only · ') + entry.script,
          'pnpm flight --describe ' + key,
          'Checks  ' + Object.keys(entry.checks).join(', '),
          ...(options.workspace ? [] : ['Explore  react-tla explain flight:' + key + ' --walk']),
        ];
    if (!citations.has(key)) {
      result.push(...flightContext(key, models.get(key), rules, rulings), 'Unbound: no direct LLP recipe');
    }
    for (const [number, group] of citations.get(key) ?? []) {
      result.push(`LLP context  ${number}  ${group.guide}`, ...group.context);
      for (const loc of group.recipes) {
        const label = key === 'late-pipe-witness' ? (number === '0485' ? 'Usage example' : 'Direct model recipe') : 'Recipe';
        result.push(`  ${label}  ${loc}`);
      }
      if (group.recipes.length && related.has(number)) {
        result.push(`Separate model runs for LLP ${number}`);
        for (const run of new Set(related.get(number))) {
          if (number === '0094' && models.has(key)) {
            const direct = run.startsWith(`  tree/l4/flight-wire/${models.get(key)}.`);
            result.push((direct ? '  Case profile' : '  Related LLP profile') + run);
          } else result.push(run);
        }
      }
      if (group.historical.length) {
        result.push('Historical name matches only. Check the cited checkout, pin and arguments.');
        for (const loc of group.historical) result.push('  Historical script  ' + loc);
      }
    }
    return result;
  }

  function ruleResult(rule) {
    const ids = [...new Set(rule.props)];
    return [
      ...rule.details,
      ...(!ids.length ? ['Prose-only: no configured property'] : ids.flatMap(id => evidenceRow(rows, id).result)),
    ];
  }

  const flightComparison = [
    '  Model  react-tla check --only l4/flight-wire/FlightSurrogate.cfg',
    '  Live  react-tla compare-flight <path-to-.react>',
    '  Inputs  Stamped React and Flight builds plus local react, react-dom and react-server-dom-webpack at 19.3.1.',
  ];
  const pinComparison = [
    'React pin comparison  ' + read(join(root, 'react.sha')).trim() + ' · React 19.3.1',
    'Selected recorded differences. Use explain with the ruling ID for scope and evidence.',
    ...['R-157', 'R-031', 'R-210', 'R-214', 'R-241'].flatMap(id => {
      const { scope, disposition } = categories.get(id);
      return [id + '  ' + scope + ' ' + disposition, '  ' + rulingEntries.get(id)[1]];
    }),
    ...flightComparison,
    '  Flight case  react-tla explain flight/pin-refresh',
    '  Model history  conformance/pin-refresh-bound-evidence.ndjson',
  ];
  const identity = [
    'Child identity and reconciliation · LLP 0442 · checked at bounds',
    '  Run  react-tla check --only l2/reconciler/ChildLifetime.cfg --only l2/reconciler/ChildLifetime.alt.cfg',
    '  Suspense  react-tla check --only l2/reconciler/ChildLifetimeSuspense.cfg',
    '  Tagged history  LifetimeEnvironment!History and !Boundary · react-tla check --only LifetimeHistory',
    '  Limits  Named rewrites and short arrays. No arbitrary tree depth, server portal hydration,',
    '          nested Suspense shell selection or state guarantees for duplicate keys.',
    '  Related  0025#b2 keyed siblings · 0316#b1 normalization · 0410#b3 experimental optimisticKey',
    '           0023#b6 error boundaries · Key (capital K) Flow declaration only',
    ...identityCases,
    '  Release  NODE_ENV=production node node_modules/@0no-co/react-tla/tree/l2/reconciler/observe-lifetime.mjs release production',
    '  Inspect  react-tla explain coverage/identity',
  ];
  const recording = [
    'Capture commits and test hook order · LLP 0443 · import from @0no-co/react-tla',
    '  Capture  captureReleaseTrace for synchronous steps',
    '  Async actions, transitions, useOptimistic and Suspense  await captureReleaseTraceAsync(options)',
    '  In async steps(s)  await s.checkpoint(label, turns) to flush without requiring a drain',
    '  Options and rows  kit/release-capture.d.ts',
    '  Hook order  checkHookOrder',
    '  Optional events  checkCaptureEvents · payloads  traceValues · llp/0457-trace-capture.guide.md',
    '  Replay  replayStoreTrace, replaySuspenseOutcomes',
    '  Run  node node_modules/@0no-co/react-tla/kit/capture-fixtures.mjs release',
    '  Hook schedules  node node_modules/@0no-co/react-tla/kit/hook-schedules.mjs release',
    '  Evidence  claim.correspondence · llp/0450-evidence.guide.md',
    '  Joint checks  react-tla check --only StorePublication --only StoreBoundary',
    '  Guide  llp/0443-release-capture.guide.md',
  ];
  const guides = new Map([
    ...['captureReleaseTrace', 'captureReleaseTraceAsync', 'checkHookOrder', 'replayStoreTrace', 'replaySuspenseOutcomes'].map(key => [key, recording]),
    ['key', identity], ['identity', identity], ['reconciliation', identity],
    ['pin-refresh', pinComparison], ['flight/pin-refresh', flightResult('pin-refresh')],
  ]);

  const commitErrors = docs.get('0477');
  const scope = commitErrors.text.split('## Intent and status\n')[1].split('\n## ')[0];
  const commitSummary = [
    '  Commit errors  0477#b1–b4 · R-411, R-412 (UNDOCUMENTED), R-413',
    ...scope.trim().split('\n\n').map(paragraph => '  ' + paragraph.replaceAll('\n', ' ')),
    '  Check  react-tla check --only CommitErrors --only CommitErrors.alt',
    '  Guide  ' + local(commitErrors.file),
  ];
  for (const key of ['useEffect', 'useLayoutEffect', 'Component']) {
    apiEntries.get(key).splice(1, 0, ...commitSummary);
  }
  for (const key of ['EffectsContract', 'ErrorBoundariesContract']) {
    operatorEntries.get(key).splice(3, 0, ...commitSummary);
  }
  for (const key of ['ErrorBoundary', 'ErrorBoundaries', 'componentDidCatch', 'getDerivedStateFromError',
    'componentDidUpdate', 'componentWillUnmount', 'CommitErrors', 'ErrorBoundariesReconcilerComposition']) {
    guides.set(key, ['Boundary recovery  ' + key, ...commitSummary,
      '  Render errors  react-tla explain Component',
      '  Commit capture  react-tla explain 0477#b1',
      '  Partial lists  react-tla explain 0477#b2',
      '  Commit service  react-tla explain 0477#b3',
      '  Replacement  react-tla explain 0477#b4',
      '  Render composition  react-tla explain 0023#b6']);
  }

  const ledgerRows = [...categories.values()];
  const categoryNames = new Set(ledgerRows.map(row => row.category));
  function lookup(key) {
    const category = categoryAliases.get(key) ?? key;
    if (key === 'rulings' || categoryNames.has(category)) {
      return [JSON.stringify(key === 'rulings' ? ledgerRows : ledgerRows.filter(row => row.category === category))];
    }
    let canonical = key;
    if (/^(?:tree|public)\/(?:[\w-]+\/)+\w+\.tla#\w+$/.test(canonical)) {
      const [file, property] = canonical.split('#');
      try { canonical = relative(realpathSync(root), realpathSync(join(root, file))) + '#' + property; }
      catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    canonical = canonicalModelKey(canonical);

    const matches = [];
    if (coverage.has(key)) matches.push({ kind: 'coverage', lines: coverage.get(key) });
    if (guides.has(key)) matches.push({ kind: 'guide', lines: guides.get(key) });
    if (key !== 'pin-refresh' && flightCases.has(key)) matches.push({ kind: 'flight', lines: flightResult(key) });

    if (rules.has(canonical)) matches.push({ kind: 'rule', lines: ruleResult(rules.get(canonical)) });

    const check = checkProof(key);
    if (check && rules.has(check.key)) {
      matches.push({
        kind: 'conformance',
        lines: [`Conformance  ${check.area} · ${key}`, proofRun(check), ...ruleResult(rules.get(check.key))],
      });
    }

    const propIds = rows.has(canonical) ? [canonical] : reverse.get(canonical);
    if (propIds) {
      const owners = [...new Set(propIds.flatMap(id => evidenceRow(rows, id).owners))];
      matches.push({
        kind: 'property',
        lines: [
          ...new Set(owners.flatMap(owner => rules.get(owner).details)),
          ...(!owners.length ? ['Unbound: no paired LLP rule'] : []),
          ...propIds.flatMap(id => evidenceRow(rows, id).result),
        ],
      });
    }

    if (operatorEntries.has(canonical)) {
      const operator = operatorEntries.get(canonical);
      const [path, relation] = canonical.split('#');
      const admitted = publicContracts[basename(path, '.tla')]?.[1].includes(relation) || Object.hasOwn(jointGroups, basename(path, '.tla'));
      // A checked invariant can itself be an admitted relation. Combine
      // only those two views of exactly the same source definition.
      if (admitted && propIds?.length === 1 && operatorEntries.get(propIds[0]) === operator) {
        matches.at(-1).lines.unshift(...operator);
      } else matches.push({ kind: 'operator', lines: operator });
    }
    if (apiEntries.has(key)) {
      matches.push({ kind: 'api', lines: apiEntries.get(key) });
    }
    if (rulingEntries.has(key)) {
      matches.push({ kind: 'ruling', lines: rulingEntries.get(key) });
    }

    if (!matches.length) {
      if (retired.has(key)) return;
      const index = navigationFor(lookup);
      const ids = index.exact(key);
      if (!ids.length) return;
      return ids.flatMap(id => {
        const {kind,title,scope,path,disposition} = index.nodes.get(id);
        return [kind + '  ' + title, ...(scope ? ['Scope  ' + scope] : []),
          ...(path ? ['Source  ' + path] : []), ...(disposition ? ['Disposition  ' + disposition] : []),
          'Explore  ' + shellCommand(['react-tla','explain',id,'--walk'])];
      });
    }
    if (matches.length > 1) {
      throw new Error(`Ambiguous proof key: ${key} (matches ${matches.map(m => m.kind).join(', ')})`);
    }
    const passive = operatorEntries.get('RenderCommitContract#Passive');
    const result = ['0040#b4', '0040#b6', 'R-073'].includes(key) ||
        (passive && operatorEntries.get(canonical) === passive)
      ? [matches[0].lines[0], ...passiveReplay, ...matches[0].lines.slice(1)]
      : matches[0].lines;
    const provenance = result.findIndex(line =>
      /^(?:Category|Contract source tag|  Non-DOCUMENTED provenance|  Source tag)  /.test(line));
    const output = provenance < 0 ? result : result.toSpliced(provenance + 1, 0, provenanceNote);
    if (options.workspace) return output;
    return output.map(line => {
      // Keep commands intact, including those quoted in ruling excerpts.
      if (/\[source checkout\]|Source checkout only/.test(line)) return line;
      if (/conformance\/(?:observations|fabric|flight\/cases)\/|\.test\.mjs\b/.test(line) &&
          !line.includes('pnpm exec vitest run ')) {
        return line.replace(/^(\s*)/, '$1Source checkout only · ');
      }
      return line.replace(/\bpnpm (?:flight\b|check (?:libraries|devtools[\w-]*)\b|exec vitest run\b)|\b(?:pnpm exec sh )?scripts\/model\/controls\/[\w-]+\.sh\b/g,
        'Source checkout only · $&');
    });
  }

  const checkProof = checkProofIndex(docs, { validateFixtures: true });
  const retired = retiredRulings(docs);
  lookup.unknownProof = key => {
    if (retired.has(key)) return `Ruling ${key} is retired.`;
    const near = nearKeys(key, [guides, coverage, flightCases, rules, rows, reverse, operatorEntries, apiEntries, rulingEntries]);
    const displayKey = key.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ');
    const message = [`Unknown proof: ${displayKey}`, ...conformanceHints(key, checkProof)];
    if (near.length) message.push(`Did you mean: ${near.join(', ')}?`);
    return [...message, keyKinds].join('\n');
  };
  const { modelCatalogue, canonicalModelKey } = await import('../../models/assets.mjs');
  bindNavigation(lookup, {modelCatalogue,editDistance,categoryAliases,categoryNames,docs,rules,rows,categories,coverage,catalogue,specs,tlaByName,dependencies,
    operatorPremises,checkProof,flightCases,citations,lines,table,local,evidence,retired,guides,operatorEntries,
    configs:path => readCfgMeta(path,cfgCache).constants,
    sourceBounds:path => hardcodedSourceBounds(path,sourcesByTla,tlaCache,sourceBoundsCache),
  });
  return lookup;
}
