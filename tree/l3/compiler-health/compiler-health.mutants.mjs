const file = 'CompilerHealth.tla';
export default [
  {file, name: 'rerun-CompilerHealth-after-result', property: 'HealthScan',
    find: 'Step(kind, value) == phase = "start"', replace: 'Step(kind, value) == TRUE'},
  {file, name: 'omit-CompilerHealth-project', property: 'HealthScan',
    find: 'Step("project",', replace: 'FALSE /\\ Step("project",'},
  {file, name: 'omit-CompilerHealth-selected', property: 'HealthScan',
    find: 'Step("selected",', replace: 'FALSE /\\ Step("selected",'},
  {file, name: 'omit-CompilerHealth-conditional', property: 'HealthScan',
    find: 'Step("conditional",', replace: 'FALSE /\\ Step("conditional",'},
  {file, name: 'count-ignored-health-tests', property: 'HealthScan',
    find: 'Step("project", Report(1, TRUE))', replace: 'Step("project", Report(2, TRUE))'},
];
