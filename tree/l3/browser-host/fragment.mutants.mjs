const file = 'FragmentBrowser.tla';
export default [
  {file, name: 'live-fragment-leak', property: 'FragmentLifetime',
    find: "delivered' = children", replace: "delivered' = IF p = \"unmount\" THEN Nodes ELSE children"},
  {file, name: 'ignore-fragment-abort', property: 'FragmentLifetime',
    find: 'Len(children) ELSE aborted', replace: 'Len(children) ELSE aborted + Len(children)'},
  {file, name: 'stale-fragment-width', property: 'BrowserLayout',
    find: 'Nodes, <<>>, <<110', replace: 'Nodes, <<>>, <<80'},
  {file, name: 'observe-after-removal', property: 'BrowserLayout',
    find: 'Sample("resize", Nodes, <<>>', replace: 'Sample("resize", Nodes, <<"a">>'},
];
