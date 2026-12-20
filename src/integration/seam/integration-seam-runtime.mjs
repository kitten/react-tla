import { check as typedCheck } from 'tla-ts';

export const limits = Object.freeze({ states: 5000, transitions: 50000 });

// tla-ts has process-local checker state. Queue just the typed checks so
// concurrent callers can safely interleave separate product searches.
let idle = Promise.resolve();
export function serialCheck(input) {
  const result = idle.then(() => typedCheck(input));
  idle = result.then(
    () => {},
    () => {},
  );
  return result;
}
