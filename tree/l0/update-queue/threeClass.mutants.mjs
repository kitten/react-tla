export default [
  {
    name: 'discard the second deferred class on sync interruption',
    file: 'updateQueue.ts',
    module: 'UpdateQueueThreeClass.tla',
    config: 'UpdateQueueThreeClass.cfg',
    property: 'ThreeClassUpdates',
    find: 'export const discard = () => {\n  if (!rendering) return;',
    replace: `export const discard = () => {
  if (!rendering) return;
  if (pending.some((u) => u.lane === "sync") &&
      curBaseQueue.some((u) => u.lane === "deferred-1")) {
    curBaseQueue = curBaseQueue.filter((u) => u.lane === "deferred-1" || u.lane === "sync" || u.lane === "none");
  }`,
  },
  {
    name: 'three classes require the drained screen to equal history alone',
    file: 'updateQueue.ts',
    module: 'UpdateQueueThreeClass.tla',
    config: 'UpdateQueueThreeClass.cfg',
    property: 'ThreeClassUpdates',
    find: 'return adjustments.length > 0 &&',
    replace: 'return false &&',
  },
];
