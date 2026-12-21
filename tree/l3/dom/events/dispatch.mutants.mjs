const file = 'DOMDispatch.tla';
const contract = 'DOMDispatchContract.tla';
export default [
  {name: 'dom-dispatch-caller-can-stall', file: 'DOMDispatchCaller.tla', property: 'CallerProgress',
    find: "CallerNext == Next", replace: "CallerNext == Next \\/ UNCHANGED vars"},
  {name: 'dom-dispatch-caller-plain-route', file: 'DOMDispatchCaller.tla', property: 'CallerProgress',
    find: "CallerInit == topology = \"portal\"", replace: "CallerInit == topology = \"plain\""},
  {name: 'dispatch-library-omit-ancestry', file: 'DOMDispatchLibrary.tla', property: 'PortalOrder',
    find: '{"root"},[root', replace: '{},[root'},
  {name: 'dom-event-duplicate-portal', file: contract, module: file, property: 'RootIsolation',
    find: 'container \\in portalAncestors -> <<>>', replace: 'container \\in portalAncestors -> path'},
  {name: 'dom-event-caller-explorer-gated', file: 'DOMDispatchCaller.tla', property: 'CallerProgress',
    find: 'CallerNext == Next', replace: 'CallerNext == topology \\in Cases /\\ Next'},
  {name: 'dom-event-reverse-capture', file: contract, module: file, property: 'PhaseOrder',
    find: 'THEN ReversePath(wrapper.path)', replace: 'THEN wrapper.path'},
  {name: 'dom-event-ignore-synthetic-stop', file, property: 'Stops',
    find: 'AllowedAfterStop(index, nativeStop, syntheticStop)', replace: 'AllowedAfterStop(index, nativeStop, FALSE)'},
  {name: 'dom-event-reuse-synthetic-object', file, property: 'EventLifetime',
    find: '[identity |-> index, target', replace: '[identity |-> 1, target'},
  {name: 'dom-event-reverse-capture-alt', file: contract, config: 'DOMDispatch.alt.cfg', property: 'PhaseOrder',
    find: 'THEN ReversePath(wrapper.path)', replace: 'THEN wrapper.path'},
];
