const file = 'DeferredObjectIs.tla';
const follow = `FollowImpl(kind, class) ==
  /\\ kind = "urgent"
  /\\ ~ObjectIs(Offer(class), Base(class))`;
export default [
  {name: 'urgent-follow-flipped', file, property: 'UrgentPublication',
    find: follow,
    replace: `FollowImpl(kind, class) ==
  /\\ kind = "background"
  /\\ ~ObjectIs(Offer(class), Base(class))`},
  {name: 'urgent-follow-flipped-edge', file, config: 'DeferredObjectIs.alt.cfg', property: 'UrgentPublication',
    find: follow,
    replace: `FollowImpl(kind, class) ==
  /\\ kind = "background"
  /\\ ~ObjectIs(Offer(class), Base(class))`},
  {name: 'signed-zero-collapsed', file, property: 'UrgentPublication',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b \\/ {a, b} = {"pos0", "neg0"}'},
  {name: 'nan-treated-unequal', file, property: 'UrgentPublication',
    find: 'ObjectIs(a, b) == a = b',
    replace: 'ObjectIs(a, b) == a = b /\\ a # "NaN"'},
  {name: 'background-keeps-previous', file, property: 'BackgroundPublication',
    find: 'IF kind = "urgent" /\\ ~ObjectIs(Offer(class), Base(class)) THEN Base(class) ELSE Offer(class)',
    replace: 'Base(class)'},
];
