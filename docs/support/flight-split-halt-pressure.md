# Node writable evidence for LLP 0124

The environment proof uses Node v24.12.0 source, not an observation
of the local Node used to run repository checks.

- A plain Writable implementing the documented successful
  `stream._write` callback owns FIFO completion. The internal
  `_write(stream, ...)` wrapper called by public `write` normalizes
  chunks before that sink method runs. With default string decoding
  the wrapper converts UTF-8 strings to buffers. A separate byte-mode
  branch normalizes the typed staging view to a buffer independently
  of the string-decoding setting. Then `writeOrBuffer` adds the chunk
  length, invokes or queues the write,
  then computes the return from the current length and high-water
  mark. Zero length is explicitly true. onwrite subtracts the finished
  length and services queued writes. afterWrite emits drain only with
  need-drain, zero outstanding length, and neither ending nor destroyed.
  It clears need-drain first. See [Node Writable API](https://nodejs.org/download/release/v24.12.0/docs/api/stream.html#writable_writechunk-encoding-callback)
  and [writable.js, lines 458–508 and 543–704](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/streams/writable.js#L458-L704).
- The callback boundary can perform the V8 microtask checkpoint before
  invoking the tick callback. In the tick loop, Node drains pending
  next ticks and runs the microtask checkpoint, repeating if new ticks
  were queued there. A next tick scheduled *inside* a running microtask
  does not preempt that checkpoint. Thus first-pass write service via
  next ticks can beat the Flight flush immediate, not the halt job
  from the same checkpoint. See [callback.cc](https://github.com/nodejs/node/blob/v24.12.0/src/api/callback.cc#L145-L188)
  and [task_queues.js](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/process/task_queues.js#L56-L99).
- Immediate callbacks are processed in creation order in a batch.
  An immediate scheduled from an immediate callback goes in the next
  iteration. Thus completing a write with an inner immediate guarantees
  it does not complete before the already queued Flight flush in the
  outer immediate's batch. See [timers API](https://nodejs.org/download/release/v24.12.0/docs/api/timers.html#setimmediatecallback-args)
  and [timers.js](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/timers.js#L454-L521).
