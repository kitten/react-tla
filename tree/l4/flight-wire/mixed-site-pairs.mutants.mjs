export default [
  ['lost-retained-selection', 'Selection', 'Fault # "selection"', 'FALSE'],
  ['registration-order-close', 'Order', 'Fault # "order"', 'FALSE'],
  ['missing-reaction', 'Delivery', 'Fault = "delivery"', 'TRUE'],
  ['missing-job-queue', 'JobState', '!.queue = Append(@, -i)', '!.queue = @'],
  ['unfair-queue', 'Complete', 'IF FairService THEN WF_vars(Service) ELSE TRUE', 'TRUE'],
].map(([fault, property, find, replace]) => ({
  name: 'mixed-site-pairs-' + fault,
  file: 'FlightMixedSitePairs.tla',
  find,
  replace,
  property,
}));
