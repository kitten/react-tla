# Node writable evidence for LLP 0137

LLP 0137 B5 uses Node v24.12.0 source, not an observation of the local
Node. The file is the `writable.js` sealed for LLP 0124 (SHA256
`5b03c9a8f565263441829ddb36915c79c5a5454dcce15b047a7ea781753facb7`).
LLP 0125 records that seal's SHA256SUMS digest.

- Public `write` calls the internal `_write`. In byte mode it converts
  a string with the default UTF-8 encoding and a typed array to a
  buffer, then calls `writeOrBuffer`. It does not throw for a string
  or typed array with no encoding argument. Writing after `end` or destruction returns an error
  without throwing. See [writable.js, lines 451–509](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/streams/writable.js#L451-L509).
- `writeOrBuffer` adds the chunk length to the outstanding length,
  starts the sink or appends the chunk to the FIFO buffer, and then
  returns whether the length is below the high-water mark or zero, and
  the stream is not destroyed or errored. A `false` sets need-drain.
  See [lines 546–583](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/streams/writable.js#L546-L583).
- `onwrite` subtracts the finished length and services the buffer in
  order. A completion inside the sink call defers `afterWrite` to a
  next tick. `afterWrite` emits `drain` only with need-drain, zero
  outstanding length, and neither ending nor destroyed. See
  [lines 613–718](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/streams/writable.js#L613-L718)
  and [lines 742–794](https://github.com/nodejs/node/blob/v24.12.0/lib/internal/streams/writable.js#L742-L794).
- The [Node Writable API](https://nodejs.org/download/release/v24.12.0/docs/api/stream.html#writable_writechunk-encoding-callback)
  documents the high-water mark return and `drain`.
