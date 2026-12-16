# Serviced later submission of four Flight iterator call lists

**Type:** Explainer
**Status:** Active
**Systems:** Pinned production webpack Node Flight client and React DOM

## Intent and status

A root grant can capture a prefix of a fixed iterator call list. For the
four exact LLP 0156 B41 and LLP 0157 B23 programs, a serviced continuation
after normal EOF can finish that list and submit it to the positional
renderer. The production replay checks each proper prefix, including the
empty prefix, through a stable all-primary DOM sample.

## Behaviour

### B1: Keep the issued sites and their aliases

TLA tree/l4/flight-wire/FlightServicedList.tla#SiteIdentity

| Program | Readers and ordered call counts |
| --- | --- |
| Single-shot main | f1 four, f2 three |
| Single-shot alternate | f1 three, f2 two, f3 two |
| Repeatable main | f1 A three, f1 B three, f1 C one, f2 three |
| Repeatable alternate | f1 long four, f1 short one, f2 two |

Acquire every reader once in the root grant. Execute a chosen proper
prefix there. Execute the remaining calls in order on those same
readers in a later host continuation after normal EOF. Preserve every
returned chunk in its original list position. The replay feeds the
captured root in one write and the remainder in a second write.
Empty text can dispatch using the next row's first byte.

An item or terminal ordinal of a handle selects the same retained cell
across readers. A surplus ordinal reserved in the root grant also
selects the same cell when a peer comes to it after EOF. The close loop
fills these reserved results with done and no own `value` property.
Past the frozen buffer, each call produces a fresh fulfilled done result
with own `value: undefined`. In repeatable main, A3 and B3 share their
result at cuts 3 through 9. At cuts 0 through 2 they each get a fresh
result. The array includes both positions in either case.

### B2: Submit the full immutable list from the continuation

TLA tree/l4/flight-wire/FlightServicedList.tla#CompleteSnapshot

The continuation completes the fixed suffix, freezes the entire array of
chunks and calls the default production root's `render` once. Its
position-kind array is fixed by the author independently of results.
Each position supplies the exact chunk returned by its call. This is
the later host submission form of LLP 0254 B2, with a separately stated
service premise in B4 here. Normal EOF follows every local close loop
and preserves the retained chunks.

### B3: Read and commit every primary position

TLA tree/l4/flight-wire/FlightServicedList.tla#PrimaryTree

Use the same positional renderer as the existing demand replay. Each
position calls `use(chunk)` inside its own Suspense boundary. It reads
`result.done` and the declared string, number or record leaf using the
existing expressions, with literal text for an undefined position.
After complete dispatch, dependencies of these recipes are already
available. A fulfilled chunk supplies its result directly. For a
`resolved_model` chunk, React's dummy `then` initializes the recipe
and the subsequent status check reads the fulfilled value. Aliased
positions read the same object and each produces its own paragraph.

The replay installs zero iterator observers before rendering. It checks
the complete primary tree and reads the fulfilled chunk results outside
the renderer, comparing their identity partition and own-property shape.
It repeats the DOM and result-identity checks after another host turn,
with no intervening container mutations.

### B4: Service the continuation and the render

TLA tree/l4/flight-wire/FlightServicedList.tla#EventualPrimary

Assume service of the successful producer and healthy relay through
root grant, full dispatch and normal EOF. The selected root prefix runs
synchronously in its grant. After EOF the host must service the
continuation that issues every outstanding call and submits the frozen
list. The host must also service React's render work through the final
reads and primary commit, without competing updates or unmount before
the sample. EOF alone supplies no continuation or React service.

In the finite model the exact premise is weak fairness of each of
`RootGrant`, `Dispatch`, `EOFDelivery`, `Issue`, `Submit`, `ReadAll`
and `Commit` over the full state tuple. The root prefix and the
continuation each project to consecutive issue steps. Render reads and
commit project to separate actions. Thus each continuously enabled
remaining action eventually advances. There is no outstanding Flight
wake or native adoption in this post-EOF renderer program. The fairness
assumption is for this explicit host program, with LLP 0162 B1's React
job boundary and the renderer of B2. The program does not require a
general demand or renderer lift under LLP 0162 B16–B18.

## Boundary contract

Use the exact successful authors, wire words and call order of
[the owed-result evidence](0156-flight-multiple-iterator-fields.explainer.md#q69-finite-ruling-for-mixed-root-owed-initialization).
Use a healthy main-only transport, the pinned production client and
default root, and the declared two-write relay. Passive subscriptions
from the earlier owed-result program are absent in this renderer replay
so that lazy initialization remains observable by React itself.

## Sources

- LLP 0156 B41 and LLP 0157 B23 give the programs and controller-local
  outcomes. `Source packages/react-client/src/ReactFlightClient.js:4199@f732f2ad70f3`
  creates each repeatable cursor, `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  selects the ordinal or fast result, and
  `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`
  fills the reserved suffix.
- `Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`
  supplies the `use` path and
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  initializes the resolved model. LLP 0162 B2–B7 explains the proposed read and
  commit correspondence. This check uses the four fixed programs in B1. LLP 0254 B2–B3 gives the host continuation
  and stable primary sampling precedent.

## Invariants

- INV-SITES preserves the cell partition at issue. TLA tree/l4/flight-wire/FlightServicedList.tla#SiteIdentity
- INV-SNAPSHOT preserves every site in order. TLA tree/l4/flight-wire/FlightServicedList.tla#CompleteSnapshot
- INV-PRIMARY includes all primary reads at commit with their original keys and ordinal tokens. TLA tree/l4/flight-wire/FlightServicedList.tla#PrimaryTree

## Model

[FlightServicedList](../tree/l4/flight-wire/FlightServicedList.tla)
chooses the proper split at initialization. It abstracts the already
certified producer and parser to the root grant, complete remaining
dispatch and EOF. It keeps the returned cell partition, the submitted
sequence and one read token per primary position. Concrete result
values, lazy status and DOM text are checked by the pinned replay.
Its checked state space ranges over the split and stuttering of the
projected actions.

## Verification and completion

The recorded run used a lock-matched offline worktree, Everystate 0.4.7,
React artifacts stamped `f732f2ad70f3334c7631b4cf7da413b0471521ea`, and
archived evidence commit `dbdc9e39`:
`dbdc9e39:scripts/check-flight-serviced-list.mjs` for the model suite and
`dbdc9e39:docs/support/flight-demand-render/serviced-list.mjs` (under
`NODE_ENV=production`) for the pinned replay (archived before `docs/` was emptied
under Q81; on `HEAD` the replay script lives at
`conformance/flight/flight-demand-render/serviced-list.mjs`).

The ordinary config uses single-shot main. The standalone launcher
checks all four profiles, each under a safety and a weakly fair spec.
Safety and fair completion each exhaust 98 states for single-shot main,
single-shot alternate and repeatable alternate, and 170 for repeatable
main. The 26 model controls detect truncated submission, omitted primary
reads, missing suffix, submission, render or commit service, merged fresh
surplus and discarded retained surplus. The 31 pinned positive replays
check the captured source word, dispatch records, normal EOF, issue
sequence, chunk/result identity and stable primary output. Each
projection is checked against the TLA model with `everystate conform`.
The report retains the trace and check log for each cut.
