// Compare two actual installed packages. An optional probe file supplies extra
// application keys, one per line (only the first TSV column is used).
import { readdirSync, readFileSync, realpathSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { isEntry } from '../../../kit/entry.mjs';

function installed(folder) {
  const root = realpathSync(folder);
  const read = file => readFileSync(join(root,file),'utf8');
  const json = file => JSON.parse(read(file));
  const load = file => import(pathToFileURL(join(root,file)));
  const files = new Set(readdirSync(root,{recursive:true,withFileTypes:true}).filter(d=>d.isFile())
    .map(d=>join(d.parentPath,d.name).slice(root.length+1)).filter(s=>!s.includes('node_modules/')));
  const bin = json('package.json').bin['react-tla'];
  const cli = args => {
    const {status,stdout,stderr} = spawnSync(process.execPath,[join(root,bin),...args],
      {cwd:root,encoding:'utf8'});
    return {status,stdout:stdout.replaceAll(root,'<install>'),stderr:stderr.replaceAll(root,'<install>')};
  };
  return {read,json,load,files,cli,root};
}

export function routes(index, models, files) {
  const errors = [];
  let edges = 0;
  for (const [from,group] of index.outgoing) for (const edge of group.values()) {
    edges++;
    if (!index.nodes.has(from) || !index.nodes.has(edge.to) ||
        index.incoming.get(edge.to)?.get(edge.kind+':'+from) !== edge) errors.push('Missing reverse edge '+from+' '+edge.to);
  }
  for (const [key,ids] of index.aliases) for (const id of ids) {
    if (!index.nodes.has(id) || !index.exact(key).includes(id)) errors.push('Lost alias '+key+' '+id);
  }
  for (const {id,path,kind} of index.nodes.values()) {
    if (path && !files.has(path.split('#')[0])) errors.push('Missing '+kind+' destination '+path);
    if (kind==='config' && !index.actions.has('action:'+id)) errors.push('Missing config route '+id);
  }
  for (const {path,aliases} of models) {
    for (const alias of [path,...aliases]) {
      if (!index.exact(alias).some(id=>index.nodes.get(id)?.path===path)) errors.push('Missing model alias '+alias+' for '+path);
    }
  }
  for (const [id,{argv,expected,inputs}] of index.actions) {
    if (argv[0]!=='pnpm' || argv[1]!=='exec' || !expected || !inputs?.length) errors.push('Invalid action '+id);
    const selector = argv.indexOf('--only');
    if (selector>=0) {
      const addon = argv.indexOf('--addon');
      const file = 'tree/'+(addon>=0?'addons/'+argv[addon+1]+'/':'')+argv[selector+1];
      if (!files.has(file) || index.nodes.get(id.slice(7)).path!==file) errors.push('Invalid selector '+id+' '+file);
    }
    for (const arg of argv) if (arg.startsWith('node_modules/react-tla/') && !files.has(arg.slice('node_modules/react-tla/'.length))) errors.push('Bad file '+arg);
  }
  return {errors,edges};
}

// Only resolve references. Never run shell text embedded in a guide or diagnostic.
export function discoveryReferences(text, index, lookup, discover) {
  const errors = [];
  const target = /pnpm exec react-tla (find|explain)[ \t]+(?:"([^"\n]+)"|'([^'\n]+)'|([\w./#!:+-]+))(?=([^\x60\n]*))/g;
  for (const [, command, quoted, single, plain, rest] of text.matchAll(target)) {
    const key = quoted ?? single ?? plain.replace(/\.$/, '');
    const flags = rest.split('pnpm exec', 1)[0].trim().split(/\s+/);
    if (command === 'find' && key === '--area') {
      if (discover(index, {area: flags[0]}).status !== 'match') errors.push('Unknown area ' + flags[0]);
    } else if (command === 'find' || flags.includes('--walk')) {
      const ids = index.exact(key);
      if (!ids.length) errors.push('Unresolved discovery key ' + key);
      else if (flags.includes('--reverse') && !ids.some(id => index.incoming.get(id)?.size)) {
        errors.push('No reverse evidence for ' + key);
      }
    } else if (!lookup(key)?.length) errors.push('Unresolved explain key ' + key);
  }
  return errors;
}

