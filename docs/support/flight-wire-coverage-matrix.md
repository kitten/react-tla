# Plan 9 round 3 coverage matrix

Baseline `fdbd0a648b43ee0a43c691be86dee8b811b4c149`. Use the
[schedule relation and quantifier](flight-wire-all-orders.md), the
[Q18 inventory](../../llp/0093-flight-wire.explainer.md) and
[Q61–Q63](../decisions.md). Fix the binding, mode, configuration, authored
input and external outcomes before comparing schedules. An abort cut, a
stream's consumed cut, and an iterator's reservation frontier are not
automatically fixed by those choices. The table records what happens
when a local proof needs such a cut. It does not add it to Q62.

The rows are an obligation partition by **role**, not disjoint classes
of inputs. A mixed input incurs every applicable row and the joint
refinement obligation. In particular two leaf proofs do not cover
their union when either changes the other's writers or observations.
“Missing” is the first unsupported inference at that boundary, not a
claim of illegality or a failing runtime test.

## Delivery and evidence keys

- **W** means all consecutive nonempty FIFO partitions of each complete
  produced word, with the corresponding end, appropriate Buffer
  ownership and the stated demand/service. It does not move logical
  rows. **P** means W for every word from the particular certified
  producer, with only its actual publication choices. **L** means a
  fixed-instance logical occurrence relation with explicit own-handle or
  dependency constraints. Use L as a decoder abstraction only, not a
  reachability witness for alternate producer words. **D** means FIFO
  per configured channel with legal interleavings, not independent
  close on every channel. **I** means interrupted transport, not W.
- **Across words** means equality of the stated projection for all
  legal completing pairs in the named proof domain. **Local** means
  conditional constructor, adapter, or fixed-instance theorem.
  **Evidence** means an audited observation or regression, not universal
  coverage. **Open** means no complete application of the theorem.
- A physical occurrence is identified by channel, ID, ordinal and
  role, not by payload equality. Task slots, constructor destinations,
  authored identities where justified, and handle ordinals are logical
  owners. Auxiliary definitions provide inputs, never additional
  observable outcomes. The same physical ID may represent different
  roles in different responses. Where roles or identity lack a common
  certificate the table says so.

## Coverage by producer and observed role

