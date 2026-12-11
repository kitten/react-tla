const file = 'FlightEvaluatedHostBridge.tla';

export default [
  ...[
    ['lose-picture-format', '!.saved = Saved', '!.saved = [Saved EXCEPT ![4] = 0]'],
    ['lose-return-key', '!.saved = Saved', '!.saved = [Saved EXCEPT ![2] = ""]'],
    ['lose-implicit-slot', '!.saved = Saved', '!.saved = [Saved EXCEPT ![3] = FALSE]'],
    ['lose-use-state', '!.saved = Saved', '!.saved = [Saved EXCEPT ![5] = FALSE]'],
    ['leak-context-to-sibling', '!.restored = Restored', '!.restored = [Restored EXCEPT ![2] = Key]'],
    ['retry-different-target', '!.attempted = st.saved', '!.attempted = [st.saved EXCEPT ![1] = 3]'],
  ].map(([name, find, replace]) => ({ name: 'host-bridge-' + name, file, find, replace, property: 'Context' })),
  {
    name: 'host-bridge-bind-wrong-slot', file,
    find: '!.edge = <<Owner, Slot, Target>>', replace: '!.edge = <<Owner, 1 - Slot, Target>>',
    property: 'Ready',
  },
  {
    name: 'host-bridge-initialize-without-reader', file,
    find: '  /\\ st.waited \\/ st.opened = "resolved_model"',
    replace: '  /\\ TRUE',
    property: 'Ready',
  },
  {
    name: 'host-bridge-reverse-hosts', file,
    find: '<<"picture", "source", leaf[1], leaf[3], leaf[4], leaf[5],',
    replace: '<<"picture", leaf[1], "source", leaf[3], leaf[4], leaf[5],',
    property: 'Factor',
  },
  ...['Producer', 'Transport', 'Decoder', 'Renderer'].map(role => ({
    name: 'host-bridge-no-' + role.toLowerCase() + '-service', file,
    config: 'FlightEvaluatedHostBridge.alt.cfg',
    find: ' /\\ WF_st(' + role + ')', replace: '', property: 'Service',
  })),
];
