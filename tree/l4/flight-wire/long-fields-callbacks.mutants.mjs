import returns from './return-callbacks.mutants.mjs';

const module = 'FlightLongFieldsCallbacks.tla';
const properties = {
  ReturnDelivery: 'LongFieldsDelivery',
  ReturnOrder: 'LongFieldsOrder',
  TerminalBoundary: 'LongFieldsBoundary',
  CompletedCallbacks: 'LongFieldsCompleted',
  NoWriterPendingList: 'LongFieldsWriterWitness',
  NoDeferredRecipe: 'LongFieldsDeferredWitness',
};

const controls = returns.map(edit => ({
  ...edit,
  name: 'long-fields-' + edit.name,
  module,
  property: properties[edit.property],
  ...(edit.name.endsWith('-wrong-argument') && {
    replace: '[] OTHER -> <<<<id, <<"wrong", LongFieldsValue>>>>>>',
  }),
  ...(edit.config && { config: 'FlightLongFieldsCallbacks.alt.cfg' }),
  // Reachability switches are defined on the shared return module.
  file: edit.file ?? 'FlightReturnCallbacks.tla',
}));

const swappedSlots = {
  name: 'long-fields-swap-writer-references',
  module,
  file: 'FlightIteratorCallbacks.tla',
  find: '<<<<"first", 3>>, <<"middle", 0>>>> \\o (IF TwoFields THEN <<<<"last", 4>>>> ELSE <<>>)',
  replace: '<<<<"first", 4>>, <<"middle", 0>>>> \\o (IF TwoFields THEN <<<<"last", 3>>>> ELSE <<>>)',
  property: 'LongFieldsDelivery',
};
export default [...controls, swappedSlots];
