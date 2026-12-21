const model = (name, property, find, replace, target = {}) =>
  ({ name, file:'HydrationContract.tla', property, find, replace, ...target });
const caller = {module:'HydrationCaller.tla'};
export default [
  {name: 'hydration-caller-drops-last-delivery', file: 'HydrationCaller.tla', property: 'CallerIndependent',
    find: ", W(\"deliver\",\"later\") >>", replace: " >>"},
  {name: 'hydration-caller-skips-pause', file: 'HydrationCaller.tla', property: 'CallerIndependent',
    find: "W(\"begin\",\"later\"), W(\"pause\",\"later\")", replace: "W(\"select\",\"later\"), W(\"select\",\"later\")"},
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
