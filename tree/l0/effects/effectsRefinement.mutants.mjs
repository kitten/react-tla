export default [
  {
    name: 'skip the layout stage the contract requires on mount',
    find: 'cause = "mount";\n  stage = "layout";',
    replace: 'cause = "mount";\n  stage = "settled";',
    module: 'EffectsRefinement.tla',
    property: 'RefinesEffectsContract',
  },
];
