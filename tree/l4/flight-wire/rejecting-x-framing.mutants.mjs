const file = 'FlightRejectingXFraming.tla';

export default [
  {
    name: 'rejecting-x-framing-partial-publication',
    file,
    find: "published' = Ends[Cardinality({p \\in Limits : p <= published}) + 1]",
    replace: "published' = published + 1",
    property: 'PrefixBounds',
  },
  {
    name: 'rejecting-x-framing-unpublished-receipt',
    file,
    find: 'stop <= published',
    replace: 'TRUE',
    property: 'PrefixBounds',
  },
  {
    name: 'rejecting-x-framing-dispatch-partial',
    file,
    find: 'Ends[i] <= stop',
    replace: 'EntryStart(i) < stop',
    property: 'DispatchBoundary',
  },
  {
    name: 'rejecting-x-framing-withhold-boundary-dispatch',
    file,
    find: 'Ends[i] <= stop',
    replace: 'Ends[i] < stop',
    property: 'DispatchBoundary',
  },
  {
    name: 'rejecting-x-framing-early-end',
    file,
    find: 'received = Total\n  /\\ ended\' = TRUE',
    replace: 'published = Total\n  /\\ ended\' = TRUE',
    property: 'EndBoundary',
  },
  {
    name: 'rejecting-x-framing-omit-offer-service',
    file,
    find: ' /\\ WF_vars(Offer)',
    replace: '',
    property: 'CompleteWord',
  },
];
