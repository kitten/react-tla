const file = 'FlightEvaluatedHost.tla';

export default [
  {
    name: 'evaluated-host-drop-server-keys',
    file,
    find: 'row\' = <<"$", "section", "outer,inner,host",',
    replace: 'row\' = <<"$", "section", "host",',
    property: 'Owners',
  },
  {
    name: 'evaluated-host-decode-before-lf',
    file,
    find: 'demanded /\\ cursor = Bytes /\\ model = NoValue',
    replace: 'demanded /\\ cursor = Bytes - 1 /\\ model = NoValue',
    property: 'Decoded',
  },
  {
    name: 'evaluated-host-reverse-decoded-children',
    file,
    find: '<<Leaf(row[5][1]), Leaf(row[5][2])>>',
    replace: '<<Leaf(row[5][2]), Leaf(row[5][1])>>',
    property: 'Decoded',
  },
  {
    name: 'evaluated-host-reverse-dom-children',
    file,
    find: '<<Visible(model[4][1]), Visible(model[4][2])>>',
    replace: '<<Visible(model[4][2]), Visible(model[4][1])>>',
    property: 'Observed',
  },
  {
    name: 'evaluated-host-no-progress-fairness',
    file,
    config: 'FlightEvaluatedHost.alt.cfg',
    find: ' /\\ WF_vars(Progress)',
    replace: '',
    property: 'Service',
  },
];
