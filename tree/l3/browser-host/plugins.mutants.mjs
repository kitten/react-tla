const file = 'BrowserPlugins.tla';
export default [
  {file, name: 'omit-edit-b', property: 'TrackedEdits',
    find: 'v \\in {"a", "b"}', replace: 'v \\in {"a"}'},
  {file, name: 'stop-before-pointer-crossing', property: 'PluginOrder',
    find: 'index < Len(Order)', replace: 'index < 7'},
  {file, name: 'swap-composition-start-and-update', property: 'PluginOrder',
    find: '"compositionstart", "compositionupdate"', replace: '"compositionupdate", "compositionstart"'},
  {file, name: 'stale-edit-tracker', property: 'TrackedEdits',
    find: "tracked' = v", replace: "tracked' = tracked"},
  {file, name: 'select-while-dragging', property: 'PluginOrder',
    find: 'kind \\in {"repeat", "drag", "arrival"}', replace: 'kind \\in {"repeat", "arrival"}'},
  {file, name: 'reversed-enter-leave', property: 'PluginOrder',
    find: 'kind = "cross" -> <<"mouseleave", "mouseenter">>',
    replace: 'kind = "cross" -> <<"mouseenter", "mouseleave">>'},
];
