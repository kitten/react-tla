export default [
  {
    name: 'host config allows live mutation insert outside open commit window',
    file: 'HostConfigContract.tla',
    find: '         m = "mutation" /\\ s.open /\\ a.x \\in Available(s)',
    replace: '         m = "mutation" /\\ a.x \\in Available(s)',
    property: 'Window',
  },
  {
    name: 'host config reset closes window without publishing updated tree',
    file: 'HostConfigContract.tla',
    find: 'Reset(s) == [s EXCEPT !.open = FALSE, !.published = Image(s.nodes, s.roots)]',
    replace: 'Reset(s) == [s EXCEPT !.open = FALSE]',
    property: 'Settled',
  },
  {
    name: 'persistence host permits in-place update on live node',
    file: 'HostConfigContract.tla',
    config: 'HostConfigContract.alt.cfg',
    find: '    [] a.op = "update" ->\n         m = "mutation" /\\ s.open /\\ a.x \\in Live(s)',
    replace: '    [] a.op = "update" ->\n         s.open /\\ a.x \\in Live(s)',
    property: 'CapabilityBoundary',
  },
  {
    name: 'mutation remove forgets to retire removed host identity',
    file: 'HostConfigContract.tla',
    find: '    [] a.op = "remove" -> Retire([s EXCEPT !.roots = Without(@, a.x)], {a.x})',
    replace: '    [] a.op = "remove" -> [s EXCEPT !.roots = Without(@, a.x)]',
    property: 'Lifetime',
  },
];
