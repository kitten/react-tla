const file = 'FlightMixedOwed.tla';

export default [
  ['single-alt', ''], ['repeat-alt', '.alt'],
  ['single-main', 'Main'], ['repeat-main', 'Main.alt'],
].flatMap(([profile, suffix]) => {
  const main = profile.endsWith('-main');
  const entry = (name, find, replace, property) => ({
    name: 'mixed-owed-' + profile + '-' + name,
    file,
    config: 'FlightMixedOwed' + suffix + '.cfg',
    find,
    replace,
    property,
  });
  return [
    ...['Attach', 'Dispatch', ...(main ? ['CloseStep', 'Finish', 'EOFReceive'] : [])].map(action =>
      entry('no-' + action.toLowerCase(), ' /\\ WF_vars(' + action + ')', '', 'EventuallyInitialized')),
    ...(main ? [
      entry('lost-dispatch-wake', "                /\\ served' = Serve(h,k)",
        '                /\\ UNCHANGED served', 'OwedSafety'),
      entry('lost-close-wake', "     IN /\\ served' = Serve(h,k)",
        '     IN /\\ UNCHANGED served', 'OwedSafety'),
      entry('lost-inline-service', "        /\\ served' = IF Main /\\",
        "        /\\ served' = IF FALSE /\\", 'OwedSafety'),
    ] : []),
  ];
});
