import { canonicalModelKey } from '../../models/assets.mjs';
import { basename } from 'node:path';
import { apiSurface, surface } from '../../../tree/l5/api-coverage/surface.mjs';
import { compositionRegister } from '../../composition/composition-register.mjs';
import { areas, areaFor, asyncCaptureAPIs, capability, checkAction, modelAction, prefixMap, projections, releaseAction, topics } from './discovery.mjs';

const indexes = new WeakMap();
export function bindNavigation(lookup, data) {
  let result;
  indexes.set(lookup, () => result ??= graph(data));
}
export const navigationFor = lookup => indexes.get(lookup)();
const split = cell => cell ? cell.split(', ') : [];
const fieldPath = 'tree/l5/api-coverage/';

function graph({modelCatalogue,editDistance,categoryAliases,categoryNames,docs,rules,rows,categories,coverage,catalogue,specs,tlaByName,dependencies,operatorPremises,
  checkProof,flightCases,citations,lines,table,local,configs,sourceBounds,evidence,retired,guides,operatorEntries}) {
  const nodes = new Map();
  const aliases = new Map();
  const outgoing = new Map();
  const incoming = new Map();
  const canonical = new Map();
  const actions = new Map();
  function alias(key,id) {
    if (!aliases.has(key)) aliases.set(key,new Set());
    aliases.get(key).add(id);
  }
  function put(id,kind,title,area,info={},keys=[]) {
    if (nodes.has(id)) throw Error('Repeated navigation ID ' + id);
    nodes.set(id,{id,kind,title,area,...info});
    alias(id,id);
    for (const key of keys) alias(key,id);
    return id;
  }
  function edge(from,to,kind,reason) {
    if (!outgoing.has(from)) outgoing.set(from,new Map());
    if (!incoming.has(to)) incoming.set(to,new Map());
    const value = {from,to,kind,reason};
    outgoing.get(from).set(kind + ':' + to,value);
    incoming.get(to).set(kind + ':' + from,value);
  }
  function action(id,record) {
    if (!record) return;
    const key = 'action:' + id;
    actions.set(key,record);
    put(key,'action',record.target,nodes.get(id).area,{availability:record.availability});
    edge(id,key,'run-with',record.expected);
  }
  const ids = key => [...(aliases.get(key) ?? [])];
  function link(id,key,kind,reason) {
    const targets = nodes.has(key) ? [key] : nodes.has('module:'+key) ? ['module:'+key] : ids(key);
    if (!targets.length) throw Error('Unresolved discovery target ' + key + ' from ' + id);
    for (const target of targets) edge(id,target,kind,reason);
  }

  for (const [number,doc] of docs) {
    const path = local(doc.file);
    const llp = put('llp:'+number,'llp',doc.text.split('\n')[0].slice(2),areaFor.get(number) ?? 'rules',
      {path},[number,path,basename(path)]);
    for (const [anchor,rule] of doc.rules) {
      const key = number+'#'+anchor;
      const id = put('rule:'+key,'rule',rule.heading.replace(/^### B\d+:\s*/,''),areaFor.get(number) ?? 'rules',
        {key,path,anchor,disposition:rule.proseOnly ? 'prose' : 'scoped'},[key]);
      edge(id,llp,'explained-by','Owning specification');
      for (const target of rules.get(key).props) {
        if (rows.has(target)) edge(id,'property:'+target,'checked-by','Paired property in this scope');
        else nodes.get(id).missing = [...(nodes.get(id).missing ?? []),target];
      }
    }
  }
  put('index:rulings','index','Ruling records','rulings',{},['rulings']);
  for (const name of categoryNames) {
    const id = put('category:'+name,'category',name,'rulings',{},[name]);
    edge('index:rulings',id,'includes','Ruling category');
  }
  for (const [key,name] of categoryAliases) alias(key,'category:'+name);
  for (const [key,{scope,category,status,evidence:ref,disposition}] of categories) {
    const id = put('ruling:'+key,'ruling',key+' · '+scope,'rulings',{category,status,disposition,path:ref},[key]);
    edge('category:'+category,id,'includes','Ruling record');
    edge(id,'llp:'+basename(ref).slice(0,4),'explained-by','Ruling owner');
  }
  for (const key of retired) if (!categories.has(key)) put('retired:'+key,'ruling',key,'rulings',{disposition:'retired'},[key]);
  const catalog = new Map(catalogue.contracts.map(entry=>[entry.module,entry]));
  for (const [name,path] of tlaByName) {
    const entry = catalog.get(name);
    const kind = entry ? 'contract' : /Caller$|Library$/.test(name) ? 'caller' : 'module';
    const id = put('module:'+name,kind,name,entry ? 'contracts' : 'models',{
      path, admission:entry?.publicLibraryInterface ? 'admitted relations only' : 'not an assumption',
      ...(entry ? {premises:entry.premises,operators:entry.admittedRelations,exclusions:entry.nonGuarantees,
        scope:entry.nonGuarantees?.join(' ') ?? 'Internal helper. Inspect its callers and projection limits.'} : {}),
    },[name,path,name+'.tla',...(entry?.packageExport ? [entry.packageExport] : [])]);
    if (entry) {
      for (const llp of entry.llps) edge(id,'llp:'+llp,'explained-by','Contract scope and limits');
      for (const op of entry.admittedRelations ?? []) {
        const key = name+'#'+op;
        const relation = put('relation:'+key,'relation',key,'contracts',{
          path,signature:entry.operatorSignatures[op],admission:'admitted relation',scope:entry.nonGuarantees.join(' '),
          premises:[...entry.premises,...(operatorPremises[name]?.[op]?.split(' ') ?? [])],
        },[key,path+'#'+op]);
        edge(relation,'llp:0331','explained-by','Public signature and exclusions');
        for (const key of entry.premises) if (rules.has(key)) edge(relation,'rule:'+key,'assumes','Contract premise within this scope');
        edge(id,relation,'admits','Only this listed observation is callable');
      }
    }
  }
  for (const [name,path] of tlaByName) for (const dep of dependencies.get(path) ?? []) {
    const target = basename(dep,'.tla');
    if (tlaByName.get(target) === dep) edge('module:'+name,'module:'+target,'imports','Implementation dependency only');
  }

  const byConfig = new Map(specs.map(spec=>[local(spec.cfg),spec]));
  function config(path) {
    const id = 'cfg:'+path;
    if (nodes.has(id)) return id;
    const spec = byConfig.get(path);
    const records = evidence.get(path) ?? [];
    const available = spec && !spec.trace;
    const keys = [path,path.replace(/^tree\//,''),basename(path)];
    const bounds = configs(path);
    put(id,'config',basename(path),'models',{path,bounds,engine:'everystate',availability:available ? 'installed' :
      spec?.trace ? 'trace input required' : 'manual inputs required',
      disposition:records.length ? 'recorded' : 'no recorded result'},keys);
    if (available) action(id,checkAction(path));
    for (const {record,ledger} of records) {
      const {generated,distinct,property,status,verdict,ruling} = record;
      const prefix = 'receipt:'+ledger+':'+path+':'+(property ?? verdict);
      let rid = prefix;
      if (nodes.has(rid)) rid += ':' + [generated,distinct,ruling ?? ''].join('/');
      if (!nodes.has(rid)) put(rid,'receipt',verdict+' · '+distinct+' distinct','evidence',
        {path:ledger,config:path,generated,distinct,property,status,ruling,outcome:verdict,availability:'recorded'});
      edge(id,rid,'witnessed-by','Recorded configuration outcome, separate from a fresh run');
    }
    return id;
  }
  for (const [path,spec] of byConfig) {
    const name = basename(spec.tla,'.tla');
    if (tlaByName.get(name) === local(spec.tla)) edge('module:'+name,config(path),'configured-by','Bounded caller or model profile');
  }
  // Catalogue roles distinguish proof sources and supplied inputs from executable profiles.
  const models = modelCatalogue();
  const modelByPath = new Map(models.map(model=>[model.path,model]));
  const names = new Set(models.filter(m=>m.module===m.path).map(m=>m.name));
  for (const model of models) {
    const {path,role,inputs,expected,proof,exclusions} = model;
    const cfg = path.endsWith('.cfg');
    const module = 'module:'+basename(model.module,'.tla');
    const id = cfg ? config(path) : module;
    if (!nodes.has(id)) put(id,'module',model.name,'models',{path,admission:'not an assumption'});
    const node = nodes.get(id);
    Object.assign(node,{role,inputs,expected,proof,limits:exclusions});
    for (const key of model.aliases) alias(key,id);
    if (cfg && !node.bounds.length && !model.fixture) node.bounds = sourceBounds(model.module);
    if (cfg || model.fixture && model.profiles.includes(path)) {
      if (!actions.has('action:'+id)) {
        node.availability = 'installed';
        action(id,modelAction(model));
      }
      if (model.fixture) node.fixture = {kind:model.fixture.kind,source:model.fixture.source,
        mode:model.fixture.mode,sha256:model.fixture.sha256};
    }
    if (cfg) {
      edge(module,id,'configured-by','Profile for this module');
      if (role==='collection') for (const variant of ['identity','registered']) {
        const key = config(path+'#'+variant);
        const run = modelAction(model,variant);
        Object.assign(nodes.get(key),{role,availability:'installed',expected:run.expected,
          bounds:variant==='registered' ? ['RegisterBare = TRUE'] : node.bounds});
        edge(module,key,'configured-by','Collection input variant');
        action(key,run);
      }
    } else {
      for (const number of model.llps) if (docs.has(number)) edge(id,'llp:'+number,'explained-by','Model scope');
      if (proof) edge(id,'module:'+basename(proof.adjacent,'.tla'),'adjacent-to','Finite example only. No theorem verification.');
      for (const name of model.imports) if (names.has(name)) {
        edge(id,'module:'+name,'imports','Implementation dependency only');
      }
    }
  }
  for (const line of lines(table).slice(1)) {
    const [path,,profiles,passing,controls,disposition] = line.split('\t');
    const [file,property] = path.split('#');
    const name = basename(file,'.tla');
    const title = name+'#'+property;
    const row = rows.get(path);
    const id = put('property:'+path,'property',title,'models',{path,disposition,sourceTag:row.sourceTag,
      premises:row.premiseLinks,claim:row.safetyOrProgress,
      passing:split(passing),controls:split(controls)},[path,title]);
    if (nodes.get('module:'+name)?.path===file) {
      edge('module:'+name,id,'observes','Configured property');
      for (const key of modelByPath.get(file)?.aliases ?? []) alias(key+'#'+property,id);
    }
    for (const profile of split(profiles)) edge(id,config(profile),'checked-in',
      split(controls).includes(profile) ? 'Negative control' : 'Property configuration');
    if (categories.has(row.ruling)) edge(id,'ruling:'+row.ruling,'qualified-by','Recorded disposition');
  }
  // Experiment configurations can intentionally falsify their observation.
  // They have no admission or passing receipt in the public property table.
  for (const model of models) for (const prop of model.properties) {
    const path = model.module + '#' + prop;
    if (rows.has(path)) continue;
    if (model.role !== 'experiment') throw Error('Missing property evidence for ' + path);
    const name = basename(model.module, '.tla');
    const id = 'property:' + path;
    if (!nodes.has(id)) {
      put(id,'property',name+'#'+prop,'models',{
        path, disposition:'experiment', scope:'Read the selected fixture outcome. No public guarantee.',
      },[path,name+'#'+prop]);
      edge('module:'+name,id,'observes','Experimental observation');
    }
    edge(id,config(model.path),'checked-in',model.expected === prop ? 'Expected rejection' : 'Experiment configuration');
  }
  for (const [key,value] of Object.entries(prefixMap)) {
    const cap = value && capability(value);
    const id = put('area:'+key,'selector',key,value ?? 'flight',cap || {selector:null,
      scope:'Report prefix only. No --leaf selection. compare-flight covers only R-157.'},[key]);
    if (cap) {
      edge(id,'llp:'+cap.owner,'explained-by','Owner for this selection');
      action(id,releaseAction(cap));
    }
  }
  for (const row of compositionRegister().values()) {
    const id = put('pair:'+row.id,'pair',row.left+' × '+row.right,'composition',
      {...row,id:'pair:'+row.id,scope:row.reason,disposition:row.method,premises:row.dependencies});
    for (const name of [row.left,row.right]) edge('module:'+name,id,'paired-with','Conditional obligations, no automatic discharge');
    edge(id,'llp:'+row.owner,'explained-by','Scope of the pairing');
    for (const key of [...row.properties,...row.companions]) link(id,key,'requires','Check every named property and companion');
  }

  for (const [key,entry] of flightCases) {
    const id = put('flight:'+key,'case',key,'flight',{scope:entry.build,host:entry.host,modes:entry.modes,
      prerequisites:entry.build,checks:entry.checks,availability:'source checkout only'},[key,'flight/'+key]);
    for (const number of citations.get(key)?.keys() ?? []) edge(id,'llp:'+number,'explained-by','Case citation');
    for (const name of entry.traceTemplates ?? []) link(id,name,'observes','Trace template, needs input');
    if (entry.replayRule) link(id,entry.replayRule,'explained-by','Replay rule');
  }
  for (const line of lines(fieldPath+'react-package-coverage.md')) {
    if (!line.startsWith('| `')) continue;
    const [label,entry,scope] = line.slice(2,-2).split(' | ');
    const name = label.slice(1,-1);
    const id = put('package:'+name,'package',name,'packages',{scope,entry},[name]);
    for (const [,number] of scope.matchAll(/\bLLP (\d{4})\b/g)) edge(id,'llp:'+number,'explained-by','Package disposition');
  }
  for (const line of lines(fieldPath+'coverage-gap-inventory.md')) {
    if (!/^\| G\d+ \| /.test(line)) continue;
    const [key,,,scope,, ,disposition,why] = line.slice(2,-2).split(' | ');
    const id = put('gap:'+key,'gap',key,'coverage',{scope,disposition},[key]);
    for (const [,llp,anchor] of why.matchAll(/llp\/(\d{4})-[^ )]+\.md#(b\d+)/g)) {
      if (rules.has(llp+'#'+anchor)) edge(id,'rule:'+llp+'#'+anchor,'explained-by','Explicit gap disposition');
    }
  }

  for (const api of apiSurface().values()) {
    const {key,entry,name,aliases:keys,fields,rules:refs,rulings,...details} = api;
    const area = entry.includes('react-server-dom') ? 'flight' : areaFor.get(refs[0]?.slice(0,4)) ?? 'api';
    const mapped = catalogue.contracts.filter(c=>c.publicLibraryInterface && refs.some(key=>c.premises.includes(key))).map(c=>c.module);
    const adjacent = (projections[key] ?? []).filter(name=>!mapped.includes(name));
    const id = put('api:'+key,'api',key,area,{...details,entry,name,mapped,adjacent,
      admission:mapped.length ? 'mapped projection' : adjacent.length ? 'adjacent only' : 'absent'},keys);
    if (entry==='react-dom/static' && !canonical.has(name)) canonical.set(name,id);
    if (entry === 'react' || entry === 'react-dom/server' || entry === 'react-dom/client') canonical.set(name,id);
    if (nodes.has('area:'+area)) edge(id,'area:'+area,'see-also','Related selection only. Check the fixture and host separately.');
    for (const ref of refs) edge(id,'rule:'+ref,api.disposition === 'bounded' ? 'scoped-by' : 'adjacent-to',
      api.disposition === 'bounded' ? 'Checked scope for this export' : 'Related evidence only');
    for (const ruling of rulings) edge(id,'ruling:'+ruling,'qualified-by','API disposition');
    for (const name of [...mapped,...adjacent]) edge(id,'module:'+name,mapped.includes(name) ? 'mapped-to' : 'adjacent-to',
      mapped.includes(name) ? 'Shared premise, inspect individual relations' : 'Related observation only');
    for (const field of fields) for (const member of field.members) {
      const title = key+'.'+member;
      const fid = 'member:'+title+':'+field.type;
      if (!nodes.has(fid)) put(fid,field.kind,title,area,{
        source:field.file,sourceVersion:surface.pin,entry,observed:api.observed,disposition:'declaration',
        scope:'Declared on '+field.type+'. Parent evidence does not guarantee this member or its value.',
      },[...keys.map(key=>key+'.'+member),field.type+'.'+member,name+'.options.'+member,member]);
      edge(fid,id,'declared-on','Parent entry and its own scope');
    }
  }

  put('guide:pin-refresh','guide','Compare React pins','coverage',{path:'react.sha'},['pin-refresh']);
  canonical.set('pin-refresh','guide:pin-refresh');
  canonical.set('scheduler','package:scheduler');
  edge('package:scheduler','area:scheduler','see-also','Scheduler model and release observation');
  edge('area:flight-wire','ruling:R-157','see-also','compare-flight requires a stamped React and Flight build and matching release packages.');
  put('guide:caller','guide','Library caller checks','contracts',{path:'skills/react-tla/SKILL.md',
    scope:'Guard Reveal with caller-owned readiness. Check a legal reveal and reject forced early reveal. Settlement and transport progress are separate.'});
  edge('relation:SuspenseContract#ShowContent','guide:caller','see-also','Guard the reveal and exercise both branches');
  for (const projection of ['every-frame','drained']) {
    const id = put('adapter:'+projection,'example',projection,'update-queue',{
      path:'llp/0484-adapters-and-replay.guide.md',scope:'Deliberately incorrect sequential-1 adapter. A parser failure gives no credit.'});
    edge('area:update-queue',id,'compare','Intentionally failing rewrite under the selected observation');
    action(id,{target:id,availability:'installed',cwd:'consumer project',source:'release',host:'mutation',mode:'development',
      inputs:capability('update-queue').inputs, expected:'Exit 1 with observed differences for the sequential queue.',
      argv:['react-tla','conformance','--source','release','--adapter','node_modules/@0no-co/react-tla/kit/sequential-queue.mjs',
        '--adapter-version','sequential-1','--leaf','update-queue','--strict','--mode','development','--host','mutation',
        ...(projection==='drained' ? ['--projection','drained'] : [])]});
  }
  for (const [title,keys,scope,targets] of topics) {
    const id = put('topic:'+title,'topic',title,title === 'Flight' ? 'flight' : 'api',{scope},[title,...keys]);
    for (const key of targets) link(id,key,'choose','Separate observation or exclusion');
  }
  for (const [from,to,reason] of [
    ...asyncCaptureAPIs.map(name => ['api:react.'+name,'llp:0443','Async steps · react-tla explain captureReleaseTraceAsync']),
    ['api:react-dom.hydrateRoot','react-dom/client.hydrateRoot','OSS client entry. The FB wrapper has its own scope.'],
    ['api:react-dom.createRoot','react-dom/client.createRoot','OSS client entry. The FB wrapper has its own scope.'],
    ['api:react.useSyncExternalStore','0329#b1','Already subscribed selector example. Caller supplies equality.'],
    ['api:react.useSyncExternalStore','R-408','First publication and later repair differ.'],
    ['api:react.useRef','0455#b1','CacheObservationEnvironment!RefCell checks retention or remount. RefsContract covers attachment.'],
    ['api:react.useId','topic:ID hydration','Compare dispatch, hydration, recovery and replay.'],
    ['api:react.useId','G39','Dispatcher coverage only.'],
    ['api:react.Suspense','SuspenseContract#ShowContent','The caller must establish readiness.'],
    ['api:react.useState','0010#b4','Trace comparison only. Check retention separately.'],
    ['api:react.useReducer','0010#b4','Trace comparison only. The caller supplies the reducer.'],
    ['api:react.useState','R-002','Queue retention counterexample.'],
    ['api:react.useReducer','R-002','Queue retention counterexample.'],
    ['api:react-server-dom-webpack/client.node.createFromNodeStream','R-100','Binary handoff requires exclusive backing storage.'],
    ['ruling:R-100','0259#b1','Reproduction and isolation are separate outcomes.'],
    ['ruling:R-100','0259#b2','Both local prefixes require isolation.'],
    ['rule:0477#b1','R-411','Synchronous commit fault.'],
    ['rule:0477#b1','R-412','Callback scope.'],
  ]) link(from,to,'see-also',reason);
  for (const [id,path,title,keys,owner] of [
    ['renderers','llp/0070-host-config-contracts.explainer.md#renderer-evidence','Renderer evidence',['renderer evidence','renderer capabilities'],'0070'],
    ['fabric','llp/0424-fabric-compat.explainer.md#fabric-capabilities','Fabric capabilities',['Fabric capabilities'],'0424'],
  ]) {
    const key = put('guide:'+id,'guide',title,'coverage',{path},keys);
    edge(key,'llp:'+owner,'explained-by','Host scope and exclusions');
    if (id==='fabric') edge('topic:Fabric',key,'see-also','Native compatibility by method');
    else edge('area:dom-host',key,'see-also','Host observation matrix');
  }
  action('ruling:R-100',{
    target:'R-100',availability:'installed',cwd:'consumer project',source:'release',mode:'production',host:'Node',
    argv:['node','node_modules/@0no-co/react-tla/examples/flight/retained-view.mjs','release'],
    env:{NODE_ENV:'production'},inputs:['Node 22+', 'React, react-dom and react-server-dom-webpack 19.3.1'],
    expected:'Observe sibling detachment at byte 30 and preservation with an isolated copy.',
  });
  for (const [id,edges] of outgoing) for (const {to} of edges.values()) {
    if (!nodes.has(id) || !nodes.has(to)) throw Error('Broken navigation edge ' + id + ' → ' + to);
  }

  // These accepted keys have a legacy explanation but no asserted graph edge.
  for (const key of [...coverage.keys(),...guides.keys(),...operatorEntries.keys()]) {
    if (!aliases.has(key)) put('reference:'+key,'reference',key,'coverage',
      {scope:'See the exact explanation. No scoped API relationship is recorded.'},[key]);
  }

  function exact(key) {
    key = canonicalModelKey(key);
    if (key.startsWith('action:observation:') || key.startsWith('observation:')) {
      const report = key.replace(/^(?:action:)?observation:/,'');
      if (!nodes.has(key) && checkProof(report)) exact(report);
    }
    const hits = ids(key);
    if (hits.length) {
      const preferred = nodes.has(key) ? key : canonical.get(key) ?? hits.find(id=>id.startsWith('module:')) ?? hits.find(id=>id.startsWith('topic:')) ?? hits.find(id=>id.startsWith('api:'));
      return preferred ? [preferred,...hits.filter(id=>id!==preferred)] : hits;
    }
    const proof = checkProof(key);
    if (!proof || !rules.has(proof.key)) return [];
    const [,source,mode,host] = key.match(/\/(main|release)\/(production|development)\/(mutation|persistence)$/);
    const selector = prefixMap[proof.area];
    const cap = selector && capability(selector);
    const runnable = cap && source==='release' && host==='mutation' && !key.startsWith('update-queue/generated/')
      ? releaseAction(cap,mode,host) : undefined;
    const id = put('observation:'+key,'observation',key,selector ?? 'flight',{selector,source,mode,host,
      wire:cap?.wire,availability:runnable ? 'installed selection' : 'evidence only',
      inputs:source==='main' || key.startsWith('update-queue/generated/') ? ['stamped React build'] : cap?.inputs,
      scope:'Report ID. The owning rule does not establish that this fixture ran.'+
        (runnable ? ' The command selects the area. Confirm the requested ID appears in its report.' :
          ' No matching installed capture is advertised for this source, host and selection.')},[key]);
    edge(id,'rule:'+proof.key,'explained-by','Rule for the reported fixture');
    edge(id,'area:'+proof.area,'selected-by','Report prefix and selector');
    if (runnable) action(id,runnable);
    return [id];
  }
  // Keep the documented example reachable from both the comparison and the rule.
  const [example] = exact('update-queue/eager-after-yield/release/production/mutation');
  if (!example) throw Error('Missing queue comparison fixture');
  for (const projection of ['every-frame','drained']) edge(example,'adapter:'+projection,'compare',
    'Deliberately incorrect comparison in development. Separate from the release observation.');
  for (const node of nodes.values()) if (node.kind==='config' && !actions.has('action:'+node.id)) {
    throw Error('Missing model action for '+node.id);
  }
  return {nodes,aliases,outgoing,incoming,actions,exact,areas,editDistance};
}
