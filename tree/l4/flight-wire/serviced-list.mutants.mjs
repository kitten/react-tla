export default [{
  name: 'serviced-list-unserviced-submit',
  file: 'FlightServicedList.tla',
  find: '/\\ WF_vars(Submit)',
  replace: '',
  property: 'EventualPrimary',
}];
