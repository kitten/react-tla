# Successful Flight iterator service over certified writers

**Type:** Explainer
**Status:** Active
**Systems:** Flight webpack Node (Node webpack) and abstract indexed service (Flight)

## Intent and status

Source correspondence explains the proposed behavior. Checked credit is
limited to the cited model configurations and rulings. Broader claims
remain open beyond the checked profiles.

Lift the successful single-shot iterator of
[LLP 0103](0103-flight-sequence-bridge.explainer.md) to a finite
number of items and a finite acyclic family of certified writers.
Keep the indexed cases of
[LLP 0094](0094-flight-ordered-terminal.explainer.md) and
[LLP 0108](0108-flight-lifecycle.explainer.md) separate from
object-stream effect order. This gives a conditional bridge at the
Node webpack pin, not a producer eligibility test for arbitrary authored data.

## Behaviour

### B1: Receipt assigns each ordinal once

TLA tree/l4/flight-wire/FlightIteratorService.tla#Ownership

Fix one installed single-shot handle. At installation no call has been
issued and no slot or writer has arrived. The check rejects starting
with a reservation or writer already present, even though each resulting
state could be reached later by a legitimate first step. Number successful yields
`1..n` and the sole local C as `t = n+1`, also when `n = 0`.
Number valid calls by invocation, independently of item receipt or
settlement. An early call reserves its slot and a late call selects
the retained slot. Every call beyond `t` is extra, not another owner.

### B2: A grant requires the owner's certified writer closure

TLA tree/l4/flight-wire/FlightIteratorService.tla#Grants

Grant a designated ordinal only after its occurrence and all
transitive writer obligations are discharged. The closure can share
ordinary writers with other slots and can contain writers received
after C. No obligation comes from being an earlier ordinal. A
ready retained recipe need not have initialized its public result
wrapper yet. The grant says it can now do so with the certified value
and no missing input.

### B3: Settlement serves one call, not a prefix

TLA tree/l4/flight-wire/FlightIteratorService.tla#Settlements

A demanded item settles to its own value with `done: false` after
its grant and initialization. The terminal call alone settles to the
successful return with `done: true` after its own grant and
initialization. An extra call, reserved or late, settles to
`done: true` with undefined once local C has been received and its
extra result is serviced. An extra does not wait for the return grant
and cannot supply it. Compare the done flag and value read, not wrapper
identity, undefined property presence, or notification timing.

### B4: The observed prefix waits for holes

TLA tree/l4/flight-wire/FlightIteratorService.tla#ObservedPrefix

The LLP 0102 ready log may append through the longest consecutive
granted prefix. That log says nothing about which calls were issued.
For external results, keep settled calls by invocation index and
append only the next designated settled slot. The observed log can
extend to the longest consecutive settled prefix up to `t`.
A higher settlement need not wait for the log. Observed completion
means the log contains `t`, not that some concurrent call returned
done. A serial drain implements this projection by awaiting each
call before making the next.

### B5: Complete EOF is not a grant, settlement, or terminal

TLA tree/l4/flight-wire/FlightIteratorService.tla#EndIsSilent

Under complete retained input, EOF adds no occurrence and pays no
writer debt. It preserves the accepted C, settled values, pending
service, and ability to demand retained results. EOF alone cannot
advance either prefix.

### B6: Owed work drains under delivery, demand and service

TLA tree/l4/flight-wire/FlightIteratorService.tla#OwedService

After complete receipt, every issued call eventually settles if the
needed successful writer, initialization and settlement work is
serviced. The observed prefix completes if calls through `t` are
issued and observation is serviced. Neither EOF nor an extra call is
required. Safety of a prefix does not require these service premises.
For the pinned production client,
[LLP 0141](0141-flight-observation-service.explainer.md) B11 gives
the observation part in its normal service domain: each registration
on a settled site gets at most one call, and exactly one when it is a
native promise assimilation or its matching function is present. It
needs returning callbacks, a finite program, successful
initialization of each recipe and, for native promise assimilation,
host job service. Writer and initialization service stay premises.

