export default [
  {
    name: 'mixed-collection-row-unfair-demand',
    file: 'FlightMixedCollectionRow.tla',
    config: 'FlightMixedCollectionRow.cfg',
    find: 'Fault # "demand" => WF_vars(Ask)',
    replace: 'FALSE => WF_vars(Ask)',
    property: 'Finishes',
  },
];
