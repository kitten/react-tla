const local = (name, property, find, replace) => ({
  name: 'strict-mode-' + name, property, file: 'StrictMode.tla', find, replace,
});
const explorer = (name, property, trace, config) => ({
  name: 'strict-mode-public-' + name, property, file: '../../../public/contracts/StrictModeContract.tla', config,
  find: "Offer(e) == Allows(e) /\\ observation' = e",
  replace: "Offer(e) == Allows(e) /\\ observation' = [e EXCEPT !.trace = " + trace + "]",
});

export default [
  local('skip-second-call', 'RenderRefines', 'IF Validate THEN "call-again" ELSE "finish-call"', '"finish-call"'),
  local('repeat-in-production', 'RenderRefines', 'Validate == s.dev /\\ s.strict', 'Validate == s.strict'),
  local('drop-passive-cleanup', 'EffectsRefine', 'Cleanup(Decode(passives))', '<<>>'),
  local('replay-after-update', 'EffectsRefine', 'Validate /\\ s.operation = "mount"', 'Validate /\\ s.operation # "unmount"'),
  local('setup-before-publication', 'OrderRefines',
    '<<<<"publish", s.value>>>> \\o LayoutSetup',
    'LayoutSetup \\o <<<<"publish", s.value>>>>'),
  explorer('publish-twice', 'PublicRender', 'e.trace \\o Publication(e)'),
  explorer('skip-last-passive-setup', 'PublicEffects',
    'IF Enabled(e) /\\ e.operation = "mount" /\\ Len(e.passive) = 3 THEN SubSeq(e.trace, 1, Len(e.trace)-1) ELSE e.trace',
    'StrictModeContract.alt.cfg'),
  explorer('publish-before-render', 'PublicOrder',
    'IF e.operation # "unmount" THEN Publication(e) \\o Calls(e) \\o e.layout \\o e.passive \\o Replay(e) ELSE e.trace'),
];
