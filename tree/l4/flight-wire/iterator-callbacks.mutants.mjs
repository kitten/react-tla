const file = 'FlightIteratorCallbacks.tla';

export default [
  {
    name: 'iterator-callbacks-drop-second-registration',
    file,
    find: "waiting' = Append(waiting, id)",
    replace: "waiting' = IF id = 2 THEN waiting ELSE Append(waiting, id)",
    property: 'Delivery',
  },
  {
    name: 'iterator-callbacks-reverse-wake',
    file,
    find: 'Grant(Head(list)) \\o Wake(Tail(list))',
    replace: 'Wake(Tail(list)) \\o Grant(Head(list))',
    property: 'Delivery',
  },
  {
    name: 'iterator-callbacks-wrong-argument',
    file,
    find: '[] OTHER -> <<Event(id)>>',
    replace: '[] OTHER -> <<<<id, "wrong">>>>',
    property: 'Delivery',
  },
  {
    name: 'iterator-callbacks-defer-nested',
    file,
    find: '<<Event(1), Event(3), Event(0)>>',
    replace: '<<Event(1), Event(0), Event(3)>>',
    property: 'Order',
  },
  {
    name: 'iterator-callbacks-premature-reaction',
    file,
    find: '/\\ native = "react"',
    replace: '/\\ native \\in {"react", "waiting"}',
    property: 'Order',
  },
  {
    name: 'iterator-callbacks-unserved-reaction',
    file,
    config: 'FlightIteratorCallbacks.alt.cfg',
    find: '/\\ WF_vars(Reaction)',
    replace: '',
    property: 'OwedCallbacks',
  },
];
