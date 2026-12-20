import { canonicalModelKey, modelCatalogue } from '../../models/assets.mjs';
import { proofLookup } from './explain.mjs';
import { navigationFor } from './navigation.mjs';
import { shellCommand } from './discovery.mjs';

const resultHelp = 'JSON schema 1. Exit 0 for a match, 1 for no match, 2 for invalid input.';

const help = `Usage
  react-tla find [query] [--area <id>] [--json]
  react-tla explain <key> --walk [--reverse] [--json]

Browse areas with find. Quote multiword queries. Walk an exact key or result ID.
Reverse follows evidence back to its owners. Discovery never runs the actions.
${resultHelp}`;

const modelsHelp = `Usage
  react-tla models [query] [--json]

List distinct modelCatalogue() names, including helpers. Filter names by
case-insensitive substring, e.g. react-tla models refs. Keep the printed
case in integrationProfiles(). Use --json for paths and aliases per entry.
Use react-tla check --list for check profiles.
${resultHelp}`;

function parse(command,args) {
  const seen = new Set();
  const walk = command==='explain';
  const options = {walk,reverse:false,json:false};
  for (let i=0;i<args.length;i++) {
    const arg = args[i];
    if (!arg.startsWith('-')) {
      if (options.key!==undefined) throw Error('Supply one key or quote the full query.');
      options.key = arg;
      continue;
    }
    const name = arg.split('=')[0];
    if (seen.has(name)) throw Error('Repeated option ' + name);
    seen.add(name);
    if (command==='find' && name==='--area') {
      const area = arg===name ? args[++i] : arg.slice(7);
      if (!area || area.startsWith('-')) throw Error('Supply an area ID after --area.');
      options.area = area;
    } else if (arg==='--json') options.json = true;
    else if (walk && arg==='--reverse') options.reverse = true;
    else if (!walk || arg!=='--walk') throw Error('Unsupported option ' + arg);
  }
  if (walk && !options.key) throw Error('Supply an exact key for --walk.');
  return options;
}

function empty(query,status,diagnostics=[]) {
  return {schemaVersion:1,query,status,canonicalId:null,matches:[],nodes:[],edges:[],actions:[],suggestions:[],diagnostics};
}
const compare = (a,b) => a<b ? -1 : a>b ? 1 : 0;
const words = text => text.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const next = (...args) => ['react-tla',...args];
const explore = id => next('explain',id,'--walk');

function rank(index,key,within) {
  const needle = words(key);
  if (!needle) return [];
  const lower = key.toLowerCase();
  const limit = lower.length<5 ? 1 : 2;
  const best = new Map();
  function save(id,score,reason) {
    if (within(id) && (!best.has(id) || best.get(id).score>score)) best.set(id,{id,score,reason});
  }
  for (const [name,ids] of index.aliases) {
    const token = words(name);
    if (!token) continue;
    const distance = index.editDistance(lower,name.toLowerCase(),limit);
    for (const id of ids) {
      if (token===needle) save(id,1,'normalized spelling');
      else if (token.startsWith(needle)) save(id,2,'prefix');
      else if (distance<=limit) save(id,3+distance,'near spelling');
    }
  }
  const terms = needle.split(' ');
  for (const node of index.nodes.values()) {
    const text = words(node.title+' '+(node.scope ?? ''));
    if (terms.every(term=>text.includes(term))) save(node.id,6,'scope words');
  }
  return [...best.values()].sort((a,b)=>a.score-b.score || compare(a.id,b.id));
}

// Always show the direct neighborhood. Continue through the evidence chain,
// stopping at an API owner in reverse or an implementation dependency in either direction.
function traverse(index,result,selected,reverse) {
  const links = reverse ? index.incoming : index.outgoing;
  const through = new Set(reverse ? ['action','receipt','config','property','rule','ruling','relation','contract','topic','gap']
    : ['api','topic','rule','property','config','ruling','gap','caller','example']);
  const queue = [result.canonicalId];
  const visited = new Set(queue);
  let limited = false;
  for (const here of queue) {
    const edges = [...(links.get(here)?.values() ?? [])].sort((a,b)=>compare(a.kind,b.kind)||compare(a.to,b.to)||compare(a.from,b.from));
    for (const edge of edges) {
      const id = reverse ? edge.from : edge.to;
      if (here!==result.canonicalId && !selected.has(id) && selected.size>=250) {
        limited = true;
        continue;
      }
      result.edges.push(edge);
      selected.add(id);
      if (!visited.has(id) && through.has(index.nodes.get(id).kind) && edge.kind!=='imports' &&
          (reverse || edge.kind!=='declared-on')) {
        visited.add(id);
        queue.push(id);
      }
    }
  }
  if (limited) result.diagnostics.push('Path limit reached. Walk a specific ID to continue.');
  if (!result.edges.length) result.diagnostics.push('No recorded '+(reverse ? 'incoming' : 'outgoing')+' link for this scope.');
  if (reverse && ![...selected].some(id=>index.nodes.get(id).kind==='api')) result.diagnostics.push('No API owner recorded on this path.');
  result.diagnostics.push('Only named observations within their bounds and premises apply. No action was run.');
}

