const local = (name, property, find, replace) => ({
  name: `activity-${name}`, property, file: 'Activity.tla', find, replace,
});
const publicRule = (name, property, kind, config) => ({
  name: `activity-public-${name}`, property, file: '../../../public/contracts/ActivityContract.tla', config,
  find: "Offer(e) == Allows(e) /\\ observation' = e",
  replace: `Offer(e) == (Allows(e) \\/ e.kind = "${kind}") /\\ observation' = e`,
});

export default [
  local('render-hidden-with-foreground', 'HiddenDeferral', 'hidden /\\ "offscreen" \\notin selected', 'FALSE'),
  local('drop-previous-base-on-deferral', 'CarryDeferredBase',
    '!.base = IF deferred THEN carry ELSE {}', '!.base = IF deferred THEN selected ELSE {}'),
  local('retain-base-after-background-pass', 'BackgroundResumes',
    '!.base = IF deferred THEN carry ELSE {}', '!.base = carry'),
  local('admit-tagged-with-carried-lanes', 'RootAdmission', 'IF state.tagged THEN selected ELSE carry', 'carry'),
  local('forget-carried-work-on-reveal', 'RecoverDeferred', 'THEN selected ELSE carry', 'THEN selected ELSE selected'),
  local('keep-tag-after-lane-completes', 'ClearTagOnCompletion', '@ /\\ state.lane # lane', '@'),
  {
    name: 'activity-public-ignore-third-boundary', property: 'PublicDisplay',
    file: '../../../public/contracts/ActivityContract.tla', config: 'ActivityContract.alt.cfg',
    find: "Offer(e) == Allows(e) /\\ observation' = e",
    replace: `Offer(e) == Allows(e) /\\ observation' =
      IF (IF e.kind = "display" THEN Len(e.args[1]) = 3 ELSE FALSE)
      THEN [e EXCEPT !.args[2] = Visible(SubSeq(e.args[1], 1, 2))] ELSE e`,
  },
  publicRule('leave-effects-connected', 'PublicEffects', 'effects'),
  publicRule('reset-retained-state', 'PublicState', 'state'),
  publicRule('publish-split-pair', 'PublicPair', 'pair'),
];
