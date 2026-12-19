import { expect, test } from 'vitest';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { withScratch } from '../../kit/host-replay.mjs';
import { discoveryReferences } from './compatibility.mjs';
import { checkLinks } from '../reference/links.mjs';
import { artifacts, procedures, packedSurface } from './surface.mjs';
import { allowanceMirror, incidentFingerprints, indexLLPs } from './derive.mjs';

test('check names and all tracked contents including reports, tests and drafts', () => {
  for (const text of ['pnpm check scripts/'+'run-flight.mjs','Run scripts/'+'check-flight-a.sh',
    'Use scripts/'+'Old.cfg','java -cp tla2'+'tools.jar','Until it '+'lands','In the next '+'round',
    'Round '+43,'plan-'+9,'ordinal '+123,'Thread #'+18,'driver '+'decision','P'+12+'.4','task #'+4]) {
    expect(procedures('llp/guide.md',text),text).toHaveLength(1);
  }
  for (const file of ['docs/support/example.md','conformance/allowed.json','scripts/x.test.mjs','X.tla','example.tsv']) {
    for (const token of ['Q'+123,'q'+64,'Q'+111+'a']) {
      expect(procedures(file,'{"citation":"'+token+'"}')).toHaveLength(1);
    }
  }
  expect(procedures('llp/'+'private/map.tsv','')).toHaveLength(1);
  expect(procedures('docs/support/report-q'+16+'.md','')).toHaveLength(1);
  expect(procedures('llp/example.md','R-123, 0130#b8, $Q3 at ordinal 3.')).toEqual([]);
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
  const text = JSON.stringify({'R-158':{reports:[{path:'conformance/reports/sample.json',rows}]}});
  const capture = () => JSON.stringify({checks:rows, extra:'other observations'});
  const result = JSON.parse(incidentFingerprints(text,capture))['R-158'].reports[0];
  expect(result.rows).toEqual(rows);
  expect(result.sha256).toMatch(/^[a-f0-9]{64}$/);
  rows[1].mismatches++;
  expect(() => incidentFingerprints(text,capture)).toThrow('Queue evidence changed');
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
  expect(errors).toContain('dispatcher requires missing package file scripts/check.mjs');
  expect(errors).toContain('./models requires missing package file scripts/model/catalogue.mjs');
});

test('installed documentation resolves complete pair keys, reverse paths and area names', () => {
  const index = { exact: key => key === 'pair:S+FT' ? [key] : [], incoming: new Map() };
  const resolve = text => discoveryReferences('pnpm exec react-tla ' + text, index,
    key => key === 'pair' ? ['unrelated'] : [], () => ({status:'invalid'}));
  expect(resolve('explain pair:S+FT --walk')).toEqual([]);
  expect(resolve('explain pair or pnpm exec react-tla explain missing')).toEqual(['Unresolved explain key missing']);
  expect(resolve('explain pair:S+XX --walk')).toEqual(['Unresolved discovery key pair:S+XX']);
  expect(resolve('explain pair:S+FT --walk --reverse')).toEqual(['No reverse evidence for pair:S+FT']);
  expect(resolve('find --area nonexistent')).toEqual(['Unknown area nonexistent']);
  expect(resolve('explain "bad key"')).toEqual(['Unresolved explain key bad key']);
});