| Fixed authored inputs and outcomes | Occurrence, writer and identity across words | Legal delivery | Actual completion and projection | Covered proof or evidence | First missing concrete premise |
| --- | --- | --- | --- | --- | --- |
| Inline null, Boolean, number (including special values), undefined, escaped text, bigint | Model destination owns the token | W, or P with the ordinary producer certificate | SameValue or code units, with record own presence and array indices distinct | LLP 0099 and LLP 0107 | Broader placements and configurations |
| Ordinary valid native Date and registry symbol | Date allocation belongs to the materialized result or container slot. A symbol key reserves an import-priority model recipe, which can arrive after a reader | P in the pinned main-production ordinary DAG of LLP 0133 | Date epoch and decoded alias partition separately. Registry key identity, own fields and results after immediate or delayed service | [LLP 0133](../../llp/0133-flight-date-symbol.explainer.md) proves completed-pair equality and separately derives authored Date alias loss | [R-092](flight-date-roundtrip.md) qualifies authored shared Date identity across distinct ordinary production slots only. Invalid Dates, element sentinel placement and other producer profiles are not certified |
| Addressable plain record/dense array DAG, ordinary leaves and successful native Promise fields, fixed fulfillments | Root and distinct Promises own model results. Authored allocations name aliases even if first address or ID moves. Same-row patches read ready identity only. Handles share their own sites, independent of result readiness | P with LLP 0100 framing derived by LLP 0107 (production), LLP 0113 (development warnings) or LLP 0114 (inline timing with the host cut), or proved independently for each word | Demand root and designated results, with all reachable writes ready. Ordered paths, retained aliases, own fields in the admitted family, results by handle | End-to-end across words and projected authored round trip, LLP 0112 composing LLP 0107 with the decoder leaves. Late demand, early demand and swapped settlements are controls | All-mode framing or an alternative refinement outside the resource profile. Outside the addressable walk, registration and writer correspondence, not a blanket waiver under Q53 or R-087 |
| Nonempty plain text at root or in one native Promise field, successful | Ordinary model owns result, inline text or fresh definition supplies its scalar. No direct ordinary length-result in these placements | P, with representable UTF-8 length if outlined | Model result observed, including after normal end. Code units for inline text and scalar Unicode on raw UTF-8 branch | LLP 0106 role classification and LLP 0107 composition. Direct stream text is a different role | Classify broader direct ordinary placements and prove full string semantics outside the scalar raw-text branch |
| Native ArrayBuffer and all Q18 typed views/DataView, including empty windows, success | Fresh definition supplies native value, repeated reference reuses it. Logical allocation distinct from backing offset and from equal-byte allocations. Ordinary task model owns result where proved | W for framing, P for LLP 0107 and direct authored Uint8Array root/one Promise placement under their premises | Committed demanded values, type, window and explicit path aliases. For zero bytes, actual dispatch needs following input at comma cut | LLPs 0097, 0099, 0100, 0107. Q52 omits only backing edge for round trip | Inventory all routes that can name or reserve a definition before install. Prove role and later nonempty input for any additional empty placement rather than deriving either from EOF |
| Addressable acyclic Map/Set with fixed iteration lists and successful ordinary results | Ordered pair/member lists are input outlines. Constructor owns destination. Aliases into outlines name authored objects, not constructor input-list identity. LLP 0097 adds stable binary leaves | P for qualifying authored walks, W within a walk, fixed acyclic writer refinement | Completed lists before constructors; demand relevant results. Ordered iteration, key/member identity and distinct equal allocations | Across qualifying words LLP 0096, extended by 0097 under its premises | Prove address and writer DAG (or provide separate dependency proof) for other nesting, sharing and late writers |
| Main-only production closed-outline mixed ordinary/Map/Set DAG | Authored Promise, binary, text and collection charges cover private lists as well as result walks. The constructor writes its canonical slot, not the input outline. Later aliases reuse that slot | P for every completing schedule of an independently admitted author under the LLP 0107 production configuration | Ordered fields and iteration, scalar/native payloads, result owners and reflected aliases across ordinary and collection paths, including served demand after EOF | LLP 0117 joint reservation/framing and writer certificate, with separate scoped authored inverse | Open-ancestor outline reads, local constructor aliases and direct handle keys/members lack this proof. Other constructor and ancillary roles still need a certificate |
| Native Blob and FormData, fixed contents, successful part reads and allocations | Blob type and ordered parts, FormData ordered entry recipe. Constructor at destination, not input allocation. Fresh separate authored values in the lemma | W plus admitted part/service order. Across words requires role certificate such as LLP 0104 | Demand constructed value. Type and concatenated bytes, ordered names including duplicates, strings versus files, file MIME and bytes | LLP 0098 local content, LLP 0100 mixed fixture, LLPs 0101–0104 for designated fresh Blobs | Shared constructor identity and full native File observations are not certified. Generated file metadata needs an observation/correspondence account, not silent omission |
| Error as data, mode and authored metadata fixed | Development outline and constructor destination versus production generic Error token. Not a terminal E outcome. Repeated Error sites require identity correspondence | W in existing controls. P not certified generally | Demand revived Error; mode-specific content/diagnostics and admitted aliases, not error callback time | LLP 0093 B8 and R-084 round-trip evidence | Constructor/writer and alias certificate across words, including development cause, aggregate and diagnostic prerequisites |
| Synchronous self-iterator with fixed finite yields, successful | An outline stores the dense input and the enclosing field owns the retained cursor. The synchronous return is not encoded | P for the main-only production closed ordinary walk of LLP 0131, W for the audited mixed fragment | Actual early or late drain through first done, with order and both directions of alias correspondence at admitted sites | [LLP 0131](../../llp/0131-flight-sync-self-iterator.explainer.md) source proof. LLP 0093 inventory and LLP 0100 mixed fixture remain separate evidence | Broader placements and writer families, context, string input and configurations beyond the certified self branch |
| Distinct synchronous iterable with fixed finite scalar or already addressable object yields, successful | The inlined dense array is owned by the root field. A later alias reads that array. The snapshot provides no first object address and the synchronous return is not encoded | P for the pinned main-only production unkeyed byte-input walk of LLP 0132 | Early or late completed root and actual native array drains, own indices, alias preservation and reflection including the iterable field | [LLP 0132](../../llp/0132-flight-sync-distinct-iterable.explainer.md) source proof | First-seen object yields without an independent home, broader placements and writers, context, string input and other configurations |
| Nested strong reservation, success after suspension, competing ordinary path | Reserved slot persists; forwarding points at the winning allocation, not a copy | P only for certified B13 placement, plus W; model varies installation separately | Both strong lookups finish and later reuse selects same array | LLP 0093 B12–B13 source case and finite controls | Stable reservations across other context, early dedupe, lazy and retry paths |
| Self-row patches, simple and root-branched cycles, closed multi-cycle petals and off-root side debt | Within a fixed graph, shell identity and unique destinations. For cuts the selected path must read only ready slots and each debt retains its handler | L under the respective fixed-graph hypotheses, W for genuine words. Reversing authored traversal is not a fixed-input producer-order witness | Same-row publication after patches; cyclic closure after required writes and drain. Root Promise notice is insufficient with off-root debt (R-091) | LLP 0093 B11, B14–B16 local source arguments and bounded cycle regressions | Common authored instance across general producer choices; exact handler-to-shell and listener-to-debt mapping outside the audited cuts |
| Deferred path into a constructor or lazy successor, fixed demanded writers/outcomes | Distinct reader destination, writer and cursor. Moving wait does not pay debt | L for model; W for the acyclic control | Required writer committed before selection; observe demand after all migrations and writers drain | LLP 0093 B17 acyclic control and abstract transfer invariant | Concrete handler-aware simulation of arbitrary lazy/transferred and cyclic debts, including reentrant or ordered effects |
| Native Promise rejection with an explicit ordinary per-slot error, fixed outcome | Task slot owns one E result. Mode-specific error token supplies reason, not an authored Error-as-data constructor | P under audited task producer/receipt shape plus W | Pending or late subscription actually rejects from retained result, not missing-slot close | LLPs 0091–0092 and 0108 give ordinary ownership and retained rejection; abstract terminal-class agreement | General cause/payload/identity and dependencies outside the explicit per-slot path |
| Accepted request abort, fixed prepared/outstanding partition for the local lemma | Prepared results retain owners. Outstanding results keep original slots, each with an abort outcome. Shared error definition is a dependency, never an extra result | P at server boundary, W assumed for conditional client adapter. Public fixture uses FIFO producer writes and normal end | Compare kept results and aborted subscriptions, pending and late. The fixture distinguishes the authored digest from EOF and retains the published root literal | LLP 0108 B5 conditional service and public evidence for one unresolved Promise field. LLPs 0091–0092 separate endpoints | General concrete same-slot grant, retention and waiter service, then classify whether compared producer choices preserve the partition and full error observations |
| Lazy, arbitrary thenable, weak status and suspended component outcomes | Ordinary strong task slot is not a general certificate for feature-gated weak/lazy handles or contextual retries | W/P when produced, no general certificate | Designated fulfilled/rejected result or legitimately retained non-settlement; missing service is not proof of the latter | LLP 0093 source inventory and successful cases, LLP 0090 boundary | Classify enabled roles, trace writer/retention at normal and partial close and prove outcome and aliases under demand |
| Successful object ReadableStream, audited plain Blob/view first item, direct text/view second item; also one direct nonempty text control. [LLP 0163](../../llp/0163-flight-stream-ready-successors.explainer.md): one LLP 0101 head at any ordinal with any finite number of ready ordinary items before and after it (direct well-formed text or view, or fresh unshared plain record/dense array trees with null, Boolean, finite number, well-formed string and fresh view leaves), then normal C. LLP 0163 B7 `OSR-D`: the same class with only direct well-formed text or Uint8Array items after the head, in the `NODE_DEV` webpack Node server and client, main only, console replay off, no authored ledger use and no authored ledger tag in any admitted row | Start installs handle, item ordinals own distinct offers, local C owns terminal. Writers belong to item/Blob destinations. Direct item is not an ordinary result; C supplies later bytes for empty direct item. In LLP 0163 the next nonempty input completes an empty direct item, and a zero-length view definition completes no later than its own nonempty model row. In B7 the timing `D` row at the Blob ID, the `R` debug attachment and the `C` pending decrement do not touch controller order | P in LLPs 0101/0103 and 0104, W/L under their own premises elsewhere. LLP 0163: P source proof only, over all admitted FIFO cuts. No reachability guarantee for each position of the head's Blob input row. LLP 0163 B7: P source proof only. The LLP 0101 development runs are a separate instance and not evidence for the class. No Q62 outcome change | Actual controller enqueue and close, then full reader drain to done. Keep item boundaries and retained aliases | Across words for certified shape; LLP 0106 direct-text control; LLP 0094 and 0093 B11 local prefix argument. LLP 0163 discharges the LLP 0094 tail proviso and the LLP 0093 B11 premise for its class, with ready successors that never wait | Retargeted tail with multiple blocked successors (a second item that can wait), other direct/final empty placements, non-addressable shared items and identity outside the certified shapes. Development limits of B7: a ready model after the head, console replay, a debug channel and split output |
| Failing object ReadableStream after fixed successful producer prefix; local reader cancel after successful close as separate action | Same ordinal owners, but controller error or local discard changes unread queue, not fulfilled reads. Reader cancel is not request abort | W/P in audited prefix shapes with their legal read/effect cuts | Reads through rejection or local done. Keep already observed prefix, not discarded items | LLP 0094 B1/B4 and LLP 0108 local proof. Success drain is not the failure/cancel projection | Fix which observations the completed comparison includes at different legal consumed cuts. Prove general rejected item model, early cancellation and producer/cancel interactions separately |
| Single-shot async generator with fixed successful items and explicit return, or audited ordinary producer error | Same-handle item ordinals and terminal own indexed slots. Return has its own writer closure. Error frontier is max(terminal ordinal, calls at receipt) | W/P under audited shapes; L for certified slots | Demand and settle indexed items and return or rejection; extras as assigned. Do not compare settlement order or wrapper identity | LLPs 0094, 0101–0103 and 0108 B6. Successful certified shape agrees across words; error law is conditional on frontier. LLPs 0126 and 0143–0154 in the [iterator family ledger](#iterator-family-ledger) | General item/return writers; classify different legal frontiers for completed observations instead of treating them as the same certificate |
| Repeatable async iterable, fixed yields/return or error | Start kind and per-reader logical indices need a mapping. Single-shot slot proof cannot establish repeatability | W in constructor controls | Per-reader result sequence, repeatability, terminal, aliases and all serviced `next()` outcomes, including late reads of retained slots | LLP 0130 gives shared storage and separate cursors for the audited family. B6–B8 show a completed-pair disagreement under Q63 | Current pinned behavior fails convergence in the audited rejecting case. Wider correspondence remains open |
| Native byte ReadableStream, fixed ordered windows, success or ordinary error | Handle ID and byte-row ordinal identify receipt; semantic observation uses concatenated byte offsets, not enqueue boundaries. Local C/E owns terminal | W, including owned split buffers, with audited BYOB demand conditions | Actual default/BYOB drains to done or observed prefix through error. Retain BYOB capability, not arbitrary read boundaries (R-089) | LLP 0094 B5–B6 local prefix/fill and LLP 0102 style offset induction. Error need not drain unread bytes | Native pending BYOB/minimum and terminal cases outside the audit, error/cancel cut comparison and wider cross-handle effects |
| Paired ordinary byte and two-item object streams, fixed success and disjoint handle/writer closures | Role edges, owned byte windows and object sites yield one certificate despite different relative publication | P on shared main FIFO, not D; LLP 0104 B3 BYOB restrictions | Observe root and handles, both actual drains and done. Product of byte word and ordered object observations | Across words LLP 0104 under joint projection. Abstract prefix product works at any finite size once the projection is proved | Joint projection with shared writers/identities, broader byte demand, active metadata, or another endpoint |
| Complete main/debug endpoints in eligible development graph, selected debug configuration and replay flag | Frame state local, response writers shared. Data value and console prerequisites need separate names. Only eligible missing diagnostic references can be replaced | D preserving each endpoint order and actual configured end predicate | Required app value publishes after inputs. Console and endpoint events are separate; LLP 0095 observes app projection | LLP 0095 local proof for fixed successful graph. Inert metadata stutters only where justified | Across-word ownership for active diagnostic dependencies and joint service with ledgers, ordinary or sequence writers. No proof of diagnostic equality from app equality |
| In-band metadata, ledger data/total, configured argument/reference dependencies | Stable roles for ledgers and dependency owners across main and auxiliary work still needed. Per-flush queue priority is not global precedence | P/D by actual configured producer steps | Observe required results, bookkeeping insofar as designated, and values that wait on them. Main end can matter to totals without paying arbitrary debt | LLP 0093 role inventory and operational relation, LLP 0095 eligible-debug subset | Per-mode reachability and unique writer/close mapping. Bundler/module loading is out under Q18, server actions/replies belong to round 4, and the empty stub supplies no temporary-reference set. These exclusions do not decide other dependency cases |
| Configured partial response, resumable or intentionally unresolved work | Pending slot identity must persist across the admitted partial lifecycle. Qualification is not established by seeing a pending handle | Per configured FIFO/end semantics, not ordinary W close behavior by default | Distinguish a designated pending result from an unpaid observation or a later resumed result | LLPs 0092, 0093 and 0108 state ordinary/non-partial boundaries, not a general partial refinement | Establish Q18 and feature applicability, close/retention rules and the designated completion predicate |
| Failed or incomplete transport if admitted by the observation under comparison | Missing occurrence has no receipt or certified producer terminal. Byte prefixes can already be visible | I, do not reclassify as complete W or infer producer reachability from a truncated control | Absent ordinary slot can reject at close; early byte prefix and late rejection are different observations. A transport failure is not a successful drain | LLPs 0092, 0098 and 0108 local distinctions and archived controls | Specify which interrupted runs have designated completed observations under the existing contract, and prove those separately if admitted |
| Exact R-088 record and two successful native Promise string slots, experimental pinned webpack Node production | Root and two original task IDs own their models. Task units add no wire writers, ledger values or drain debt | P for the exact fixed author with normal Node and FIFO service | Root and both fulfilled slots match by authored role. Under independent B5 render service, the visible primary tree is fixed | [LLP 0112 B7](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b7-adapt-the-pinned-r-088-production-fragment-with-ledgers-enabled) composes the source adapter and [LLP 0111 B5](../../llp/0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path) | Active ledger capture, writes, reuse and consumption, other builds/authors and broader renderer correspondence are not certified |
| Ordinary dense root `[p, p]` with one successful native Promise, experimental pinned webpack Node production | Root and one strong task own their models. The second position records a foreign-unit edge, buffered without a declaration, row, reservation or drain debt | P for the exact author and normal Node/FIFO service. Root then result, with all admissible byte partitions and early/late demand | Both positions expose the same retained handle. All serviced fulfillment handlers see the fixed string, including after clean EOF | [LLP 0112 B8](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b8-reusing-one-ordinary-promise-records-an-undeclared-ledger-edge) gives source correspondence only | Prove captured reuse by tracing declaration, priority emission, client installation and total completion. Active ledgers and broader authors remain open |
| Ordinary dense root `[p, d, t]` capturing the already discovered native Promise `p` in one bit ledger, experimental pinned webpack Node production | Root and one strong task own their models. The capture adds a rowless reuse unit with an `F` edge to the task unit, and no task, reservation or second writer | P for the exact authors and normal Node/FIFO service. Ledger rows precede each batch's models, are unpaid and precede close, with all admissible byte partitions | Both positions share one handle with the fixed string. The total fulfills only after normal EOF: `false` with no write, `true` with one write in the reused task | [LLP 0112 B9](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b9-capturing-an-already-discovered-promise-declares-one-empty-total) and [B10](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b10-one-write-in-the-reused-promise-task-reaches-the-capture) give source correspondence only | Other ledger kinds, multiple or nested captures, other captures before discovery, async or cache writes, forwarded totals, stopped ledger lanes, abnormal close, development builds and renderer demand remain open |
| Ordinary dense root `[d, p, t]` capturing the not yet discovered native Promise `p` in one bit ledger, `p` fulfilling with a synchronous component that writes once, experimental pinned webpack Node production | Root, the fresh capture task and its child Promise task own their models. The capture unit is the capture task's unit and the Promise unit is its child. The later bare `p` adds only an `F` edge from the root unit, with no task or reservation | P for the exact author and normal Node/FIFO service. Ledger rows precede each batch's models, are unpaid and precede close. Every flush stays below 4096 bytes, so no host `false` stops a queue | Positions 0 and 1 share one handle with the fixed string, independent of EOF. The capture reaches the write only through the child edge. The graph is final before the result row, and the total fulfills with `true` once normal EOF is served | [LLP 0112 B11](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b11-a-capture-before-discovery-owns-the-promise-task-through-a-child-edge) gives source correspondence only, with B9–B10 citation and flush corrections | Other ledger kinds, multiple or nested captures, async or cache writes, forwarded totals, stopped ledger lanes, abnormal close, development builds and renderer demand remain open |
| Ordinary dense root over `m` native Promises, `n ≥ 1` captures of them in one bit ledger and any total handles, each capture wrapper once, captures may overlap on one Promise, each Promise settling once with a string or a synchronous component that writes, experimental pinned webpack Node production | Root, each fresh capture task and each Promise task own their models. IDs are fixed by the walk. Each Promise has one task unit, at most one fresh capture as its creator and an `F` edge from each reuse capture and from the root unit for direct reuse | P for every admitted author and normal Node/FIFO service, under an explicit size condition: all rows together below 4096 bytes and the root line at most 1365 units, so each row is staged and no flush fills a view. The ledger row set is fixed; only batch order varies. Ledger FIFO constraints hold before each batch's models and before close | Positions share a handle exactly when they name the same Promise, independent of EOF. Each total fulfills after normal EOF with whether its captured Promise's component wrote, for every legal completing schedule | [LLP 0112 B12](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b12-a-finite-family-of-captures-of-native-promise-work) gives source correspondence only and contains B9–B11 | Other ledger kinds, several ledger types, nested captures, nested Promise values, async or cache writes, forwarded totals, authors beyond the size condition, abnormal close, development builds and renderer demand remain open |
| The same family without the size condition, up to the largest row ID `0x7fffffff`, over a healthy Node writable whose sampled `write` can return `false` | Ownership, IDs, rows and queue order are as in B12 and do not depend on write results or drain time | P for every admitted author under healthy writable premises: ordered acceptance even on `false`, a later `drain` on the same writable never inside a call, no early error or close, and ordered delivery. Staged and direct writes both sample capacity. A ledger stop retains its suffix and returns before model rows and close. A resumed flush hands over ledger rows before any model row and can stop again after a ledger prefix. Close follows every ledger and model row | As in B12 for every write outcome, drain time, pipe time and byte partition | [LLP 0112 B13](../../llp/0112-flight-ordinary-end-to-end.explainer.md#b13-the-capture-family-over-full-words-and-node-backpressure) gives source correspondence, and the Q48 `FlightCapturePressure` model checks the finite queue argument with main, alt, zero, witnesses and controls. Model traces are not claimed concretely reachable. Row-ID representability is a source bound. Allocation is a separate premise, and the 4096-byte view is only a staging parameter | B12's other open items, IDs above `0x7fffffff`, allocation failure, string-chunk readers, and writables that fail the premises remain open |
| Joint main-only production root combining the LLP 0107 DAG and Promises, LLP 0133 Dates and symbols, LLP 0117 closed-outline collections and at most one LLP 0126 returning single-shot or LLP 0130 repeatable iterator field with fresh disjoint outcome trees; no hint emission; a fixed call program; Flight ledgers off. The pinned build has the flag on, and only the mixed input of [LLP 0156](../../llp/0156-flight-multiple-iterator-fields.explainer.md) B10 with single-shot handles is bridged to it (B12), and the mixed input of [LLP 0157](../../llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md) with successful `X` fields and any finite number of readers (B8) | Tokens are keyed by identity or slot. Promise, binary, long-text and registry keys are shared across family walks and charged to the first visitor; only iterator keys are private. The start row precedes the root, which waits for the handle. Each definition keeps its reader in the regular FIFO. A symbol definition can arrive after its reader and wakes it. The terminal owns `t`; E is an error-queue row with rank 1 over the joint authored DAG, ordered only after the start row and items of its own handle, and only under an accepting writable. Cross-queue order facts come only from the [LLP 0135](../../llp/0135-flight-flush-cut.explainer.md) flush cut | P for every word of an admitted author, with the import loop stop allowed at any regular position. Ordinary Rejecting X needs a writable that accepts every write | Root, results by handle, alias partition, iterator items and terminal, and every serviced call of the program. A single-shot handle has one reader on one cursor; a repeatable X has per-reader cursors. Ordinary Rejecting X only when every reader makes at most `t` calls | [LLP 0134 B7–B9](../../llp/0134-flight-producer-word-certificate.explainer.md#b7-classify-each-input-exactly-once): token and rank inductions over the family LLPs, with the proved, family and assumed parts separated. The abstract `FlightWordCertificate` model checks the rules with witnesses, premise controls and fault controls; it gives no source correspondence and no gate grade | LLP 0134 B7 classifies each input once, in order: the exact audited Q64 input is the existing counted FAIL; an input in this row's domain is covered; every other input is open, with or without a named role. Any other Ordinary Rejecting X input with a call beyond `t` is open, not Q64, since a surplus call alone shows no discrepancy. The open-role table names diagnostics, ledgers, split endpoints, hints, shared or first-seen identities in yields, several readers of one single-shot handle and rejecting X without an accepting writable |
| Evaluated server elements/lazy components, client host elements, fixed render inputs | Preserve evaluated model, positional element/type/key/props and ordered child paths; no client invocation of server closure | P/W under each proved model fragment; rendering adds its own legal work | First completed decoded model; separately final committed tree for a history-independent renderer | [LLP 0111 B5](../../llp/0111-flight-quiescent-render.explainer.md#b5-certify-the-r-088-primary-tree-on-the-pinned-dom-path) certifies the pinned R-088 primary tree given completed decoded equality and commit service. The history-retaining companion refutes unconditional tree equality | Producer/decoder ownership across contextual render and lazy work, then render factorization through completed decoded model under Q61 |

LLP numbers in this table refer to the [Plan 9 corpus](../../llp/).
Round-trip losses Q52–Q54, R-087 and R-090 do not project away
differences between two completed decodes. In particular the
[own-field note](flight-wire-undefined-field.md) compares different
authored inputs. LLP 0093 flags a different, immediate-versus-deferred
read concern. No fixed-input pair of legal completed observations
establishing that concern is in this audit. R-091 records an actual
earlier-observation distinction, not a demonstrated difference after
the designated reachable work drains. Neither a theorem for complete
drains nor this ledger equates the earlier observations.

## Shared ordinary discharge

Use LLPs 0092, 0096–0101 and 0106–0108 in this order. Each implication
has an applicability check. It is not an assertion that every concrete
site can enter the chain.

1. **Classify before receipt.** For a task, name the result by the root
   or authored Promise. For a stream, name the handle and ordinals.
   For a constructor, name its destination separately from input
   lists or byte parts. In each word classify fresh definitions, model
   results, controller starts, item occurrences and terminal
   occurrences before trying to match observations. In particular an
   earlier read of a strong handle creates no wait on a fresh binary
   definition and commits no result.
2. **Install before lookup or account for an actual waiter.** In the
   LLP 0107 ordinary queue proof, the fresh text/binary definition
   precedes the first referring model. Earlier models cannot name
   its fresh ID. At a comma cut the referring model supplies later
   input even for a zero-byte definition. The same reasoning covers
   the distinct audited Uint8Array root/field and long-text
   placements. Use the independently justified definition edges for
   binary inputs of LLPs 0097–0101, not an inference from arrival of
   the enclosing model. Direct sequence items instead require an
   installed controller and a preserved occurrence ordinal, and the
   audited local C supplies later input for an empty item. A pending
   **model** outline may wake with its destination and mapper intact.
   Fresh native-definition installation does not establish that
   arbitrary earlier pending listeners will wake.
3. **Do not grant on a placeholder.** An ordinary backward read can
   initialize the earlier retained model with ready dependencies.
   A local same-row patch can read an inline identity along an
   unpatched path and pay exactly its own debt. For the collection
   DAG and admitted Blob writers use completed arguments and the
   rank proof instead. All these paths implement the same
   no-premature-service rule: a grant has a retained answer or a
   private initialization recipe with all external prerequisites
   paid. Ordered stream effects impose an additional predecessor
   condition; iterator service uses the selected slot, not that
   effect chain. Receipt, handle readiness, C acceptance, and an
   unserviced demand are not grants of dependent results.
4. **Preserve the recipe through close.** A delivered ordinary
   model without demand is retained, not an absent pending chunk.
   The audited explicit E path similarly retains its terminal.
   An existing demand can be served once ready; a late demand uses
   the same retained recipe. Neither reads an alternate answer from
   clean EOF under those premises. This transports the lifecycle
   proof to the admitted ordinary task paths and transports ordinary
   writer readiness to the sequence bridges. It does not discharge
   the shared-error abort alias. For streams preserve the effect
   debt and unread queue until actual service, with distinct local
   terminal semantics. For success, full input and eventual writer,
   effect and reader service give finite drain. For error, an owed
   read remains serviceable even if its answer changes.

For the admitted ordinary slots this gives a single late-demand lemma.
Fix independently certified answers and their concrete occurrence mapping.
Project each slot to `absent → retained → ready → observed`, with an
independent demand bit. Retained can contain unpaid prerequisites.
Ready denotes the no-external-debt cut above, not necessarily native
fulfillment. A concrete synchronous step can traverse several arrows.
Each arrow has a sole reason: actual result receipt, prerequisite
discharge, and service of demand, respectively. No other slot fills
that destination, and a lookup of an alias cannot allocate a substitute.
Induct over steps: readiness and service keep the certified answer,
early demand cannot serve before readiness, and late demand cannot
lose a retained ready answer. In the admitted normal-close cases all
recipes used by the comparison are delivered and have their concrete
ready inputs installed or retained. Close supplies none of the arrows
and cannot erase a recipe or its needed input. This is the invariant
that lets one reuse the argument across model success, installed
native inputs, acyclic constructor destinations and explicit ordinary
rejection without replaying each terminal timing. The claim concerns
each slot's observed result, not the order of user callbacks. It stops
at the first unproved receipt, grant or retention edge.

Consequently no further enumeration of relative demand and publication
timings is needed **at those abstract interfaces**. LLP 0105's disjoint
writer squares, the next-ordinal cases and the prefix/offset product
are exact local reductions. They presume stable roles and footprints,
not a round-wide Q60 cutoff. Progress needs its own finite decreasing
debt and service premise. A bounded replay across producer orders and a synthetic row swap
with the same ID set also cannot replace either lifting argument.

## First open obligations and decision status

[LLP 0112](../../llp/0112-flight-ordinary-end-to-end.explainer.md)
closes the ordinary DAG chain for its designated completed observation
in production and the audited development profiles, including served
late demand and opaque identity across result owners. Framing counts
private reservations, while the ordinary refinement renames by authored
identity and keeps scalar timing separate from value publication. The
authored inverse and Q61 implication are separate conclusions.
The next proof work, in dependency order rather than proposed exclusions:

1. **Extend applicability without assuming framing.** Reuse the ordinary
   walk where independently justified, then inventory concrete ancillary
   work, including invisible ID advances, endpoint-specific fields and
   same-endpoint successors. LLP 0113 certifies main-only development
   warnings with profiling, ledgers and replay off. LLP 0114 adds inline
   timing when both Node async-sequence lookups are absent. LLPs 0115 and
   0116 cover scalar-warning replay without and with that timing,
   respectively, under their host premises. LLP 0114 B5 derives the
   LLP 0118 visitation premises for one selected I/O descriptor on an
   ordinary task with a strong slot and scalar result. The descriptor
   has exactly one long string, no value and a private acyclic prefix, with replay,
   ledgers, tee and split off, under explicit host premises. It reuses the
   committed LLP 0118 alternate configuration without a new run, and it
   makes no claim that Node reaches that graph. Next account for other
   forwarded async sequences and their task-readiness dependencies, broader
   diagnostics, ledgers and split endpoint service. This is missing
   correspondence, not a policy decision.
2. **Extend authored roles and logical writers.** Start with locally
   proved scalar/native and constructor cases beyond the closed-outline
   mixed production family of
   [LLP 0117](../../llp/0117-flight-mixed-collections.explainer.md).
   Extend its constructor destination proof to open outlines and local
   constructor aliases where justified. Then prove address, writer and
   listener ownership for nonaddressable first visits, contextual retries,
   lazy paths and cyclic debt, or characterize a correspondence failure
   under the existing observation. Ordinary identity round-trip losses
   do not answer that question for pairs of decodes.
3. **Extend publication and terminal coverage.** Reuse the fixed-shape
   sequence certificates only with their own item, return and terminal
   owners. Broader object tails, native byte/BYOB demand, repeatable
   iterators and shared-writer products need new concrete bridges. Prove
   the common-error abort grant below before using terminal equality,
   and separately account for exceptional, partial and resume paths.
   Do not infer a missing terminal or unread prefix from EOF. Active
   ledger, argument and debug dependencies need their own service and
   close proof within the Q18 binding.
4. **Lift to additional renderers only after completed decode coverage.**
   Prove read congruence and the quiescent commit correspondence or
   another sufficient Q61 argument. Lack of an LLP 0111 certificate is
   an unknown, not evidence of retained delivery history.


The first round-wide obligation is per-word producer correspondence to a
faithful decoder instance, before any scheduling reduction. For the
ordinary LLP 0107 main-only production resource profile,
the authored Promise, binary identity and eligible text slot charges
bound all post-root reservations across schedules. Exact definition
byte counts and a later referring model for each empty definition
finish the LLP 0100 framing argument for both words without inspecting
either. The profile excludes profiling, development diagnostics and
ledger reservations by configuration. For the unrestricted family,
the remaining gap is a producer/configuration accounting of all
reservations and length fields independent of output, or a faithful
alternative refinement. Finite output and normal EOF alone prove
neither. Extend the reservation/byte-size inventory per role and the
installation and later-input edges, including unobserved reservations.
A word not certified by this method is neither a completed-pair
difference nor a reason to drop otherwise legal schedules.

The first missing general bridge in the accepted-abort branch is more
specific. LLP 0108 B5 now has public evidence for one fixed cut. Pending
demand and demand after all output both get the authored digest before
client end. First demand after end gets that digest too. This does not
establish grant correspondence for all legal orders.

A static proof must trace the ordinary slot's alias to the common error
definition under the actual flush/receipt order, including both
definition-already-present and referring-slot-already-demanded states
when reachable. Track pending, blocked, rejected or retained recipes
and their waiter ownership until the exact slot can supply its own
terminal with no help from EOF. Prove that ancillary metadata cannot
change that result and that the close sweep cannot replace it. Then
apply B5 to pending and late demand and separately compare any
schedule-dependent accepted partitions. The audited producer delegates
error provenance to this edge, while the audited client leaf explicitly
does not cover it. Thus the common-error grant cannot be discharged
from their conjunction. The prior abort evidence SHA256SUMS digest is
`fe1d62ff467bb5d1288a0a811ca3124e803abfbd5dec17a2b362e6b82f842921`.
It is reused as evidence provenance, not regenerated or counted as a
client-refinement proof. The public fixture extends the preceding
static coverage snapshot, whose SHA256SUMS digest is
`797191347de6c84198e434e8b83ba8a97fa5c6a252c7274f18d8d7fb0391eaa6`.

## Iterator family ledger

This ledger sorts the iterator families by kind of support. It applies
the Q62 pair quantifier and the Q63 observation, which counts every
serviced `next()` outcome, surplus and late calls included. Other roles
stay in the table above. A family is covered only where every
dimension of its row has an **S** or an **M** with its premises. No row
has one.

- **S**: all-size source proof in prose, under the premises named.
- **M**: all-size hand proof over the TLA models only. The link from
  model to source is the prose of the same LLP.
- **F**: finite check at fixed profiles. It is not a Q60 bound.
- **X**: exact counted FAIL.
- **O**: open.

| Family | Word, blocks and slicing | Calls through the terminal ordinal | Surplus calls past it | Attachments and callbacks | Completion | Composition and Q61 |
| --- | --- | --- | --- | --- | --- | --- |
| LLP 0126 single-shot generator, fresh ordinary outcomes | S, B3, every byte partition | S, B4 | S, B4: reserved extras get done with `undefined` at C, later extras take the fast path | S for cell outcomes under B4 and LLP 0141. Callback order O | S under B4 service | S only inside LLP 0134 B7, F for its model. Q61 S for the root `{sequence: g}` with one reader (`SU`), for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the premises of B1–B4, the execution premise of LLP 0156 B12 with `k = 1` (no model with ledger data or a ledger total, no cache, ledger, hint or other React or Flight call in an execution under the request, a call of a `cache` wrapped function by request code outside such an execution not restricted, Node request storage supported with synchronous `run` and context capture that schedule no job and no external async hook acting on the request or its units, as in LLP 0112 B7), P1–P5 of LLP 0155 B1 for its handle, NS, SV, IN and H1–H3 of LLP 0160 B1 with SV read as the service of B3–B4 and LLP 0141 B11, completion of both runs, and a client made without `unstable_allowPartialStream`: LLP 0162 B12 proves root acquisition and delivery, the EOF sweep, site delivery read directly from the facts of LLP 0160 B3, `RJ`, `EX` and L1–L3 from B2–B4 and the pinned client, with no model result. These roots are in `D` of LLP 0162 only with the premises of `M` of LLP 0156 B10, and with them also under the program classes `ΠL` and `ΠN` of LLP 0162 B16–B17 with one reader, including a `for await` over the stream value under H1–H3 and `FA`. Without the premises of `M`, LLP 0162 B18 carries the direct proof of B12 to a direct program of `ΠL` or `ΠN` with one reader. Q61 S for the standalone roots of LLPs 0127–0128 with benign Blob leaves (`SB`): LLP 0162 B14 checks that each is a single-shot `MB1` of LLP 0158 B12 and so in `D`, under the added premises G, BB, HR, BD and LG (items 3 and 5–7 of LLP 0158 B1 and item 3 of LLP 0156 B1) and the client and delivery premises of B14 item 6 (pinned production client without `unstable_allowPartialStream`, P1–P5 of LLP 0155 B1 for the handle, NS, SV, IN and H1–H3 of LLP 0160 B1, A1–A7 of LLP 0161 B1), and traces the flag bridge of LLP 0158 B9, the eager, late and deferred grants of LLP 0160 B4 and `EX` for them. The same S holds under `ΠL` and `ΠN` of LLP 0162 B16–B17 with one reader. LLPs 0127–0128 in their ledger-off profile alone O, with LG first missing. Other standalone roots, Blob bytes and identity, and other renderers and reads O (LLP 0162 B10, B12 and B14). Development, profiling off: S for the successful roots `SUD` of LLP 0126 B5–B8 with a return `r` that is not a dense array, in the conditional profile of LLP 0113 B1 (profiling and ledgers off) under DN, AH and MS, for the Flight facts of B2–B4 only, with the resource bounds of B7 and the main order of B6 (a merge by LLP 0135, diagnostic rows before C only without a `false` write, close after the debug debt). Not replay or a debug channel. A dense-array `r` O, with its `_debugInfo` property the first missing fact and no ruling. Development, profiling on: S for the successful roots `SUD-P` of LLP 0126 B9 with a return `r` that is not an array, in the unpatched default `NODE_DEV` bundle of the webpack Node server and client (profiling, the performance track and ledgers on, no authored ledger use with the execution premise of LLP 0156 B12 for `k = 1`, main only, replay off, no `startTime` option) under DN for every job, AH, MS, the stack bound S and finite clocks, for the Flight facts of B2–B4 only, with the time origin `N` first on main and no timing `D` row, and with the bounds of B7 plus one debug unit for `N`. The null-lookup premise of LLP 0114 B1 is vacuous there, since no lookup runs. Client metadata and bookkeeping are outside the authored projection, with no ruling. The repository build patch, an array `r`, replay and a debug channel O. The lift of LLP 0162 B12 to development O for both profiles, with `RJ` of LLP 0162 B3 first missing |
| LLPs 0143–0144, text yields beside hints | S, erasure and re-split, LLP 0143 B6. F, LLP 0143 B8 | S, reduced to LLP 0126 by LLP 0143 B6 | S by the same reduction | As LLP 0126 | As LLP 0126 | O. Hints after a later suspension and `$` keys O. Q61 S for the input `R` with its admitted hints (`SUH`), for the container only, for the renderers of LLP 0162 B8, under the premises of LLPs 0143 and 0144 with the ledger premise of LLP 0148 B2, the handle and client premises of `SU`, the program `ΠS`, the renderer and React premises and HD, HN, CD, HL and HE: LLP 0162 B12 carries L1–L3 of the LLP 0126 base through the erasure and re-split of LLP 0143 B6 and `RJ-H`, with the dispatcher premise of LLP 0143 derived from `RJ-H` and the site delivery read directly, not through `M`. The base input is in `D` only with the ledger premise of LLP 0156 B12 added. LLP 0162 B18 carries this S to a direct program of `ΠL` or `ΠN` with one reader, with H1–H3 and `FA` for `ΠN`, and checks the slice transfer against the nodes and the promise jobs. Other dispatchers, other renderers and reads O |
| LLPs 0145, 0147, 0148 returns | S, LLP 0146 block lemma. Cut reachability O | S | S: LLP 0145 B4, LLP 0147 B4, LLP 0148 B7 | As LLP 0126 | S under the cited service | O. Q61 S for the hint-free roots `R0` and `R1` with one reader (`SW`), for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the family premises, the ledger premise of LLP 0148 B2, P1–P5 of LLP 0155 B1 for the handle, NS, SV, IN and H1–H3 of LLP 0160 B1 with SV read as the service of LLP 0126 B4 and LLP 0141 B11 and the flush service of LLP 0145 B5, LLP 0148 B8 and LLP 0149 B7, a client made without `unstable_allowPartialStream` (the LLP 0126 B1 profile through LLP 0143 B1), and completion of both runs: LLP 0162 B13 carries the `SU` steps of B12 to these roots, with the site delivery read directly and no claim of membership in `D`, which needs the ledger premise of LLP 0156 B12 in addition, with `R1` certified by LLP 0126 (LLP 0145 B2, LLP 0147 B2, LLP 0148 B3), the composition with field `h`, writer readiness from the LLP 0146 B5 block order and the family B4 or B7, and the EOF sweep, with no model result. Q61 S for the input `R` with its admitted hints (`SWH`), for the container only, under the same premises and HD, HN, CD, HL and HE: LLP 0162 B13 uses the family erasure (LLP 0145 B6, LLP 0147 B6, LLP 0148 B8) with the slice transfer `ST` from `RJ-H`. LLP 0162 B18 carries both S to a direct program of `ΠL` or `ΠN` with one reader, with H1–H3 and `FA` for `ΠN`, and checks `ST` against the nodes and the promise jobs. Hints after a later suspension, `$` keys, other returns, other dispatchers, other renderers and reads O |
| LLP 0149 record return with long fields | S. Cut reachability O | S, B8 | S, inherited: B8 → LLP 0147 B7 → LLP 0145 B7 and B4 | As LLP 0126 | S under the cited service | O. Q61 S for `SW` and, for the container only, `SWH`, as in the previous row, also under a direct program of `ΠL` or `ΠN` (LLP 0162 B18): LLP 0162 B13 with LLP 0149 B2–B5, the erasure of LLP 0149 B7 through LLP 0146 B6, and `ST`. Hints after a later suspension, `$` keys, other returns, other dispatchers, other renderers and reads O |
| LLPs 0150–0151 record yields, `undefined` return | S, LLP 0151 B3 and B5, LLP 0146 B5 for every partition, B7 successor. F, B11 | S, B4 and B8. F, B12–B13 with early and late terminal calls | S, [LLP 0155](../../llp/0155-flight-iterator-surplus-next.explainer.md) B2–B7. F, LLP 0155 B10 abstract client model. M, LLP 0155 B13: the B10 laws at every size of that model only. F, LLP 0155 B11 producer composition (`FlightSurplusYield`). M, LLP 0155 B16: the composition refines B10 for every admitted profile, safety-only hand proof, the B10 laws carry to it, and a finite owed program of calls and `then` calls, surplus sites included, completes on it under per-obligation fairness, hand proof, no delivery claim, no split projection; F at a fixed profile. Demand models bounded through `M + 1` (LLP 0151 B13) | S for cell states. F with a listener flag, read as the eager grant by [LLP 0160](../../llp/0160-flight-iterator-callback-delivery.explainer.md) B8. S, LLP 0160 B2–B7: each registration with a resolve function gets one call with its result object, eager, late or deferred, in the normal service domain. Callback order only LLP 0160 B7 | S, B7–B8. F, B11 | O. Q61 S for the hint-free roots `R0` and `R1` with one reader, for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under the renderer and React premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the family premises, P1–P8 of LLP 0155 B1, NS, SV, IN and H1–H3 of LLP 0160 B1, completion of both runs, and a client made without `unstable_allowPartialStream`: B11 proves root acquisition and delivery, `RJ`, `EX` and L1–L3 from the S cells of this row and LLP 0160, with no model result as a premise. Q61 S for the input `R` with its admitted hints, for the container only, under the same premises and the host premises HD, HN, CD, HL and HE of LLP 0162 B11 (`RJ-H`, `RL`). LLP 0162 B18 carries both S to a direct program of `ΠL` or `ΠN` with one reader, with P1–P7 of LLP 0155 B1 and the fixed lists of LLP 0162 B16 for each node in place of P8, with H1–H3 and `FA` for `ΠN`, and claims no equality at a node other than the root callback. Hints after a later suspension, `$` keys and other dispatchers O. Other renderers and reads O (LLP 0162 B10) |
| LLP 0152 scalar return beside yields | S, B3–B5 | S, B4 and B7. M, B12–B13. F, B6 and B11 | S, LLP 0155 B2–B7. F, LLP 0155 B11 producer composition with the plain writer (`FlightSurplusReturn`); no B10 configuration has a plain writer. M, LLP 0155 B13: the B10 laws at every size of the abstract model with the plain writer. M, LLP 0155 B16: the composition refines B10 for every admitted profile, safety-only hand proof, the B10 laws carry to it, and a finite owed program of calls and `then` calls, surplus sites included, completes on it under per-obligation fairness, hand proof, no delivery claim; F at a fixed profile. M, LLP 0155 B17: the composition maps to the split certificate (B11) for every admitted profile, safety-only hand proof, and its image reaches `STerminates` under four obligations with `Calls ≥ NItems + 1`, hand proof, no fairness of the image; F, both at fixed profiles. Demand and split models bounded through `M + 1` | S for cell states. M, B12–B13, with the flag read as the eager grant (LLP 0160 B8). Delivery S, LLP 0160 B2–B7 as LLPs 0150–0151 | S, B7. M, B14 with `Want = NItems + 1`. Item 5 `RSMFair` only in the checked reading. Source liveness O | O. Q61 S for the hint-free roots `R0` and `R1` with one reader, for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under the renderer and React premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the family premises, P1–P8 of LLP 0155 B1, NS, SV, IN and H1–H3 of LLP 0160 B1, completion of both runs, and a client made without `unstable_allowPartialStream`: B11 proves root acquisition and delivery, `RJ`, `EX` and L1–L3 from the S cells of this row and LLP 0160, with no model result as a premise. Q61 S for the input `R` with its admitted hints, for the container only, under the same premises and the host premises HD, HN, CD, HL and HE of LLP 0162 B11 (`RJ-H`, `RL`). LLP 0162 B18 carries both S to a direct program of `ΠL` or `ΠN` with one reader, with P1–P7 of LLP 0155 B1 and the fixed lists of LLP 0162 B16 for each node in place of P8, with H1–H3 and `FA` for `ΠN`, and claims no equality at a node other than the root callback. Hints after a later suspension, `$` keys and other dispatchers O. Other renderers and reads O (LLP 0162 B10) |
| LLP 0153 record return beside yields | S, B3–B5 | S, B4 and B7. M, B12–B13. F, B11 | S, LLP 0155 B2–B7: no surplus object beside the result object, only `M + 1` reads `U`. F, LLP 0155 B10 and B11 (`FlightSurplusRecordReturn`). M, LLP 0155 B12: the composition refines B10 for every admitted profile with `p ≥ 1`, safety-only hand proof. M, LLP 0155 B13: the B10 safety laws for every such profile, safety-only hand proof. M, LLP 0155 B14: the composition maps to the split certificate (B11) for every such profile, safety-only hand proof, and its image reaches `STerminates` under four obligations with `Calls ≥ NItems + 1`, hand proof; F, both at fixed profiles. M, LLP 0155 B15: a finite owed program of calls and `then` calls, surplus sites included, completes on the composition under per-obligation fairness, each owed site settled by the loop, late or fast-path route, hand proof, no delivery claim; F at fixed profiles. Demand and split models bounded through `M + 1` | S: attachments fix the object creation order (B4). M, B12–B13, with the flag read as the eager grant (LLP 0160 B8). Delivery S, LLP 0160 B2–B7. Callback order only LLP 0160 B7 | M, B14 with `Want = NItems + 1`. Item 5 `QSMFair` only in the checked reading. Source liveness O | O. Q61 S for the hint-free roots `R0` and `R1` with one reader, for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under the renderer and React premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the family premises, P1–P8 of LLP 0155 B1, NS, SV, IN and H1–H3 of LLP 0160 B1, completion of both runs, and a client made without `unstable_allowPartialStream`: B11 proves root acquisition and delivery, `RJ`, `EX` and L1–L3 from the S cells of this row and LLP 0160, with no model result as a premise. Q61 S for the input `R` with its admitted hints, for the container only, under the same premises and the host premises HD, HN, CD, HL and HE of LLP 0162 B11 (`RJ-H`, `RL`). LLP 0162 B18 carries both S to a direct program of `ΠL` or `ΠN` with one reader, with P1–P7 of LLP 0155 B1 and the fixed lists of LLP 0162 B16 for each node in place of P8, with H1–H3 and `FA` for `ΠN`, and claims no equality at a node other than the root callback. Hints after a later suspension, `$` keys and other dispatchers O. Other renderers and reads O (LLP 0162 B10) |
| LLP 0154 long text return beside yields | S, B3–B5 | S, B4. M, LLP 0153 B12–B13 with `RetText` (B11). F | S, LLP 0155 B2–B7 and B12: only `M + 1` reads `U` and `U + 1`, and no object is made for `r`. M, LLP 0155 B12: the text composition refines B10 for every admitted profile, safety-only hand proof. M, LLP 0155 B13: the B10 safety laws and `TextTerminalOnly` for every such profile, safety-only hand proof. F, LLP 0155 B12 (`FlightSurplusTextReturn`, text writer kind). M, LLP 0155 B14: the text composition maps to the split certificate for every such profile, safety-only hand proof, and its image reaches `STerminates` under four obligations with `Calls ≥ NItems + 1`, hand proof; F, both at fixed profiles. M, LLP 0155 B15: a finite owed program of calls and `then` calls, surplus sites included, completes on the composition under per-obligation fairness, each owed site settled by the loop, late or fast-path route, hand proof, no delivery claim; F at fixed profiles. Demand and split models bounded through `M + 1` | As LLP 0153 | M, LLP 0153 B14 with `RetText`. F certificate only. No concrete completion run | O. Q61 S for the hint-free roots `R0` and `R1` with one reader, for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, production, under the renderer and React premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`, the family premises, P1–P8 of LLP 0155 B1, NS, SV, IN and H1–H3 of LLP 0160 B1, completion of both runs, and a client made without `unstable_allowPartialStream`: B11 proves root acquisition and delivery, `RJ`, `EX` and L1–L3 from the S cells of this row and LLP 0160, with no model result as a premise. Q61 S for the input `R` with its admitted hints, for the container only, under the same premises and the host premises HD, HN, CD, HL and HE of LLP 0162 B11 (`RJ-H`, `RL`). LLP 0162 B18 carries both S to a direct program of `ΠL` or `ΠN` with one reader, with P1–P7 of LLP 0155 B1 and the fixed lists of LLP 0162 B16 for each node in place of P8, with H1–H3 and `FA` for `ΠN`, and claims no equality at a node other than the root callback. Hints after a later suspension, `$` keys and other dispatchers O. Other renderers and reads O (LLP 0162 B10) |
| [LLP 0156](../../llp/0156-flight-multiple-iterator-fields.explainer.md), `k ≥ 2` LLP 0126 single-shot fields with fresh disjoint outcomes and one reader each | S, B2–B5: isolated jobs, one shared counter, per-handle blocks, a stop unit per handle, every cut and partition. F, B8 | S, B4 projection and B6 per-handle routing. F, B8 | S, B6: LLP 0126 B4 per handle, cross-handle calls at step boundaries. LLPs 0151–0155 per handle only within B9, with renamed IDs. F, B8 | As LLP 0126 per handle. Cross-handle listener calls S, B6. Delivery S per handle, LLP 0160 B3 and B6 | S, B7 under the cited service. F, B8 | S with the LLP 0134 Promise, collection, Date and symbol parts (B10) in the ledger-off profile of LLP 0134, with native Promises, valid Dates, the total ID bound and two-way disjointness of outcome objects. S for the same mixed input in the pinned flag-on build with no authored ledger use (B12). S for admitted hints before the first suspension of each generator (`KH`, B13): one key set in field order, no ID, debt or regular row, priority under LLP 0143 B5, erasure with the re-split and the per-handle outcomes of the base input, under KH1–KH5, with no claim on host effects. S for the same calls in the mixed roots `M`, `MX` and `MB` (`MH`, `MXH` and `MBH`, B14), in the pinned flag-on build: the relaxed execution premise EH admits only these calls, which run in the root task and resolve the request at its first line, a new ledger bridge for the hint step, one key set in field order, no ID, debt, import or regular row, priority under the accepting writable or a byte bound that counts the import rows, close after a hint stop with every Promise and Blob task done, erasure with the import rows kept and an empty successor that can be an import row, and the observation of the base input, with no claim on host effects. S for the same calls with one iterator field, `MX1`, `MB1` and `MB1+` (`MX1H`, `MB1H` and `MB1+H`), and with several Blob leaves in one return (B15): every call in the root task, the first ledger test with no ordinary part and the first or second with one, every Blob task outside the root task and retried before close, and the observation of the base input, with no claim on host effects. Blob root fields and fresh trees of `MRF` of LLP 0159 B19 with such hints S by B16 (`MRFH`): every call in the root task beside the Blob reads that the root walk starts, the bridge with the creators of LLP 0159 B19 unchanged, deferred pings that share only the flush flag with the hint path, the base facts of LLP 0159 under every job order and flush cut, close with every Blob task retried, and the observation of the base, with no claim on host effects; Q61 for `MRFH` S by LLP 0162 B25 (below). Long texts of `MRL` of LLP 0159 B20 with such hints S by B17 (`MRLH`): the long-text step makes no task, ping or flush, the hint path reads and writes no counter, so the text pairs have the same IDs, units and queue places with and without hints, P4 holds, no hint row falls inside a pair under every flush cut and false write, close follows every pair, and the observation of the base with the long-text leaf rule, with no claim on host effects; Q61 for `MRLH` S by LLP 0162 B26 (below). `undefined` slots of `MRU` of LLP 0159 B21 with such hints S by B18 (`MRUH`): the `undefined` step runs no authored code, makes no task, ping, flush, ID, pending unit, row or pair, and reads and writes no state of the hint path, so the holder rows hold `"$undefined"` at the same slots with and without hints, and the observation of the base with R-087 only at plain-record fields, with no claim on host effects; Q61 for `MRUH` S by LLP 0162 B27 (below). Special numbers (negative zero, `NaN` and the infinities) at the value positions of `MRS` of LLP 0159 B22 with such hints S by B19 (`MRSH`): the special-number step runs no authored code under the built-in premise of LLP 0159 B19 item 5, makes no task, ping, flush, ID, pending unit, row or pair, and reads and writes no state of the hint path, so the holder rows hold the same markers at the same slots with and without hints, and the observation of the base with SameValue for each special number, with no claim on host effects; Q61 for `MRSH` S by LLP 0162 B28 (below). Special-number Map keys and Set members (`NaN` and the infinities) of `MRK` of LLP 0159 B23 with such hints S by B20 (`MRKH`): the same special-number step at index 0 of a pair or at an index of a Set list, in the walk of the list, so the rows at `L` hold the same markers at the same slots with and without hints, and the observation of the base with each collection in the authored order and size, with no claim on host effects; Q61 for `MRKH` S by LLP 0162 B29 (below). BigInt values at the value positions of `MRI` of LLP 0159 B24 with such hints S by B21 (`MRIH`): the BigInt step runs no authored code under the built-in premise of LLP 0159 B24 item 4, makes no task, ping, flush, ID, pending unit, row or pair, and reads and writes no state of the hint path, so the holder rows hold the same `$n` markers at the same slots with and without hints, and the observation of the base with SameValue for each BigInt, with no claim on host effects; Q61 for `MRIH` S by LLP 0162 B31 (below). BigInt Map keys and Set members of `MRG` of LLP 0159 B25 with such hints S by B22 (`MRGH`): the BigInt step at index 0 of a pair or at an index of a Set list runs no authored code, makes no task, ping, flush, ID, pending unit, row or pair, and reads and writes no state of the hint path, so the rows at `L` hold the same `$n` markers at the same key and member slots with and without hints, and the observation of the base with each BigInt key and member compared by SameValue and each collection in the authored order and size, with no claim on host effects; Q61 for `MRGH` S by LLP 0162 B32 (below). A field `h` with hints O. Hints after a suspension, rejection, aliases across iterator outcomes, authored ledger use and shared identities O; successful `X` in the next row. Q61 S for the positional boundary renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8 inside `MRF`, inside `MRL` of LLP 0159 B20 by B26, inside `MRU` of its B21 by B27, inside `MRS` of its B22 by B28, inside `MRK` of its B23 by B29, inside `MRI` of its B24 by B31 and inside `MRG` of its B25 by B32, production, under its premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`. Q61 S for the B1 class itself (`SJ`), with fields such as those of the `SR`, `SU` and `SW` roots of LLP 0162 B11–B13, under the premises of B1, B11 and the Boundary contract of LLP 0156, the ledger premise of LLP 0148 B2 with the bridge of B2, P1–P5 of LLP 0155 B1 for each handle, NS, SV, IN and H1–H3 of LLP 0160 B1 with SV read as B7, the fixed lists of LLP 0162 B16 in place of P8 and completion of both runs: LLP 0162 B19 proves root acquisition and delivery for `k` handles, the outcome of each call by field and ordinal, site delivery through LLP 0160 B1 item 2, `RJ`, `EX` across handles, L3 and the EOF sweep from B2–B7 and the pinned client, under a direct program of `ΠL` or `ΠN`, with no model result and no claim of membership in `D`, which needs the premises of `M`. With an ordinary part, `X` fields or Blob leaves and without the premises of `M`, `MX`, `MB` or `MRF`, the ledger bridge for L1 is first missing (LLP 0162 B19). Q61 S for `KH` (`SJH`) for the container under a direct program of `ΠL` or `ΠN`, HD, HN, CD, HL and HE of LLP 0162 B11, KH1–KH5 and the premises of `SJ`: LLP 0162 B20 proves `RJ-H` for these rows and the joint slice transfer `ST-J` for all `k` controllers, the root bindings, the program segments, the loops and the projected jobs over the re-split of B13 step 7, with an empty length row completing in the same slice when its next retained byte belongs to another handle, and the extra host tasks of the hints inert under `RL` and HE, with no model result and no claim on host effects, reachability or a replay of host writes. Q61 S for `MH` (B14 over `M`, with an ordinary part, `k ≥ 1` single-shot handles and no `X` or Blob) for the container under a program of `Π`, `ΠL` or `ΠN`, HD, HN, CD, HL and HE of LLP 0162 B11, KH1–KH5, EH and the premises of `M`: LLP 0162 B21 proves the slice transfer `ST-M` over the re-split of B14 step 6 for the chunks of the ordinary part with their waiting parses and aliases, the import rows, the root callback, the controllers, the program and the React state with the projected jobs, with an empty length row completing in the same slice when its successor is an import row, a row of the ordinary part or a row of another handle, and reads the client lemmas of the route through `D` for the client run of the re-split, with no claim that `MH` is in `D`, no model result and no claim on host effects, reachability or a replay of host writes. Q61 S for `MXH` (B14 over `MX`, with `X` readers and no Blob) for the container under the same programs and host premises, KH1–KH5, EH and the premises of `MX` with the bounds of LLP 0157 B4: LLP 0162 B22 proves the slice transfer `ST-X`, which adds to `ST-M` the factory calls, the read index of each reader, the shared designated and retained surplus cells and the fast-path chunks of each `X` handle, the close loop with its reentrant calls and the retained cells after EOF, with relation 3 of LLP 0157 B5 and the wrapper shape outside `≈`, no claim that `MXH` is in `D`, no model result and no claim on host effects. Q61 S for `MBH` (B14 over `MB`, with Blob leaves in the iterator outcomes) for the container under the same programs and host premises, KH1–KH5, EH, the premises of `MB` and the stable input SI of LLP 0162 B23: LLP 0162 B23 proves the slice transfer `ST-B`, which adds to `ST-X` the type and part definitions, the model at each Blob ID as a late ordinary writer, the holders with their groups of Blob IDs, blocked fills and the deferred grants, also of a terminal and of a designated cell that several `X` readers share, with each Blob compared by its size and type, no claim that `MBH` is in `D`, no model result and no claim on grant timing or host effects. LLP 0162 B21 states the stable receipt SIR of the input chunks through row completion that `ST-M`, `ST-X` and `ST-B` read, and B23 adds the stable parts SIP through the Blob construction, with no write, detach or transfer. Q61 S for the classes of LLP 0156 B15 for the container under the same programs and host premises, SIR, and SI with a Blob leaf: LLP 0162 B24 proves `ST-X` and `ST-B` with one field and, for several Blob leaves in one return, the exact count of the outline handler (the leaves whose row is missing at its parse, one release per row, the grant at the last), with no claim of erased replay, no model result and no claim on host effects. Q61 S for `MRFH` (B16 over `MRF` of LLP 0159 B19) for the container under the same programs and host premises, KH1–KH5, KR, EH, the premises of `MRF`, SIR, and SI with a Blob: LLP 0162 B25 proves the slice transfer `ST-F`, which adds to `ST-B` the chunks at the Blob, list and Promise IDs of the trees, the root group with its Blob, list and base dependencies, the nested list parses, the Promise groups with eager, late or deferred React grants and the release chain of LLP 0159 B19 at a step boundary of every controller, over every base of `MRF` with none set apart, with SIP for the part rows of the Blobs of the trees, no claim that `MRFH` is in `D`, no erased replay, no model result and no claim on grant timing, later ordinals, broader reads or host effects. Q61 S for `MRLH` (B17 over `MRL` of LLP 0159 B20) for the container under the same programs and host premises and the premises of `MRL`: LLP 0162 B26 adds to `ST-F` the text chunks, each `INITIALIZED` with its string and a `null` reason before its holder parse in the actual and the virtual run, decoded from the same bytes under SIR, where a long text adds no dependency at its holder, with no change at the EOF sweep and no hint row inside a pair, with no claim that `MRLH` is in `D`, no erased replay, no model result and no claim on IDs, byte partitions or host effects. Q61 S for `MRUH` (B18 over `MRU` of LLP 0159 B21) for the container under the same programs and host premises and the premises of `MRU`: LLP 0162 B27 reads `ST-F` with the `undefined` slots, where the marker adds no chunk and no dependency, the parse of the holder deletes the same record fields and keeps the same `undefined` indices in the actual and the virtual run, and a `q` whose whole result is `undefined` ends `INITIALIZED` in its parse with a `null` reason, with no claim that `MRUH` is in `D`, no erased replay, no model result and no claim that a read at a deleted key gives `undefined` or the authored value, or on host effects. Q61 S for `MRSH` (B19 over `MRS` of LLP 0159 B22) for the container under the same programs and host premises and the premises of `MRS`: LLP 0162 B28 reads `ST-F` with the special numbers, where the marker adds no chunk and no dependency, the parse of the holder writes the same numbers back at the same slots and deletes no field in the actual and the virtual run, and a `q` whose whole result is a special number ends `INITIALIZED` in its parse with a `null` reason, with no claim that `MRSH` is in `D`, no erased replay, no model result and no claim that strict equality or `String(n)` tells a special number from another number, or on host effects. Q61 S for `MRKH` (B20 over `MRK` of LLP 0159 B23) for the container under the same programs and host premises and the premises of `MRK`: LLP 0162 B29 reads `ST-F` with the special-number keys and members, where the parse of the row at `L` revives the same markers and the construction adds each key and member once in list order in the actual and the virtual run, with no claim that `MRKH` is in `D`, no erased replay, no model result and no claim on lookups, on distinct key text or on host effects. Q61 S for `MRIH` (B21 over `MRI` of LLP 0159 B24) for the container under the same programs and host premises and the premises of `MRI`: LLP 0162 B31 reads `ST-F` with the BigInt values, where the marker adds no chunk and no dependency, the parse of the holder writes SameValue BigInts back at the same slots and deletes no field in the actual and the virtual run, and a `q` whose whole result is a BigInt ends `INITIALIZED` in its parse with a `null` reason, with no claim that `MRIH` is in `D`, no erased replay, no model result and no claim on text, conversion or arithmetic on a BigInt, or on host effects; the loose and relational comparisons of a BigInt with a literal S by LLP 0162 B32 Part 3 (below). Q61 S for `MRGH` (B22 over `MRG` of LLP 0159 B25) for the container under the same programs and host premises and the premises of `MRG`: LLP 0162 B32 reads `ST-F` with the BigInt keys and members, where the marker adds no chunk and no dependency, the parse of the row at `L` writes SameValue BigInts back at the same key and member slots, and the construction adds each key and member once in list order, because `CanonicalizeKeyedCollectionKey` keeps a BigInt and the keys and members are distinct by SameValue, in the actual and the virtual run, with no claim that `MRGH` is in `D`, no erased replay, no model result and no claim on distinct key text, a BigInt key as the key of an element, or on host effects. Q61 with the loose and relational comparisons `==`, `!=`, `<`, `<=`, `>` and `>=` of a BigInt scalar with a literal S by LLP 0162 B32 Part 3, for `D`, for the direct carries and for the container for the virtual carries that read LLP 0162 B5: the comparison row of LLP 0162 B5 now admits all eight operators for every scalar, a BigInt included, where it admitted only `===` and `!==` for a BigInt, because `IsLooselyEqual` and `IsLessThan` on a BigInt and a literal apply only `StringToBigInt`, `ToNumeric` and `ToNumber` of the literal and compare mathematical values, with no throw, no program call and no write; nothing else changes. Q61 with the decimal text of a BigInt from a declared read, by `String(x)`, a substitution of an untagged template or a binary `+` with a text operand, S by LLP 0162 B33, for `D` and for the container for `MRIH` and `MRGH`, under SG of LLP 0162 B2 item 3 (the globals `String`, `Array` and `Date` of the client are the built-ins, a premise that `String(n)`, `String(i)` and the kind tests `Array.isArray` and `instanceof Date` also read; the function `Array.isArray` rests on IN) and the allocation premise of LLP 0126 B3: `ToString` of a primitive BigInt is `BigInt::toString(x, 10)`, with no `ToPrimitive`, no property read and no throw, and `+` applies `ToPrimitive`, the identity on a primitive, then `ToString`, so SameValue BigInts give the same text; a BigInt key or member can be shown as text, with no claim that texts of different types are distinct, and the text enters the lookups of LLP 0162 B30 only as a string argument. A raw BigInt child, `toString` and other methods, object coercion, a conversion to a Number, arithmetic, unary `+`, tagged templates, element keys from Map keys and new `use` operands O, with the obligations of the limits of LLP 0162 B33. Q61 with the comparison of two read scalars of LLP 0162 B30 item 2 by `===`, `!==`, `==`, `!=`, `<`, `<=`, `>` and `>=` S by LLP 0162 B34, for `D`, for the direct carries and for the container for the virtual carries that read LLP 0162 B5, numbers with negative zero, `NaN` and the infinities, strings with long texts, booleans, `null`, `undefined` and BigInts included: `IsStrictlyEqual`, `IsLooselyEqual` and `IsLessThan` on two primitive operands that are not symbols read no property or binding, call no program function, write nothing and do not throw, and SameValue operands are the same values, so each comparison gives the same boolean in both runs, with `NC` of LLP 0162 B40 for a comparison that reaches `StringToNumber` of a string whose parse the language does not fix (a string against a Number or a boolean by the six converting operators, or against `null` by a relational operator; a string against `null` or `undefined` by `==` or `!=` converts nothing); its result is a boolean lookup argument and no text, key or `use` operand, with no claim that a comparison tells negative zero from `+0` or `NaN` from itself. A comparison with a registry symbol or an object operand, or of a read scalar with another operand form, O, with a row of LLP 0162 B5 first missing. Q61 with the value reads of a valid decoded Date of the ordinary part of `M`, `MX` or `MB` (LLP 0133, LLP 0156 B10 item 1) S by LLP 0162 B35, for `D`, for the direct carries, which have no Date, and for the container for the virtual carries that read LLP 0162 B5: the kind test `x instanceof Date` and `getTime`, `valueOf`, `toISOString`, `getUTCFullYear`, `getUTCMonth`, `getUTCDate`, `getUTCDay`, `getUTCHours`, `getUTCMinutes`, `getUTCSeconds` and `getUTCMilliseconds`, under SG with the global `Date` of the components and the client decoder (`new Date(Date.parse(…))` at the `D` case), IN for `%Date%` and `%Date.prototype%`, no own property on a decoded Date, the premise `DW` that React does not change the time value, the own properties or the prototype of a decoded Date, and the premise `DI` that the client `toISOString` is a fixed function of the time value: corresponding Dates have the same finite time value in `≈` (LLP 0133 B4), no step writes the time value after the parse of the holder, and each method is a function of that value, with no throw; the results are read scalars of LLP 0162 B30 item 2, so they go only into comparisons, `String(n)`, text and lookup arguments that LLP 0162 B2, B5, B30 and B34 already admit. Date identity, invalid Dates, setters, a Date as an operand of a conversion, a comparison or `+` (a string conversion calls the local `toString`), local-time and locale reads, `toJSON`, `toUTCString` and Dates in collections, outcomes or fresh trees O, with the obligations of the limits of LLP 0162 B35. Q61 with the length and element reads of a decoded typed array S by LLP 0162 B36, for `D`, for `SU` and `SJ`, and for the container for `SJH` and the virtual carries that read LLP 0162 B5: `t.length`, `t.byteLength` and `t[i]` with a literal or traversal index below the length, on the eleven view kinds of LLP 0097 other than `DataView` (binary leaves of LLP 0107 in the ordinary part and in the outcomes of handles; the fresh trees of LLP 0159 B19 hold none), under SG with the typed-array globals of the client decoder, IN for `%TypedArray.prototype%`, no own property, the premise `TS` that from the completion of its row until the sample no step changes the bytes of the window, detaches, transfers or resizes the buffer, or changes the own properties or the prototype of a decoded typed array, and the premise `LE` that the client has one `[[LittleEndian]]` in both runs: corresponding typed arrays have the same kind and bytes in `≈` (LLP 0107, LLP 0097), the length reads are the built-in getters, and an element read is `RawBytesToNumeric` of the same bytes, with each NaN encoding read as `NaN` and negative zero kept; the results are read scalars of LLP 0162 B30 item 2. A backed view of an input chunk or a copy in a run of the client, and a virtual slice view of a re-split, give the same reads under `TS`. The buffer, the offset and the identity of a typed array, the authored element under another byte order, element writes, methods, kind tests, `ArrayBuffer`, `DataView` and `Float16Array` O, with the obligations of the limits of LLP 0162 B36. Q61 with the byte lengths and data-view getters of a decoded `ArrayBuffer` or `DataView` S by LLP 0162 B37, in the same extent as LLP 0162 B36: `a.byteLength` of an `ArrayBuffer`, `v.byteLength` of a `DataView`, and `v.g(o)` or `v.g(o, b)` of a `DataView` for the ten getters `getInt8`, `getUint8`, `getInt16`, `getUint16`, `getInt32`, `getUint32`, `getFloat32`, `getFloat64`, `getBigInt64` and `getBigUint64`, with a Number literal offset `o`, not a BigInt literal, whose end `o` plus the width is at most the byte length, and a literal `true` or `false` or an omitted byte order, under SG with the global `DataView` of the client decoder, IN for `%ArrayBuffer.prototype%` and `%DataView.prototype%`, no own property, and `TS` for the two kinds: the client always copies an `ArrayBuffer` row into a new fixed-length buffer, and a `DataView` is a backed view of an input chunk or a copy, with a fixed byte length; corresponding values have the same kind and bytes in `≈`, and a getter is `RawBytesToNumeric` of the same bytes with the byte order of the code, so no `LE` is needed; each NaN encoding reads as `NaN` and negative zero is kept; the results are read scalars of LLP 0162 B30 item 2, and BigInt results are admitted BigInts of LLP 0162 B33. Read scalar operands S by LLP 0162 B38, in the same extents as LLP 0162 B36 and B37 and under their premises, with each operator scoped separately: `t[x]` with a read scalar `x` of LLP 0162 B30 item 2 when `ToPropertyKey(x)` is a canonical numeric string whose Number is a valid integer index in bounds (a Number integer in bounds, negative zero as index 0 of a typed array that is not empty, a BigInt in bounds, or the canonical decimal string of an index), and `v.g(x)` or `v.g(x, b)` with a read scalar `x` that is not a BigInt when `ToIndex(x)` does not throw and the offset plus the width is in bounds (`NaN`, negative zero, `undefined`, `null` and `false` give 0, `true` gives 1, a fraction is truncated and a string goes through `StringToNumber`). S by LLP 0162 B39, in the same extents and under the same premises, with no `LE` for a `DataView`: `v.g(o, y)` for the eight getters with more than one byte, an offset of LLP 0162 B37 or B38 in bounds and a read scalar byte order `y` that `ToBoolean` converts; and `t[x]` with a read scalar or literal `x` whose key is fixed and canonical but not a valid integer index, which gives `undefined` with no byte or prototype read, for `NaN`, infinities, fractions, negative values, indices not less than the length, every canonical key of an empty typed array and the string `"-0"`, with negative zero as a Number reading index 0 only when the typed array is not empty. A BigInt key that is not in bounds is canonical or not by the round trip of `CanonicalNumericIndexString`, not by its size. The `undefined` result goes only to kind tests, comparisons, lookup arguments and operands of LLP 0162 B38 and B39, never to text, a child, a receiver or a `use` operand. LLP 0162 B40 keeps these keys and the numeric conversions of LLP 0162 B2, B5 and B30–B39 that the language fixes with no premise, and makes the others the same in both runs under a premise `NC` that the client makes the same choice of `RoundMVResult` and `Number::toString` in both runs; under `NC` the `undefined` read also holds for each other canonical key that misses, by one gate of LLP 0162 B39 item 2 (a fixed key with no premise, every key under `NC`), and the record row `x.k` takes a numeric literal key with its text fixed or under `NC`. The buffer, the offset and the identity of a buffer or a data view, setters, `getFloat16`, resize and transfer reads, kind tests, offsets that fail the `T` of LLP 0162 B38, element keys that are not canonical (whose `[[Get]]` reads the prototype chain) or not fixed without `NC` of LLP 0162 B40, symbol and object keys, BigInt offsets, byte orders of `getInt8` and `getUint8`, byte orders that are neither literals nor read scalars and other operand forms O, with the obligations of the limits of LLP 0162 B37–B39. Q61 with the native lookups `m.get(k)`, `m.has(k)` and `s.has(k)`, with a scalar argument of LLP 0162 B30 item 2, S for the container for `MH`, `MXH`, `MBH`, the classes of B15, `MRFH`, `MRLH`, `MRUH`, `MRSH` and `MRKH` by LLP 0162 B30, for `MRIH` by LLP 0162 B31 and for `MRGH` by LLP 0162 B32, where a BigInt argument finds the BigInt key or member with the same mathematical value and no key or member of another type, under the premises of LLP 0162 B21–B29 with IN and A3 as stated: the hint models hold no decoded collection (KH3), the collections do not change after construction, and each `has` gives the same boolean and each `get` corresponding values, with no claim that `get` tells a missing key from an `undefined` value. `delete`, object arguments and arguments from other operations, such as arithmetic, O, with a declared read in LLP 0162 B5 first missing. Q61 with the presence reads `k in x` and `Object.hasOwn(x, k)` of a decoded plain record, with a literal or read scalar key, and `Object.keys(x)` of an ordered record with `ks.length` and `ks[i]` of its list, S by LLP 0162 B41, for `D`, for the direct carries (presence for the records that their lifts read, own keys only for the root `v` of LLP 0162 B11 and the record `o` of LLP 0162 B13 step 7) and for the container for the virtual carries (own keys only for the records of the trees of `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`), under SG with the global `Object`, IN, A3, `WS` and `NC` of LLP 0162 B40 for a Number key or a Number literal list index that the language does not fix (a list index is a traversal index or a Number literal whose nonnegative integer value below the length `T` checks before its key is made, LLP 0162 B44 correction 1): the client makes each record by `JSON.parse` with the prototype `%Object.prototype%` of its client realm, the revival deletes the same `undefined` fields in both runs (R-087) and no later write changes the own keys, their order or the prototype; `Object.hasOwn` reads own keys only, and `in` at a key that is not own also reads the unmodified `%Object.prototype%` of each client realm, with `OP` of LLP 0162 B42 that both have the key or neither, with no accessor run; the key list is a new Array whose length and elements are read scalars, used only by index and in a traversal, with no method, identity, write or element key. `x.hasOwnProperty(k)` (an own field `hasOwnProperty` can shadow it), `for…in`, other reflection, own keys of records whose order is not in the observation, result objects, wrappers and other receivers, symbol and object keys and value reads with a computed key other than those of LLP 0162 B42 O, with the obligations of the limits of LLP 0162 B41. Q61 with the value read `x[k]` of a decoded plain record with a key operand of LLP 0162 B41, S by LLP 0162 B42 only when the key is an own key or missing on `%Object.prototype%`, for `D`, for the direct carries and for the container for the virtual carries, under IN, A3, `WS`, `NC` for a Number key that the language does not fix and the premise `OP` of LLP 0162 B42: for each key at which a read reaches `%Object.prototype%`, the two client realms have it both or neither, and for an inherited `x.k` both have an own data property whose value is a built-in function with the `[[Prototype]]` `%Function.prototype%` of its realm and no `[[IsHTMLDDA]]` internal slot, with an accessor on either side outside, with no claim that the two runs share a realm or SameValue intrinsics; an own key gives the corresponding field values with no getter, and a missing key gives `undefined`; the inherited reads of the row `x.k` and of LLP 0162 B27 and `in` of LLP 0162 B41 now read `OP`. Inherited values of `x[k]`, accessor keys such as `__proto__`, a write, `delete`, a call or an optional form of `x[k]`, other receivers and other key forms O, with the obligations of the limits of LLP 0162 B42. Q61 with the value list `vs = Object.values(x)` of an ordered record, with `vs.length` and `vs[i]` for a list index of LLP 0162 B41 below the length, S by LLP 0162 B43 in the extents of `Object.keys` of LLP 0162 B41 (for `D`, for the root `v` of LLP 0162 B11 and the record `o` of LLP 0162 B13 step 7 among the direct carries, and for the container for the records of the trees of `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, `MRIH` and `MRGH`), under SG with the global `Object`, IN, A3 and `WS`, and `NC` only for a Number literal index that the language does not fix, with no `OP`: `EnumerableOwnProperties` takes the own keys in the order of `Object.keys` and reads the value of each own data property with no getter and no prototype read, so the lists have the same length and corresponding decoded values in the same order, and in one run `vs[i]` is SameValue to `x[ks[i]]`; the list is a new Array of the client realm, read only by index below its length and in a traversal, with no method, iteration, identity, write or element key, and an element goes only where the field read `x.k` goes, so a chunk is a `use` operand only as an admitted chunk at a position that `x.k` reaches. Q61 with the entry list `es = Object.entries(x)` of an ordered record, with `es.length`, `es[i]` for a list index below the length, and `p[0]` and `p[1]` of a pair `p` with the literal index `0` or `1`, S by LLP 0162 B44 in the extents of LLP 0162 B43, under SG with the global `Object`, IN, A3 and `WS`, and `NC` only for a Number literal index that the language does not fix, with no `OP`: `EnumerableOwnProperties` with the kind `key+value` takes the own keys in the order of `Object.keys` and makes a new pair of the key and the value of each own data property, with no getter and no prototype read, so the lists have the same length, `p[0]` the same string and `p[1]` corresponding decoded values in the same order, and in one run `es[i][0]` is `ks[i]` and `es[i][1]` is SameValue to `vs[i]`; the list and the pairs are new Arrays of the client realm, read only by index below their lengths and the list in a traversal, with no method, iteration, destructuring, identity, write or element key, and `p[1]` goes only where the field read `x.k` goes. `Object.entries` and `Object.values` of other records and receivers, the methods, iteration, destructuring and identity of a list or a pair, and `p.length` O, with the obligations of the limits of LLP 0162 B43 and B44. Q61 with `Object.getOwnPropertyNames(x)` and `Reflect.ownKeys(x)` of an ordered record, with the length and a list index of LLP 0162 B41 below the length, S by LLP 0162 B45 in the extents of LLP 0162 B43, under SG with the globals `Object` and `Reflect`, IN, A3 and `WS`, and `NC` only for a Number literal index that the language does not fix, with no `OP`: the production client makes each own property of a record by `JSON.parse` as an enumerable data property with a string key and keeps its attributes in the revival and the later writes, so a record has no symbol key and no key that is not enumerable, and both methods give the list of `Object.keys`, a new Array of the client realm with the uses of a key list. Descriptors, symbols, the prototype, extensibility and other reflection, other records and receivers, and the methods, iteration and identity of the list O, with the obligations of the limits of LLP 0162 B45. The element read `a[i]` of a dense array S by LLP 0162 B5 only for a traversal index, a Number literal (F1 or `NC`), a BigInt literal or a string literal whose value or text `T` checks to be a nonnegative integer below `a.length` (LLP 0162 B45 correction 1); an index that is out of range or not an index, whose `[[Get]]` reads `%Array.prototype%`, O. Q61 with an element read `a[x]` of a dense array, or `ks[x]`, `vs[x]`, `es[x]` or `ns[x]` of a list of LLP 0162 B41 or B43–B45, with an index `x` that is a read scalar or a literal-list element of LLP 0162 B30 item 2, S by LLP 0162 B46 in the extent of the row or the list that it reads, with no new premise, `NC` only for a Number literal list element that the language does not fix, and no `OP`: `T` checks that the key is the decimal digits of a nonnegative integer below the length (an integer Number or negative zero, a BigInt, or a string of those digits with no sign and no leading zero), so the read gives an own element with no prototype read. Arithmetic and other operand forms, a computed index of a pair, and keys that fail `T` O, with the obligations of the limits of LLP 0162 B46. Other renderers and reads O (B10). Development (B27), profiling off: S for the mixed roots `MD` (`M` of B10 with `k ≥ 2`, an ordinary part of LLP 0107 records, dense arrays, scalars, text and binary leaves only, no Promise, collection, Date, symbol, Blob, thenable, hint or alias, and no array return) in the conditional LLP 0113 B1 profile of LLP 0126 B5 under DN, AH, MS and S, for the Flight facts of B2–B7 only: `Δ = 2P(4S+7)` with `P` over the root, the ordinary part, the items of all handles and the returns, the largest ID at most `AM' + Δ`, one main word merged by LLP 0135 in which each capture precedes the `C` of its own handle unless a write returns `false`, and close after the debug debt. Development, profiling on: S for the same inputs `MD-P` in the unpatched default `NODE_DEV` bundle under LLP 0126 B9 items 1–6, with the execution premise of B12 for this `k` and DN for every job: one `N` row per request, first on main, no timing `D` row, no forwarding, the B12 bridge with no alias arm reached, and one more debug unit. Client for both: the response is held strongly from `getRoot` to the last `C` of all handles, development listeners run in later jobs at step boundaries, and no decoded authored value differs from production. Debug information of the handles and client bookkeeping are outside the authored projection, with no ruling. Completed agreement and liveness are separate results. Array returns, the other families of `M` in development, replay, a debug channel, a `startTime` option, the patched build, authored console calls and authored ledger use O. The lift to development O, with `RJ` of LLP 0162 B3 first missing. Development with direct root Blob fields (B28): S for `MDB` and `MDB-P`, the inputs of `MD` and `MD-P` with `n ≥ 1` fresh unshared benign Blobs held directly by root fields (the Direct case of LLP 0159 B1), under the Blob premises of LLP 0159 B1, HD (host read code makes no console call), SB (read, ping and batch service) and, in `MDB-P`, FT (a finite timing difference): per Blob `1 + m + h` IDs, no capture and no debug unit, `1 + 2(m + h)` regular units in `MDB`, and in `MDB-P` one more unit for one regular timing `D` row at `b` with no ID, queued before the definitions and the model at `b`; the largest ID at most `AMB + Δ` with `Δ` of B27. Each Blob block is contiguous in the regular queue, and on main diagnostic rows can come inside a block and, after a `false` write, after the last `C` and the last regular row. Client: the `D` row finds chunk `b` absent or PENDING, attaches an initialized timing entry and calls no controller; debug entries stay on chunks or on the internal array, not on the Blob. The response is held from `getRoot` to the last `C` and in the fill form to the last model at `b`; in the subscription form, while the program holds chunk 0, chunk 0 holds the response through its reason until the first `then`, and each missing `b` is then retained. No ruling on metadata. Development with Promise-result Blob fields (B29): S for `MDBQ` and `MDBQ-P`, the inputs of `MD` and `MD-P` with `n ≥ 0` direct Blob fields of B28 and `nP ≥ 1` more root fields that each hold an exact unshared native Promise `p` fulfilled directly with its own fresh benign Blob (the Promise result case of LLP 0159 B1), under the premises of B28 and DI (`p._debugInfo` nullish when read), DN for the Promise jobs, SB for the fulfillment, ping and retry, FT for each `q` and `b` and, in `MDBQ-P`, NL (the lookup at line 7431 is null, a premise only, with no claim that a Node host meets it): per field `2 + m + h` IDs, no capture and no debug unit, `2 + 2(m + h)` regular units in `MDBQ`, and in `MDBQ-P` one regular timing `D` row at `q` and one at `b`, each before the model at its ID; the largest ID at most `AMBQ + Δ`. The block of `q` follows the root row and precedes the block of its `b` in the regular queue. Client: chunk `q` is exposed as the field value and chunk `b` is internal; debug entries of `b` move to its internal array in the no-listener branch of `initializeBlockedChunk` before any wake, so none reach `q`, and the Blob gets none; each registration on chunk `q` gets one call with the Blob in a later job, in registration order; a dropped row after the last `C` changes no observation, and the release of a PENDING `q` hands its retain to a PENDING `b` in one synchronous step. With `n = 0` the root has no readiness edge on any `q` and is granted at row 0 in the fill form and in the first `then` in the subscription form, where its recipe holds the response while the program holds chunk 0. No ruling on metadata. Development with valid Date leaves (B30): S for `MDD` and `MDD-P`, the inputs of `MD` and `MD-P` with valid singly held Dates at own fields of `R` or of ordinary records and at own indices of ordinary dense arrays, under the exact Date premises of LLP 0159 B26 and DS only for byte comparisons: `toJSON` once, `$D` and the ISO text inline, the development warning skipped by its Date test, no ID, debt unit, capture, row, metadata or readiness edge, and one fresh client Date with the same time value per slot. Special numbers, BigInt and `undefined` are already in `MD` and `MD-P` by LLP 0107. B29 and B30 are separate results. Development with Blob fields and valid Date leaves (B31): S for `MDBD`, `MDBD-P`, `MDBQD` and `MDBQD-P`, the inputs of B28 and B29 with the Dates of B30 at ordinary slots, under the premises of B28, B29 and B30 and DS only for byte comparisons: the counts, bounds, blocks, word, debt, grant and retention of B28 and B29 unchanged, the same counts of IDs, units, captures, rows, timing rows, dependencies and retains as the input with each Date replaced by `null`, no wake that writes a Date slot, and one fresh client Date with the same time value per slot. Timing values are host values, with no claim that they are equal. Development with registry symbol leaves (B32): S for `MDS` and `MDS-P`, the inputs of `MD` and `MD-P` with ordinary registry symbols other than the element sentinel at own fields of `R` or of ordinary records and at own indices of ordinary dense arrays, keys possibly repeated, with no Blob field and no Date: no `toJSON` call and no capture, one ID, one regular unit and one import row per distinct key in first-visit order of the root walk, a repeated key a `$` marker only, the largest ID at most `AM' + |S| + Δ`, and in `MDS-P` main of the form import rows `1..m`, then `N`, then the rest, so `N` is the first non-import row and is first on main only when `m = 0`, with `m` set by the `pipe` time and the write results of the first flush. Import rows can follow the root row and the last `C`. A late row is processed while a PENDING symbol chunk retains the response or while the program holds the root recipe, and otherwise changes no observation. Client: one registry symbol per key and no debug data on any decoded value; entries of a symbol chunk can be copied to `_debugInfo` of chunk 0, with no ruling on metadata. Development with registry symbols beside Blob fields and valid Dates (B33): S for `MDSB`, `MDSB-P`, `MDSBQ` and `MDSBQ-P`, the inputs of B28 and B29, with or without the Dates of B31, with the symbols of B32, under the premises of B28, B29, B31 and B32, with NL a premise only and DS only for byte comparisons: distinct IDs from one counter, the largest at most `AMBQ + |S| + Δ`, the regular units of B28 and B29 plus `|S|`, and in the `-P` profiles `N` the first non-import row, so every `D` row at a `q` or `b` follows `N` and is read with the server time origin. The parse of chunk 0 waits on each direct `b` and each symbol slot that it finds absent or PENDING through one handler, so the root is granted at row 0, at the first `then`, or at the last such model or import row. A late import, `q` or `b` row is processed while a PENDING chunk retains the response or the program holds the recipe of chunk 0 or of `q`, and otherwise changes no observation. Close needs every import row and block written. Only symbol-chunk entries reach `_debugInfo` of chunk 0, with no ruling on metadata. Development with registry symbols and valid Dates (B34): S for `MDSD` and `MDSD-P`, the inputs of `MD` and `MD-P` with the symbols of B32 and the Dates of B30 and no Blob or Promise field, under the premises of B30 and B32, with DS only for byte comparisons: the IDs of B27 and `|S|` symbol IDs from one counter, the largest at most `AM' + |S| + Δ`, the regular units of B27 plus `|S|`, the debug units of B27 and no timing row, and in `MDSD-P` `N` the first non-import row, first on main only when `m = 0`. The parse of chunk 0 waits only on each symbol slot that it finds absent or PENDING, and a late import row keeps the retention of B32. A Date adds or removes no ID, unit, row, dependency, retain or debug entry, and decodes to a fresh client Date with its time value. Dates in item or return trees, shared or invalid Dates, and registry symbols in item or return trees or at the element sentinel key, in development O. Promise-result Blobs outside B29, shared, nested and collection Blobs, Blobs in outcomes, hints and failed reads in development O |
| [LLP 0157](../../llp/0157-flight-repeatable-x-readers-mixed-root.explainer.md), successful LLP 0130 `X` fields with any finite number of readers in the LLP 0156 mixed root, beside another admitted successful field, no Blob leaves | S, B2–B3: the iterable is the handle key, the `X` tag costs as `x`, LLP 0156 B3–B5 hold, readers reach no server state | S, B4–B5: one slot array per handle, one cursor per reader, length the maximum of the write index and cursors, designated cells shared by all readers. F, B9 | S, B4–B5: outcome done with `undefined` by ordinal. Surplus cells are shared exactly when reserved before C, so a call after C can read a retained cell; wrapper and chunk identity are outside the observation by LLP 0126 B1, with the exact dependency stated. F, B9 with three witnesses | S at step boundaries, reentrant calls inside fills and the close loop, B4: the site law holds inside a wake, the pending clause only at step boundaries. Delivery S, LLP 0160 B3: the readers of a shared cell get the same result object. Delivery S for the B12 input, LLP 0160 B11, eager or late grants only. Callback order only LLP 0160 B7 | S, B6 under the cited service, EOF after receipt inert. F, B9 | S, B7 with the single-shot and ordinary parts, ledger-off and, by B8, the pinned flag-on build with no authored ledger use (execution premise of LLP 0156 B12). S, B12 for one `X` as the only root field with any finite number of readers, in both profiles, no model run. Development, standalone ([LLP 0130](../../llp/0130-flight-repeatable-iterator.explainer.md) B12–B14): S for `SXD`, the successful roots of LLP 0130 with its two readers, no Blob leaf, a return that is not an array and an iterable with no own `_debugInfo` (DX), in the conditional LLP 0113 B1 profile of LLP 0126 B5 under DN, AH, MS and S, and S for `SXD-P`, the same inputs in the unpatched default `NODE_DEV` bundle under LLP 0126 B9 items 1–6, with the execution premise of LLP 0156 B12 for `k = 1` applied also to the method function of the iterable. The only development step that the `X` field adds is the read of `_debugInfo` of the iterable, and DX makes it forward nothing. The IDs, debt and close are those of LLP 0126 B7 with `A` of LLP 0130 B2. In `SXD-P`, `N` is first on main, no timing `D` row is queued and `N` adds one debug unit. Client for both: a reserved cell is retained once, whichever reader reserves it; the response is held strongly from `getRoot` to C; development listeners run in later jobs at step boundaries; late service reads no weak reference; and no decoded authored value differs from production. The `_debugInfo` of the decoded iterable, the wrappers and the client bookkeeping are outside the authored projection, with no ruling. `SXD` is conditional and is not a proof for the default bundle. No runtime evidence and no model run. LLP 0130 B14: S for `SXR` and `SXR-P`, the inputs of `MX1` with any finite number `r ≥ 2` of readers under the premises and the two profiles of `SXD` and `SXD-P`, and, as a separate claim, S for `SXR1` and `SXR1-P` with `r = 1`; the production base is `MX1` of B12, and the certified observation is that of B5. Client for any `r`: each factory call has its own private `nextReadIndex`; readers share the cells, and each reserved cell is retained once; development listeners run in later jobs through native wrapper closures; each reader observes the production outcome and partition at its sites; the array bounds of B4 apply to the largest cursor; and late service after `C` or EOF reads no weak reference. No ID, debt unit, row, capture or debug entry depends on `r`. `r = 0`, other iterables, array returns, Blob leaves, Ordinary Rejecting X, other profiles and the development lift O, with `RJ` of LLP 0162 B3 first missing for the lift. Development, mixed (B13–B15): S for `MXD`, the inputs of `MX` with `k = 2`, one `X` field with exactly two readers under DX and one single-shot field, the ordinary part, no alias and no array return of LLP 0156 B27, in the profile of `MD`, and S for `MXD-P`, the same inputs in the profile of `MD-P`, with the execution premise of LLP 0156 B12 for `k = 2` applied also to the method function of the iterable. The walk of the iterable makes no capture, and its read of `_debugInfo` forwards nothing by DX. `Δ = 2P(4S+7)` with `P` as in LLP 0156 B27, the largest ID at most `AM' + Δ` from one counter with `A` of LLP 0130 B2 for the `X` handle, one main word merged by LLP 0135 in which each capture precedes the `C` of its own handle unless a write returns `false`, and close after the debug debt. In `MXD-P`, `N` is first on main, no timing `D` row is queued, nothing is forwarded, no alias arm of LLP 0156 B12 is reached and `N` adds one debug unit. Client for both: a reserved cell of the `X` handle is retained once, whichever reader reserves it; the response is held strongly from `getRoot` to the last `C`; development listeners run in later jobs, so every program call comes at a step boundary of both controllers and the wake transient of B4 does not occur for program calls; late service reads no weak reference; and no decoded authored value differs from production. The `_debugInfo` of each handle, the wrappers and the client bookkeeping are outside the observation of B5, with no ruling. `MXD` is conditional and is not a proof for the default bundle. No runtime evidence and no model run. B14: S for `MXR` and `MXR-P`, the inputs of `MXD` and `MXD-P` with any finite number `r ≥ 2` of readers of the `X` field, and, as a separate claim, S for `MXR1` and `MXR1-P` with `r = 1`, with the same field set, ordinary part, DX, return and profiles; the server word, bounds and debt of B13 do not depend on `r`, and the client facts are those of LLP 0130 B14 for the `X` handle. B15: S for `MXF` and `MXF-P`, the inputs of `MX` with `k ≥ 2` iterator fields, of which `x ≥ 1` are `X` fields, each with a fixed finite number `ri ≥ 1` of readers under DX, and `k − x ≥ 0` are single-shot fields, with the ordinary part, no alias, no array return and the two profiles of B13; the method calls run in field order in the root job, the server word, `Δ`, `AM'`, debt and close are those of LLP 0156 B27 for this `k`, with one `N` row in `MXF-P` and nothing forwarded; client: each handle has its own buffer, latch, write index and controller, no cell is shared across handles, each reserved cell is retained once, the shared pending count stays at least one until the last `C` of all handles, cross-handle factory and `next()` calls run in later jobs at step boundaries of every controller, and late service reads no weak reference. No ID, debt unit, row, capture or debug entry depends on a reader count. An `X` field with no reader, the other families of `M`, Blob leaves, other iterables, array returns, Ordinary Rejecting X, other profiles and the development lift O, with `RJ` of LLP 0162 B3 first missing for the lift. Blob leaves in the next row. Hints that the generators make before they first suspend S by LLP 0156 B14 (`MXH`), with the relaxed execution premise EH, the observation of the base and no claim on host effects; Q61 S for `MXH` for the container by [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B22, with the slice transfer `ST-X` for the readers, relation 3 and the wrapper shape outside `≈` and no claim on host effects. One `X` as the only root field with hints S by LLP 0156 B15 (`MX1H`), and Q61 S for it for the container by LLP 0162 B24, with `ST-X` for one field, under SIR and no claim on host effects. Other hints, Rejecting X, outcome-dependent call programs and aliases O. Q61 S for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8 inside `MRF`, as in the previous row, with the B12 input (`MX1`) by LLP 0160 B11. The successful standalone roots of LLP 0130 with no Blob leaf are `MX1` under the program `ΠX` of LLP 0162 B15 (both factory calls and all `next()` calls in the root callback, counts fixed and possibly past the terminal) and the added premises G and LG, the client made without `unstable_allowPartialStream`, P1–P5 of LLP 0155 B1 with the reader structure of B4, NS, SV, IN and H1–H3 of LLP 0160 B1 and A1–A7 of LLP 0161 B1: LLP 0162 B15 checks the membership, the two factory calls, the shared designated cells and the surplus sharing of B5 relation 3 outside the declared reads. Staggered factory and `next()` calls and demand from returning listeners S under the program class `ΠL` of LLP 0162 B16, with one `render` in the root callback that captures only the calls of that callback. A write to the render input after `render` is outside the fixed render inputs of Q61: LLP 0162 B16 derives in prose two schedules with different final trees, which is neither a check nor a counted FAIL. A `render` outside the root callback breaks `RS` item 1, and a render input from a later call is a write to the render input after `render`. Path-N nodes S under the class `ΠN` of LLP 0162 B17, with H1–H3 and the loop premise `FA`: `await` on an iterator site and one `for await` loop over a reader that only the loop and the root callback call, with no abrupt exit; such a loop makes exactly `M + 1 − m0` calls, or one, in every completed run (Lemma S), and never closes its iterator, which has no `return`. Other path-N forms, `await` in the root callback, loops over readers that other nodes call, other outcome-dependent programs, timers and other triggers O (L1). LLP 0130 in its ledger-off profile alone O, with LG first missing. A root of LLP 0130 whose generator makes such hints is in `MX1H` or `MB1H` when its hint-free base meets items 1–4 of LLP 0162 B15 and the calls meet KH1–KH5 and EH, and then Q61 S by LLP 0162 B24 under its programs, with `ΠX` a program of `Π`; with the premises of LLP 0130 alone O, LG first missing (LLP 0162 B24 limits). Other renderers and reads O (LLP 0162 B10) |
| [LLP 0158](../../llp/0158-flight-blob-leaves-mixed-root.explainer.md), benign public Blob leaves in the successful outcomes of the single-shot and `X` fields of the LLP 0157 mixed root, `k ≥ 2` iterator fields, and one such field as the only root field (B12) | S, B2–B5: a Blob task with one ID and one pending unit per leaf, after the own-root hit of the outline for a whole-return Blob, the input block in one retry of a work batch, order facts O1–O4 only, isolation of keys, `modelRoot`, row size, task sets and the abort signal, debt at job boundaries with each `C` counted until it is queued, no close while a Blob is read. Several Blob leaves in one return, B13 | S, B5 projection onto the LLP 0128 B2 edges per handle. Input rows route by ID, not to a controller (B6) | S, B7: outcomes as LLP 0128 per single-shot handle and LLP 0157 per `X` handle; the readers of an `X` share the Blob of a designated cell. Several Blob leaves of one return release one outline handler, B13 | S, B6: Blob edges local to one handle, the model at `b` a late ordinary writer. A grant wake is inside a subscribed fill when `b` precedes it (wake transient of LLP 0157 B4), and in the dispatch of `b`, at a step boundary, when `b` follows the parse. A deferred return wakes after the latch, under the closed lemma. Delivery S, LLP 0160 B4: a deferred grant after every Blob position is filled, one call per registration | S, B8 under read, ping and batch service | S, B7 in both ledger profiles, B9 for the pinned flag-on build. S, B12 for one single-shot or `X` field as the only root field, in both profiles. S, B13 for several Blob leaves in one return. S, B14 for one field with Blob leaves beside an ordinary part. Blobs at root fields in the next row. Blobs in collections and nested slots, shared Blobs, failed reads, `File` and subclasses O. No model. Q61 S for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8 inside `MRF`, as in the LLP 0156 row, with the B12 input with an `X` field and no Blob leaf, which is `MX1`, by LLP 0160 B11. The single-shot B12 input with Blob leaves contains the standalone roots of LLPs 0127–0128 under the added premises of LLP 0162 B14, which checks the membership and traces the deferred grants. The `X`-field B12 input with Blob leaves contains the successful standalone roots of LLP 0130 with Blob leaves under `ΠX` and the added premises of LLP 0162 B15, with BB, HR and BD. These inputs and the B12 and B14 inputs are in `D`, so the S holds also under the program classes `ΠL` and `ΠN` of LLP 0162 B16–B17, with H1–H3 and `FA` for `ΠN`. Hints that the generators make before they first suspend S by LLP 0156 B14 (`MBH`) for the B1 input, with the relaxed execution premise EH and every Blob task done before close; Q61 S for `MBH` for the container by [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B23, with the slice transfer `ST-B` for the Blob chunks, holders and deferred grants, the added premise SI and no claim on host effects. The B12–B14 inputs with hints S by LLP 0156 B15, and Q61 S for them for the container by LLP 0162 B24, with `ST-B` for one field and the exact count of the outline handler for several Blob leaves in one return, under SI and no claim on host effects. Blob bytes and identity, other renderers and reads O (LLP 0162 B10) |
| [LLP 0159](../../llp/0159-flight-blob-root-fields.explainer.md), fresh unshared benign public Blobs at root fields of the LLP 0158 mixed root, held directly or as the whole result of an unshared native Promise held directly by a field | S, B2–B5: the walk that visits the Blob reserves `b` and writes the marker into its holder row, the root row or the row at `q`. The input block follows that row in a later batch, under O1–O4 of LLP 0158 only. One more token of the LLP 0134 B8 induction, pending conservation with Blob and Promise units, no close while a Blob is read. A Promise-result Blob misses the dedupe map | S, B5: the projection per handle is that of the base class. Input rows route by ID (B6) | S, B7: each new Blob is one allocation with its fixed bytes and type, in its own alias class. Handle outcomes as the base class | S, B6: the root waits for the relevant dependencies missing at its parse, the base ones and each direct `b` not yet arrived, and for no Promise result. With none missing it completes in its parse, in the fill of row 0 or in the program call at a lazy parse. Otherwise it completes in the dispatch of the final base or Blob writer, at a step boundary of every controller. A late root grant only removes schedules, so the handle lemmas hold. Delivery S, [LLP 0161](../../llp/0161-flight-chunk-callback-delivery.explainer.md) B3–B11 for `MRF`, with the base same-row aliases of LLPs 0107 and 0117 patched in the completion of their own parse (B11): the root and `$@` chunks are exposed, list and Blob chunks internal-only; `$@` names a chunk with no readiness edge; a list mixes program functions and references only if the base input exposes a chunk and another row has a readiness edge to it (conditional, not shown to occur); each registration with a resolve function gets one call with the chunk value, each reference one fulfillment, depth first in array order; eager and deferred grants inside row dispatches before EOF. Callback order only LLP 0161 B9 | S, B8 under read, ping, fulfillment and batch service | S, B7 in both ledger profiles, B9 for the pinned flag-on build. B12: fresh singly held acyclic non-Proxy nested records and dense arrays with only Blob leaves below such a field or Promise result, inline in the holder row, one dependency group per holder row at every depth. B13: Blob values of a fresh Map with scalar keys and Blob members of a fresh Set, held directly by a root field; the list outline retried in the root job before the root row, the list waits on each missing `b`, the root on the list, one construction per collection. B14: such collections at the end of those paths below a root field or a directly held Promise result; the list outline retried in the root job or the retry of `q` before its holder row, creators the root unit, the unit of `q` and the unit of `L`, a nested slot waits in its holder group, the list is an independent chunk, one root group for all fields. B15: one slot and release lemma for the admitted `createBlob`, `createMap` and `createSet` uses at ordinary slots and the empty key. B16: the outline frame only at its admitted sites. B17: such a collection as the whole result of a Promise held directly by a root field, released at the empty key. B19: one structural induction over successful finite fresh singly held non-Proxy trees of records, dense arrays with no own property other than indices and `length`, Blobs, Maps with scalar keys, Sets and fulfilled default-arm exact native Promises at any depth, with short scalar leaves (the B13 key domain) at any position, scalar Set members distinct by value, and empty records, arrays, Maps and Sets, discharging N1–N7 of B18 at each site; inner list rows precede outer list rows, a waiting inner list adds one dependency to its outer list group, a short scalar reserves nothing and adds no dependency, and a short scalar Promise result gives an untagged row at `q` that completes in its parse. B20: long texts with no lone surrogate at every position of those trees, Map keys and whole Promise results included (`MRL`); one ID and two pending units per slot, the text pair pushed in the holder job before the holder row and never cut by a flush, its chunk `INITIALIZED` before the holder parse under every byte partition, so it adds no dependency, and a long-text Promise result gives the row `"$t"` at `q` that completes in its parse. B21: `undefined` at every own slot of those trees, Map keys, Set members and whole Promise results included (`MRU`); the walk returns `$undefined` and reserves nothing, the marker adds no dependency, the client deletes an `undefined` plain-record field (R-087, used only there) and keeps an `undefined` array index, pair index, Set member and Promise result, and an `undefined` Promise result gives the row `"$undefined"` at `q` that completes in its parse. Delivery for `MRU` S by LLP 0161 B14: the marker adds no chunk, edge, entry or reference, no fill writes a deleted key, and a registration on a `q` whose whole result is `undefined` gets one call with `undefined`. Q61 for `MRU` S by LLP 0162 B27, which puts its inputs over the bases of LLP 0162 B1 in `D`: a read at a deleted record key gives in both runs the same inherited value of the unmodified `%Object.prototype%`, an intrinsic for keys such as `constructor`, never text, a `use` operand or a traversed value, and no claim that it is `undefined` or the authored value. Hints for `MRU` S by LLP 0156 B18 (`MRUH`); Q61 for `MRUH` S for the container by LLP 0162 B27, through `ST-F` with the `undefined` slots, under SIR and SI, with no claim on host effects. B22: the special numbers negative zero, `NaN`, `Infinity` and `-Infinity` at the value positions of those trees, which are the fields of `R`, record values, array indices, Map values and whole Promise results (`MRS`), with `Number` and `Number.isFinite` unmodified on the server (LLP 0159 B19 item 5) and the globals `Infinity` and `NaN` fixed by the language; the walk returns `$-0`, `$Infinity`, `$-Infinity` or `$NaN` and reserves nothing, the marker adds no dependency, the client writes the number back with no deletion, the observation compares each special number by SameValue with no projection, and a special-number Promise result gives its row at `q` that completes in its parse. Delivery for `MRS` S by LLP 0161 B15: the marker adds no chunk, edge, entry or reference, and a registration on a `q` whose whole result is a special number gets one call with that number. Q61 for `MRS` S by LLP 0162 B28, which puts its inputs over the bases of LLP 0162 B1 in `D`: kind tests, comparisons with literals and `String(n)` give the same result in both runs, with no claim that strict equality or `String(n)` tells a special number from another number, and no arithmetic is declared. Hints for `MRS` S by LLP 0156 B19 (`MRSH`); Q61 for `MRSH` S for the container by LLP 0162 B28, through `ST-F` with the special numbers, under SIR and SI, with no claim on host effects. B23: `NaN`, `Infinity` and `-Infinity` as Map keys and Set members (`MRK`); negative zero is never a key or a member of a native Map or Set, because every ECMAScript step that adds one changes negative zero to `+0` or copies an existing member; the list holds the keys and members of `[[MapData]]` and `[[SetData]]` in order, the walk returns `$NaN`, `$Infinity` or `$-Infinity` at index 0 of a pair or at an index of a Set list, and the client decodes them by the same cases; the keys and members are distinct by SameValueZero, so the construction adds each once and keeps the order and size. Delivery for `MRK` S by LLP 0161 B16. Q61 for `MRK` S by LLP 0162 B29, which puts its inputs over the bases of LLP 0162 B1 in `D`: the size and iteration reads of LLP 0162 B5 give the same keys and members in the same order, with no claim that the texts of the keys of one Map are distinct. Hints for `MRK` S by LLP 0156 B20 (`MRKH`); Q61 for `MRKH` S for the container by LLP 0162 B29, under SIR and SI, with no claim on host effects. B24: BigInt values at the value positions of those trees (`MRI`), never a Map key or a Set member, with `BigInt.prototype.toString` unmodified on the server, the global `BigInt` unmodified on the client, and the allocation premise of LLP 0126 B3 for the decimal text; the walk takes the BigInt branch, finds no taint entry and returns `$n` with the decimal text (no leading zero, `-` for a negative value), which is inline with no escape, length field or charge in the LLP 0107 sets, the client case `n` parses it back to a SameValue BigInt and writes it back with no deletion, the marker adds no dependency, and a BigInt Promise result gives its row at `q` that completes in its parse. Delivery for `MRI` S by LLP 0161 B17: the marker adds no chunk, edge, entry or reference, and a registration on a `q` whose whole result is a BigInt gets one call with it. Q61 for `MRI` S by LLP 0162 B31, which puts its inputs over the bases of LLP 0162 B1 in `D`: kind tests and `===` and `!==` with a literal give the same result in both runs, a BigInt argument of a lookup of LLP 0162 B30 matches no key or member of `MRI` in either run, and no text, conversion, arithmetic or property read of a BigInt is declared; LLP 0162 B32 Part 3 adds the loose and relational comparisons with a literal, and LLP 0162 B33 the decimal text by `String(x)`, a substitution of an untagged template and `+` with a text operand. Hints for `MRI` S by LLP 0156 B21 (`MRIH`); Q61 for `MRIH` S for the container by LLP 0162 B31, under SIR and SI, with no claim on host effects. B25: BigInt Map keys and Set members of those trees (`MRG`), under the premises of B24; `CanonicalizeKeyedCollectionKey` keeps a BigInt, and the keys and members are distinct by SameValue, so `1n`, `1`, `'1'` and `'$n1'` are four keys; the walk of the list at `L` reaches index 0 of each pair and each index of a Set list by the index loop, takes the BigInt branch and writes the `$n` marker with no escape, charge, ID, row or pair, a string `$n…` key is escaped to `$$n…`, the client case `n` revives each key and member to a SameValue BigInt and writes it back, the marker adds no dependency, and `new Map` and `new Set` add each key and member once in list order, so each decoded Map and Set has the authored keys and members in the same order and size. Delivery for `MRG` S by LLP 0161 B18. Q61 for `MRG` S by LLP 0162 B32, which puts its inputs over the bases of LLP 0162 B1 in `D`: the size and iteration reads give the same keys and members in the same order, a BigInt key or member is read by the kind tests, the comparisons with a literal and as a lookup argument, as text only by the forms of LLP 0162 B33 and never as the key of an element, and a lookup of LLP 0162 B30 with a BigInt argument finds the same entry in both runs. Hints for `MRG` S by LLP 0156 B22 (`MRGH`); Q61 for `MRGH` S for the container by LLP 0162 B32, under SIR and SI, with no claim on host effects. The loose and relational comparisons of a BigInt scalar with a literal S by LLP 0162 B32 Part 3, for `MRI` and `MRG`: the comparison row of LLP 0162 B5 now admits all eight operators for a BigInt, by the value-only and total steps of `IsLooselyEqual` and `IsLessThan`, and nothing else changes. Array holes O, with an observation rule for holes first missing. Q61 with the native lookups `m.get(k)`, `m.has(k)` and `s.has(k)` S by LLP 0162 B30, for the inputs of `D` and for the container for `MRFH`, `MRLH`, `MRUH`, `MRSH`, `MRKH`, by LLP 0162 B31 `MRIH` and by LLP 0162 B32 `MRGH`, with a scalar argument of LLP 0162 B30 item 2 (a literal, a traversal index, a `Literal` element of a literal list, a scalar result of a declared read, or the result of a kind test, a comparison with a literal by an operator of the comparison row of LLP 0162 B5 or of two read scalars (LLP 0162 B34), `String(n)` of a read number, `String(x)` of a read BigInt or `String(i)` of a traversal index, a concatenation by `+` or an untagged template literal of strings and read BigInts (LLP 0162 B33), or an earlier `has`), under IN and A3 as stated: arguments are SameValue in both runs by well-founded induction, the argument is canonicalized and compared by SameValue, so negative zero finds `+0` and `NaN` finds `NaN` in both runs, `has` gives the same boolean and `get` corresponding values or `undefined` in both runs, with no claim that `get` tells a missing key from an `undefined` value. `delete`, other collection methods and lookups with an object argument or an argument from another operation, such as arithmetic, O, with a declared read in LLP 0162 B5 first missing. A collection whose entries a host adds by other steps O, with an inventory of those steps first missing. The decimal text of a BigInt from a declared read S by LLP 0162 B33, under SG of LLP 0162 B2 item 3. A raw BigInt child, conversion to a Number, arithmetic, methods, object coercion and property reads of a BigInt O, with a row of LLP 0162 B2 or B5 first missing. A comparison of two read scalars of LLP 0162 B30 item 2 by any of the eight operators S by LLP 0162 B34, for every scalar class of the row, BigInts included. A comparison with a registry symbol or an object operand, or of a read scalar with another operand form, O, by the scope of LLP 0162 B5, with a row of LLP 0162 B5 first missing. B26: valid fresh Dates at fields of the mixed root, nested record values, own array indices, Map values or whole native Promise results (`MRD`). Nested visits convert before object dedupe; the whole result is already a marker when stringified at its Promise ID. Each marker adds no ID, debt, row or dependency, and revives once with the authored epoch. Delivery S by LLP 0161 B19; hints S by LLP 0156 B23 (`MRDH`) under producer DS for stable marker bytes. LLP 0162 B47 adds `MRD` over the stated bases to `D` and carries `MRDH` for the container only through `ST-F`, not actual erased replay. The Date reads of LLP 0162 B35 use its admitted paths and premises, with client DI only for ISO text. A Map-value Date is in `≈` only: B35 adds no method read on a direct `m.get(k)` result (LLP 0162 B47). B27: invalid fresh Dates at the same value positions (`MRDN`). A nested slot calls native `toJSON`, gets `null` and gives the walk, charge and word of an authored `null`; the whole result is the spec-fixed 8-byte token `"$Dnull"`, with no ID, debt, row or dependency and no DS. Under the client host premise DN (`Date.parse("null")` returns normally with the same Number in the compared runs; the specification does not fix it), completed runs agree on `null` at nested slots and on Date kind and time value at the whole result. Authored round trip S only at the whole result under DN0 (that time value is `NaN`); at a nested slot it is O, with a ruling first missing, and no ruling is added. Delivery S by LLP 0161 B20; hints S by LLP 0156 B24 (`MRDNH`). LLP 0162 B48 adds `MRDN` over the stated bases to `D` under DN and carries `MRDNH` for the container only. It admits the B35 kind test at the whole result and treats a nested `null` as a read scalar; time-value, UTC and ISO reads of an invalid Date O, with a row of LLP 0162 B5 first missing. B28: one valid fresh Date at several of these value positions (`MRDS`), at nested slots, at the whole results of distinct Promises, or both; every other node stays singly held. No write of `writtenObjects` takes a Date: nested slots convert before the object branch, and W4 has the `emptyRoot` parent and a string result, so each W4 lookup misses after any prior slot in any job order. So the server run equals the `MRD` run with a distinct Date of the same time value at each slot, with the same per-slot charges and no change to IDs, ledger, debt or orders. The client makes one Date per materialized slot; grants on one chunk share its value. The B26 observation applies at each slot, with no identity observation or claim. The authored alias between slots is lost: it is O, with a ruling first missing, and R-092 is not extended. Delivery S by LLP 0161 B21; hints S by LLP 0156 B25 (`MRDSH`) under DS per slot. LLP 0162 B49 adds `MRDS` over the stated bases to `D` and carries `MRDSH` for the container only, through the virtual run of the re-split, with the B35 reads at each slot and no identity read. Date keys and Set members, Dates shared through a shared node, mutable Dates, shared invalid Dates, Date identity, Date-valued handle outcomes and local-time reads O by LLP 0159 B26–B28 and LLP 0162 B35. B29: a fresh record or array at several positions of the trees of B19, with all its positions in one holder (the root, one list or one Promise result) and no cycle (`MRA`); the first home is fixed by the walk order of that holder, each later visit hits the path entry with the holder ID, takes the plain hit arm with `modelRoot` `null`, and writes `$H:k1:…:kn` into the holder row; the flag-on `recordUnitReference` call returns at its own-row test, so no ledger write; no ID, pending unit, row, task or reservation is added, and the rows are those of `MRF` with a short string at each later position. Delivery S by LLP 0161 B22: each alias is a B11 same-row alias, met with its holder `BLOCKED`, patched in the completion of that parse before the holder initializes and before any wake, with `e ≥ 0` Blob or list waits. The decoded alias partition equals the authored one at every position of the new work, with Set members distinct; completed runs agree under every byte partition. B30: a fresh record or array of those trees shared across holders (`MRAX`), with each position in the root holder a nested slot of the root row, every other position a nested slot of a Promise row or the whole result of a Promise, no position with a list holder, and no cycle; the root job ends before every Promise retry (N2, P2), so the first home is in the root row in every schedule, no writer replaces its path entry, and each Promise visit hits it: at a nested slot the plain hit arm, at a whole result the arm of the current root with another reference, both returning `$0:k1:…:kn` with the same text in every schedule; with the flag on, the call `recordUnitReference(unit of q, 0)` adds one dirty unit per such Promise with the one dirty reference 0, which stays buffered because the declarations stay `null` (LLP 0156 B12 J1–J6, the edge of LLP 0112 B8), with no ID, pending unit, row, ledger row or wait; the rows are those of `MRF` with a short string at each later position, and the root row precedes each referring Promise row. Delivery S by LLP 0161 B23: the program holds a chunk `q` only after it receives the value of chunk 0, so chunk 0 is `INITIALIZED` at each parse of a row at `q`; the read walks own fields of first-home shells and maps the allocation of the first home with no handler, dependency, reference or resolve-list entry, and a whole-result row completes in its parse with that allocation. The decoded alias partition equals the authored one at every position, Promise results included; completed runs agree under every byte partition. Source reachability and liveness are stated apart: the arms are shown at the pin with no claim that an input or schedule occurs, and each Promise group completes after its own Blob and list waits only. B31: a fresh Map or Set of those trees at several nested slots of one holder (`MRM`), never a Promise result or a Map key, with no Blob below it on a path that passes through no Promise; the walk writes its path entry with the holder ID `H` before the Map or Set branch reserves the list `L`, so `L` is reserved once at the first home and no path passes through the collection; no writer replaces that entry, the retry of each nested list restores the running unit of `H`, and each later visit takes the plain hit arm, whose flag-on call returns at the own-row test, and writes `$H:k1:…:kn` with no outline, ID, pending unit, row or ledger write. Delivery S by LLP 0161 B24: the row at `L` is complete before the row of `H` under every byte partition, its nested parse adds no wait and ends `INITIALIZED`, so the marker maps the list once and the first-home slot holds the collection before the completion of the parse of `H` patches each alias. The decoded alias partition equals the authored one with the collections included; completed runs agree under every byte partition; reachability and liveness are stated apart. B32: a fresh Map or Set of those trees (`MRMX`) with exactly one position in the root holder, a nested slot of the root row, and each other position in the row of a distinct exact native Promise, a nested slot of that row or the whole result, with no list holder, no Blob below it on a path that passes through no Promise, and no cycle; the root job ends before every Promise retry (N2, P2), so the walk writes the path entry `$0:k1:…:kn` before the Map or Set branch reserves `L` with a `null` key path and no implicit slot (3512), in every schedule; no writer replaces that entry, and each Promise visit hits it before the Map or Set branch, at a nested slot by the plain hit arm and at a whole result by the arm of the current root, with no outline, list, ID, pending unit or row; with the flag on, the call `recordUnitReference(unit of q, 0)` adds the buffered dirty edge of B30 and no dirty reference to `L`. Delivery S by LLP 0161 B25: the row at `L` is complete before row 0, its nested parse ends `INITIALIZED`, so the marker maps the list once and the first-home slot holds the collection, which no patch or wake writes again; chunk 0 is `INITIALIZED` at each parse of a row at `q`, and the read walks own fields of first-home shells and maps that collection with no handler, dependency, reference or resolve-list entry; a whole-result row completes in its parse with it, and each registration on `q` gets one call with it at the slot or as the value. The decoded alias partition equals the authored one, Promise results included; completed runs agree under every byte partition; reachability and liveness are stated apart. B33: the leaves of `MRD` (B20–B26) below the shared records and arrays of `MRA` (`MRAD`); a leaf has one slot, visited once at the first visit of its parent, so each long-text slot of the authored graph takes one ID and two pending units whatever the number of positions above it, and a Date below a shared node gets one `toJSON` call; each later position takes the plain hit arm, whose path string skips the string branch, so it never takes a text row or a Date test at any length or last unit; the leaf steps make no dedupe or ledger write, so first homes, paths and rows are those of `MRD` with a short string at each later position, and each text pair precedes the one row that names it. Delivery S by LLP 0161 B26: each leaf revives once in the one first-home shell and adds no wait, each alias slot holds the placeholder `null`, so R-087 deletes no alias slot or path key, and the completion writes the shell with its leaves in place. The `MRD` observation holds at each leaf slot, with R-087 at plain-record fields only, and the alias partition at each node position; a Date below a shared node is read through each position as its one allocation, with no Date identity observation; completed runs agree under every byte partition. B34: the shared kinds of B29–B32 in one input (`MRAMX`), a cross-holder node or collection with several nested positions in the root row and in one Promise row, ready lists, the B19 leaves, no list holder for a cross-holder node; each first home is fixed by the input, and each later position takes the plain hit arm or the arm of the current root with no outline, list, ID, pending unit or row; every path entry goes only through first-home records and arrays and ends at a first-home slot, so no patch writes a slot on a path; with the flag on, each Promise unit gets at most one dirty reference, the number 0, repeated calls return at the test for a repeated reference (1291), and the root and list units get none. Delivery S by LLP 0161 B27: chunk 0 is `INITIALIZED` at each parse of a row at `q`, each of several reads in one row returns the one decoded node with no dependency, and the self patches read only stable first-home slots. The decoded alias partition equals the authored one for all shared nodes together, Promise results included; completed runs agree under every byte partition. B35: the leaves of `MRD` (B20–B26) in `MRAMX` (`MRAMXD`), with `MRAD`, and `MRAX`, `MRM` and `MRMX` with those leaves, as subsets; each leaf slot has the holder of its parent (0, `L`, `q` or a same-holder `H`), is visited once at the first visit of its parent in the first-home walk, and each later position or whole-result reference visits no slot below it, so each long-text slot of the authored graph takes one ID, two pending units and one pair, pushed in its holder job before the one row that names it, and row 0 precedes each referring row at `q`; a Date is converted once and a whole-result Date misses the dedupe map; leaf steps make no dedupe or ledger write, so first homes, paths, rows and the dirty reference 0 are those of `MRAMX` with a short string at each later position; keys and members of each shared Map or Set are revived in place in the one list parse, distinct by SameValueZero, with no negative zero and no Date, and the mapper runs once. Delivery S by LLP 0161 B28: each leaf revives once in the row of its holder and adds no wait, so each list stays ready; a first-home key, an alias placeholder `null` and a cross-holder slot never revive to `undefined`, so R-087 deletes no path key or alias slot, and each read sees chunk 0 with its deletions done. The `MRD` observation holds at each leaf slot with the B34 alias partition; completed runs agree under every byte partition; reachability and liveness are stated apart. B36: the shared Promises of kind S and kind X of LLP 0164 B12 in one input with `MRAMXD` (`MRAMQXD`), with disjoint structural and Promise kinds, positions at authored slots with the holder of the first-home parent, and an acyclic union graph with the Promise-result edges; first homes are fixed by the input and no path passes through a Promise, alias, read or waiting slot; a cross-holder whole result takes the current-root arm (5043); with the flag on, own-row structural hits return at 1279 and the dirty references of the unit of each row are the union of its kind S IDs, its later kind X IDs and, for a Promise row with a cross-holder position, the ID 0, as one ID or a Set that can hold 0, buffered at 6106; debt per identity and per long-text slot; pairs before their one row under FIFO; R-087 at plain-record fields only, Map keys and Set members distinct, valid Dates at one slot. Delivery S by LLP 0161 B29: one chunk per `q`, kept at the normal close; chunk 0 is `INITIALIZED` at each parse of a Promise row, by exposure through a delivered value and with no readiness edge into `q` from another row, for any number of `$@`; ready lists and first-home slots as in B27; per-registration grants. The `MRD` observation with the node and Promise alias partitions; completed runs agree; reachability and liveness are stated apart. Hints S by LLP 0156 B26 (`MRAMQXDH`), with no Q61 lift. [LLP 0164](../../llp/0164-flight-same-holder-shared-promise.explainer.md), separate from B29–B34: an exact native successful Promise of the B19 trees at `m ≥ 2` nested slots of one holder, the root, a Promise task or a list task, with no other shared node (`MRQ`); the first visit takes the default arm (1807) and makes one task, ID and pending unit, one status reaction and one value reaction, and the entry `$@q`; each later visit takes the reuse arm (5021) and returns the same `$@q` with no task, ID, reaction or row; with the flag on, each later visit records `q` in the buffered dirty references of the unit of the holder, a number or a Set, and no ledger row is sent. Delivery S by LLP 0161 B2 with the `MRQ` exception, one or more `$@` in the row of the holder, and B5 per registration: the client revives each `$@q` to the one chunk for `q`, with no readiness edge, wait, patch or ready list. The decoded Promise alias partition equals the authored one (LLP 0107 B1). LLP 0164 B10: the leaves of LLP 0159 B20–B26 with the shared Promises of `MRQ` (`MRQD`), at every position that their sections admit, in any holder, below or beside a shared Promise, Map keys and Set members included, and as the whole result of a shared Promise; each leaf slot has one owner, walked once, so each long-text slot takes one ID and two pending units whatever the number of positions above it; the later visits return `$@q` with no descent, and the W4 retry of `q` renders a leaf result once into one row at `q` (a Date result misses at 4998 and writes no entry); the leaf steps make no lookup, dedupe write or ledger call, so the dirty references of the holder unit are still exactly the IDs of its shared Promises, buffered; each text pair precedes the one row that names it, `$@q` never names `t`, and the leaves add no wait; keys and members stay distinct by SameValueZero, since a chunk is no leaf. Delivery S by LLP 0161 B2 with the `MRQ` exception, B5 and B13–B19: each registration through any position gets the one value of `q`, a leaf included. R-087 deletes no position of a shared Promise, also when its result is `undefined`, and is applied once per plain record. The `MRD` observation holds at each slot with the Promise alias partition; a Date result is one allocation per run with no Date identity observation; completed runs agree under every byte partition; reachability and liveness are stated apart. LLP 0164 B11: a shared Promise of the B19 trees with B19 scalar leaves, its first home at a nested slot of row 0 and its other positions at nested slots of row 0 or of the rows of other Promises, never a list holder or a whole result, with no other shared node (`MRQX`); the root job fixes the first visit, the reservation of `q` and its creator; each later visit takes the reuse arm (5015) and returns `$@q` without reading the status, also after `P` and `q` are settled; with the flag on, it records `q` in the buffered dirty references of the unit of its own row (7720, 7724), a number or a Set, and no step reads the order of the dirty list. P2 is used for row 0 only; a row at another Promise can come before or after the row at `q`, and the row at `q` is written before the close. Delivery S by LLP 0161 B2 with the `MRQX` exception and B5: each `$@q` in any row revives to the one chunk for `q`, which the normal close keeps, with no readiness edge and no read of chunk 0, and delivery is per registration. The decoded Promise alias partition equals the authored one; completed runs agree; reachability and liveness are stated apart. LLP 0164 B12: the same-holder shared Promises of B1 (kind S) and the root-first shared Promises of B11 (kind X), any finite number of each, in one input with the leaves of `MRD` (`MRQXD`), acyclic, with no other shared node; each first visit is fixed by the input, in the walk of the holder for kind S and in the root job for kind X; each later visit returns `$@q` by the reuse arm; with the flag on, the dirty references of the unit of each row are the union of the IDs of the kind S Promises of that row and of the kind X Promises with a later position in it, buffered at 6106; debt is per Promise identity and per leaf slot (`AT` of B10); each long-text pair precedes the one row that names it under FIFO; each position decodes to the one chunk for `q`, which the normal close keeps; R-087 at plain-record fields only; Map keys and Set members stay distinct; a leaf or valid Date as the whole result of either kind is one slot. Delivery S by LLP 0161 B2 with the `MRQXD` exception and B5, per registration; completed runs agree on the `MRD` observation with the Promise alias partition; reachability and liveness are stated apart. LLP 0164 B13: kind X of B12 extended to later positions in Map values, Set members and nested slots of lists (kind XE, `MRQXDE`), with kind S unchanged, under the first-home guard G: the first root-job position, in W1 order with the W3 walk of each list put in at its Map or Set, has the holder 0; the first visit is at the root first home in the root job, with the creator `u0` (3482, 1189, 7724); each later visit in a list takes the reuse arm and returns `$@q` (5024), and with the flag on records `q` in the buffered dirty references of the list unit (7720, 1279, 6106); a root-job list row precedes row 0, which precedes the row at `q`, and no order between a deferred list row and the row at `q` is used; each `$@q` in a list row, parsed nested in its holder, revives to the one chunk for `q`, which the normal close keeps, with no readiness edge or wait; Map entries kept and Set size and order kept. Delivery S by LLP 0161 B2 with the `MRQXDE` exception and B5, per registration; completed runs agree on the `MRD` observation with the Promise alias partition; no hint claim. Positions with a list holder outside `MRQXDE` (a first root-job position with a list holder, with the first visit in a list frame and the creator `uL`, or no position with the holder 0; first missing), first homes in Promise rows (a schedule-indexed first home and a wait into a recipe or `BLOCKED` chunk first missing), a shared Map or Set whose list can be `BLOCKED` at its marker (no order certificate: each self patch comes before each fill of a waiting slot), a cross-holder Map or Set whose list can be `BLOCKED` at its marker (no proof that the wake fills the first-home slot before chunk 0 is `INITIALIZED`), aliases into the list of a collection, Maps and Sets shared across holders other than those of B32 and B34, shared Blobs, Promises shared across holders other than those of `MRQX` and `MRQXDE`, a shared Promise as the whole result of a Promise, Promises beside the shared nodes of B29–B34 other than those of `MRAMQXD` (B36), the leaves of B27 and B28 with `MRQX`, `MRQXD`, `MRQXDE` and `MRAMQXD`, same-holder shared Promise results, invalid Dates and Dates at two slots in `MRA`, the renderer rule for a Date below a shared node, the leaves of B27 and B28 and Date keys and members in `MRAX`, `MRM`, `MRMX`, `MRAMX` and `MRQ`, Q61 for `MRA`, `MRAX`, `MRM`, `MRMX`, `MRAD`, `MRAMX`, `MRAMXD`, `MRAMQXD`, `MRQ`, `MRQD`, `MRQX`, `MRQXD` and `MRQXDE` (deferred, with renderer identity reads undeclared) O. The trees of B19–B25 hold no binary leaf; the length and element reads of a typed array of the base input S by LLP 0162 B36, and the byte lengths and data-view getters of LLP 0162 B37 with the read scalar operands of LLP 0162 B38 and the read scalar byte orders and canonical keys that miss of LLP 0162 B39, as in the LLP 0156 row. Blob keys, long strings with a lone surrogate or above the bounds of B20 item 5 and the LLP 0107 leaves other than `undefined`, numbers and BigInts, rejecting or assimilating Promises, trees in handle outcomes, shared or held-elsewhere Promises, shared Blobs and failed reads O. No model. Q61 S for the renderers of [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) B8, as in the LLP 0156 row. Hints that the generators make before they first suspend S for `MRF` by LLP 0156 B16 (`MRFH`), under KH1–KH5, KR and EH, with the observation of the base and no claim on host effects; Q61 for `MRFH` S for the container by LLP 0162 B25, through the slice transfer `ST-F` for the root, list and Promise groups of B19, under SIR and SI, with no claim on grant timing or host effects. Delivery for `MRL` S by LLP 0161 B13: each text chunk is installed before its first reader, outside the domain, with no list, and `"$t"` adds no entry. Q61 for `MRL` S by LLP 0162 B26, which puts its inputs over the bases of LLP 0162 B1 in `D`. Hints for `MRL` S by LLP 0156 B17 (`MRLH`), with the text pairs the same with and without hints and no hint row inside a pair; Q61 for `MRLH` S for the container by LLP 0162 B26, through `ST-F` with the text chunks, under SIR and SI, with no claim on IDs, byte partitions or host effects. Other renderers and reads O (LLP 0162 B10) |
| LLP 0130 and LLPs 0136–0141, Ordinary Rejecting X | S per flush, LLPs 0135–0137. Whole runs O, except the LLP 0138 pipe-time pair | S, LLP 0130 B6–B10. M, LLP 0139. X: Q65, a designated call of the LLP 0138 pair | X: Q64. Other inputs with a call past `t` O (LLP 0134 B7) | S and F, LLP 0141 normal service domain. Throwing callbacks O | M, LLP 0140 under fairness. Final empty owed item O | Inside LLP 0134 only with an accepting writable. Other authors and larger high-water marks O. Q61 O |

Premises of the S and M cells, in addition to the bounds in each B1:

- **Producer.** Each LLP's B1. For LLPs 0151–0154 these include
  distinct fresh flat records, each `pi ≥ 1`, the ID bound of LLP 0126
  B3, no user code in a yield or done job, the host and realm premises
  of LLP 0148 B1, admitted synchronous hint sites, no `$` hint key, and
  the ledger flag with no authored ledger use.
- **Transport.** The healthy writable of LLP 0135: ordered acceptance,
  a later `drain` and no early error or close.
- **Client service.** LLP 0126 B4 and LLP 0141 B11: returning
  listeners, successful initialization and host job service.
  LLP 0126 B4 also needs representable growth at each reservation.
  For surplus calls of LLPs 0150–0154, P1–P8 of LLP 0155 B1: one
  reader, no-argument calls, no reentrant input, the two array
  conditions, the LLP 0141 B6 domain for listeners, H1–H3 for path N,
  and a program that depends only on observed outcomes.
- **Demand.** A consumer program fixed before the schedule. The source
  proofs allow calls past the terminal ordinal. The demand and split
  models of LLPs 0151, 0152 and 0153 make no such call
  (`Want ≤ NItems + 1`),
  so no M cell covers surplus calls. The F cells for surplus calls are
  the abstract client model of LLP 0155 B10, which assumes the row
  word, and the producer compositions of LLP 0155 B11 and B12, which
  derive it from the producer models of LLPs 0151–0154 and refine to
  B10 at fixed profiles. The M cells for surplus calls of LLPs 0153
  (`p ≥ 1`) and 0154 are the hand inductions of LLP 0155 B12 and B13:
  safety refinement to B10 for every admitted profile, and the B10
  safety laws at every size carried through it. Both are safety only.
  For LLPs 0150–0152, LLP 0155 B16 proves the same refinement for the
  yield and plain-writer compositions for every admitted profile (M),
  and B13 carries the laws to them. No refinement links the bounded clients of the
  demand and split models to B10. For LLPs 0153 (`p ≥ 1`) and 0154,
  LLP 0155 B14 maps the same compositions to the split certificate of
  LLP 0153 B11 for every admitted profile, safety only (M). With a
  fourth obligation, every wake and close loop ending, and a program
  of at least `NItems + 1` calls, it proves `STerminates` on the image
  for every admitted profile (M). It gives no fairness of the image and
  no completion of surplus calls. LLP 0155 B15 gives, on the same
  compositions, completion of a finite owed program of calls and
  `then` calls, surplus sites included, for every admitted profile (M),
  as settled model states only. LLP 0155 B16 gives the same on the
  yield and plain-writer compositions (M), with no split projection.
- **Models.** For M cells, the `ASSUME` clauses, the stated fairness and
  the `ENABLED` reading of LLP 0153 B14. Source liveness, that the
  server, host and consumer supply that fairness, is a premise.

No row gives a Q60 cutoff. The F cells are regressions. Q61 needs the
completed decoded equality of a row first and then a render proof.
The R-088 primary tree has one (LLP 0111 B5). LLP 0162 B8 gives one for
the positional boundary renderers over `MRF` of LLP 0159 B19, and by
its B26 over `MRL` of LLP 0159 B20, with the
iterator handles of LLPs 0156–0158, `MX1` included, in production, under
its premises `T`, SG of LLP 0162 B2 item 3, `WS`, `RS`, `RW` and `EL`. LLP 0162 B11 gives one
for the same renderers over the hint-free standalone roots `R0` and
`R1` of LLPs 0150–0154 with one reader, from the source proofs of
those families and of LLP 0160, under the family premises, P1–P8 of
LLP 0155 B1 and NS, SV, IN and H1–H3 of LLP 0160 B1, with completion
as a premise. Those roots are also inputs of `M` with `k = 1` when
the premises of `M` hold, the ledger premise of LLP 0156 B12 among
them. It gives one for the input `R` of those families with its
admitted hints, for the container only, under the further host
premises HD, HN, CD, HL and HE. LLP 0162 B12 gives one for the
standalone roots `{sequence: g}` of LLP 0126 with one reader, from
LLP 0126 B2–B4 and the pinned client, which are also inputs of `M`
with `k = 1` under the premises of `M`, and for the container for the
inputs of LLPs 0143–0144 with admitted hints, through the erasure of
LLP 0143 B6, under the ledger premise of LLP 0148 B2 and the same host
premises. LLP 0162 B13 gives one for the hint-free roots of LLPs 0145
and 0147–0149 with one reader, from the `SU` steps of B12 and the
family proofs of the writer block, and for the container for their
inputs with admitted hints, through the erasure of each family and
the slice transfer `ST`, under the same host premises. B12 and B13
read the site delivery directly and do not claim membership in `D`
for these inputs under the ledger premise of LLP 0148 B2 alone.
LLP 0146 is a lemma with no hint rows. LLP 0162 B14 checks that the
standalone roots of LLPs 0127–0128 with benign Blob leaves are
single-shot inputs `MB1` of LLP 0158 B12, and so in `D`, under the
added premises of its items 1–6, and traces their deferred grants.
LLP 0162 B15 checks that the successful standalone roots of LLP 0130
are `MX1` of LLP 0157 B12, or an `X`-field `MB1` of LLP 0158 B12 with
Blob leaves, and so in `D`, for the program `ΠX` with two readers and
under the added premises of its items 1–4. LLP 0162 B16 widens the
program of every input of `D` to the class `ΠL`, with staggered calls
and demand from returning listeners, and one `render` in the root
callback that captures only the calls of that callback. It derives
that a write to the render input after `render` makes the final tree
depend on the schedule. LLP 0162 B17 widens `ΠL` to `ΠN` with
path-N nodes, `await` on an iterator site and one `for await` loop
over a reader that only the loop and the root callback call, under
H1–H3, `EL` and the loop premise `FA`. These nodes run only in
promise jobs. LLP 0162 B18 carries the direct proofs of B11–B13, with
and without admitted hints, to `ΠL` and `ΠN`, with P1–P7 of LLP 0155
B1 and the fixed lists of each node in place of P8 and with no claim
of membership in `D`. LLP 0162 B19 gives one for the joint roots of
LLP 0156 B1 with `k ≥ 2` single-shot fields, under the premises of
that LLP and a direct program of `ΠL` or `ΠN`, with no claim of
membership in `D`. With the premises of `M` these roots are in `D`
already. A joint root with an ordinary part, `X` fields or Blob
leaves has the ledger bridge for L1 first missing without the
premises of its base. LLP 0162 B20 carries the joint roots with hint
calls before the first suspension (`KH` of LLP 0156 B13) to the
container under the host premises of B11, through a joint slice
transfer over the re-split. LLP 0156 B14 gives the hint inventory of
the mixed roots `M`, `MX` and `MB` with such calls. LLP 0162 B21
carries `MH` to the container through a slice transfer `ST-M` for the
ordinary part, the import rows and the handles, with no claim that
`MH` is in `D`. LLP 0162 B22 carries `MXH` in the same way, through a
slice transfer `ST-X` for the `X` readers. LLP 0162 B23 carries `MBH`
in the same way, through a slice transfer `ST-B` for the Blob chunks,
the holders and the deferred grants, under the added premise SI.
LLP 0156 B15 gives the hint inventory of one iterator field and of
several Blob leaves in one return, and LLP 0162 B24 carries those
classes in the same way, with an exact count for the outline handler.
LLP 0156 B16 gives the hint inventory of the Blob root fields and
fresh trees of `MRF` of LLP 0159 B19 (`MRFH`), and LLP 0162 B25
carries `MRFH` in the same way, through a slice transfer `ST-F` for
the root, list and Promise groups of LLP 0159 B19. LLP 0156 B17 gives
the hint inventory of the long texts of `MRL` of LLP 0159 B20
(`MRLH`), and LLP 0162 B26 carries `MRLH` in the same way, through
`ST-F` with the text chunks added. LLP 0159 B21 gives the completed
decoded equality of `MRU`, with `undefined` at every own slot of those
trees. LLP 0161 B14 gives its delivery, LLP 0162 B27 puts its inputs
in `D`, LLP 0156 B18 gives the hint inventory of `MRUH`, and LLP 0162
B27 carries `MRUH` in the same way, through `ST-F` with the
`undefined` slots read. LLP 0159 B22 gives the completed decoded
equality of `MRS`, with negative zero, `NaN` and the infinities at the
value positions of those trees, compared by SameValue. LLP 0161 B15
gives its delivery, LLP 0162 B28 puts its inputs in `D`, LLP 0156 B19
gives the hint inventory of `MRSH`, and LLP 0162 B28 carries `MRSH` in
the same way, through `ST-F` with the special numbers read. LLP 0159
B23 gives the completed decoded equality of `MRK`, with `NaN` and the
infinities also as Map keys and Set members, and with each collection
in the authored order and size. LLP 0161 B16 gives its delivery,
LLP 0162 B29 puts its inputs in `D`, LLP 0156 B20 gives the hint
inventory of `MRKH`, and LLP 0162 B29 carries `MRKH` in the same way,
through `ST-F` with the keys and members read. LLP 0162 B30 adds the
native lookups `m.get(k)`, `m.has(k)` and `s.has(k)` with a scalar
argument of its item 2 to the declared reads, for `D` and for the
container for the classes of LLP 0162 B21–B29. LLP 0159 B24 gives the
completed decoded equality of `MRI`, with BigInt values at the value
positions of those trees, compared by SameValue. LLP 0161 B17 gives its
delivery, LLP 0162 B31 puts its inputs in `D`, LLP 0156 B21 gives the
hint inventory of `MRIH`, and LLP 0162 B31 carries `MRIH` in the same
way, through `ST-F` with the BigInt values read, with the lookups of
LLP 0162 B30. LLP 0159 B25 gives the completed decoded equality of
`MRG`, with BigInt Map keys and Set members, compared by SameValue,
and with each collection in the authored order and size. LLP 0161 B18
gives its delivery, LLP 0162 B32 puts its inputs in `D`, LLP 0156 B22
gives the hint inventory of `MRGH`, and LLP 0162 B32 carries `MRGH` in
the same way, through `ST-F` with the keys and members read, with the
lookups of LLP 0162 B30. LLP 0162 B32 Part 3 widens the comparison row
of LLP 0162 B5 to all eight operators for a BigInt scalar with a
literal. LLP 0162 B33 adds the decimal text of a BigInt from a
declared read, by `String(x)`, a substitution of an untagged template
and `+` with a text operand, Map keys and Set members included, for
`D` and for the container for `MRIH` and `MRGH`, under the premise SG
of LLP 0162 B2 item 3 that the globals `String`, `Array` and `Date`
are the built-ins, which every `String` call and the kind tests
`Array.isArray` and `instanceof Date` read; the function
`Array.isArray` rests on IN. LLP 0162 B34 adds the comparison of two
read scalars by the eight operators, for `D`, for the direct carries
and for the container for the virtual carries that read LLP 0162 B5,
with symbol and object operands outside. LLP 0162 B35 adds the kind
test `instanceof Date` and the reads `getTime`, `valueOf`,
`toISOString` and the UTC getters of a valid decoded Date of the
ordinary part of the base input, in the same extent, under SG, IN,
`DW` and `DI`, with results that are read scalars. Date identity,
invalid Dates, setters and local-time reads stay outside. LLP 0162 B36
adds `t.length`, `t.byteLength` and the element read `t[i]` in bounds
of a decoded typed array, for `D`, for `SU` and `SJ`, and for the
container for `SJH` and the virtual carries, under SG with the
typed-array globals of the client decoder, IN, `TS` and `LE`, with
results that are read scalars. The buffer, the offset, identity,
writes, `ArrayBuffer` and `DataView` stay outside of B36. LLP 0162 B37
adds `a.byteLength` of a decoded `ArrayBuffer`, `v.byteLength` of a
decoded `DataView`, and the ten native getters of a decoded `DataView`
with a Number literal offset in bounds and a literal or omitted byte
order, in the same extent as B36, under SG with the global `DataView`
of the client decoder, IN and `TS`, with no `LE`. LLP 0162 B38 widens
the key of `t[x]` and the offset of a getter to a read scalar, with
each operator scoped separately: a canonical key with a valid index
in bounds after `ToPropertyKey`, a BigInt key included, and an offset
in bounds after a `ToIndex` that does not throw, with no BigInt
offset. LLP 0162 B39 admits a read scalar byte order of the eight
getters with more than one byte, with no `LE`, and the `undefined`
result of a canonical key that passes the gate of its item 2 but is not a valid index,
with no prototype read, and corrects the bounds of B38 for negative
zero, large BigInts and the text of an integer. LLP 0162 B40 separates
the numeric conversions that the language fixes from those with a
choice of `RoundMVResult` or `Number::toString`, and adds the premise
`NC` that the client makes the same choice in both runs, also for a
string compared with a boolean or, by a relational operator, with
`null`. LLP 0162 B41 adds the presence reads `k in x` and
`Object.hasOwn(x, k)` of a decoded plain record and `Object.keys(x)`
of an ordered record, under SG with the global `Object`, with own
presence separated from inherited presence. LLP 0162 B42 adds the
value read `x[k]` of a decoded plain record with an own or missing
key, under the premise `OP` on the `%Object.prototype%` of the two
client realms, which the inherited reads of LLP 0162 B5, B27 and B41
now also read. LLP 0162 B43 adds the value list `Object.values(x)` of
an ordered record, with no `OP`, and LLP 0162 B44 the entry list
`Object.entries(x)` with the key and the value of each pair. Both read
`NC` only for a Number literal list index that the language does not
fix. LLP 0162 B45 adds `Object.getOwnPropertyNames(x)` and
`Reflect.ownKeys(x)` of an ordered record, under SG with the global
`Reflect`, and bounds the element index of a dense array to an own
index. LLP 0162 B46 admits an element index of a dense array or of
those lists that is a read scalar or a literal-list element, under the
same own-index check. The buffer, the
offset, identity, setters, `getFloat16`, offsets that fail the `T` of
B38, keys that are not canonical, or not fixed without `NC` of
LLP 0162 B40, symbol and object keys,
and other byte orders stay outside, and so do the presence reads,
value reads with a computed key, value and entry lists, reflection
and receivers that LLP 0162 B41–B45 do not admit, and dense-array
and list indices outside LLP 0162 B5 and B46. The hinted
carries of LLP 0162 B11–B13,
B18 and B20 take the stable receipt SIR of its B21 for their runs with
hint rows.

### Plan for benign proofs

This order adds no proof, probe or gate grade by itself.

1. **Successful surplus and late calls for LLPs 0149–0154.** The
   source part is done: LLP 0149 inherits LLP 0145 B4 through
   LLP 0147 B7, and LLP 0155 proves the law for LLPs 0150–0154 in
   prose. LLP 0155 B10 checks an abstract client model with surplus
   calls, wakes and independent `then` calls at fixed profiles.
   LLP 0155 B11 and B12 compose that client with the producer models
   of LLPs 0151–0154 and check a refinement to B10 at fixed profiles.
   LLP 0155 B12 proves that refinement for LLP 0153 with `p ≥ 1` and
   LLP 0154 at every admitted profile, and LLP 0155 B13 proves the
   B10 safety laws at every size and carries them to those profiles.
   Both are safety-only hand proofs.
   LLP 0155 B14 maps the record and text compositions to the split
   certificate of LLP 0153 B11 for every admitted profile, safety only,
   so the split invariants and listener law hold with calls past
   `NItems + 1`. It proves `STerminates` on the image for every
   admitted profile with `Calls ≥ NItems + 1` under four obligations:
   transport, controller, calls and attachments through `NItems + 1`.
   That proof gives no fairness of the image and no completion of
   surplus calls. LLP 0155 B15 proves, on the compositions, that a
   finite owed program of calls and `then` calls completes under
   per-obligation fairness, surplus sites included, with no delivery
   claim. LLP 0155 B16 proves the refinement to B10, transport progress
   and the same owed completion for the yield and plain-writer
   compositions, with no projection.
   LLP 0155 B17 projects the plain-writer composition onto the split
   certificate of LLP 0152 B11, with `STerminates` on the image.
   What is left: LLP 0151 B12–B13 past `NItems + 1`, and the bounded
   clients of the demand and split models, which stay bounded through
   `NItems + 1`.
2. **Callback delivery.** Done for successful iterator sites in
   LLP 0160: the designated and surplus sites of LLPs 0150–0155, per
   handle in LLP 0156, the readers of LLP 0157, with one `X` as the
   only root field (`MX1`, LLP 0160 B11), and the Blob leaves of
   LLP 0158, in the LLP 0141 normal service domain. Each registration
   with a resolve function gets one call with the result object of
   its site, by an eager, late or deferred grant. Only the order facts
   of LLP 0160 B7 hold, and the models read the flag as the eager
   grant (B8). Done for the root, Promise-result and collection chunks
   of LLP 0159 in LLP 0161, for `MRF` with the admitted base same-row
   aliases of LLPs 0107 and 0117 (B11), and for the long texts of
   `MRL` of LLP 0159 B20 (B13): conditional mixed lists of
   program functions and references, transitive synchronous
   fulfillment, parser-local self patches before publication, and only
   the order facts of LLP 0161 B9. Done for the same-row aliases of
   the shared records and arrays of `MRA` of LLP 0159 B29 in
   LLP 0161 B22, with all positions of a shared node in one holder.
   Done for the cross-holder references of `MRAX` of LLP 0159 B30 in
   LLP 0161 B23, from Promise rows into an `INITIALIZED` root chunk.
   Done for the same-row aliases of the shared Maps and Sets of `MRM`
   of LLP 0159 B31 in LLP 0161 B24, with a list that is ready at its
   marker. Done for the cross-holder references to the shared Maps and
   Sets of `MRMX` of LLP 0159 B32 in LLP 0161 B25, from rows of
   distinct Promises into an `INITIALIZED` root chunk, with a list that
   is ready at its marker in row 0. Done for the leaves of `MRD` in the
   same-row aliases of `MRAD` of LLP 0159 B33 in LLP 0161 B26. Done
   for the mixed same-row aliases and cross-holder references of
   `MRAMX` of LLP 0159 B34 in LLP 0161 B27, with ready lists and several
   references in one row at `q`. Done for the leaves of `MRD` in
   `MRAMXD` of LLP 0159 B35 in LLP 0161 B28. Done for the same-holder
   shared Promises of `MRQ` of
   [LLP 0164](../../llp/0164-flight-same-holder-shared-promise.explainer.md)
   by LLP 0161 B2 and B5, with one or more `$@` in the row of the
   holder and delivery per registration. Done for the leaves of `MRD`
   with `MRQ` (`MRQD`) by LLP 0164 B10, with LLP 0161 B13–B19 at each
   leaf slot and a leaf as the value of a shared chunk. Done for the
   root-first shared Promises of `MRQX` by LLP 0164 B11, with `$@` in
   row 0 and in the rows of other Promises, in any order of those rows
   and the row at `q`. Done for both kinds of shared Promise with the
   leaves of `MRD` (`MRQXD`) by LLP 0164 B12. Done for root-first
   shared Promises with later positions in Map values, Set members and
   nested slots of lists, under the first-home guard (`MRQXDE`), by
   LLP 0164 B13, with `$@` in list rows parsed nested in their holders
   and delivery per registration. Done for `MRQXD` with
   `MRAMXD` (`MRAMQXD` of LLP 0159 B36) in LLP 0161 B29, with chunk 0
   `INITIALIZED` at each parse of a Promise row for any number of `$@`.
   What is left: throwing callbacks,
   rejection, same-row paths through constructor slots or to Blob,
   `$@`, handle or alias slots, paths to constructor slots other than
   those of B24 and B25, other aliases across holders, and cycles.
3. **LLP 0152 split consumer.** Done in LLP 0152 B11–B14, with
   LLP 0153 B11–B14 as the template. B11 checks a split certificate
   and a concrete split model with separate calls and `then`
   attachments at fixed profiles. B12 proves the five split invariants
   and the listener law of the certificate for every admitted profile.
   B13 proves the refinement from the concrete split model, with R1⁻
   and R2 from LLP 0155 B16. B14 proves `STerminates`, `SDrained` and
   the concrete completion properties with `Want = NItems + 1` under
   the three obligations. All are hand proofs over the models, with no
   call past `NItems + 1` and no callback delivery. The models of
   LLP 0152 B6 are unchanged. LLP 0155 B17 projects the plain-writer
   composition (`FlightSurplusReturn`) onto that certificate, the
   analogue of LLP 0155 B14, with no fairness of the image.
4. **Composition.** Put the LLP 0150–0154 families into the LLP 0134
   joint root, where yields with first-seen identities are open.
   LLP 0156 proves a root with `k ≥ 2` LLP 0126 single-shot fields,
   the LLP 0151–0154 families per handle with renamed IDs (B9), and the
   LLP 0134 Promise, collection, Date and symbol parts beside them
   (B10), first with ledgers off and then, by B12, in the pinned
   flag-on build with no authored ledger use. LLP 0157 adds successful
   `X` fields with any finite number of readers to that mixed root,
   and its B12 one such `X` as the only root field. LLP 0158 adds
   benign public Blob leaves in iterator outcomes beside another
   iterator field, its B12 one such field as the only root field and
   its B13 several Blob leaves in one return and its B14 one iterator
   field beside an ordinary part. LLP 0159 adds fresh unshared Blobs at
   root fields, directly or as the whole result of an unshared native
   Promise, by its B12 at the end of fresh nested record and dense
   array paths, by its B13 as Map values and Set members of fresh
   collections at root fields, by its B14 in such collections at
   the end of those paths, also in a Promise result, and by its B17 in
   such a collection as the whole result of a Promise, and by its B19
   in fresh trees of records, arrays, Blobs, Maps, Sets and fulfilled
   exact native Promises at any depth, with short scalar leaves and
   empty containers, by its B20 with long-text leaves at every
   position of those trees, and by its B21 with `undefined` at every
   own slot of those trees, with R-087 only at plain-record fields.
   Its B29 adds a record or array at several positions of those trees
   when all of its positions have one holder (`MRA`), with the
   authored alias partition, and its B30 one with its first home in
   the root row and its other positions in Promise rows (`MRAX`). Its
   B31 adds a Map or Set at several positions of one holder with a
   list that is ready at its marker (`MRM`), and its B32 one with a
   ready list, its first home in the root row and its other positions
   in the rows of distinct Promises (`MRMX`). Its B33 adds the leaves
   of its B20–B26 below the shared records and arrays of `MRA`
   (`MRAD`). Its B34 puts the shared kinds of its B29–B32 in one input,
   with several positions of a cross-holder node or collection in the
   root row and in one Promise row (`MRAMX`). Its B35 adds the leaves
   of its B20–B26 to `MRAMX` (`MRAMXD`). LLP 0164 adds, apart
   from B29–B34, an exact native Promise of those trees at several
   nested slots of one holder (`MRQ`), with its hint inventory only
   through LLP 0156 B26. Its B10 adds the leaves of LLP 0159 B20–B26
   to `MRQ` (`MRQD`). Its B11 admits a shared Promise with its first
   home in row 0 and other positions in the rows of other Promises
   (`MRQX`). Its B12 puts both kinds of shared Promise in one input
   with the leaves of LLP 0159 B20–B26 (`MRQXD`). Its B13 admits
   later positions of a root-first shared Promise in lists when the
   first position at the root comes before each list that holds it in
   the root job, or each such list is below a Promise (`MRQXDE`).
   LLP 0159 B36 puts `MRQXD` in one input with `MRAMXD` (`MRAMQXD`).
   LLP 0156 B13 adds public hint calls under
   admission D that each generator makes before it first suspends
   (`KH`): all run in the root task, share one key set in field order,
   add no ID, pending unit or regular row, come first under the
   premises of LLP 0143 B5, and erase to the outcome of each call of
   the base input, with the re-split of LLP 0143 B6 and an empty
   successor of any handle. LLP 0156 B14 adds the same calls in the
   mixed roots `M`, `MX` and `MB` (`MH`, `MXH` and `MBH`), with a
   relaxed execution premise that admits only these calls, a new
   ledger bridge for the hint step, the import rows in the priority
   bound and in the erased word, and the observation of the base.
   LLP 0156 B15 adds the same calls with one iterator field and with
   several Blob leaves in one return, B16 beside the Blob root fields
   and fresh trees of LLP 0159 B19 (`MRFH`), B17 with the long
   texts of LLP 0159 B20 (`MRLH`), B18 with the `undefined` slots
   of LLP 0159 B21 (`MRUH`), B19 with the special numbers of
   LLP 0159 B22 (`MRSH`), B20 with the special-number keys and
   members of LLP 0159 B23 (`MRKH`), B21 with the BigInt values of
   LLP 0159 B24 (`MRIH`), and B22 with the BigInt keys and members of
   LLP 0159 B25 (`MRGH`), and B23 with the valid Date values of
   LLP 0159 B26 (`MRDH`) under producer DS, B24 with the
   invalid Date values of LLP 0159 B27 (`MRDNH`), and B25 with the
   shared valid Dates of LLP 0159 B28 (`MRDSH`), and B26 with the
   shared nodes, shared Promises and leaves of `MRAMQXD` of LLP 0159
   B36 (`MRAMQXDH`).
   What is left: hints after a suspension and in a field `h`,
   rejection beside other handles, the other Blob cases
   of LLP 0158 B10 and LLP 0159 B10, B12–B14, B17 and B19, array
   holes, aliases
   across iterator outcomes, authored ledger use and shared
   identities other than the same-holder records and arrays of
   LLP 0159 B29, the root-first records and arrays of its B30, the
   same-holder Maps and Sets with ready lists of its B31 and the
   root-first Maps and Sets with ready lists of its B32, and the
   same-holder Promises of `MRQ` of LLP 0164 and the root-first
   Promises of `MRQX` of its B11, also together and with leaves
   (`MRQXD`, B12), and with the shared nodes of `MRAMXD` (`MRAMQXD`,
   LLP 0159 B36). Other Promises shared across holders stay open.
5. **Q61.** Lift each covered row to the final tree. Done in
   [LLP 0162](../../llp/0162-flight-final-tree-lift.explainer.md) for
   one class: inputs of `MRF` of LLP 0159 B19, by B26 of `MRL` of
   its B20, by B27 of `MRU` of its B21, by B28 of `MRS` of its B22,
   by B29 of `MRK` of its B23, by B31 of `MRI` of its B24 and by B32
   of `MRG` of its B25, by B47 of `MRD` of its B26, by B48 of
   `MRDN` of its B27 under DN and by B49 of `MRDS` of its B28,
   over the bases `M`, `MX`,
   `MX1`, `MB`, `MB1` and `MB1+`,
   with `MX1` by the delivery
   corollary LLP 0160 B11, a fixed call program run in the root
   callback, and positional boundary renderers on the pinned
   production DOM client. These renderers have function components with
   `use` only, ordinary host tags with text only, and one level of
   keyed `Suspense`. B3 proves that Flight delivers each React
   registration on a read chunk and that React's reads of a chunk are
   stutters. `RJ` of B3 derives from the pinned scheduling source that
   no React work runs inside a Flight client step, under the host
   premise `EL`. `EX` of B3 proves that the schedule-dependent React
   registrations change neither the program calls nor their outcomes,
   the parse timing included, nor the delivery of each registration of
   the program. The delivery of the React registrations is
   consequence 2 of B3. B4 proves that settled values do not change, under the
   premise `WS` that the traced client write sites are all of them.
   B5 gives the congruence table, including `r.value` on both surplus
   shapes, and B7 the commit argument for several boundaries and host
   parents. React scheduling, retry and commit service (`RS`) and the
   absence of React writes to a chunk (`RW`) stay premises, with the
   host run-to-completion premise `EL`. B9 states
   the reusable rule L1–L6. B11 proves L1–L3 directly for the
   hint-free standalone roots `R0` and `R1` of LLPs 0150–0154: root
   acquisition and delivery from the pinned client, site delivery
   from LLP 0160, `RJ` and `EX` for the stream root, and completed
   equality from the family source proofs, with completion as a
   premise and no model result. B11 also proves `RJ` for the
   admitted hint rows (`RJ-H`): the React DOM dispatcher renders,
   commits and schedules nothing, touches no chunk and writes outside
   the container, under the host premises HD, HN and CD. It also
   proves that the later React listeners of the new elements are
   inert under HL (`RL`). With HE, the lift holds for the input `R` with its
   admitted hints. B12 proves L1–L3 for the standalone roots of
   LLP 0126 and carries them to LLPs 0143–0144 through erasure and
   `RJ-H`. B13 carries B12 to LLPs 0145 and 0147–0149, without hints
   and, for the container, with admitted hints. B14 puts the
   standalone Blob roots of LLPs 0127–0128 in `D` under the benign
   Blob, host read, bound and ledger premises of LLP 0158 B1. B15 puts
   the successful standalone roots of LLP 0130 in `D` for the program
   `ΠX` with both factory calls and all `next()` calls in the root
   callback, under the generator, ledger and delivery premises and,
   with Blob leaves, those of LLP 0158 B1. B16 widens the program
   to `ΠL`: staggered factory and `next()` calls and demand from
   returning listeners, with one `render` in the root callback that
   captures only the calls of that callback. B17 widens it to `ΠN`
   with `await` and one exact form of `for await`. B18 carries the
   direct proofs of B11–B13 to both classes, with the fixed lists of
   each node in place of P8 of LLP 0155 B1. B19 carries the joint
   roots of LLP 0156 B1 with `k ≥ 2` single-shot fields to both
   classes under the premises of that LLP, which are in `D` already
   with the premises of `M`. B20 carries `KH` of LLP 0156 B13 to both
   classes for the container, with `RJ-H` and a joint slice transfer
   for `k` handles over the re-split, and no claim on host effects.
   B21 carries the mixed roots `MH` of LLP 0156 B14 with such hints to
   the three program classes for the container, with a slice transfer
   `ST-M` for the ordinary part, the import rows and the handles, and
   no claim of membership in `D`. B22 carries `MXH` in the same way,
   with a slice transfer `ST-X` for the `X` readers. B23 carries `MBH`
   in the same way, with a slice transfer `ST-B` for the Blob chunks
   and the added premise SI. B24 carries the variants of LLP 0158
   B12–B14 and `MX1` with hints, from LLP 0156 B15. LLP 0156 B16 gives
   the hint inventory of `MRFH`, the Blob root fields and fresh trees
   of LLP 0159 B19 with such hints, and LLP 0162 B25 carries it in the
   same way, with a slice transfer `ST-F` for the root, list and
   Promise groups of LLP 0159 B19. LLP 0162 B26 puts the inputs of
   `MRL` of LLP 0159 B20 in `D`, and carries `MRLH` of LLP 0156 B17
   through `ST-F` with the text chunks added. LLP 0162 B27 puts the
   inputs of `MRU` of LLP 0159 B21 in `D`, and carries `MRUH` of
   LLP 0156 B18 through `ST-F` with the `undefined` slots read.
   LLP 0162 B28 puts the inputs of `MRS` of LLP 0159 B22 in `D`, and
   carries `MRSH` of LLP 0156 B19 through `ST-F` with the special
   numbers read. LLP 0162 B29 puts the inputs of `MRK` of LLP 0159 B23
   in `D`, and carries `MRKH` of LLP 0156 B20 through `ST-F` with the
   keys and members read. LLP 0162 B30 adds the native lookups
   `m.get(k)`, `m.has(k)` and `s.has(k)` with a scalar argument of its
   item 2 to B5, for `D` and for the container for the classes of
   B21–B29. LLP 0162 B31 puts the inputs of `MRI` of LLP 0159 B24 in
   `D`, and carries `MRIH` of LLP 0156 B21 through `ST-F` with the
   BigInt values read, with the lookups of B30. LLP 0162 B32 puts the
   inputs of `MRG` of LLP 0159 B25 in `D`, and carries `MRGH` of
   LLP 0156 B22 through `ST-F` with the BigInt keys and members read,
   with the lookups of B30. Its Part 3 admits the loose and relational
   comparisons of a BigInt scalar with a literal. LLP 0162 B33 admits
   the decimal text of a BigInt from a declared read, by `String(x)`,
   a substitution of an untagged template and `+` with a text operand,
   for `D` and for the container for `MRIH` and `MRGH`, under SG of
   B2 item 3, the premise that the globals `String` and `Array` (and,
   from B35, `Date`) are
   the built-ins. LLP 0162 B34 admits the comparison of two read
   scalars by the eight operators, for `D`, for the direct carries and
   for the container for the virtual carries that read B5. LLP 0162
   B35 admits the kind test `instanceof Date` and the reads `getTime`,
   `valueOf`, `toISOString` and the UTC getters of a valid decoded Date
   of the ordinary part, in the same extent, under SG with the global
   `Date` added, IN, `DW` and `DI` for ISO text. B47 applies B35
   to the admitted receiver paths of `MRD` and of the container for
   `MRDH`. B48 applies only the kind test of B35 to the invalid
   whole-result Dates of `MRDN` and `MRDNH`. B49 applies B35 at
   each slot of a shared valid Date of `MRDS` and `MRDSH`, with no
   identity read. LLP 0162 B36 admits `t.length`,
   `t.byteLength` and the element read `t[i]` in bounds of a decoded
   typed array, for `D`, for `SU` and `SJ`, and for the container for
   `SJH` and the virtual carries, under SG with the typed-array globals
   of the client decoder, IN, `TS` and `LE`. LLP 0162 B37 admits
   `a.byteLength` of a decoded `ArrayBuffer`, `v.byteLength` of a
   decoded `DataView` and the ten native getters of a decoded
   `DataView` with a Number literal offset in bounds and a literal or
   omitted byte order, in the same extent, under SG with the global
   `DataView` of the client decoder, IN and `TS`. LLP 0162 B38 admits
   a read scalar key of `t[x]` that is canonical with a valid index in
   bounds, and a read scalar offset of a getter that is not a BigInt
   and is in bounds after `ToIndex`, in the same extents and under the
   same premises. LLP 0162 B39 admits a read scalar byte order of the
   eight getters with more than one byte and the `undefined` result of
   a canonical key that passes its gate and misses, in the same extents and under
   the same premises. LLP 0162 B40 adds the premise `NC` for a numeric
   conversion that the language does not fix. LLP 0162 B41 admits
   `k in x` and `Object.hasOwn(x, k)` of a decoded plain record and
   `Object.keys(x)` of an ordered record, in the same extents for
   presence and with own keys only where the observation gives their
   order, under SG with the global `Object`. LLP 0162 B42 admits
   `x[k]` of a decoded plain record with an own or missing key, in the
   same extents, under `OP`. LLP 0162 B43 admits `Object.values(x)`
   of an ordered record, in the extents of its own keys, with no `OP`,
   LLP 0162 B44 admits `Object.entries(x)` in the same extents, and
   LLP 0162 B45 admits `Object.getOwnPropertyNames(x)` and
   `Reflect.ownKeys(x)` in the same extents, under SG with `Reflect`.
   LLP 0162 B46 admits a read scalar or literal-list element index of
   a dense array and of these lists, in their extents, with no new
   premise. What is left
   (B10): development, other
   builds, the families outside `MRDN` and `MRDS` of LLP 0159 B27
   and B28, among them
   array holes with an observation rule for holes first missing,
   a raw BigInt child, conversion to a Number, arithmetic, methods,
   object coercion and property reads of a BigInt, a
   comparison with a symbol or object operand or of a read scalar
   with another operand form, by scope,
   `delete` and Map and Set lookups with an object argument or
   an argument from another operation, such as arithmetic, with a
   declared read in B5 first missing,
   identity and shape reads, presence reads other than those of
   LLP 0162 B41, value reads with a computed key other than those of
   LLP 0162 B42, value and entry lists other than those of LLP 0162
   B43 and B44, reflection other than that of LLP 0162 B45, element
   indices of a dense array or list outside LLP 0162 B5 and B46, list
   and pair methods, iteration, destructuring and
   identity, inherited reads without its `OP`, Date identity, invalid Dates, Date setters, conversions and
   local-time reads, symbols, the buffer, the offset and the identity
   of a typed array, an `ArrayBuffer` or a `DataView`, typed-array
   writes and methods, `DataView` setters, `getFloat16`, the other
   `ArrayBuffer` and `DataView` reads, offsets that fail the `T` of
   LLP 0162 B38, element keys that are not canonical, or not fixed
   without `NC`, BigInt
   offsets, other operand forms, byte orders that are neither literals
   nor read scalars of LLP 0162 B39, numeric conversions that the
   language does not fix on a client without `NC` (LLP 0162 B40), Blob
   bytes, nested boundaries,
   `use` outside a boundary, calls in render, programs outside `ΠN`,
   other hooks, attributes
   and tags, unsuccessful runs, and the React premises.
   `MRA` of LLP 0159 B29, `MRAX` of its B30, `MRM` of its B31,
   `MRMX` of its B32, `MRAD` of its B33, `MRAMX` of its B34, `MRAMXD`
   of its B35, `MRAMQXD` of its B36 and `MRAMQXDH` of LLP 0156 B26,
   and `MRQ`, `MRQD`, `MRQX`, `MRQXD` and `MRQXDE` of LLP 0164 have no
   lift and are deferred: the identity reads of a renderer are not declared, so
   their alias partitions are not carried to the final tree.

Concrete completion runs with `RetText` would add regressions only.

## Q63 rejecting repeatable iterable

[LLP 0130 B6–B8](../../llp/0130-flight-repeatable-iterator.explainer.md#b6-ordinary-rejecting-x-has-one-same-handle-terminal)
at `611ff304f94876e3c34baeb3b531fc3b7190278b` is the audited source
derivation. The same production word and consumer call counts give a
rejection versus a done fulfillment for A’s third call. Under Q63 all
serviced consumer `next()` outcomes count, including calls past each
reader’s first rejection and late calls into retained slots. This is a
completed decoded disagreement, not a timing or identity-only difference.
Q64 classifies this one case as a React bug. The existing source seal is
`.react/flight-rejecting-x.g5jAdONt/SHA256SUMS`, SHA256
`1df6ea54d1ab5b06657cb6bc516488307b2f5ba35622b6ef7dcc7b38e1cd9d9b`.
This is not a new execution witness.

[LLP 0130 B9–B10](../../llp/0130-flight-repeatable-iterator.explainer.md#b9-the-pinned-state-machine-preserves-the-receipt-frontier)
now gives the arbitrary-finite slot induction and a bounded abstract
fidelity check. Its early and late completed witnesses disagree on A's
third serviced outcome. A separate witness covers nested demand into
a still-pending surplus cell during a returning terminal listener.
None of these checks treats convergence on the pin as a passing
property. The model seal is
`.react/flight-rejecting-x-model.J0hVyNr8/SHA256SUMS`, SHA256
`901b682c2ab0c73bb9368171738abc191088c421bd364f3b75516a2b1ad98213`.

[LLP 0130 B11](../../llp/0130-flight-repeatable-iterator.explainer.md#b11-a-fixed-ordinal-defense-has-a-schedule-independent-observation)
assesses a separate paper rule that rejects only the terminal ordinal
and fulfills every surplus ordinal with done/undefined. The proof
compares every serviced site and its identity relations for the same
reader-indexed call sites under normal service. That proof does not
repair the pin. Even a corrected target would still need the rest of
Q62's all-orders proof or Q60-justified bounds.

Q64 covers only the [audited pinned pair](react-bug-q64-draft.md). It
does not decide the comparison of fulfilled reads versus items
discarded unread at different legal failing ReadableStream cuts.
Q1–Q63 and R-088 remain unchanged.

## Q65 late and prompt pipe

Q65 admits late and prompt `pipe()` as INV-WIRE schedules. The audited
[LLP 0138 pair](../../llp/0138-flight-late-pipe-owed-item.explainer.md#b6-the-serviced-outcomes-differ)
fulfills A's second call with `null` after a prompt pipe and rejects it
after a late pipe. Input, producer outcomes, writable and calls are
fixed. Q65 classifies only this case as a React bug at the pin. The
source derivation is sealed at corpus commit
`07fdc1b80927fbeb47927f8fb41e1f422d3ded5f`, SHA256SUMS digest
`db03d4735ea45239bee23fd638ea56b85aab46821449457975b59763f79dcf31`.
[LLP 0138 B8](../../llp/0138-flight-late-pipe-owed-item.explainer.md#b8-checked-abstract-witnesses-for-both-schedules)
checks both complete schedules as abstract model runs. They are not
wire captures or runtime results. See the
[local draft](react-bug-q65-draft.md). Q1–Q64 and R-088 remain
unchanged. Q66 is next.

## Remaining Round 3 gate work

The strict report has two source-derived MUST/FAIL rows on main
production, for Q64 and Q65. The mutation key is bookkeeping for each
webpack Node finding, which does not run on a reconciler host. No
development, release, persistence or other Flight finding is added or
allowed. Full reports include both rows at the sealed pin. The
allowances do not count them as passed or claim a runtime replay.

To close the remaining Q62 gate, populate the open cells above with
all-orders arguments or Q60 bounds justified for every size. In particular:

1. Certify producer words before applying schedule reduction.
   [LLP 0134](../../llp/0134-flight-producer-word-certificate.explainer.md)
   gives the composition rule and its proof disjunction for the joint
   production domain. Extend the
   reservation, signed length and later-input accounting to uncovered
   placements and configurations, including final empty direct items,
   E competing with a capacity-stopped regular suffix, active diagnostics,
   async diagnostic forwarding, ledgers and split endpoints. Reuse LLP 0118
   and LLPs 0119–0124 only for their certified forwarding and halt shapes.
   [LLP 0136](../../llp/0136-flight-rejecting-x-flush.explainer.md)
   classifies E against a capacity-stopped suffix for Ordinary Rejecting X
   with scalar yields. Write results are already compared schedules, as
   in the LLP 0112 B13 row. [LLP 0137](../../llp/0137-flight-sampled-capacity.explainer.md)
   limits the stop to write-bearing entries. This excludes a stop on X
   or the root, and short authors owe no item. [LLP 0138](../../llp/0138-flight-late-pipe-owed-item.explainer.md)
   composes one whole run with an owed item, for one author and a fixed
   high-water mark of at most 4094, and pairs it with a run that owes
   no item and differs only in pipe time. Q65 rules that pair a React
   bug. Other authors and larger fixed high-water marks still need a
   whole run. [LLP 0139](../../llp/0139-flight-rejecting-x-induction.explainer.md)
   proves the client law of that abstract model for every finite size.
   [LLP 0140](../../llp/0140-flight-rejecting-x-receipt.explainer.md)
   proves its complete receipt under fairness premises.
   [LLP 0141](../../llp/0141-flight-observation-service.explainer.md)
   proves listener service in its normal service domain, under
   initialization and host premises.
   [LLP 0142](../../llp/0142-flight-ordinary-hints.explainer.md)
   adds resource hints from one synchronous hint site to the LLP 0107
   DAG. Hint strings that begin with `$` stay open. Concrete
   reachability and dispatch of a final empty owed item stay open.
2. Give concrete installation, grant and retention proofs for uncovered
   decoder roles. Extend the same-slot common-error abort alias beyond
   LLP 0108 B7–B10 and compare accepted partitions. Extend writer and waiter
   ownership to open
   outlines, contextual retries, lazy/weak roles, cyclic debt and multiple
   blocked successors. Independently close partial/resume and interrupted
   transport cases wherever the observation admits them.
3. Extend terminal and joint service correspondence beyond the audited
   sequence shapes. Cover native default/BYOB service, broader item and
   return writers, failing and canceled stream consumed cuts and cross-handle
   or cross-endpoint dependencies. LLPs 0126–0130 and 0143–0154 cover
   named iterator and product families only. The
   [iterator family ledger](#iterator-family-ledger) lists their open
   cells. Compare complete observations (including
   late and surplus calls), not just retained slots or EOF. If a concrete
   completed stream pair needs an observation ruling, bring that pair as a
   separate question.
4. Finish the in-scope authored round trip under the existing loss rulings
   and lift completed decode equality to final-tree equality for the Q61
   renderer domain. Then grade the covered checks and verify the strict
   report and snapshot without treating a bounded replay, a clean
   allow-list result or unchanged repository regressions as a coverage proof.

**Status:** two allow-listed failing cases at the pin, one exact counted
FAIL each for Q64 and Q65 (see the [decision index](../decisions.md)). No round-wide proof,
justified round-wide bound or qualified pass.
