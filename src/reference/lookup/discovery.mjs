import { areaWireMap } from '../../../kit/adapter-protocol.mjs';
import { adapterLeaves, allLeaves } from '../../../kit/replay/leaves.mjs';

export const areas = ['empty-root','update-queue',...allLeaves];
const adapter = new Set(['empty-root','update-queue',...adapterLeaves]);
const owners = {
  'empty-root':'0487', 'update-queue':'0010', lanes:'0011', scheduler:'0012', 'root-schedule':'0013',
  'render-phase':'0014','commit-phase':'0015',effects:'0016',refs:'0017',context:'0018','external-store':'0019',
  suspense:'0020',transitions:'0021',activity:'0022','error-boundaries':'0023','strict-mode':'0024','child-reconcile':'0025',
  'render-commit':'0040','concurrent-updates':'0041','effects-refs':'0042','external-stores':'0043',
  'suspense-transitions':'0044','context-propagation':'0045','lanes-scheduler-work-loop':'0046',reconciler:'0060',
  noop:'0071','test-renderer':'0072','dom-host':'0073','dom-resources':'0074','dom-singletons':'0075',
  hydration:'0076',fizz:'0077','fizz-hydration':'0080','class-components':'0314','core-api':'0319',
};
export const areaFor = new Map(Object.entries(owners).map(([key,id])=>[id,key]));
for (const id of ['0306','0307','0308','0309','0310','0407']) areaFor.set(id,'dom-host');
for (const id of ['0332','0333','0334','0335','0336','0433']) areaFor.set(id,'core-api');
export const prefixMap = {...Object.fromEntries(areas.map(name=>[name,name])), 'dom-events':'dom-host','flight-wire':null};

export function capability(selector) {
  const wire = areaWireMap[selector];
  if (!owners[selector] || adapter.has(selector) !== !!wire) throw Error('Unclassified selector ' + selector);
  const prepared = {lanes:'stamped React build with lane instrumentation',noop:'stamped React build with the no-op host',
    'test-renderer':'prepared checkout with react-test-renderer'}[selector];
  return {
    selector,owner:owners[selector],prefixes:Object.keys(prefixMap).filter(id=>prefixMap[id]===selector),
    adapter:!!wire, wire:wire ?? null,
    inputs:prepared ? [prepared] : ['React and react-dom 19.3.1', 'TypeScript 6'],
    source:prepared ? 'checkout' : 'release',mode:'production',host:'mutation',
    expected:'At least one observed check for this selector. A skipped or empty report gives no credit.',
  };
}

export const topics = [
  ['Flight',['RSC','server components','Server Components','React Server Components','use client','use server','Flight byte stream','byte stream','binary preview'],
    'Separate source bindings, row delivery, client demand and byte ownership.',
    ['0090#b1','0091#b1','0092#b1','0093#b4','R-100','FlightTransportContract']],
  ['client references',['client reference','client/server references','server references','server reference'],
    'Reference registration is distinct from delivery and invocation.',
    ['react-server-dom-webpack/server.node.registerClientReference','react-server-dom-webpack/server.node.registerServerReference','0090#b1']],
  ['server actions',['server action','Server Actions','Server Functions'],'Invocation, result and form state have separate checks.',
    ['0300#b1','react.useActionState','react-server-dom-webpack/server.node.decodeAction']],
  ['reply',['Flight reply'],'Arguments and decoded values use bounded reply profiles.', ['0294#b1','0298#b1']],
  ['SSR',['Fizz','streaming SSR','server rendering'],'Choose Node pipes or web streams. Shell and end are separate.',
    ['react-dom/server.renderToPipeableStream','react-dom/server.renderToReadableStream','0077#b5']],
  ['SSG',['static rendering','static'],'Static prelude and continuation. No framework cache guarantee.',
    ['react-dom/static.prerender','react-dom/static.resumeAndPrerender','0421#b3']],
  ['hydration',['hydrate','DOMHydration.cfg','tree/l3/dom/DOMHydration.cfg','l3/dom/DOMHydration.cfg'],
    'Legacy hydrate is removed. Choose hydrateRoot, a boundary entry, host replay or event delivery.',
    ['R-138','react-dom/client.hydrateRoot','HydrationEntry','HydrationCaller','TraceDOMHydration','DOMHydrationEvents']],
  ['ID hydration',['identifier prefix','ID mismatch','useId hydration','hook validity','prefix mismatch'],
    'G39 concerns dispatchers. Compare matching IDs, divergent prefixes, structural recovery and development replay separately. Calling hooks after render is outside scope.',
    ['G39','0433#b1','0319#b1','0319#b4','0319#b5','0407#b4','0076#b2','0024#b1']],
  ['portals',['portal'],'Portal identity and delivery follow different inputs.', ['react-dom.createPortal','0442#b6','0308#b1']],
  ['Object.is',['equality','bailout','bailouts','object identity'],'Choose a comparison site. A skipped body and an unchanged store read are different observations.',
    ['0332#b1','0333#b1','0336#b1','0317#b2','0019#b3','0334#b1']],
  ['keys',['key','identity','reconciliation'],'Compare parent, type, key, slot and replacement.', ['0442#b1','0442#b3','0442#b7','react.Children']],
  ['SuspenseList',[],'Experimental three-row reveal and tail profiles only.', ['0432#b3','G29']],
  ['Offscreen',[],'Internal visibility machinery. Use Activity for its public visibility projection.', ['react.Activity','0022#b1']],
  ['effects',['effect','passive effects','layout effects'],'Choose setup, cleanup, replay or commit failure.', ['react.useEffect','react.useLayoutEffect','0024#b2','0477#b1']],
  ['priorities',['priority','event priority','lanes'],'Separate scheduling, eligible work and isolated event admission.', ['0011#b1','0012#b1','0309#b1','0414#b4']],
  ['Fabric',['RN','React Native','native'],'Fabric command routing, surface mounting and compatibility. Paper is excluded.', ['0424#b1','0301#b1','0302#b1','FabricSurfaceContract']],
  ['test selectors',['selectors'],'Test-only selector operations and host role assumptions.', ['0402#b1','0402#b3','0402#b6']],
  ['reflection',['root constants'],'Reconciler reflection and priority constants are host observations.', ['0414#b4','0414#b5','0414#b6']],
  ['scheduler controls',['scheduler mock'],'Host variants and mock queue boundaries.', ['0430#b1','0430#b2','0430#b3']],
  ['ErrorBoundary',['ErrorBoundaries','error boundary','commit errors'],'Render errors and synchronous commit callbacks have different recovery rules. Excludes async rejection and event-handler throws.', ['0023#b1','0477#b1','0477#b3','R-411','R-412']],
  ['store handoff',['subscription','missed refresh','store subscription'],'An existing selector subscription cannot establish a correct first publication. Check installation, missed writes and subsequent repair.',
    ['react.useSyncExternalStore','0329#b1','0019#b2','0019#b4','R-408']],
  ['context propagation',['l0/context-propagation/ContextPropagation.cfg','tree/l0/context-propagation/ContextPropagation.cfg'],
    'The propagation caller is under level one.', ['tree/l1/context-propagation/ContextPropagation.cfg','0045#b5']],
];

