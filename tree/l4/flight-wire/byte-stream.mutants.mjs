export default [
  { name: 'byte-stream-minimum-fill', file: 'FlightByteStream.tla', config: 'FlightByteStream.alt.cfg',
    find: 'ELSE Available IN', replace: 'ELSE request[2] IN', property: 'QueueFill' },
];
