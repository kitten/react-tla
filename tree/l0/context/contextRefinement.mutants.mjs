export default [
  {
    name: 'forget that a changed provider revises its consumer',
    find: 'revised1 = role1 === "consumer" && moved(found1);',
    replace: 'revised1 = false;',
    module: 'ContextRefinement.tla',
    property: 'RefinesContextContract',
  },
];
