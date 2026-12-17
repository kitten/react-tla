const file = 'FabricCompat.tla';
export default [
  {file, name: 'replace-fabric-ref', property: 'PublicInstances',
    find: 'same |-> TRUE', replace: 'same |-> FALSE'},
  {file, name: 'focus-wrong-node', property: 'CommandTargets',
    find: '<<4, "focus">> >>,', replace: '<<2, "focus">> >>,'},
  {file, name: 'reuse-fabric-tags', property: 'SurfaceRestart',
    find: 'tags |-> Tags(6)', replace: 'tags |-> Tags(2)'},
];
