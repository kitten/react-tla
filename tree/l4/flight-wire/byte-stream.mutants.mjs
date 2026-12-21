export default [
  { name: 'byte-stream-exceeds-capacity', file: 'FlightByteStream.tla',
    find: 'Available == Min(request[1], Len(queued))', replace: 'Available == Len(queued)', property: 'QueueFill' },
  { name: 'byte-stream-misses-exact-minimum', file: 'FlightByteStream.tla',
    find: 'Available >= request[2]', replace: 'Available > request[2]', property: 'BytePrefix' },
  { name: 'byte-stream-forgets-terminal-result', file: 'FlightByteStream.tla',
    find: "result' = terminal\n", replace: "result' = \"none\"\n", property: 'BytePrefix' },
  { name: 'byte-stream-omits-full-view', file: 'FlightByteStream.tla', config: 'FlightByteStream.alt.cfg',
    find: 'minimum \\in {1, capacity}', replace: 'minimum \\in {1}', property: 'BytePrefix' },
  { name: 'byte-stream-minimum-fill', file: 'FlightByteStream.tla', config: 'FlightByteStream.alt.cfg',
    find: 'ELSE Available IN', replace: 'ELSE request[2] IN', property: 'QueueFill' },
];
