const file = 'FlightMixedOwed.tla';

export default ['', '.alt'].flatMap(suffix =>
  ['Attach', 'Dispatch'].map(action => ({
    name: 'mixed-owed-' + (suffix ? 'repeat' : 'single') + '-no-' + action.toLowerCase(),
    file,
    config: 'FlightMixedOwed' + suffix + '.cfg',
    find: ' /\\ WF_vars(' + action + ')',
    replace: '',
    property: 'EventuallyInitialized',
  })),
);
