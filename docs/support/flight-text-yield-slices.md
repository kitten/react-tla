# Byte slicing for the shared direct-text yield returns

This Q69 ruling closes one bounded word/blocks/slicing cell shared by
LLPs 0145, 0147 and 0148. Use only the three existing five-call profiles
of the [direct-text yield bound](../../llp/0145-flight-iterator-scalar-return.explainer.md#q69-finite-ruling-for-llps-0145-0147-and-0148), with
React `f732f2ad70f3`, webpack Node production and one reader. This check
does not extend terminal, surplus, callback, completion or Q61 claims.

## Word and publication

The pinned capture has the DNS hints for `example.test` and
`second.test`, the stream start at 1, the root at 0, the two direct
text rows at 1, the optional return text definition at 3, the writer at
2 and `1:C"$2"\n`. The first yield has header `1:T1000,` and 4096
UTF-8 bytes. The second is exactly `1:T0,` with no body. The optional
definition has header `3:Taac,` and 2732 UTF-8 bytes. The writers are
`2:42\n`, `2:{"leaf":42}\n`, and `2:"$3"\n` respectively.
The replay asserts byte equality with the independently assembled word
for each profile.

Keep the existing normalized producer evidence from LLPs 0145 B3 and B5,
0147 B3 and B5, and 0148 B4–B6. For the same bound configs, check
`SurplusRelation` in isolation. The scalar invariant is `WordRel /\ ReadRel /\ ReturnClientRel`.
The record and text invariants use `ZRel`, which is
`SRelTransport /\ SRelRead /\ ClientRel`. The transport and read
conjuncts check FIFO order, intact submitted blocks and a complete-block
read prefix. Each run checks its client conjunct too. That normalized read is not pinned parsing. In particular,
`Chunks` represents the second yield as a header and a zero-byte
content component of a single entry. The regular entries are start,
root, nonempty text pair, empty text pair, optional text definition
pair, writer and C. The writer and C are separate entries, as is the
optional definition. This check does not equate the normalized hint
placement, `View=8`, byte classes or pressure samples with physical
Node write sizes or a particular pressure schedule.

The byte model uses the exact captured hint and regular-entry order.
It advances an availability watermark by complete entries, with any
number of advances before a receive. An available prefix is an
abstraction of released entries, not a claim about Node data events
or publication under pressure. Every nonempty contiguous slice
ending at a landmark within that prefix can be received. In particular,
the model allows the empty pair to be fully available with nothing
from the successor yet available.

## Exact landmark bound and source replay

[FlightTextYieldSlices](../../tree/l4/flight-wire/FlightTextYieldSlices.tla)
reuses the record-yield model's framing and atom rules for the common
cases. The cut set is zero plus the end of each individual framing
byte, including every length digit, comma and newline. For each
nonempty newline body keep the end of the first byte and the end of
the body. For each nonempty text body keep offsets 1, 2, length minus
1 and length relative to the end of its header. The remaining body
runs have their exact widths and contain no internal allowed cut.
The text-body cuts include cuts inside UTF-8 encodings of `é`. For
the empty text body there is no extra atom or cut. In all profiles
the ending offset of its header is 4193 and the next landmark is
4194. The latter includes the first ID digit of the writer for
scalar and record, or of the definition for long text.

The model exhausts all receives among these landmarks and the
availability advances. It checks the ordered dispatch prefix and
partial framing at the relevant cuts. The fourth field in each
dispatch tuple is the earliest received offset permitting that
dispatch. For nonempty rows it is the end offset of the completing
byte. For the empty row it is the later, unconsumed lookahead byte. In pinned
`processBinaryChunk` (ReactFlightClient.js:6188), the comma sets the
length-body state. The next loop iteration runs only if a byte
remains. With zero length it dispatches and resets while leaving
the input cursor on the successor's first ID byte. This holds
whether the successor byte is in the same slice or a subsequent
one. At other cuts the framing and buffered body bytes reflect
the received prefix regardless of prior slice boundaries. A
nonempty text body dispatches at exhaustion of its byte count, and
a newline row dispatches at its delimiter.

The public `createFromNodeStream` replay checks decoded row bodies
in addition to IDs, tags and order, using the row probe in the pinned
production build. Each increasing pair of landmarks is replayed as
an edge with a contiguous prefix and suffix. A separate replay takes
every cut. In each replay the checks include the exact newly
dispatched rows after every slice, root acquisition and separate
EOF. No new iterator demand is issued. The model exhausts paths,
whereas native replay checks the exact bytes and dispatch on edges
and the all-cuts path, not every partition as a separate replay.

| Return | Bytes | Landmarks | Native edges | Normalized generated / distinct |
| --- | ---: | ---: | ---: | ---: |
| Scalar | 4206 | 48 | 1128 | 343069 / 124196 |
| Inline record | 4215 | 48 | 1128 | 343069 / 124196 |
| Long text | 6947 | 59 | 1711 | 499893 / 163982 |

This does not certify arbitrary byte endpoints, alternate words,
malformed input, other authors, renderers or Node pressure schedules.

## Reproduce

Use lock-matched dependencies, the pinned instrumented production build
and native everystate 0.4.7.

```sh
pnpm --config.verify-deps-before-run=false --offline check --only FlightTextYieldSlices
pnpm --config.verify-deps-before-run=false --offline flight owed-returns -- --text-yield-word <new-report-dir> <native-everystate>
pnpm --config.verify-deps-before-run=false --offline flight record-yield-slices-source --mode production -- <pinned-.react-dir> <native-everystate> --text-yields
```

All three normalized graphs exhausted. The slicing graph exhausted at
20,761 generated and 1,171 distinct states.

The three fault mutants forget a partial header, dispatch the empty row
on its comma, or swallow the successor ID byte. Each violates
`SlicePrefix`. The independent exclusion controls each violate
`ExcludeSliceWitness`. They witness a partial length header, interior
item and return payloads, the empty header without an available successor,
the first successor byte of each role, coalesced dispatch, and receipt of
the whole word.
