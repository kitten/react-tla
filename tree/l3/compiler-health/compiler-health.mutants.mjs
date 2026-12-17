const file = 'CompilerHealth.tla';
export default [
  {file, name: 'count-ignored-health-tests', property: 'HealthScan',
    find: 'Step("project", Report(1, TRUE))', replace: 'Step("project", Report(2, TRUE))'},
];
