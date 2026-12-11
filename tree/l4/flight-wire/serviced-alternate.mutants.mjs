export default [
  {
    name: 'alternate-drop-prefix-callbacks',
    file: 'FlightServicedAlternate.tla',
    find: "served' = SubSeq(cells, 1, attached)",
    replace: "served' = <<>>",
    property: 'CallbackService',
  },
  {
    name: 'alternate-drop-late-callback',
    file: 'FlightServicedAlternate.tla',
    find: 'SubSeq(cells, attached + 1, N)',
    replace: 'SubSeq(cells, attached + 2, N)',
    property: 'CallbackService',
  },
  {
    name: 'alternate-unserviced-late-attachments',
    file: 'FlightServicedAlternate.tla',
    find: '/\\ WF_all(AttachRest)',
    replace: '',
    property: 'JointCompletion',
  },
  {
    name: 'alternate-unserviced-render',
    file: 'FlightServicedAlternate.tla',
    config: 'FlightServicedAlternate.alt.cfg',
    find: '/\\ WF_all(Sample)',
    replace: '',
    property: 'JointCompletion',
  },
  {
    name: 'alternate-omit-render-position',
    file: 'FlightServicedList.tla',
    module: 'FlightServicedAlternate.tla',
    find: '1..Len(submitted) |->',
    replace: '1..(Len(submitted)-1) |->',
    property: 'JointPrimary',
  },
];
