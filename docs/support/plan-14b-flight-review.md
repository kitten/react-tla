# Plan 14b review of Flight checked bounds

The [Plan 12 review](plan-12-ruling-review.md) supplies the earlier
temporary dispositions. This recheck compared the landed configurations,
finite search records, adapter boundary and pinned decoder implementation.
State counts below are distinct Everystate 0.4.7 states from the checked
[ledger](plan-12-bound-evidence.ndjson). Each finite search earns final Q69
credit within its stated premises. Plan 14b reran 18 of the named profiles
and their 128 targeted mutants. All profile counts matched and each mutant
failed at its designated property. The remaining correspondence items are
listed for Q4 end review.

| Ruling | Final checked scope | End-review items |
| --- | --- | --- |
| R-103 | Row 59 starts from a supplied reservation (3,962 states). Row 61 checks acyclic writer transfer (48 and 25 states). Rows 64 and 73 check abstract outcomes and lifecycle inputs (3,330 and 240). Row 74 checks ordinary and envelope transports separately (36, 1,134 and 144,896). | Public-author reachability, a cyclic writer route, producer chunk admission, the Node prelude and a joint mixed-program observation. |
| R-104 | Rows 65 and 66 retain the fixed empty-text, empty-view and error programs (990, 221 and 35). Row 69 retains the successful LLP 0257 default and admitted BYOB profiles. | Direct-view header cuts, repeated terminal reads and fulfilled-byte error offsets remain under R-101/R-102. Row 70 remains blocked under R-100 and earns no positive model or public correspondence credit. |
| R-105 | Successful relay, separate conceptual dispatch and service, and archived rejecting profiles. The landed framing and two callback models contribute 100, 43,614 and 64,140 states. | Final-empty dispatch and agreement with wider producer/writer/service histories and rejecting renderer bridge. Q64/Q65 remain enrolled failures. |
| R-106 | The finite registered-home profiles in the [producer review](flight-q69-producer-dispositions.md) stand. Binary owner, metadata and joint production searches reach 10,519, 4 and 721,345 states. | Fresh-owner registration, unregistered constructors, shared-slot agreement, metadata from the authors and jointly rejecting publication. R-093/R-096 remain enrolled failures and R-097 retains observation-only status. |
| R-107 | Ordinary reply (20), multipart (4), value-domain reply (21), invocation (1,183), and form program (3,600). The form model begins with a resolved action. | End-to-end public pre-hydration selection and destination rendering for a real submission. Binding-specific manifest resolution remains excluded under Q18/Q73. |

## R-104 Row 70

The public Node path sends each `data` chunk to `processBinaryChunk`
(`packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:79–84`).
At the pin, `ReactFlightClient.js:6287–6335` passes a view for a byte
payload ending at the chunk boundary or a partial payload continuing into
the next chunk. Enqueue can detach its backing buffer. The same file at
5484–5511 can retain an incoming buffer for aligned typed-array payloads
and at 5877–5886 can retain the original unsigned-byte chunk. A prior live
view of that allocation therefore invalidates the exclusive-storage premise.
The same-process copy path at 6167–6169 does not supply a public Node
contract. Neither the general Node wrapper nor the admitted runtime harness
guarantees frame-aligned delivery of fresh allocations.

The landed [LLP 0259](../../llp/0259-flight-paired-stream-isolation.explainer.md)
records two 156-byte producer words, 105 abstract orders and a historical
243,750-state search. That search erased buffer ownership and individual
default-read segmentation, and its executable profile is outside landed
ancestry. Historical isolated replays cover the captured words. The missing
evidence is an admitted public path enforcing isolation at the parser
callback and a paired trace of both complete default drains on that path.
Retain the obstruction at end review per Q70. The checked schedules for
the other R-104 rows earn their own finite credit.
