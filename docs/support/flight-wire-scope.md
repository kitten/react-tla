# Plan 9 wire scope replay

[Q52](../../llp/0003-sources-and-rulings.explainer.md#q52) qualifies the [public INV-WIRE contract](../../llp/0090-flight.explainer.md#b1-wire-composition-covers-the-successful-strong-reference-slice)
for backing-buffer identity only. This replay checks the loss recorded
in R-082 and an ordinary record alias loss outside Q52, recorded in
R-083. The existing Suspense fallback, partial reveal and bounded schedule
checks are unchanged.

Run `pnpm flight wire -- .react/flight-wire-scope/q52/replay`. For each
target and mode the JSON report contains the captured main-stream bytes
in `scope.binary[*].wireBase64` and the authored and two decoded
observations. The pin is `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The release is React, React DOM and webpack Flight 19.3.1. Both use
webpack Node and an empty manifest. The existing wire fixture reports
pin instrumentation and all four runs record bundle SHA256s.

## Backing-buffer identity (R-082)

| Case | Authored shared backing / sees write | Decoded shared backing / sees write |
|---|---|---|
| Shared buffer | true / true | false / false |
| Detached control | false / false | false / false |
| Shared buffer, changed second byte | true / true | false / false |

In all four runs the first two cases have the same complete main-stream
bytes (hex below) and decode alike. Both the original byte word sent in
one write and its one-byte fragmentation reproduce the loss. No rows are
forged, dropped, or moved for this counterexample.

```text
313a41322c0aff323a56322c0aff303a7b22627566666572223a222431222c2276696577223a222432227d0a
```

The bytes contain `1:A2,`, two bytes, `2:V2,`, two bytes, then the root
model with references `$1` and `$2`. In each binary payload `0a` is data,
not a row boundary. The changed-byte control changes the two payloads
and the decoded byte values. Q52 permits the backing identity loss but
does not equate different byte windows.

## Ordinary record identity (R-083)

With either a shared record or two distinct equal records under the
ordinary string keys `left:fruit` and `right:fruit`, all four runs emit
this complete row (followed by LF):

```text
0:{"left:fruit":{"label":"pear"},"right:fruit":{"label":"pear"}}
```

Each decoder returns distinct records under both deliveries. The
changed-field control replaces the right-hand label with `plum`,
changing both the bytes and the decoded observation. The reports
store these three rows in `scope.recordAlias`. Neither input contains
binary views. This refutes full round-trip under Q52 without invoking
a loose definition of legal arrival order. See
[LLP 0093 B7](../../llp/0093-flight-wire.explainer.md#b7-round-trip-still-requires-ordinary-object-identity).

## Other controls

The graph control separately observes a
self-cycle, shared references and a distinct equal-looking record, Map
key and Set member identity, a promise resolving to the shared object,
and special scalar values. The stream control observes two distinct
yields and the async iterator's return. Reversing the source yields
changes the observation without constructing an illegal stream order.

The positive observations apply only to their inputs. They do not prove
a total Q18 encoder or the general legal-order convergence conjunct. The bounded string/strong-thenable
TLA properties still check only their original grammar.

## Completed programs and collection identity

Compare completed runs of the same designated consumer program, including
every serviced outcome. A partial consumed cut qualifies only if that
program ends there. [R-094](../../llp/0098-flight-wire-constructors.explainer.md#r-094) records the comparison.

[R-093](../../llp/0096-flight-wire-collections.explainer.md#r-093) records two pinned Map/Set failures where the
same authored collection decodes with a different alias partition under
legal publication orders. Those aliases remain in the comparison. The
failure allowance applies only to the exact audited pairs.

In the exact shared Blob/FormData root covered by [R-096](../../llp/0245-flight-native-constructor-row.explainer.md#r-096),
early demand leaves both repeated slots null after clean EOF. Post-EOF
demand preserves both aliases. That completed comparison retains both
slot values. In the audited ordinary FormData constructor path, the
reader generates the File name `blob` and a receive-time
`lastModified`. [R-097](../../llp/0245-flight-native-constructor-row.explainer.md#r-097) records the authored metadata
loss and retains the raw generated fields.

For the exact programs covered by [R-095](../../llp/0093-flight-wire.explainer.md#r-095), a serviced
later submission may carry the complete immutable call list to React.
The renderer uses the existing read syntax and fixed-input final-tree
comparison.
