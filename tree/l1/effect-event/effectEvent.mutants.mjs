const file = 'EffectEvent.tla';
const caller = 'EffectEventCaller.tla';
export default [
  ...['Cancel'].map(action => ({
    name: `EffectEvent stalls ${action}`,
    file: 'EffectEvent.tla', property: 'PublicationEnabled',
    find: `\n${action} ==`,
    replace: `\n${action} == UNCHANGED vars\nDisabled${action} ==`,
  })),
  {name: 'EffectEvent-allow-render-call-without-proposal', file, property: 'Invocation',
    find: '~inRender \\/ (window = "idle" /\\ proposed # 0)',
    replace: '~inRender \\/ window = "idle"'},
  {name: 'EffectEvent-read-proposed-implementation-before-publication', file, property: 'Invocation',
    find: 'ELSE installed\n  /\\ renderCall\' = inRender /\\ seen\' = installed',
    replace: 'ELSE (IF proposed = 1 THEN proposed ELSE installed)\n  /\\ renderCall\' = inRender /\\ seen\' = (IF proposed = 1 THEN proposed ELSE installed)'},
  {name: 'effect-event-publishes-during-prepare', file, property: 'InstalledAtPublication',
    find: 'UNCHANGED <<installed, wrapper, result, seen, renderCall, cycleVars>>',
    replace: 'installed\' = value /\\ UNCHANGED <<wrapper, result, seen, renderCall, cycleVars>>'},
  {name: 'effect-event-alt-keeps-stale-body', file, config: 'EffectEvent.alt.cfg', property: 'InstalledAtPublication',
    find: "installed' = proposed", replace: "installed' = installed"},
  {name: 'effect-event-permits-render-calls', file, property: 'Invocation',
    find: 'IF inRender THEN 0 ELSE installed', replace: 'installed'},
  {name: 'effect-event-reuses-wrapper', file, property: 'WrapperPublication',
    find: "wrapper' = attempt", replace: "wrapper' = wrapper"},
  {name: 'effect-event-caller-needs-budget', file: caller, property: 'CallerProgress',
    find: '/\\ pos < 8', replace: '/\\ pos < 8 /\\ remaining > 0'},
  {name: 'effect-event-caller-loses-implementation', file: caller, property: 'CallerResults',
    find: 'Prepare(3)', replace: 'Prepare(2)'},
];