<a id="b7"></a>
### B7: Reserve a result through the final single-shot return

TLA tree/l4/flight-wire/TraceJointDrains.tla#CellService

For [LLP 0126 B16](0126-flight-iterator-producer.explainer.md#b16)
make all n+2 calls before the first source write reaches the client
after root, or after EOF. On early delivery stop before the first
model newline in the iterator batch. No result has settled there.
Check the index and ordinal of every yielded record and its view
byte, the done result carrying the count and another done result
with undefined. The local cancellation case has its own check in
LLP 0129 B6. Other reservation counts remain open.

## Boundary contract

**Producer eligibility.** Start with fixed stable inputs and fixed
successful outcomes of a finite single-shot iterator, with no competing
driver, next arguments, application mutation or custom serialization.
The pump selects `x` for the self-iterator, queues start before the
handle escapes, and, by induction on successful producer steps,
runs the item emission path before requesting the next step. Done
queues C with no payload for undefined, or an outlined return
reference otherwise. This explains the intended per-handle roles for
admitted emissions, not the placement or kind of every auxiliary
writer. An eligible word must implement those roles exactly once and
have no subsequent same-handle item or terminal. In particular, a
non-undefined return must have a certified *model* route from C
through the outline, not an assumed direct ordinary length-row result.

Use LLP 0100's framing and installation premises on the entire word.
Each fresh direct text or binary definition must be installed before a
referring lookup can wait on that ID, whereas a late ordinary model
must resolve through the existing chunk and preserve its listeners.
An empty length row requires a nonempty successor when a slice ends
at its comma. For an empty direct item the same-handle C supplies
later bytes. Empty definitions need their own placement argument.
The bridge takes normal successful output and full FIFO delivery
under admissible slicing as premises. The same per-handle order
alone does not prove complete byte framing or output accounting for
ancillary work.

The family includes the already audited LLP 0101 instance.
[LLP 0126](0126-flight-iterator-producer.explainer.md) derives the
producer, framing and installation premises for an independent family
with finite mixtures of ordinary model and direct items and a
synchronous ordinary return outline. It does not discharge the
premises for shared item identities or late writers in general.
[LLP 0128](0128-flight-iterator-blob-yields.explainer.md) supplies an
independent certificate for fresh Blob inputs in yielded models,
including input blocks after later yields or C. The slot
argument needs no Blob-specific rule. For example, finite sequences
of fresh ordinary literal records with fixed data fields and an
undefined or fresh literal-record return use inline model operations
rather than Blob input. They use the same item path and either empty C
or the ordinary return outline path. For an admitted direct string or
binary item use the direct dispatch into the installed controller.
A family can also combine direct leaves, initialized definitions and
late model dependencies wherever their independent producer and
writer certificates apply. This does not infer that arbitrary authored
constructor combinations, shared source objects, diagnostics, or
output profiles will produce such a word.

**Concrete slot storage.** In the pinned ordinary array buffer,
ordinal `k` uses index `k-1`. A normal array index is in
`0..2^32-2`, and writing at the end to claim that slot requires
`k` to be a representable array length. Retaining every designated
slot through `t` therefore needs `t = n+1 <= 2^32-1`. Separately,
every reservation that grows the buffer before C must have a
representable new length, including reservations for calls beyond
`t`. This is a premise on reservation growth, not a bound on all
logical invocations. After C a call at the closed boundary uses no
backing slot. Successful allocation remains a separate premise.
These are applicability conditions for the concrete storage proof,
not conditions on the abstract writer graph or wire fields.

**Independent certificate.** For each compared produced word fix the
owner map, unique writers, all their occurrence inputs, fixed local
revival operations and a finite acyclic dependency relation. Choose
the resulting value at each designated slot by LLP 0100's induction,
not by inspecting a completed run. Use one naming of retained
allocations across items and return, preserving and reflecting the
admitted aliases. A shared writer can feed several owners but cannot
merge their ordinal identities. Comparing two complete schedules
requires a common certificate, not just agreement between the runs.
All lookups must be justified by the certificate, using fixed data
destinations with no shell reads, effects or extra external service
after full receipt. Unrelated work must not interfere with this
projection. This condition applies to the Node webpack pinned main-response
bridge, not to every React build or mode.

## Sources

- OBSERVED B7, `Source packages/react-client/src/ReactFlightClient.js:4096@bd1b10d8245d`.

- `Source packages/react-server/src/ReactFlightServer.js:2026@f732f2ad70f3`
  selects and pumps the iterator.
  `Source packages/react-server/src/ReactFlightServer.js:7887@f732f2ad70f3`
  supplies item emission and
  `Source packages/react-server/src/ReactFlightServer.js:4216@f732f2ad70f3`
  supplies outlining. LLP 0101 supplies the audited writer placements.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`
  uses separate write and read indices and an installed controller.
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  supply model resolution and initialization.
- `Source packages/react-client/src/ReactFlightClient.js:4234@f732f2ad70f3`
  dispatches local stop.
  `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:72@f732f2ad70f3`
  separates byte input from response close and
  `Source packages/react-client/src/ReactFlightClient.js:6569@f732f2ad70f3`
  handles close. LLPs 0094, 0099 and 0100 supply the separate EOF evidence.

## Invariants

- INV-ITERATORSERVICEOWNERS TLA tree/l4/flight-wire/FlightIteratorService.tla#Ownership
- INV-ITERATORSERVICEGRANTS TLA tree/l4/flight-wire/FlightIteratorService.tla#Grants
- INV-ITERATORSERVICERESULTS TLA tree/l4/flight-wire/FlightIteratorService.tla#Settlements
- INV-ITERATORSERVICEPREFIX TLA tree/l4/flight-wire/FlightIteratorService.tla#ObservedPrefix

## Model

### Conditional bridge to the indexed client

Start at handle installation with read index, write index and
buffer length all zero. Before C, let `i` be the number of
dispatched items and `d` the number of calls that have selected
slots. At step boundaries the write index is `i`, the read index
is `d`, and length is `L = max(i,d)`. Ordinals `1..i` have
their assigned values or recipes (possibly still blocked).
Ordinals `i+1..L`, if any, are pending reservations.

A call with `d < L` selects ordinal `d+1` in the assigned
prefix. With `d = L` it reserves there, growing to `d+1` under
the reservation premise. In both cases only the read index advances.
An item uses ordinal `i+1`, filling its pending reservation if
`i < L` or appending if `i = L`. Growth for an append is
representable because `i+1 <= n` for an item. The write index
advances, preserving every prior assignment. Neither step needs
the other to advance first.

At C, `i = n`. The terminal fills the reservation at `t` if
present, or appends there under the designated-length premise.
The closed latch stops further reservation growth. The fill loop
assigns done/undefined to the existing extra reservations up to
length `max(t,d)`, without extending the buffer or revisiting
a designated slot. The write index ends at that length. After C,
slot-backed calls consume remaining positions in order, advancing
the read index only up to length. A call at that boundary returns
initialized done/undefined without advancing the physical read
index or allocating a backing slot. Each such invocation is
logically beyond `t`, even though the physical index stays fixed.

For the grant proof, topologically order the finite writer graph
with prerequisites first. An occurrence supplies its local input,
not its transitive closure. A definition used along an edge has
already installed the proper entry at lookup. A late model fills
the existing destination via the initialized lookup or the pending
model continuation. By induction each required output has its
certified value once its own inputs and predecessor values are
available and its work is serviced. In a retained lazy recipe the
remaining local evaluation can be deferred to demand, provided no
required external input is missing. Inline direct slots can grant
at dispatch. A return referencing a late writer can remain ungranted
after C even when the C fill loop has made extras eligible.

For settlement, a call observes only the model or direct value at
its selected position, with the flag fixed there by item or C
dispatch. A pre-receipt reservation and a post-receipt lookup have
different paths into the same position and do not alter its value.
Deferred initialization and successful wake service can settle a
higher position first. Consequently a ready prefix is a projection
of grants and an observed prefix is a projection of indexed
settlements. Starting empty, either projection appends only the next
eligible owner and keeps the certificate there. A batch of new
entries can be projected as consecutive appends. Partial input,
unrelated writes and observations beyond `t` stutter on both logs.
The two projections may end at different lengths before completion.

For EOF, all required ordinary input has arrived. An ordinary
writer retained as a model can still be initialized, and no live
required definition wait may rely on a replacement at close. The
per-result chunks are not independently keyed wire chunks in the
global error sweep. The initialized handle's controller has already
latched C and ignores a second terminal from that sweep. For a certified lookup, complete receipt leaves its target either
initialized or with a received model and its own finite certified
closure. The former lookup reads the retained entry and the latter
uses ordinary initialization or its continuation, not the missing-ID
branch of the closed response. The proposed transfer includes first demand after end under the
stated writer premises. It requires close to stutter on this projection
even when some certified values have not initialized or been observed. This is not
a claim about incomplete input or partial-stream close.

For service, after full receipt take a minimal unserved prerequisite
in the finite graph. Its input and already discharged predecessors
enable its successful work. Repeat by finite induction over the
transitive closure of a demanded slot. A grant plus demand then
enables result service independently of all other slots. Extras need
only C and their own demand and service. The open service transfer requires observation of the full certificate
when those conditions are supplied for `1..t`. Without full receipt, demand, or service, safety alone
does not yield convergence.

### What the bounded check does

The abstract machine starts after installation and receives slot
occurrences in order while admitting arbitrary arrival of the
configured writer sites. A commit represents a certified ready
recipe, including its dependencies, not a physical initialization
trace. Settlement is separately scheduled, and observation appends
from settled results. The fairness assumption covers only combined
service. Each service step permanently removes one member of a finite
set of possible commits, settlements or appends, so one enabled
owed step cannot be postponed forever by other service steps.
Receipt, demand and EOF have no fairness premise. The temporal
properties condition on complete receipt and already issued calls.
EOF can occur before any grant or call, and demands issued after
EOF are included.

The ownership check tests each allowed receipt, call and EOF choice
before applying any fairness premise. It prevents receipt from issuing
a call and checks that one service step settles at most one slot.
The grant and settlement checks reconstruct the configured writer
edges, eligible slots and expected done/value pairs independently of
the actions. Controls remove a writer receipt, a writer dependency,
late calls or EOF, invent a call at receipt, mark every item done and
make an extra wait for the return grant.

The model uses site tokens, not a parser, native allocations, result
recipes, or implementation callbacks. Its graphs and call bounds are
checking profiles, not restrictions on the finite proof. The main
profile exercises multiple queued extras and a transitive shared
writer, the alternate changes the item, writer and extra counts,
and zero items still has a return and extras. The respective
`(Items, Extras, Writers)` bounds are `(3, 2, 3)`, `(4, 1, 2)` and
`(0, 2, 1)`. Controls check grant
at C receipt, a return value leaking to an extra, skipping an
observation hole, hard-coding the primary return ordinal in the
alternate profile, an EOF-generated grant, and removing service
fairness. A model pass does
not establish producer eligibility, graph extraction, EOF framing,
or the conditional implementation hypotheses.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records
the counted failures. This is neither a new legal schedule condition nor a size
cutoff. Still missing are producer/decoder correspondence beyond the cited
families, dynamic graphs or unsupported alias paths, broader error/abort and
cancellation composition, and decoded convergence renderer observations. No release parity or
multi-shot correspondence follows.

## Verification and completion

At bd1b10d8245d, `pnpm flight joint-drains` checks 160 default and BYOB schedules. Early service, wrong ordinal and missing surplus result violate `CellService`. These are R-129 observations.

Run the standalone model
check with a new report directory.

```sh
pnpm flight iterator-service -- "$report_dir"
```

Use only existing normal evidence from the cited LLPs. No new React
runtime or wire probes are part of this check. The preceding
development-resource snapshot supplies provenance, not iterator
correspondence. Its SHA256SUMS digest is
`7110cd850104b760f59d20224d182e339936b9afba970580f3705f50df904cb8`.
