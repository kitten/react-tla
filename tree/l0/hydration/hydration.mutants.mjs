const model = (name, property, find, replace, target = {}) =>
  ({ name, file:'HydrationContract.tla', property, find, replace, ...target });
const caller = {module:'HydrationCaller.tla'};
export default [
  model('hydration-discards-a-match','Reuse',
    '!.result = "server"', '!.result = "client"', caller),
  model('hydration-retains-a-mismatch','Recovery',
    '!.result = "client"', '!.result = "server"', caller),
  model('hydration-publishes-before-settlement','Recovery',
    '!.result = "client"', '!.result = "client", !.visible[r] = "client", !.published.visible[r] = "client"', caller),
  model('hydration-never-publishes-replacement','SettledView',
    '!.published = [visible |-> next, ready |-> ready]', '!.published = s.published', {config:'HydrationContract.alt.cfg'}),
  model('hydration-delivers-before-ready','Interactive',
    'a.op = "deliver" -> r \\in s.ready', 'a.op = "deliver" -> TRUE'),
  model('hydration-forgets-selection','Selection',
    '!.wanted = @ \\cup {r}', '!.wanted = @', caller),
  model('hydration-import-spends-explorer-budget','CallerIndependent',
    'Offer(s,a,t) == Allows(s,a)', 'Offer(s,a,t) == steps < MaxSteps /\\ Allows(s,a)', caller),
];
