import { parentPort } from 'node:worker_threads';
import { check, TlaError } from 'everystate';

// Runs everystate's synchronous check for src/models/engine/model-check.mjs. One
// worker serves every call, so a check does not pay for a new thread.
parentPort.on('message', ({ id, input }) => {
  try {
    parentPort.postMessage({ id, out: check(input) });
  } catch (error) {
    parentPort.postMessage({ id, error: { message: error.message, exit: error instanceof TlaError ? error.exit : undefined, kind: error instanceof TlaError ? error.kind : undefined } });
  }
});
