const file = 'FlightEmptyPlacement.tla';
const config = 'FlightEmptyPlacement.cfg';
const role = { file, config, property: 'PlacementRole' };
const followed = { file, config, property: 'EmptyFollowed' };
const drained = { file, config, property: 'NoEofEmpty' };
export default [
  // Server: done is serviced while an item walk is still running.
  { ...role, name: 'empty-close-in-item-walk',
    find: 'Close(s) ==\n  /\\ s \\in sopen \\ iw', replace: 'Close(s) ==\n  /\\ s \\in sopen' },
  // Server: the stream task does not advance the counter.
  { ...role, name: 'empty-stream-id-reused',
    find: "/\\ sopen' = sopen \\cup {next}\n  /\\ W' = Append(W, Rw(\"start\", next))\n  /\\ next' = next + 1",
    replace: "/\\ sopen' = sopen \\cup {next}\n  /\\ W' = Append(W, Rw(\"start\", next))\n  /\\ next' = next" },
  // Server: the stream start row is never queued.
  { ...role, name: 'empty-start-not-queued',
    find: "/\\ W' = Append(W, Rw(\"start\", next))", replace: "/\\ W' = W" },
  // Server: done queues C but leaves the stream open.
  { ...role, name: 'empty-close-keeps-open',
    find: "/\\ sopen' = sopen \\ {s}", replace: "/\\ sopen' = sopen" },
  // Server: done ends the stream without its C row.
  { ...followed, name: 'empty-close-drops-row',
    find: "/\\ W' = Append(W, Rw(\"close\", s))", replace: "/\\ W' = W" },
  // Server: a walk that already pushed its row queues another pair.
  { ...followed, name: 'empty-definition-after-walk',
    find: 'Walkers == open \\cup iw', replace: 'Walkers == tasks \\cup iw' },
  // Server: the model row is put ahead of the pairs that its walk queued.
  { ...followed, name: 'empty-model-row-jumps-queue',
    find: "/\\ W' = Append(W, Rw(\"model\", t))", replace: "/\\ W' = <<Rw(\"model\", t)>> \\o W" },
  // The same two faults, on the drained corollary.
  { ...drained, name: 'empty-drained-definition-after-walk',
    find: 'Walkers == open \\cup iw', replace: 'Walkers == tasks \\cup iw' },
  { ...drained, name: 'empty-drained-close-drops-row',
    find: "/\\ W' = Append(W, Rw(\"close\", s))", replace: "/\\ W' = W" },
];
