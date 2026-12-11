const file = 'FlightPictureLazy.tla';

export default [
  {
    name: 'picture-lazy-detach-child-target',
    file,
    find: '!.edge = Edge',
    replace: '!.edge = <<"source", "sibling", "$L3">>',
    property: 'Owners',
  },
  {
    name: 'picture-lazy-deliver-on-outline',
    file,
    find: 'st.demanded /\\ Len(st.received) >= 2 /\\ ~st.root',
    replace: 'st.demanded /\\ Len(st.received) >= 1 /\\ ~st.root',
    property: 'Reads',
  },
  {
    name: 'picture-lazy-reverse-host-order',
    file,
    find: '<<st.owner[1], st.edge[1], st.child[1]>>',
    replace: '<<st.owner[1], st.child[1], st.edge[1]>>',
    property: 'Observed',
  },
  ...['Producer', 'Transport', 'Reader', 'Renderer'].map(role => ({
    name: 'picture-lazy-no-' + role.toLowerCase() + '-service',
    file,
    config: 'FlightPictureLazy.alt.cfg',
    find: ' /\\ WF_st(' + role + ')',
    replace: '',
    property: 'Service',
  })),
];
