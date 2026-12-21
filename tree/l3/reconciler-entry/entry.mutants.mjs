const file = 'ReconcilerEntry.tla';
export default [
  ['reread-host-config', 'FactoryBinding', 'captured |-> TRUE', 'captured |-> FALSE'],
  ['ignore-strict-root', 'RootOptions', 'bodies == IF dev /\\ strict THEN 2 ELSE 1', 'bodies == 1'],
  ['reuse-nonmatching-form-state', 'HydrationOptions', 'value |-> IF kind = "matching"', 'value |-> IF hydrated'],
  ['collapse-production-recovery', 'HydrationOptions', 'stacks == IF ~Missing THEN <<>>\n                ELSE IF dev THEN <<"component">> ELSE <<"empty", "component">>',
    'stacks == IF ~Missing THEN <<>> ELSE <<"component">>'],
  ['lose-portal-implementation', 'PortalRecord', 'same |-> TRUE', 'same |-> FALSE'],
  ['skip-server-binding', 'CaughtLogging', 'IF dev /\\ kind = "server"', 'IF FALSE'],
  ['suppress-recovery-report', 'RecoverableReport', 'reports |-> [i \\in DOMAIN stacks |-> "global"]', 'reports |-> <<>>'],
  ['warn-before-global', 'UncaughtReport', '<<"global">> \\o extra', 'extra \\o <<"global">>'],
  ['skip-first-portal', 'HostLookup', 'first == IF remote THEN "remote" ELSE native', 'first == native'],
  ['descend-into-portal', 'SkipPortals', 'excluded |-> native', 'excluded |-> first'],
  ['repeat-strict-diagnostic', 'StrictWarning', 'strict /\\ ~warningIssued', 'strict'],
  ['unwrap-class-root', 'PublicRoot', 'root |-> "class"', 'root |-> first'],
].map(([name, property, find, replace]) => ({file, name, property, find, replace}));
