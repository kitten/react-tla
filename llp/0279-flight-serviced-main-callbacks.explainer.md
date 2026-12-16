# Row ownership, callbacks and React commit for the fixed Flight main programs

**Type:** Explainer
**Status:** Active
**Systems:** Pinned production webpack Node Flight and default React DOM root

## Intent and status

For the two successful mixed main authors in LLP 0250 B1, check the
framed word and its row owners, the service of every designated
application callback, and stable primary React output in the same
run. Use the exact LLP 0270 relay and the two LLP 0275 registration
schedules.

## Behaviour

### B1: Preserve the framed word and owner dependencies

TLA tree/l4/flight-wire/FlightServicedMain.tla#RowPrefix

Capture each field-gated author through public `renderToPipeableStream` to
writable finish. Check the complete bytes against the authored fixture.
Feed those bytes to public `createFromNodeStream` in two writes, with the
first ending at the newline of the root model at ID 0. The suffix ends
with the second handle's C, followed by a single normal EOF. The
[framing check](../conformance/flight/flight-demand-render/mixed-framing.mjs)
assigns row roles independently of fixture construction, checks byte
spans and dependency references, and matches the client probe's row
IDs, tags and bodies. The model projects consecutive row receipts
within the suffix write.

| Program | Suffix rows in order |
| --- | --- |
| Single-shot main | Text definition 3 for f1's record item, item 1 referring to 3, empty text item 1, text definition 5 for f1's return, record writer 4 referring to 5, C at 1 referring to 4, long text item 2, scalar writer 6 with 42, C at 2 referring to 6 |
| Repeatable main | Item 11 at 1, scalar writer 3 with 12, C at 1 referring to 3, item 21 at 2, scalar writer 4 with 22, C at 2 referring to 4 |

The empty item occupies `1:T0,`. Its dispatch requires the ASCII
`5` of the following text definition's ID. The length-mode transition
consumes zero payload bytes and the same byte starts the next row.
The framing report records the comma end and the one-byte-later
dispatch boundary. The existing landmark check distinguishes these
two byte endpoints. In this relay both endpoints lie within the one
suffix write.

### B2: Serve each designated callback at its own site

TLA tree/l4/flight-wire/FlightServicedMain.tla#RowService

Issue the two single-shot readers' four and three calls in field
order. In repeatable main acquire distinct f1 readers A, B and S
and issue 3, 3 and 1 calls respectively, then issue the three calls
on the single-shot f2 reader. Choose any proper call cut, including
zero. Issue its prefix in the root grant and its remainder in the
post-EOF host continuation.

With prefix observers, attach each prefix site's passive callback
before the suffix write. Item dispatch serves that item's observers.
Local C serves its terminal and reserved surplus observers, with
outlined returns supplied by that handle's earlier writer. A
definition or writer has no direct iterator callback. The model records each row's service as a list of site designations.
Shared repeatable ordinals therefore contribute two designations when
both peers are registered. The replay observes the separate calls. The
other schedule defers every registration. In both schedules all
remaining sites attach after the stable primary sample and receive
their initialized results inline.

A and B share the installed yield and terminal chunks. S shares the
yield at ordinal one. A surplus reservation in the root prefix
makes its chunk available to the peer even when the peer calls after
EOF. Without a reservation both beyond-buffer calls produce fresh,
distinct fulfilled chunks. f2 has separate cells and the same
reserved-versus-fresh behavior. The concrete check compares chunk
and result object identities and checks own `value` presence on
surplus objects. Each passive callback receives the result object of
its exact chunk once.

### B3: Finish the same run with stable primary React output

TLA tree/l4/flight-wire/FlightServicedMain.tla#MainPrimary
TLA tree/l4/flight-wire/FlightServicedMain.tla#MainCompletion

After EOF the host submits all original chunk objects in call order
as one frozen list. Use the LLP 0270 positional renderer and its
existing reads of `done`, scalar `value` and record `value.leaf`.
For every distinct chunk still in resolved-model status at submission,
check React's actual `then` registration and synchronous service
through the original method. The all-deferred schedule witnesses lazy
initialization at every proper cut. Check every primary position's
DOM output and result identity and sample stability again after the
remaining passive registrations.

The finite graph assumes weak fairness of the ten lifted actions
over the full tuple. It requires complete ordered receipt through
EOF, service of all designated callbacks, and complete primary commit
jointly. The row substeps project dispatches within one write and
admit no application calls or new attachments between suffix rows.

## Boundary contract

The conjunction covers the two fixed LLP 0250 B1 main words at the
single root-prefix/rest byte split, every proper call cut and the two
registration schedules. It inherits producer ownership and landmark
framing evidence at those same words. The full producer rows also
include publication and flush behavior, landmark slice schedules,
and the additional authors and programs in LLP 0250. Those do not
compose with React under this check. Other call or callback
interleavings and transport schedules remain outside this bound.

## Sources

- LLP 0250 B1–B3 gives the successful framing, ownership and service bounds.
- LLP 0156 B41 and B43 and LLP 0157 B23 and B25 give these programs and captures.
- LLP 0270 B1–B4 and LLP 0275 B2–B3 give the relay, positional renderer and same-run registration schedules.
- The [mixed main landmark replay](0156-flight-multiple-iterator-fields.explainer.md#mixed-iterator-slices) checks physical writer rows and the empty item's separate comma and successor-byte boundaries.

## Invariants

- INV-MAINROWPREFIX checks the ordered physical row prefix and owner dependencies. TLA tree/l4/flight-wire/FlightServicedMain.tla#RowPrefix
- INV-MAINROWSERVICE checks suffix designation service and complete inline service. TLA tree/l4/flight-wire/FlightServicedMain.tla#RowService
- INV-MAINPRIMARY checks every site, submitted chunk key and primary read. TLA tree/l4/flight-wire/FlightServicedMain.tla#MainPrimary

## Model

[FlightServicedMain](../tree/l4/flight-wire/FlightServicedMain.tla)
lifts the LLP 0275 observer model to the main profiles and records
the wire prefix and per-row designation lists. `ReceiveRow` and `RowService` share
`OwnerRow` for the designation-to-row mapping. The concrete replay
checks that mapping against observed dispatch and callbacks. The model
takes the captured row inventory as input. The replay checks the
successor byte, payload values, dispatch byte spans and DOM output.

## Verification and completion

This section owns the `serviced-list.mjs main-callbacks` replay recipe.

At evidence commit `12758ec6`, use the lock-matched offline worktree
and stamped artifacts from LLP 0270. Run the model check on `HEAD` or from
the evidence checkout:

```sh
pnpm check \
  --only FlightServicedMain --only FlightServicedMain.alt
```

The archived replay at `12758ec6` used
`12758ec6:docs/support/flight-demand-render/serviced-list.mjs` with
`NODE_ENV=production` and `main-callbacks` (archived before `docs/` was emptied
under Q81; on `HEAD` the replay script lives at
`conformance/flight/flight-demand-render/serviced-list.mjs`).

Everystate 0.4.7 exhausts 342 states for single-shot main and 489 for
repeatable main. The seven [registered controls](../tree/l4/flight-wire/serviced-main.mutants.mjs)
detect omission of the empty successor or a primary position, close
before a scalar writer, a dropped shared designation, merging fresh
surplus, losing retained surplus, and missing late service. The 34
positive replays cover 14 single-shot and 20 repeatable runs. The
report retains framing, actual callback and React registration
observations, projected traces and conformance logs.