export function checkCoverage(index, lookup, models, files, read, discover) {
  const errors=[];
  let rules=0, properties=0;
  for (const file of files) if (file.endsWith('.md')) {
    for (const error of discoveryReferences(read(file), index, lookup, discover)) errors.push(file+' '+error);
  }
  for (const file of files) if (/^llp\/\d{4}.*\.md$/.test(file)) {
    for (const [,b] of read(file).matchAll(/^### (B\d+):/gm)) {
      const key=basename(file).slice(0,4)+'#'+b.toLowerCase();
      const rule=index.nodes.get('rule:'+key);
      if (!lookup(key)?.length || rule?.path!==file || !index.exact(key).includes(rule.id)) errors.push('Lost rule '+key);
      rules++;
    }
  }
  for (const model of models) for (const prop of model.properties) {
    const key=model.module+'#'+prop;
    const id='property:'+key;
    const short=basename(model.module,'.tla')+'#'+prop;
    if (!lookup(key)?.length || !lookup(short)?.length || !index.exact(short).includes(id) ||
        !index.exact(key).includes(id) || !index.outgoing.get(id)?.has('checked-in:cfg:'+model.path)) {
      errors.push('Misrouted '+key+' in '+model.path);
    }
    properties++;
  }
  return {rules,properties,errors};
}

export async function compare(before, after, probes) {
  const old = installed(before), next = installed(after);
  const errors = [];
  const pkg = old.json('package.json'), current = next.json('package.json');
  for (const file of old.files) if (!next.files.has(file)) errors.push('Removed file '+file);
  for (const [key,target] of Object.entries({...pkg.exports,...pkg.bin})) {
    const binding = current.exports[key] ?? current.bin[key];
    if (!isDeepStrictEqual(target,binding)) errors.push('Changed binding '+key);
    if (!target.default || !binding?.default) continue;
    const left = await old.load(target.default), right = await next.load(binding.default);
    for (const name of Object.keys(left)) if (typeof right[name] !== typeof left[name]) errors.push('Missing export '+key+' '+name);
  }
  const commands = [[],['-h'],['explain','-h'],['check','-h'],['conformance','-h'],['compare-flight','-h'],
    ['lookup','useId'],['search','RSC'],['explain','--json','useState'],['--help'],['check','--help'],['explain','--help'],['conformance','--help'],
    ['compare-flight','--help'],['explain'],['explain','--invalid'],['check','--bad-option']];
  for (const args of commands) {
    const a=old.cli(args), b=next.cli(args);
    if (!isDeepStrictEqual(a,b)) errors.push('CLI output changed '+args.join(' '));
  }
  const keys = new Set(['coverage','rulings','MODEL-ERROR','CONTRACT-VIOLATION']);
  if (probes) for (const line of readFileSync(probes,'utf8').split('\n')) keys.add(line.split('\t')[0]);
  for (const [file] of old.read('conformance/bound-table.tsv').split('\n').slice(1).map(l=>l.split('\t'))) {
    if (file) { keys.add(file); keys.add(basename(file).replace('.tla#','#')); }
  }
  for (const file of old.files) if (/^llp\/\d{4}.*\.md$/.test(file)) {
    const id=basename(file).slice(0,4);
    keys.add(id);
    for (const [,b] of old.read(file).matchAll(/^### (B\d+):/gm)) keys.add(id+'#'+b.toLowerCase());
  }
  // The baseline may predate the split between installed and checkout tools.
  const legacy = !old.files.has('src/flight/cases.json');
  for (const {id} of old.json(legacy ? 'scripts/flight/cases.json' : 'src/flight/cases.json').cases) { keys.add(id); keys.add('flight/'+id); }
  const previous = await old.load(pkg.exports['./explain'].default);
  const candidate = await next.load(current.exports['./explain'].default);
  const stripLine = rows => rows.map(({line,...record})=>record);
  if (!isDeepStrictEqual(stripLine(previous.listRulings()),stripLine(candidate.listRulings()))) errors.push('Changed ruling evidence');
  for (const {id,category} of previous.listRulings()) { keys.add(id); keys.add(category); }
  const a = await previous.proofLookup(), b = await candidate.proofLookup();
  const {discover} = await next.load('src/reference/lookup/browse.mjs');
  const index = (await next.load('src/reference/lookup/navigation.mjs')).navigationFor(b);
  let hits=0, unchanged=0, commandsChecked=0, reachable=0;
  const visited = new Set(), missingWalk=[], changed = new Map();
  const fields = lines => new Set(lines.map(l=>l.trim().split(/\s{2,}/,1)[0]).filter(label=>label.length < 45 && !label.includes('README.md:') && !/[`[({]/.test(label)));
  const flags = text => new Set(text.match(/--[a-z][-a-z0-9]+/g));
  const commandsBefore = [
    pkg.bin['react-tla'], legacy ? 'scripts/check-suite.mjs' : 'src/cli/check.mjs',
    legacy ? 'scripts/check.mjs' : 'src/cli/model-check.mjs', 'kit/reporting/cli.mjs',
  ];
  const commandsAfter = [
    current.bin['react-tla'], 'src/cli/check.mjs', 'src/cli/model-check.mjs', 'kit/reporting/cli.mjs',
  ];
  for (const [i, path] of commandsBefore.entries()) {
    const available = flags(next.read(commandsAfter[i]) + (i === 1 ? '\n'+JSON.stringify(current.scripts) : ''));
    for (const flag of flags(old.read(path))) if (!available.has(flag)) errors.push('Removed option '+flag);
  }
  for (const key of keys) {
    let lines;
    try { lines=a(key); } catch { continue; }
    if (!lines) continue;
    hits++;
    let fresh;
    try { fresh=b(key); } catch(error) {errors.push(key+' '+error.message); continue;}
    if (!fresh?.length) {errors.push('Lost key '+key);continue;}
    if (isDeepStrictEqual(lines,fresh)) unchanged++;
    else {
      for (const line of lines) if (line.startsWith('Cited  ') && !fresh.includes(line)) errors.push('Lost citation '+key+' '+line);
      const now = fields(fresh);
      for (const label of fields(lines)) if (!now.has(label)) changed.set(label,key);
    }
    if (index.exact(key).length) reachable++; else missingWalk.push(key);
    for (const line of fresh) {
      if (visited.has(line)) continue;
      visited.add(line);
      if (line.includes('pnpm exec react-tla explain ')) {
        commandsChecked += [...line.matchAll(/pnpm exec react-tla explain /g)].length;
        for (const error of discoveryReferences(line,index,b,discover)) errors.push(error+' from '+key);
      }
    }
  }
  const models=(await next.load(current.exports['./models'].default)).modelCatalogue();
  for (const [label,key] of changed) errors.push('Removed field '+label+' for '+key);
  const coverage = checkCoverage(index,b,models,next.files,next.read,discover);
  errors.push(...coverage.errors);
  const graph=routes(index,models,next.files);
  errors.push(...graph.errors);
  if (missingWalk.length) errors.push('Unwalkable keys '+missingWalk.length+' '+missingWalk.slice(0,10).join(' '));
  console.log({before:old.read('react-tla.sha').trim(),after:next.read('react-tla.sha').trim(),paths:old.files.size,
    exports:Object.keys(pkg.exports).length,commands:commands.length,hits,unchanged,reachable,commandsChecked,
    rules:coverage.rules,propertyChecks:coverage.properties,edges:graph.edges,aliases:index.aliases.size,models:models.length,actions:index.actions.size,errors:errors.length});
  if(errors.length) throw Error([...new Set(errors)].slice(0,35).join('\n'));
}
if (isEntry(import.meta.url)) await compare(...process.argv.slice(2));
