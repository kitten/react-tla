const local = (name, property, find, replace) => ({
  name: 'strict-mode-' + name, property, file: 'StrictMode.tla', find, replace,
});
const explorer = (name, property, trace, config) => ({
  name: 'strict-mode-public-' + name, property, file: '../../../public/contracts/StrictModeContract.tla', config,
  find: "Offer(e) == Allows(e) /\\ Follows(observation, e) /\\ observation' = e",
  replace: "Offer(e) == Allows(e) /\\ Follows(observation, e) /\\ observation' = [e EXCEPT !.trace = " + trace + "]",
});

const windowFault = (name, property, find, replace) => ({
  name: 'strict-mode-window-' + name, property, file: '../../../public/contracts/StrictModeContract.tla',
  config: 'StrictModeContract.alt.cfg', find, replace,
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
  windowFault('store-missed', 'PublicWindow',
    'e.replayWindow.reader = "store" => e.replayWindow.outcome = "seen"', 'TRUE'),
  windowFault('in-production', 'PublicWindow',
    'Enabled(e) /\\ e.operation = "mount" /\\ e.replayWindow.value', 'e.strict /\\ e.operation = "mount" /\\ e.replayWindow.value'),
  windowFault('on-update', 'PublicWindow',
    'e.operation = "mount" /\\ e.replayWindow.value', 'e.operation # "unmount" /\\ e.replayWindow.value'),
  windowFault('seen-not-published', 'PublicFollow', 'e.value = prev.replayWindow.value', 'TRUE'),
];
