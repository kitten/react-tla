const file = 'FlightPairedDelivery.tla';

export default [
  ['shared-callback', 'Exclusive', 'Frames \\cup {cut, 156}',
    'IF first = 138 /\\ cut = 145 THEN {cut, 156} ELSE Frames \\cup {cut, 156}'],
  ['drop-last-frame-cut', 'Exclusive', 'Frames \\cup {cut, 156}', '{first, cut, 156}'],
  ['stall-at-header', 'Delivered', "cursor' = NextEnd", "cursor' = IF cursor = first THEN cursor ELSE NextEnd"],
  ['witness-partial', 'Exclusive', 'NextEnd > cursor', 'NextEnd # first+6 /\\ NextEnd > cursor'],
  ['witness-exact', 'Exclusive', 'NextEnd > cursor', 'NextEnd # first+7 /\\ NextEnd > cursor'],
].map(([label, property, find, replace]) => ({
  name: 'paired-delivery-' + label, file, property, find, replace,
}));
