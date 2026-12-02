export default [
  {
    name: 'leave the instance in the ref after unmount',
    find: 'held = "clear";\n  kind = "none";\n  attached = false;',
    replace: 'held = "instance";\n  kind = "none";\n  attached = false;',
    module: 'RefsRefinement.tla',
    property: 'RefinesRefsContract',
  },
];
