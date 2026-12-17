const file = 'BrowserPlugins.tla';
export default [
  {file, name: 'stale-edit-tracker', property: 'TrackedEdits',
    find: "tracked' = v", replace: "tracked' = tracked"},
  {file, name: 'select-while-dragging', property: 'PluginOrder',
    find: 'kind \\in {"repeat", "drag", "arrival"}', replace: 'kind \\in {"repeat", "arrival"}'},
  {file, name: 'reversed-enter-leave', property: 'PluginOrder',
    find: 'kind = "cross" -> <<"mouseleave", "mouseenter">>',
    replace: 'kind = "cross" -> <<"mouseenter", "mouseleave">>'},
];
