const file = 'FlightSurrogate.tla';
export default [
  { name: 'surrogate-outlines-lone-unit', file, config: 'FlightSurrogate.alt.cfg', property: 'PreserveCodeUnitClass',
    find: 'input.units >= 1024 /\\ input.tail # "lone"', replace: 'input.units >= 1024' },
  { name: 'surrogate-disables-valid-text-route', file, property: 'PreserveTextRoute',
    find: 'THEN "text" ELSE "json"', replace: 'THEN "json" ELSE "json"' },
  { name: 'surrogate-caller-requires-budget', file: 'FlightSurrogateCaller.tla', property: 'CallerRecovery',
    find: '/\\ name = "none"', replace: '/\\ left > 0 /\\ name = "none"' },
];
