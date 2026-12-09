const tla = 'FlightDevProdNoninterference.tla';
const alt = 'FlightDevProdNoninterference.alt.cfg';
const ind = 'FlightDevProdNoninterferenceInduction.cfg';
const fault = (name) => ({ find: `Fault = "${name}"`, replace: 'TRUE' });
const keepOrder = (log) => ({
  find: '/\\ Out("prod") = Authored',
  replace: `/\\ Out("prod") = Authored /\\ ${log}["prod"] = ${log}["dev"]`,
});

export default [
  { name: 'dev-prod-shadow-id', file: tla, ...fault('shadow id'), property: 'MatchedOutcome' },
  { name: 'dev-prod-timing-field', file: tla, ...fault('timing field'), property: 'MatchedOutcome' },
  { name: 'dev-prod-timing-field-completed', file: tla, ...fault('timing field'), property: 'CompletedOutcome' },
  { name: 'dev-prod-clone-shared', file: tla, ...fault('clone shared'), property: 'MatchedOutcome' },
  { name: 'dev-prod-attach-resolves', file: tla, ...fault('attach resolves'), property: 'ReadinessOrder' },
  { name: 'dev-prod-attach-wakes', file: tla, ...fault('attach wakes'), property: 'CallbackOrder' },
  { name: 'dev-prod-lifo-job', file: tla, ...fault('lifo job'), property: 'CallbackOrder' },
  { name: 'dev-prod-attach-gates', file: tla, ...fault('attach gates'), property: 'OrdinaryEnabled' },
  { name: 'dev-prod-raw-ids', file: tla,
    find: 'MatchedOutcome == mode = "matched" => Out("prod") = Out("dev")',
    replace: 'MatchedOutcome == mode = "matched" => inst["prod"] = inst["dev"]',
    property: 'MatchedOutcome' },
  { name: 'dev-prod-timed-callbacks', file: tla,
    find: 'clog["prod"] = clog["dev"] /\\ jobs["prod"] = jobs["dev"]',
    replace: 'clog["prod"] = clog["dev"] /\\ jobs["prod"] = jobs["dev"] /\\ ctime["prod"] = ctime["dev"]',
    property: 'CallbackOrder' },
  { name: 'dev-prod-diagnostics-observed', file: tla,
    find: 'MatchedOutcome == mode = "matched" => Out("prod") = Out("dev")',
    replace: 'MatchedOutcome == mode = "matched" => Out("prod") = Out("dev") /\\ dids = {} /\\ meta = {}',
    property: 'MatchedOutcome' },
  { name: 'dev-prod-free-timing-field', file: tla, config: alt, ...fault('timing field'), property: 'CompletedOutcome' },
  { name: 'dev-prod-free-readiness-order-kept', file: tla, config: alt, ...keepOrder('rlog'), property: 'CompletedOutcome' },
  { name: 'dev-prod-free-callback-order-kept', file: tla, config: alt, ...keepOrder('clog'), property: 'CompletedOutcome' },
  { name: 'dev-prod-free-attach-gates', file: tla, config: alt, ...fault('attach gates'), property: 'OrdinaryEnabled' },
  { name: 'dev-prod-ind-shadow-id', file: tla, config: ind, ...fault('shadow id'), property: 'Inductive' },
  { name: 'dev-prod-ind-clone-shared', file: tla, config: ind, ...fault('clone shared'), property: 'Implied' },
  { name: 'dev-prod-ind-attach-resolves', file: tla, config: ind, ...fault('attach resolves'), property: 'Implied' },
  { name: 'dev-prod-ind-lifo-job', file: tla, config: ind, ...fault('lifo job'), property: 'Implied' },
  { name: 'dev-prod-ind-timing-field', file: tla, config: ind, ...fault('timing field'), property: 'Implied' },
  { name: 'dev-prod-ind-attach-gates', file: tla, config: ind, ...fault('attach gates'), property: 'Implied' },
];
