const file = 'DOMHydrationEvents.tla';
export default [
  {name: 'dom-hydration-delivers-stopped-click', file, property: 'BlockedDiscrete',
    find: 'outcome \\in {"deliver", "sync"}', replace: 'outcome \\in {"deliver", "sync", "stop"}'},
  {name: 'dom-hydration-replay-before-notice', file, property: 'ReplayAfterNotice',
    find: '/\\ ~slot.waiting\n  /\\ Notified(host, Boundary)', replace: '/\\ TRUE'},
  {name: 'dom-hydration-mouseout-keeps-slot', file, property: 'LatestMouse',
    find: 'IF kind \\in {"mouseover", "mouseout"} THEN Empty', replace: 'IF kind = "mouseover" THEN Empty'},
  {name: 'dom-hydration-mouseout-keeps-slot-alt', file, config: 'DOMHydrationEvents.alt.cfg',
    property: 'LatestMouse', find: 'IF kind \\in {"mouseover", "mouseout"} THEN Empty', replace: 'IF kind = "mouseover" THEN Empty'},
  {name: 'dom-hydration-caller-budget-gated', file: 'DOMHydrationEventsCaller.tla',
    property: 'CallerAvailable', find: '/\\ position < 4', replace: '/\\ position < 4 /\\ Budget > 0'},
];