export function discover(index,{key='',area,walk=false,reverse=false}) {
  key = canonicalModelKey(key);
  const query = {key,area,walk,reverse};
  const result = empty(query,'match');
  const counts = new Map(index.areas.map(area=>[area,0]));
  const memberships = node => {
    if (node.area!=='api' && (node.kind==='api' || node.id.startsWith('member:'))) return [node.area,'api'];
    if (node.area!=='flight' && /(?:^|[-/])flight[-/]|^Flight/.test(node.path ?? node.title)) return [node.area,'flight'];
    return [node.area];
  };
  for (const node of index.nodes.values()) for (const group of memberships(node)) counts.set(group,(counts.get(group) ?? 0)+1);
  if (area && !counts.has(area)) {
    const miss = empty(query,'invalid',['Unknown area '+area+'. Browse areas with react-tla find.']);
    miss.suggestions = [...counts.keys()].filter(name=>index.editDistance(area,name,2)<=2).sort().slice(0,5)
      .map(name=>({id:name,reason:'near area',argv:next('find','--area',name)}));
    return miss;
  }
  if (!key && !area) {
    result.matches = [...counts].sort(([a],[b])=>compare(a,b)).map(([id,count])=>({id,count,reason:'area',argv:next('find','--area',id)}));
    return result;
  }
  const within = id => !area || memberships(index.nodes.get(id)).includes(area);
  const exact = key ? index.exact(key).filter(within) : [];
  const alternatives = exact.length ? [] : key ? rank(index,key,within) :
    [...index.nodes.keys()].filter(within).sort((a,b)=>Number(b==='area:'+area)-Number(a==='area:'+area) || compare(a,b))
      .map(id=>({id,reason:'area member'}));
  const hits = exact.length ? exact.map((id,i)=>({id,reason:i ? 'alternative scope' : 'exact'})) : walk ? [] : alternatives.slice(0,20);
  result.matches = hits.map(({id,reason})=>({id,reason,argv:explore(id)}));
  result.canonicalId = exact[0] ?? null;
  const selected = new Set(hits.map(hit=>hit.id));
  if (!hits.length) {
    result.status = 'no-match';
    result.diagnostics.push(area && !counts.get(area) ? 'Empty area.' : 'No match in the requested scope.');
    result.diagnostics.push('Browse all areas with react-tla find.');
    result.suggestions = alternatives.slice(0,5).map(({id,reason})=>({id,reason,argv:explore(id)}));
  } else if (walk) traverse(index,result,selected,reverse);
  else if (alternatives.length>hits.length) result.diagnostics.push('Showing the first 20 results. Narrow the query or select an area.');
  for (const id of selected) {
    result.nodes.push(index.nodes.get(id));
    if (index.actions.has(id)) result.actions.push({id,...index.actions.get(id)});
  }
  return result;
}

