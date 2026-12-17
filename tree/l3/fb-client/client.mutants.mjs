const file = 'FBClient.tla';
export default [
  {file, name: 'repeat-render-warning', property: 'FindDOMNode',
    find: 'THEN <<"render", "strict">> ELSE <<>>\n  IN', replace: 'THEN <<"render", "render", "strict">> ELSE <<>>\n  IN'},
  {file, name: 'retain-removed-handle', property: 'EventHandles',
    find: 'Dispatch(FALSE)', replace: 'Dispatch(TRUE)'},
  {file, name: 'leak-discrete-after-throw', property: 'PriorityScope',
    find: '"discrete", "idle", "default"', replace: '"discrete", "discrete", "default"'},
];
