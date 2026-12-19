import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = file => readFileSync(new URL(file, import.meta.url), 'utf8');
const json = name => JSON.parse(read(name + '.json'));
export const surface = json('api-surface');
const renderer = json('renderer-api-exports');
const packages = json('react-package-inventory');
const root = json('react-api-exports');
const qualifier = {
  react:'React', 'react-dom':'ReactDOM', 'react-dom/client':'ReactDOMClient',
  'react-dom/server':'ReactDOMServer', 'react-dom/static':'ReactDOMStatic',
  'react-native-renderer/fabric':'Fabric', 'react-reconciler':'ReactReconciler', scheduler:'Scheduler',
};
const forkNames = {
  I:'index', C:'clientSource', F:'fallbackDevelopmentSource', D:'development', P:'production',
  SD:'serverDevelopment', SP:'serverProduction', TD:'stableDevelopmentSource', TP:'stableProductionSource',
  S:'serverSource', FB:'fbSource', FS:'fbServerSource', Flow:'flowTypes',
};
const related = {
  'react-reconciler/reflection':'0414#b5', 'react-reconciler/constants':'0414#b4',
  'react-dom/unstable_testing':'0402#b1', 'react-dom/test-utils':'0320#b1',
  'react-native-renderer/fabric':'0424#b1', 'react-test-renderer':'0072#b1',
  'scheduler/unstable_mock':'0430#b3', scheduler:'0012#b1',
};
function nearby(entry, member) {
  if (entry.startsWith('react-dom/static')) return member === 'version' ? [] : ['0421#b3','0421#b4','0077#b3'];
  if (entry.startsWith('react-server-dom-webpack/')) {
    if (/Reply/.test(member)) return ['0294#b1'];
    if (/Action|FormState/.test(member)) return ['0300#b1'];
    if (/Reference|Proxy/.test(member)) return ['0090#b1'];
    return entry.includes('/client') ? ['0092#b1','0092#b3'] : ['0091#b1','0093#b4'];
  }
  return related[entry] ? [related[entry]] : [];
}

function conditions(entry) {
  const [name, ...suffix] = entry.split('/');
  const pkg = packages.packages.find(row => row.name === name);
  assert(pkg, 'Unknown package ' + name);
  return pkg.exports?.[suffix.length ? './' + suffix.join('/') : '.'] ?? null;
}

export function apiSurface(snapshot = surface) {
  const apis = new Map();
  function add(entry, name, forks, rules, scope, rulings, source, disposition) {
    const key = entry + '.' + name;
    assert(!apis.has(key), 'Duplicate API ' + key);
    const aliases = new Set([key,name]);
    if (qualifier[entry]) aliases.add(qualifier[entry] + '.' + name);
    if (entry === 'react') {
      const paths = {I:'index',F:'index.development',D:'index.experimental.development',P:'index.experimental',
        TD:'index.stable.development',TP:'index.stable',FB:'index.fb',S:'react.react-server'};
      for (const fork of forks) if (paths[fork]) aliases.add('react/' + paths[fork] + '.' + name);
    }
    if (entry.startsWith('react-server-dom-webpack/')) {
      aliases.add(entry.replace(/\.(node|browser|edge)$/,'') + '.' + name);
      aliases.add('Flight.' + name);
    }
    if (entry === 'react-dom/server') {
      for (const host of forks) aliases.add('react-dom/server.' + host.toLowerCase() + '.' + name);
    }
    const observed = snapshot.runtime.filter(row => row.entries[entry]?.includes(name))
      .map(({channel,condition,mode}) => ({channel,condition,mode}));
    const record = {key,entry,name,aliases:[...aliases],forks,condition:conditions(entry),source,
      sourceVersion:snapshot.pin,release:snapshot.release,
      availability:observed.some(row=>row.channel==='release') ? 'sampled release' :
        observed.some(row=>row.channel==='pin') ? 'sampled pin only' : 'source inventory only',
      rules,scope,rulings,observed,disposition,fields:[]};
    apis.set(key,record);
  }
  for (const file of ['react-api-coverage.md','renderer-api-coverage.md']) {
    let entry = 'react';
    for (const line of read(file).split('\n')) {
      if (file.startsWith('renderer') && line.startsWith('## ')) entry = line.slice(3);
      if (!line.startsWith('| `')) continue;
      const [label,variants,refs,scope,cites] = line.slice(2,-2).split(' | ');
      const name = label.slice(1,-1);
      const forks = variants.split(', ');
      const rules = refs.match(/\d{4}#b\d+/g) ?? [];
      const disposition = variants === 'Flow' ? 'type-only' : name.startsWith('__') ? 'internal' :
        scope.includes('throwing legacy') ? 'removed' : rules.length ? 'bounded' : 'inventory';
      if (entry === 'react' && variants !== 'Renderer') {
        for (const fork of forks) assert(root[forkNames[fork]]?.includes(name), 'Unknown fork ' + fork + ' for ' + name);
      }
      add(entry,name,forks,rules,scope,cites.match(/R-\d+/g) ?? [],'tree/l5/api-coverage/' + file,disposition);
    }
  }
  const adjacent = Object.fromEntries(Object.entries(renderer.adjacentEntries).map(([entry,row]) => [entry,row.source]));
  for (const [entry,names] of Object.entries({...snapshot.extra,...adjacent})) {
    for (const name of names) {
      const scope = entry.startsWith('react-server-dom-webpack/') ? 'Flight source wrapper. Shared wire evidence covers only named payloads and delivery conditions.' :
        entry.includes('fabric') ? 'Fabric host only. No Paper contract or automatic mount guarantee.' :
        'Source entry. Related checks apply only to their named host and observation.';
      const kind = /testing|test-renderer|unstable_mock|test-utils/.test(entry) ? 'test-only' :
        entry.includes('fabric') ? 'native' : 'inventory';
      add(entry,name,[entry],nearby(entry,name),scope,[],'tree/l5/api-coverage/' +
        (entry in adjacent ? 'renderer-api-exports.json' : 'api-surface.json'),kind);
    }
  }
  for (const {parents,...field} of snapshot.fields) for (const parent of parents) {
    assert(apis.has(parent),'Missing parent ' + parent);
    apis.get(parent).fields.push(field);
  }
  return apis;
}

export function verifySurface(snapshot = surface) {
  const pin = read('../../../react.sha').trim();
  for (const input of [snapshot,root,renderer,packages]) assert.equal(input.pin,pin,'Stale API pin');
  assert.equal(snapshot.release,json('../../../package').peerDependencies.react);
  assert.equal(snapshot.schemaVersion,1);
  const apis = apiSurface(snapshot);
  const modes = new Set();
  for (const {channel,mode,condition,entries} of snapshot.runtime) {
    modes.add([channel,mode,condition].join('/'));
    for (const [entry,names] of Object.entries(entries)) {
      assert(names.length, 'Empty host evidence ' + entry);
      for (const name of names) assert(apis.has(entry+'.'+name),'Unclassified runtime export ' + entry+'.'+name);
    }
  }
  for (const channel of ['release','pin']) for (const mode of ['development','production']) {
    for (const condition of ['default','react-server']) assert(modes.has([channel,mode,condition].join('/')), 'Missing host evidence');
  }
  // Review the source and host inventory together. Refreshes do not update
  // this lock implicitly, including a removal with unchanged row counts.
  const digest = createHash('sha256').update(JSON.stringify([snapshot,packages,root,renderer])).digest('hex');
  assert.equal(digest,'d09b56ec04c50c2aacd42509d36e9717ea55aa3bf86f77ef47ec711da682fece','Review changes to exports, options, conditions and host samples');
  return apis.size;
}