export function render(result) {
  const {matches,nodes,edges,actions,diagnostics,suggestions,query,canonicalId} = result;
  const lines = [];
  const byId = new Map(nodes.map(n=>[n.id,n]));
  for (const {id,reason,argv,count} of matches) {
    const node = byId.get(id);
    if (!node) lines.push(id+'  '+count+'  '+shellCommand(argv));
    else {
      lines.push([id,node.area,reason,node.disposition,node.admission,node.availability].filter(Boolean).join('  ·  '));
      if (node.title!==id.slice(id.indexOf(':')+1)) lines.push('  '+node.title);
      if (node.scope) lines.push('  '+node.scope);
      if (!query.walk || canonicalId!==id) lines.push('  '+shellCommand(argv));
    }
  }
  if (query.walk && canonicalId) {
    const root = byId.get(canonicalId);
    if (root.path) lines.push('Source  '+root.path+(root.anchor ? '#'+root.anchor : ''));
    if (root.claim) lines.push('Claim  '+root.claim+' at the configured bounds');
    if (root.signature) lines.push('Signature  '+root.signature);
    if (root.forks?.length) lines.push('Forks  '+root.forks.join(', '));
    if (root.role) lines.push('Model role  '+root.role);
    if (root.limits?.length) lines.push('Limits  '+root.limits.join(' '));
    if (root.selector) lines.push('Selector  '+root.selector+' · '+root.source+' · '+root.mode+' · '+root.host+' · '+(root.wire ? JSON.stringify(root.wire) : 'no adapter'));
    if (root.missing?.length) lines.push('Missing evidence  '+root.missing.join(', '));
    if (root.premises?.length) lines.push('Premises  '+root.premises.join(', '));
    if (root.inputs?.length) lines.push('Requires  '+root.inputs.join(', '));
    if (root.observed) lines.push('Sampled exports  '+(root.observed.map(row=>[row.channel,row.condition,row.mode].join('/')).join(', ') || 'no host sample'));
    const direct = edges.filter(edge=>(query.reverse ? edge.to : edge.from)===canonicalId);
    for (const edge of direct) {
      const id = query.reverse ? edge.from : edge.to;
      const node = byId.get(id);
      lines.push((query.reverse ? '← ' : '→ ')+id+'  '+edge.kind+'  '+edge.reason+'  '+node.title);
    }
    // Edges arrive in breadth-first order. Alternatives are separate choices,
    // never owners of the preferred path merely because the name matches.
    const paths = new Map([[canonicalId,[canonicalId]]]);
    for (const edge of edges) {
      const [from,to] = query.reverse ? [edge.to,edge.from] : [edge.from,edge.to];
      if (paths.has(from) && !paths.has(to)) paths.set(to,[...paths.get(from),to]);
    }
    if (query.reverse) for (const [id,path] of paths) {
      if (path.length>1 && byId.get(id).kind==='api') lines.push('Owner  '+path.join(' ← '));
    }
    const commands = actions.filter(action=>!query.reverse || action.id===canonicalId);
    const priority = target => target.includes('SelectorStore') || target.includes('FlightPaired') || target.includes('CommitErrors') || target==='R-100' ? 0 : 1;
    commands.sort((a,b)=>priority(a.target)-priority(b.target));
    for (const action of commands.slice(0,6)) {
      const cfg = byId.get(action.id.slice(7));
      const path = paths.get(action.id);
      if (path?.length>3) lines.push('Via  '+path.slice(1,-1).map(id=>{
        const target = byId.get(id);
        return target.kind==='property' ? target.title : id;
      }).join(' → '));
      const receipts = nodes.filter(node=>node.kind==='receipt' && node.config===cfg?.path);
      if (cfg?.bounds?.length) lines.push('Bounds  '+cfg.bounds.join(', '));
      for (const receipt of receipts) lines.push('Recorded  '+receipt.title+'  '+receipt.id);
      if (action.source) lines.push('Target  '+[action.source,action.mode,action.host,action.observation].filter(Boolean).join(' · '));
      lines.push('Requires  '+action.cwd+' · '+action.inputs.join(', '));
      lines.push('Expect  '+action.expected);
      lines.push((action.env ? 'NODE_ENV='+action.env.NODE_ENV+' ' : '')+shellCommand(action.argv));
    }
    if (commands.length>6) lines.push('More actions in --json. Walk a specific target to narrow the result.');
    lines.push('Explore  '+shellCommand([...explore(canonicalId),...(query.reverse ? [] : ['--reverse'])]));
  }
  for (const {reason,argv} of suggestions) lines.push('Try  '+shellCommand(argv)+'  ·  '+reason);
  return [...lines,...diagnostics].join('\n');
}

function listModels({key=''}) {
  const needle = key.toLowerCase();
  const result = empty({key},'match');
  result.matches = modelCatalogue()
    .filter(({name})=>name.toLowerCase().includes(needle))
    .map(({name,path,aliases})=>({name,path,aliases}));
  if (!result.matches.length) {
    result.status = 'no-match';
    result.diagnostics.push('No matching model name. Use react-tla find for React APIs.');
  }
  return result;
}

export async function runDiscovery(command,args,{stdout,stderr}) {
  const models = command==='models';
  if (args.some(arg=>arg==='--help'||arg==='-h')) {
    stdout(models ? modelsHelp : help);
    return 0;
  }
  let result;
  try {
    const options = parse(command,args);
    result = models ? listModels(options) : discover(navigationFor(await proofLookup()),options);
  } catch (error) {
    result = empty({command,args},'invalid',[error.message]);
  }
  if (args.includes('--json')) stdout(JSON.stringify(result));
  else if (models && result.status==='match') stdout([...new Set(result.matches.map(row=>row.name))].sort().join('\n'));
  else if (result.status==='match') stdout(render(result));
  else stderr(render(result));
  return {match:0,'no-match':1,invalid:2}[result.status];
}

export async function selectorDiagnostic(key) {
  // Config selectors are tree-relative. A short .cfg name is not a selector.
  const { configuredSpecs, filesUnder } = await import('../../checker/specs.mjs');
  const { fileURLToPath } = await import('node:url');
  const { join,relative } = await import('node:path');
  const tree = fileURLToPath(new URL('../../../tree/',import.meta.url));
  const specs = configuredSpecs(tree,filesUnder(tree,join(tree,'addons')));
  if (specs.some(spec=>!spec.trace && relative(tree,spec.cfg)===key)) return;
  const index = navigationFor(await proofLookup());
  const result = discover(index,{key,walk:true});
  return '--only matched nothing: '+key+'\n'+render(result);
}
