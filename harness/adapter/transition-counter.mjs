export const transitionPositions = 10;

export function makeTransitionCounter({ react, reconciler, scheduler }, host, root, emit) {
  let next = 0;
  const advance = () => {
    let lane;
    react.startTransition(() => { lane = reconciler.updateContainer(null, root, null, null); });
    const previous = Math.log2(lane) - 8;
    if (!Number.isInteger(previous) || previous < 0 || previous >= transitionPositions) {
      throw new Error(`Unexpected transition counter lane: ${lane}`);
    }
    host.drainMicrotasks();
    next = (previous + 1) % transitionPositions;
    return previous;
  };
  return {
    seek(position, previousCaseAllocated) {
      emit.suppress(() => {
        if (previousCaseAllocated) {
          reconciler.updateContainerSync(null, root, null, null);
          host.drainMicrotasks();
          advance();
        }
        while (next !== position) {
          const expected = next;
          if (advance() !== expected) throw new Error('Transition counter did not advance by one');
        }
        scheduler.unstable_flushAllWithoutAsserting();
        host.drainMicrotasks();
      });
    },
  };
}
