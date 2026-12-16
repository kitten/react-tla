export default [
  {
    name: 'publication injects torn store reads bypassing contract',
    file: '../../../public/environments/RootEnvironment.tla',
    module: 'RootEnvironmentCheck.tla',
    find: '  /\\ RC!Publication(FrameFor(applied, storeVal), clean)',
    replace: '  /\\ phase = "settled"\n  /\\ visible\' = [FrameFor(applied, storeVal) EXCEPT !.storeReads = <<0, 1>>]\n  /\\ phase\' = "layout"\n  /\\ callbacks\' = clean\n  /\\ UNCHANGED <<requests, attached, painted, retired>>',
    property: 'CoherentAndRetiredNeverReused',
  },
  {
    name: 'paint runs during layout phase bypassing RC!Paint',
    file: '../../../public/environments/RootEnvironment.tla',
    module: 'RootEnvironmentCheck.tla',
    find: 'RunPaint ==\n  RC!Paint',
    replace: 'RunPaint ==\n  /\\ painted < visible.id\n  /\\ painted\' = visible.id\n  /\\ UNCHANGED <<requests, visible, attached, phase, callbacks, retired>>',
    property: 'LayoutBeforePaintAndSettledAttachments',
  },
  {
    name: 'layout fails to attach new visible lifetimes on alternate payload profile',
    file: '../../../public/environments/RootEnvironment.tla',
    config: 'RootEnvironmentCheck.alt.cfg',
    find: 'RunLayout(setups, owesPassive) ==\n  RC!Layout(setups, owesPassive)',
    replace: 'RunLayout(setups, owesPassive) ==\n  /\\ phase = "layout"\n  /\\ phase\' = IF owesPassive THEN "passive" ELSE "settled"\n  /\\ callbacks\' = callbacks \\o setups\n  /\\ UNCHANGED <<requests, visible, attached, painted, retired>>',
    property: 'LayoutBeforePaintAndSettledAttachments',
  },
];
