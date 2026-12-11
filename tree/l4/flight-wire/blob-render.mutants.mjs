export default [
  ['early-blob', 'HolderReadiness', '', 'Fault = "early-blob"', 'TRUE'],
  ['early-result', 'HolderReadiness', '.alt', 'Fault = "early-result"', 'TRUE'],
  ['replace', 'RetainedRoutes', '', 'Fault = "replace"', 'TRUE'],
  ['lose-wake', 'DeliveryAndTree', '', 'Fault # "lose-wake"', 'FALSE'],
  ['exclude-mixed', 'ExcludeMixed', '', 'Fault = "exclude-mixed"', 'TRUE'],
  ['unfair-commit', 'OwedCommit', '', ' /\\ WF_vars(Commit)', ''],
].map(([fault, property, variant, find, replace]) => ({
  name: 'blob-render-' + fault,
  file: 'FlightBlobRender.tla',
  config: 'FlightBlobRender' + variant + '.cfg',
  find,
  replace,
  property,
}));
