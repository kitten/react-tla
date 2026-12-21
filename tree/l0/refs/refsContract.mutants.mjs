export default [
  {
    name: 'retarget a host ref into imperative mode',
    file: 'RefsContract.tla',
    find: ': ReplaceHandle(next)',
    replace: ': ReplaceHandle(next)\n  \\/ (attached /\\ mode = "object" /\\ mode\' = "imperative" /\\ held\' = InitialHandle /\\ owed\' = 1 /\\ UNCHANGED currentInstance)',
    property: 'UpdateReplacesRef',
  },
  {
    name: 'mount with a replacement handle',
    file: 'RefsContract.tla',
    find: 'THEN InitialHandle',
    replace: 'THEN (CHOOSE h \\in Handles : h # InitialHandle)',
    property: 'MountCoversConfiguredInstances',
  },
  {
    name: 'switch attached instances without detaching',
    file: 'RefsContract.tla',
    config: 'RefsContract.alt.cfg',
    find: ': ReplaceHandle(next)',
    replace: ': ReplaceHandle(next)\n  \\/ (attached /\\ mode = "none" /\\ currentInstance\' \\in Instances /\\ UNCHANGED <<held, mode, owed>>)',
    property: 'MountCoversConfiguredInstances',
  },
  {
    name: 'skip mounting callback refs',
    file: 'RefsContract.tla',
    find: ': Attach(instance, next)',
    replace: ': next # "callback" /\\ Attach(instance, next)',
    property: 'MountCoversConfiguredInstances',
  },
  {
    name: 'omit the detach step',
    file: 'RefsContract.tla',
    find: '  \\/ Detach\n',
    replace: '',
    property: 'UnmountDetaches',
  },
  {
    name: 'omit callback to callback replacement',
    file: 'RefsContract.tla',
    find: ': Retarget(next)',
    replace: ': next # mode /\\ Retarget(next)',
    property: 'UpdateReplacesRef',
  },
  {
    name: 'never return to the initial handle',
    file: 'RefsContract.tla',
    find: ': ReplaceHandle(next)',
    replace: ': next # InitialHandle /\\ ReplaceHandle(next)',
    property: 'HandleOnlyWhileAttached',
  },
  {
    name: 'mount only one configured ref instance',
    file: 'RefsContract.tla',
    module: 'RefsContract.tla',
    config: 'RefsContract.alt.cfg',
    find: '\\E instance \\in Instances, next \\in Modes : Attach(instance, next)',
    replace: '\\E instance \\in {CHOOSE id \\in Instances : TRUE}, next \\in Modes : Attach(instance, next)',
    property: 'MountCoversConfiguredInstances',
  },
  {
    name: 'attach an object ref to nothing',
    file: 'RefsContract.tla',
    find: 'IF next = "object" \\/ next = "callback" THEN instance',
    replace: 'IF next = "object" \\/ next = "callback" THEN "clear"',
    property: 'AttachesWhileMounted',
  },
  {
    name: 'leave the ref mode set after detach',
    file: 'RefsContract.tla',
    find: '/\\ mode\' = "none"',
    replace: '/\\ mode\' = "object"',
    property: 'UnmountDetaches',
  },
  {
    name: 'owe a cleanup for a ref that has none',
    file: 'RefsContract.tla',
    find: '/\\ owed\' = IF next = "callback" THEN 1 ELSE 0',
    replace: '/\\ owed\' = IF next = "callback" THEN 1 ELSE 1',
    property: 'UpdateReplacesRef',
  },
  {
    name: 'stack a second callback cleanup',
    file: 'RefsContract.tla',
    find: '/\\ owed\' = IF next = "callback" THEN 1 ELSE 0',
    replace: '/\\ owed\' = IF next = "callback" THEN owed + 1 ELSE 0',
    property: 'CleanupBeforeAttach',
  },
  {
    name: 'write a handle while the instance is detached',
    file: 'RefsContract.tla',
    find: `ReplaceHandle(next) ==
  /\\ attached
  /\\ mode = "imperative"
  /\\ held \\in Handles
  /\\ next # held
  /\\ held' = next
  /\\ owed' = 1
  /\\ UNCHANGED <<currentInstance, mode>>`,
    replace: `ReplaceHandle(next) ==
  /\\ next \\in Handles
  /\\ held' = next
  /\\ currentInstance' = "clear"
  /\\ mode' = "none"
  /\\ owed' = 0`,
    property: 'HandleOnlyWhileAttached',
  },
  {
    name: 'point the ref at the instance after detach',
    file: 'RefsContract.tla',
    find: '/\\ held\' = "clear"',
    replace: '/\\ held\' = currentInstance',
    property: 'DetachedNotCurrent',
  },
  {
    name: 'leave a cleanup owed after detach',
    file: 'RefsContract.tla',
    find: '/\\ owed\' = 0',
    replace: '/\\ owed\' = 1',
    property: 'Paired',
  },
];
