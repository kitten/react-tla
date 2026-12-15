# Byte slicing for the four record-yield returns

This Q69 ruling closes one **word/blocks/slicing** cell each in LLPs 0152–0154,
only for the four exact B18 profiles in the
[owed return runbook](../../llp/0152-flight-iterator-record-yields-scalar-return.explainer.md#q69-ruling-for-llps-01520154) and the bounded cuts
below. The two LLP 0153 profiles share one family cell. This evidence
does not extend the terminal, surplus, attachment/callback, completion
or composition/Q61 cells.

## Producer and transport seam

Use the existing production webpack Node capture entry point and React
pin. It renders the one-hint root, one successful record yield and the
scalar, inline record, long-field record or long-text return from B18.
The capture starts with `:HD…\n`, `1:x\n` and the root model at 0.
The item job publishes the pair `2:T556,` plus its 1366-byte body, then
the row at 1 referring to 2. The return job publishes the optional pair
`4:Taac,` plus its 2732-byte body, then the writer at 3 and `1:C"$3"\n`.
The long-field record and long-text writers differ even though both
refer to definition 4. The producer order is checked by byte equality
against each exact captured word.

The normalized producer side is the B18 configuration with its
`SurplusRelation` checked in isolation. Its word relation checks FIFO
submission, intact adjacent pair components, and a complete-row read
prefix. The job rules of LLPs 0152–0154 give the item and return jobs
and their row roles. Here a hint or newline row is one entry, and each
text header and body is one two-component entry, not two parser rows.
Neither the job nor the pair is a promise about the size of a Node
`data` event. The model's normalized `View=8`, byte classes and
nondirect entries are not the physical byte counts or write boundaries
of the production capture.

For the byte check, encode each normalized entry as its literal wire
row. Availability may advance by one complete entry. A normalized
flush releasing multiple entries can advance availability several
times before any receive. This abstraction forgets the internal host
writes and pressure schedule. It does not require a consumer slice to
end at an availability boundary. The replay is of captured bytes, not
a test of producer pressure or delivery before the flush returns.

## Byte partition bound

[FlightRecordYieldSlices](../../tree/l4/flight-wire/FlightRecordYieldSlices.tla)
partitions each exact word into atoms. Keep each framing byte as its own
atom, including the colon, text tag, individual hexadecimal digits,
comma and newline. For a newline body, retain the first byte and the
end. For each text body, retain cuts after its first two bytes, just
before its last byte, and after its last byte. The remaining body runs
carry their exact widths. The return's first and last interior cuts
split a UTF-8 encoding of `é`.

At those landmarks the model covers all nonempty contiguous FIFO
slices up to the available prefix, allowing any subset of landmarks
as cuts. Grouping body bytes into an atom is valid for this bound
because no allowed slice ends within the atom. Newline bodies contain
no delimiter and length bodies only decrement the remaining byte
count. Framing is scanned independently of the expected row-end
table. The parser state persists across slices. Only complete rows
add an ID, tag, body length and ending position to the dispatch
prefix. The check also requires the partial text header or exact
remaining body count at the relevant landmarks.

For source correspondence, the pinned `processBinaryChunk` retains the
partial ID, tag, length and buffered body slices between invocations.
For the captured tags, adding contiguous bytes to that state without
crossing a row end does not dispatch. At a newline or at exhaustion of
a nonempty length row, it dispatches the assembled body and resets
the framing state, then continues in the same slice if bytes remain.
Thus the future framing state depends on the received prefix, not its
earlier cut pattern. The TLA+ model abstracts body contents to lengths.
The public `createFromNodeStream` replay checks the actual decoded
bodies with the pinned build's row probe. It tests each landmark edge
in a full replay with a contiguous prefix and suffix, then tests
taking every cut in one replay. It checks no premature dispatch,
ordered coalesced dispatch, root acquisition and a separate EOF.
It does not issue new iterator demand or test callback timing.

| Return | Bytes | Landmarks | Source edge replays |
| --- | ---: | ---: | ---: |
| Scalar | 1461 | 42 | 861 |
| Inline record | 1470 | 42 | 861 |
| Record with long field | 4211 | 53 | 1378 |
| Long text | 4202 | 53 | 1378 |

No arbitrary endpoint, malformed byte stream, empty text row, alternate
host pressure schedule, or other author or renderer is certified.

## Reproduce

Use prebuilt pinned React artifacts and everystate 0.4.7. Run the
normal-suite slice check and its registered controls, the normalized
word check, and the pinned source replay.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightRecordYieldSlices
pnpm --config.verify-deps-before-run=false --offline flight owed-returns -- --record-yield-word <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight record-yield-slices-source --mode production -- <pinned-.react-dir> <native-everystate>
```

The byte state graph exhausted at 22,072 generated and 1,330 distinct
states. The normalized graphs exhausted at 102,252 generated and
40,589 distinct states each for scalar and inline record, and 140,162
generated and 50,337 distinct states each for long-field record and
long text.

Forgetting partial text-header state violates the prefix check.
Exclusion controls require reachable cuts in a text header, item or
return payload, a receive that dispatches multiple rows, and a state
with the whole word consumed.
