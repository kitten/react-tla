export default [
  {
    name: 'leave the instance in the ref after unmount',
    file: 'refs.ts',
    find: 'held = "clear";\n  kind = "none";\n  attached = false;',
    replace: 'held = "instance";\n  kind = "none";\n  attached = false;',
    module: 'RefsRefinement.tla',
    property: 'RefinesRefsContract',
  },
];
