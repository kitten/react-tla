const file = 'LedgerAggregation.tla';
export default [
  {file, name: 'accept-nan', property: 'LedgerWrites',
    find: 'kind = "max" THEN', replace: 'kind = "min" THEN'},
  {file, name: 'early-totals', property: 'CaptureLifetime',
    find: "resolved' = 0", replace: "resolved' = 10"},
  {file, name: 'ignore-bit', property: 'BitTotal',
    find: '[bit |-> TRUE,', replace: '[bit |-> FALSE,'},
  {file, name: 'overwrite-mask', property: 'MaskTotal',
    find: 'c.bits \\cup e.bits', replace: 'e.bits'},
  {file, name: 'last-max', property: 'MaximumTotal',
    find: 'e.n > c.high', replace: 'TRUE'},
  {file, name: 'reverse-min', property: 'MinimumTotal',
    find: 'e.n < c.low', replace: 'e.n > c.low'},
  {file, name: 'lose-earlier-entry', property: 'SetTotal',
    find: 'c.tags \\cup {e.tag}', replace: '{e.tag}'},
  {file, name: 'leak-second-task', property: 'SetTotal', config: 'LedgerAggregation.alt.cfg',
    find: 'i = 1 \\/ t = 1', replace: 'TRUE'},
];
