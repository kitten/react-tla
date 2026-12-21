import { expect, test } from 'vitest';
import { join } from 'node:path';
import { readFileSync, writeFileSync } from 'node:fs';
import { withScratch } from '../../kit/host-replay.mjs';
import { commandChanges, discoveryReferences } from '../../scripts/check/acceptance/compatibility.mjs';
import { checkLinks } from '../../src/reference/verification/links.mjs';
import { artifacts, procedures, packedSurface } from '../../scripts/check/acceptance/surface.mjs';
import { allowanceMirror, gradeStoredReports, incidentFingerprints, indexLLPs, queueDigest } from '../../scripts/check/acceptance/derive.mjs';

test('check names and all tracked contents including reports, tests and drafts', () => {
  for (const text of ['pnpm check scripts/'+'run-flight.mjs','Run scripts/'+'check-flight-a.sh',
    'Use scripts/'+'Old.cfg','java -cp tla2'+'tools.jar','Until it '+'lands','In the next '+'round',
    'Round '+43,'plan-'+9,'ordinal '+123,'Thread #'+18,'driver '+'decision','P'+12+'.4','task #'+4,
    'Plan '+'B'+4,'Phase '+'C-'+2,'driver '+4,'Task '+2+': update','docs/'+'brief.md',
    'witnesses of that '+'round','server-action '+'round','review '+'probe','decision '+'log',
    'react-tla-d'+2+'-','rtla-d'+3+'-recipe-','RR'+7+' sweep']) {
    expect(procedures('llp/guide.md',text),text).toHaveLength(1);
  }
  for (const file of ['docs/support/example.md','conformance/allowed.json','scripts/x.test.mjs','X.tla','example.tsv']) {
    for (const token of ['Q'+123,'q'+64,'Q'+111+'a']) {
      expect(procedures(file,'{"citation":"'+token+'"}')).toHaveLength(1);
    }
  }
  const identity = 'tree/l4/flight-wire/FlightOrdinaryIdentity.tla';
  for (const site of ['q'+1, 'q'+2]) {
    const field = site + ' |-> "q"';
    expect(procedures(identity, '['+field+']')).toEqual([]);
    expect(procedures(identity, '\\* '+field)).toHaveLength(1);
    expect(procedures(identity, site+' |-> "other"')).toHaveLength(1);
  }
  for (const marker of ['Work package '+'WP-'+12,'task-'+17,'task_'+9,'LAN-'+123,'plan-'+'B'+4]) {
    expect(procedures('notes/'+marker+'.md',''),marker).toHaveLength(1);
    expect(procedures('README.md','[see](../'+marker+')'),marker).toHaveLength(1);
  }
  expect(procedures('llp/private/workspace.md', 'See llp/private/authoring.md')).toEqual([]);
  expect(procedures('llp/private/workspace.md', 'task-'+17)).toHaveLength(1);
  for (const prefix of ['// A'+5,'  // C-'+2,"test('D"+3,'describe("B'+4]) {
    expect(procedures('kit/example.test.mjs',prefix+': example')).toHaveLength(1);
  }
  expect(procedures('kit/example.test.mjs','// R-039: see LLP 0013 B8')).toEqual([]);
  expect(procedures('report.json','root-schedule/rr8-m1-cross')).toEqual([]);
  expect(procedures('llp/example.md','Full-grammar round-trip and worker thread')).toEqual([]);
  expect(procedures('notes/$Q'+12+'.md','')).toHaveLength(1);
  expect(procedures('example.md','$q'+12+' and $Q-'+12)).toHaveLength(2);
  expect(procedures('wire.mjs','Task 1 at ordinal 3, "$Q3", "$Q5".')).toEqual([]);
  expect(procedures('docs/support/report-q'+16+'.md','')).toHaveLength(1);
  expect(procedures('llp/example.md','R-123, 0130#b8, $Q3 at ordinal 3.')).toEqual([]);
});

test('a wrapped round trip keeps neighbouring planning diagnostics on their own lines', () => {
  for (const space of [' ', '\n', '  \r\n  ']) {
    expect(procedures('README.md','server-action '+'round' + space + 'trips')).toEqual([]);
  }
  expect(procedures('README.md','server-action '+'round' + '\ntrip Q' + 99)).toEqual([
    'README.md:2 remove decision reference Q' + 99,
  ]);
  expect(procedures('README.md','server-action '+'round' + '\nreview')).toHaveLength(1);
});

test('duplicate executables, dumps and allowance copies cannot shadow the primary inputs', () => {
  const files = { 'x.mjs':'one','y.mjs':'one','M.cfg':'SPECIFICATION X','N.cfg':'SPECIFICATION X',
    'x.log':'scratch', 'copy.json':'[{"id":"x","reason":"y","citation":"R-001"}]', empty:'' };
  expect(artifacts(Object.keys(files), path => files[path])).toHaveLength(4);
  expect(() => allowanceMirror('[]')).toThrow();
  expect(() => indexLLPs('', new Map([['0001',{}]]))).toThrow();
});

