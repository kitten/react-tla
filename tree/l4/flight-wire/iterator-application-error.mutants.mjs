const file = 'FlightIteratorApplicationError.tla';
const reserved = { file, config: 'FlightIteratorApplicationError.cfg' };
const unreserved = { file, config: 'FlightIteratorApplicationError.alt.cfg' };

export default [
  { ...reserved, name: 'iterator-error-frontier-drops-reserved-surplus',
    property: 'FrontierAtError', find: 'IF s.calls > 3 THEN s.calls ELSE 3', replace: '3' },
  { ...unreserved, name: 'iterator-error-frontier-omits-unreserved-terminal',
    property: 'FrontierAtError', find: 'IF s.calls > 3 THEN s.calls ELSE 3', replace: 's.calls' },
  { ...reserved, name: 'iterator-error-overwrites-second-item',
    property: 'RetainedSlots', find: 'i \\in 3..frontier THEN', replace: 'i \\in 2..frontier THEN' },
  { ...unreserved, name: 'iterator-error-loses-application-reason',
    property: 'RetainedSlots', find: 'THEN Reject(Reason) ELSE s.slots[i]',
    replace: 'THEN Reject("different reason") ELSE s.slots[i]' },
  { ...reserved, name: 'iterator-error-rejects-post-eof-surplus',
    property: 'ReservedCalls', find: 'THEN Done ELSE @', replace: 'THEN Reject(Reason) ELSE @' },
  { ...unreserved, name: 'iterator-error-observes-done-at-terminal',
    property: 'UnreservedCalls', find: 'Append(@, s.slots[i])',
    replace: 'Append(@, IF i = 3 THEN Done ELSE s.slots[i])' },
  { ...unreserved, name: 'iterator-error-eof-before-e',
    property: 'SilentEnd', find: 's.error /\\ s.tail = TailValue /\\ ~s.eof',
    replace: 's.tail = TailValue /\\ ~s.eof' },
  { ...reserved, name: 'iterator-error-omits-final-call',
    property: 'Complete', find: 'IF Reserved THEN 5 ELSE 4\n', replace: 'IF Reserved THEN 4 ELSE 4\n' },
];
