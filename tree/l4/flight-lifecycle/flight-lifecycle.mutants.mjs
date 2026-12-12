const file = 'FlightLifecycle.tla';
const alt = 'FlightLifecycle.alt.cfg';
export default [
  { name: 'flight-lifecycle-foreign-owner', file,
    find: 'Fault = "foreign" /\\ i = 1', replace: 'i = 1', property: 'Owned' },
  { name: 'flight-lifecycle-lifo-delivery', file,
    find: 'IF Fault = "lifo" THEN', replace: 'IF TRUE THEN', property: 'Delivered' },
  { name: 'flight-lifecycle-error-as-done', file,
    find: 'IF Fault = "error as done" THEN', replace: 'IF TRUE THEN', property: 'Observed' },
  { name: 'flight-lifecycle-drain-discard', file,
    find: 'Fault = "drain discard"', replace: 'TRUE', property: 'DiscardFreezes' },
  { name: 'flight-lifecycle-end-applies', file, config: alt,
    find: 'IF Fault = "end applies" THEN', replace: 'IF TRUE THEN', property: 'CloseIsSilent' },
  { name: 'flight-lifecycle-serve-after-close', file,
    find: '/\\ result # "wait"', replace: '/\\ result # "wait" /\\ closed', property: 'OwedService' },
  { name: 'flight-lifecycle-unserved', file, config: alt,
    find: '(Fault # "unserved" =>', replace: '(FALSE =>', property: 'PostCloseService' },
];
