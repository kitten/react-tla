import returns from './return-callbacks.mutants.mjs';

const module = 'FlightTextYieldReturnCallbacks.tla';
const properties = {
  ReturnDelivery: 'TextYieldDelivery',
  ReturnOrder: 'TextYieldOrder',
  TerminalBoundary: 'TextYieldBoundary',
  CompletedCallbacks: 'TextYieldCompleted',
  NoWriterPendingList: 'TextYieldWriterWitness',
  NoDeferredRecipe: 'TextYieldDeferredWitness',
};

export default returns.map(edit => ({
  ...edit,
  name: 'text-yield-' + edit.name,
  module,
  property: properties[edit.property],
  ...(edit.config && { config: 'FlightTextYieldReturnCallbacks.alt.cfg' }),
  // Reachability switches are defined on the shared return module.
  file: edit.file ?? 'FlightReturnCallbacks.tla',
}));
