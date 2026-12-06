export default [
  { name: 'schedule-reduction-stall', file: 'ScheduleReductionContract.tla',
    config: 'ScheduleReductionContract.alt.cfg', find: 'Fault # "stall"', replace: 'FALSE', property: 'FixtureDrains' },
];
