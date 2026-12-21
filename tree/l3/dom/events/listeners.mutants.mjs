const file = 'DOMListeners.tla';
export default [
  ...['root', 'portal'].map(container => ({
    name: 'dom-events-caller-skips-' + container, file: 'DOMListenersCaller.tla', property: 'CallerReady',
    find: 'Mount("' + container + '", "doc")', replace: 'UNCHANGED vars',
  })),
  {name: 'dom-events-delegate-scroll-bubble', file: 'DOMListenerContract.tla', module: file,
    property: 'ContainerTopology', find: '"bubble") : k \\in delegated}',
    replace: '"bubble") : k \\in delegated \\cup direct}'},
  {name: 'dom-events-repeat-document-selection', file, property: 'DocumentTopology',
    find: 'IF doc \\in documents THEN {} ELSE {DocumentListener(doc)}',
    replace: '{DocumentListener(doc)}'},
  {name: 'dom-events-trap-on-container', file, property: 'DirectTopology',
    find: 'Record({item})', replace: 'Record({TargetListener("root", kind)})'},
  {name: 'dom-events-repeat-document-selection-alt', file, config: 'DOMListeners.alt.cfg',
    property: 'DocumentTopology',
    find: 'IF doc \\in documents THEN {} ELSE {DocumentListener(doc)}',
    replace: '{DocumentListener(doc)}'},
  {name: 'dom-events-caller-needs-budget', file: 'DOMListenersCaller.tla', property: 'CallerReady',
    find: '/\\ position < 3', replace: '/\\ position < 3 /\\ remaining > 0'},
  {name: 'dom-events-caller-loses-document-listener', file, module: 'DOMListenersCaller.tla',
    property: 'CallerDocument', find: 'ELSE {DocumentListener(doc)}', replace: 'ELSE {}'},
];