test('report metadata can change without accepting a different queue result', () => {
  const rows = ['mutation','persistence'].map(host => ({
    id:'update-queue/generated/main/production/'+host, bound:4, runs:10, mismatches:0,
  }));
  const checks = rows.map(row => ({...row, status:'FAIL', rulings:['R-158'],
    counterexamples:[{position:1, word:['increment']}]}));
  const text = JSON.stringify({'R-158':{reports:[{
    path:'conformance/reports/sample.json', rows, queueSha256:queueDigest(checks),
  }]}});
  const capture = () => JSON.stringify({checks, extra:'other observations'});
  const result = JSON.parse(incidentFingerprints(text,capture))['R-158'].reports[0];
  expect(result.rows).toEqual(rows);
  expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  for (const change of [{status:'PASS'}, {rulings:[]}, {counterexamples:[{position:2,word:['increment']}]},
    {counterexamples:[{position:1,word:['reset']}]}, {mismatches:1}]) {
    const altered = [{...checks[0], ...change}, checks[1]];
    expect(() => incidentFingerprints(text, () => JSON.stringify({checks:altered}))).toThrow('Queue evidence changed');
  }
});

test('logical references resolve on disk and in the package with exact case and valid fragments', async () => {
  await withScratch('links-', root => {
    const note = join(root, 'Note.md');
    writeFileSync(note,'# Words\n# Words\n<a id="b1"></a>\n');
    writeFileSync(join(root, 'index.md'),[
      '[one](Note.md#words-1) [two](Note.md#b1) [bad](Note.md#words-2)',
      '[case](note.md) [line](Note.md#L4) [ok](Note.md#L1-L2)',
      '[label]: Note.md#missing','<a href="Note.md#%zz">bad</a>',
      '```','[example](nonexistent)','```',
    ].join('\n'));
    expect(checkLinks(root, ['index.md'])).toHaveLength(5);
    expect(checkLinks(root, ['index.md'], new Set(['package/index.md']))).toHaveLength(8);
  });
});

test('removing declared package assets identifies the affected dispatchers and exports', () => {
  const errors = packedSurface('.', new Set());
  expect(errors).toContain('dispatcher requires missing package file src/cli/model-check.mjs');
  expect(errors).toContain('./models requires missing package file src/models/catalogue.mjs');
});

test('installed documentation resolves complete pair keys, reverse paths and area names', () => {
  const index = { exact: key => key === 'pair:S+FT' ? [key] : [], incoming: new Map() };
  const resolve = text => discoveryReferences('react-tla ' + text, index,
    key => key === 'pair' ? ['unrelated'] : [], () => ({status:'invalid'}));
  expect(resolve('explain pair:S+FT --walk')).toEqual([]);
  expect(resolve('explain pair or pnpm exec react-tla explain missing')).toEqual(['Unresolved explain key missing']);
  expect(resolve('explain pair or react-tla explain pair:S+FT --walk')).toEqual([]);
  expect(resolve('explain pair:S+XX --walk')).toEqual(['Unresolved discovery key pair:S+XX']);
  expect(resolve('explain pair:S+FT --walk --reverse')).toEqual(['No reverse evidence for pair:S+FT']);
  expect(resolve('find --area nonexistent')).toEqual(['Unknown area nonexistent']);
  expect(resolve('explain "bad key"')).toEqual(['Unresolved explain key bad key']);
  expect(resolve('explain @0no-co/react-tla/contracts/missing.tla')).toEqual([
    'Unresolved explain key @0no-co/react-tla/contracts/missing.tla',
  ]);
});

test('compatibility checks command handlers, suite registration and parser options independently of help', () => {
  const before = {
    bin: "if (command === 'find') run();",
    dispatch: "['pairing', suite(['verify.mjs'])] // --source",
    model: "only: { type: 'string' },",
    reportCli: '',
    report: "source: { type: 'string' },",
  };
  expect(commandChanges(before, before)).toEqual([]);
  expect(commandChanges(before, {
    ...before, bin: '', dispatch: '// --source', model: '', report: '',
  })).toEqual(['Removed command find', 'Removed suite pairing', 'Removed option --only', 'Removed option --source']);
});


test('stored catalogue grading requires all eight variants and every mandatory fixture before writing', { timeout: 60_000 }, async () => {
  const pin = readFileSync(new URL('../../react.sha', import.meta.url), 'utf8').slice(0, 12);
  const reports = ['grey-box-' + pin, 'black-box-19.3.1'].flatMap(build =>
    ['development', 'production'].map(mode =>
      JSON.parse(readFileSync(new URL(`../../conformance/reports/${build}-${mode}.json`, import.meta.url)))));
  expect((await gradeStoredReports(reports)).summary.clean).toBe(true);
  await expect(gradeStoredReports(reports.slice(1))).rejects.toThrow('Unexpected strict evidence');
  reports[0].checks = reports[0].checks.filter(row => !row.id.startsWith('strict-mode/'));
  await expect(gradeStoredReports(reports)).rejects.toThrow('Incomplete strict report');
});
