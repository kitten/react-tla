const file = 'ElementRecord.tla';
const caller = 'ElementRecordCaller.tla';
export default [
  {name: 'element-shifts-numeric-key', file, property: 'Construction',
    find: 'ToString(key)', replace: 'ToString(key + 1)'},
  {name: 'element-flattens-static-jsx-child', file, property: 'Construction',
    find: '!.childIsArray = TRUE', replace: '!.childIsArray = FALSE'},
  {name: 'element-leaks-key-to-props', file, property: 'Construction',
    find: 'hasPropKey |-> FALSE', replace: 'hasPropKey |-> TRUE'},
  {name: 'element-keeps-config-child-instead-of-argument', file, property: 'Construction',
    find: 'IF argChild = "absent" THEN configChild ELSE argChild', replace: 'configChild'},
  {name: 'element-alt-prefers-explicit-jsx-key', file, config: 'ElementRecord.alt.cfg', property: 'Construction',
    find: 'IF configKey = "absent" THEN explicit ELSE configKey', replace: 'explicit'},
  {name: 'element-clears-omitted-clone-ref', file, property: 'Cloning',
    find: 'IF ref = "absent" THEN old.ref ELSE ref', replace: 'ref'},
  {name: 'element-accepts-unbranded-record', file, property: 'Brand',
    find: 'Valid(record) == record.tag = "element"', replace: 'Valid(record) == TRUE'},
  {name: 'element-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 2', replace: '/\\ pos < 2 /\\ left > 0'},
  {name: 'element-caller-drops-ref-replacement', file: caller, property: 'CallerFields',
    find: 'ELSE "cloneNullRef"', replace: 'ELSE "clone"'},
];
