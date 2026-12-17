const file = 'NodePostback.tla';
const property = 'ActionPostback';
export default [
  {file, property, name: 'wrong-postback-argument',
    find: '<<"amount", 2, shown[Index]>>', replace: '<<"amount", 2, shown[2 - slot]>>'},
  {file, property, name: 'drop-postback-arity',
    find: 'arity = formState[4]', replace: 'TRUE'},
  {file, property, name: 'reuse-other-action',
    find: 'identity = formState[3]', replace: 'TRUE'},
];
