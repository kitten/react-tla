# Plan 9 fixed-graph decoder evidence

[LLP 0093 B11](../../llp/0093-flight-wire.explainer.md#b11-committed-paths-and-object-stream-prefixes-refine-a-fixed-acyclic-graph)
explains the source simulation and dependency rank. The two finite
FlightWireDecoder configurations give the checked evidence listed below.
The relation beyond these fixed profiles remains open.

| Config | Distinct states (tla-ts and TLC) | Shape |
|---|---:|---|
| FlightWireDecoder | 348 | A path through a retained record, a blocked first item, and an independent second item |
| FlightWireDecoder.alt | 691 | The second item has its own record dependency after the first item drains |

The four new mutants expose premature path commitment, item overtaking,
early controller close and lost demand propagation. The previous
FlightWireContract, alternate and zero-budget FlightWireCaller still
check 10,912, 376 and 1,364 distinct states respectively. FlightWireOps
retains 1,236. The ten earlier mutants remain in the same focused run.

Run `pnpm check:flight-wire <report-dir>` for the Node evidence. The
ordered fixture takes the actual newline rows from the webpack Node
producer. The first item reuses the nested object of a previously
serialized Promise fulfillment. The second is an independent array
with an own undefined position. Replay moves the model row and its
same-ID metadata, if present, as a group, preserving the stream's
start, item and terminal ordinals. The Promise is a producer device for
obtaining the real outline and checking its identity, not a constructor
claimed by the fixed-graph model.

With the target held back, all three pending reads remain pending after
the two item rows and the close row are dispatched. Delivering the
target yields the outlined record, the array and then done, preserving
the alias to the target path. With the target already supplied the same
result is available immediately after the stream rows. In both cases
done is observed while the transport is still open. Each row order is
tested with whole groups and byte-by-byte input, including the split
UTF-8 label. These are two tests of the same graph, not a claim that
every real producer uses that graph or can emit both orders.

The four profiles are the pinned f732f2ad70f3334c7631b4cf7da413b0471521ea
artifacts and npm 19.3.1, each in development and production. The check
records artifact hashes, authored producer rows, delivery order, read
prefix, final observation and alias. The existing forward/reverse
publication and renderer-history controls run alongside these checks.
The decoder checks do not change the Q52–Q54 projections or the Q61
render-domain ruling (R-088).