export const projections = {
  'react.useState':['UpdateQueueContract'], 'react.useReducer':['UpdateQueueContract','UseReducerContract'],
  'react.useSyncExternalStore':['ExternalStoreContract','ExternalStoresContract'],
  'react.useContext':['ContextContract','ContextPropagationContract'], 'react.Children':['ChildrenContract'],
  'react.Activity':['ActivityContract'], 'react.Suspense':['SuspenseContract','SuspenseTransitionsContract'],
  'react.StrictMode':['StrictModeContract'], 'react.memo':['MemoContract'], 'react.useTransition':['TransitionsContract'],
  'react.useEffect':['EffectsContract'], 'react.useLayoutEffect':['EffectsContract'], 'react.useRef':['RefsContract'],
  'react.Component':['ErrorBoundariesContract'], 'react-dom/client.hydrateRoot':['HydrationContract'],
  'react-dom/client.createRoot':['DOMHostContract'], 'react.DOM events':['DOMDispatchContract','DOMEventPriorityContract'],
  'react-dom/server.renderToPipeableStream':['FizzStreamContract'], 'react-native-renderer/fabric.render':['FabricSurfaceContract'],
  'react-server-dom-webpack/client.node.createFromNodeStream':['FlightTransportContract'],
};

export function argvAction(target,args,expected,inputs = [],details = {}) {
  return {target,availability:'installed',cwd:'consumer project',argv:['pnpm','exec','react-tla',...args],
    inputs,expected,...details};
}

export function checkAction(cfg) {
  const [,addon,selector] = cfg.match(/^tree\/(?:addons\/([\w-]+)\/)?(.+\.cfg)$/);
  return argvAction(cfg,['check',...(addon ? ['--addon',addon] : []),'--only',selector],
    'A nonempty bounded model check with the selected configuration.', ['Node 22+', 'installed everystate'],{selector});
}

export function releaseAction(cap, mode=cap.mode, host=cap.host) {
  if (cap.source !== 'release') return;
  return argvAction(cap.selector,['conformance','--source','release','--mode',mode,'--host',host,'--leaf',cap.selector],
    cap.expected,cap.inputs,{selector:cap.selector,source:'release',mode,host,observation:'black-box'});
}

export function shellCommand(argv) {
  return argv.map(arg => /^[\w./:@+=-]+$/.test(arg) ? arg : "'" + arg.replaceAll("'", "'\\''") + "'").join(' ');
}

export function modelAction(model,collection) {
  const {path,fixture} = model;
  const expected = collection==='identity' ? 'Identity' : model.expected;
  const outcome = expected==='pass' ? 'passed' : expected==='diagnostic' ? 'engine-diagnostic' :
    ['WitnessAbsent','NeverAccepted'].includes(expected) ? 'witness' : 'expected-violation';
  const args = JSON.stringify(path)+(collection ? ', '+JSON.stringify({collection}) : '');
  return {
    target:path+(collection ? '#'+collection : ''), selector:path, collection, availability:'installed', cwd:'consumer project',
    argv:['pnpm','exec','node','--input-type=module','-e',
      'import {runModel} from "react-tla/models"; console.log(await runModel('+args+'))'],
    inputs:['Node 22+', 'installed everystate', ...(fixture ? ['packaged '+fixture.kind+' fixture'] : [])],
    source:fixture?.source, mode:fixture?.mode, observation:fixture ? 'fixed fixture' : 'model',
    outcome, expected:'Require matched=true and '+outcome+' ('+expected+'). Process exit alone gives no credit.',
  };
}
