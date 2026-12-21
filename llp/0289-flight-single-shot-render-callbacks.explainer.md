# Passive application callbacks with the Flight single-shot renderer

**Type:** Explainer
**Status:** Active
**Systems:** Pinned production webpack Node Flight and default React DOM root

## Intent and status

Compose LLP 0126 B13's single-ordinal application observation with
the actual production React registrations of LLP 0254 on the two
successful LLP 0126 B12 words. Keep the three calls for zero and the
six calls for mixed, including both surplus ordinals.

## Behaviour

### B1: Serve the selected ordinal with both observers present

TLA tree/l4/flight-wire/FlightDemandCallbacks.tla#JointDelivery

The application designates one returned chunk and registers
`f, marker, f` on it. The first invocation of `f` immediately
registers a nested listener on that same chunk. A native
`Promise.resolve(chunk).then` subscription has its own assimilation
and reaction jobs. The callbacks record their arguments and return.
They issue no requests and drive neither the transport nor React.

With root submission, wait for every positional fallback before
delivering the suffix. Attach the application observers either
before React's first work or after the fallback and React's wake
registration. Service native assimilation before continuing the
input. The designated item, terminal or surplus grants at its own
dispatch, including the mixed word's empty text at the successor
byte. The direct order is first, nested, the rest of the first callback,
marker, second. The native application reaction follows the write that
resolves its promise. Each application invocation receives the exact
result object from its returned chunk.

LLP 0126 B13's detached-list rule applies to the combined list.
Restrict its order to the application entries to recover the direct
trace, while retaining assimilation before native reaction. Restrict
to a particular actual React entry to apply LLP 0254 B2. Other
registrations can cause an earlier parse of an already-readable
recipe. The recipe needs no other writer, and each entry reads the
same initialized result. A React wake resolver queues later work.
The replay checks the actual production registration and wake paths
using V8 coverage, per-dispatch synchronous direct grants,
and the absence of React render, ping, retry or DOM mutation in the
observed pending-result writes. Coverage counts are aggregate. Individual
React callback delivery follows the selected-entry source argument
of LLP 0254 B2.

### B2: Commit the complete frozen list under host service

TLA tree/l4/flight-wire/FlightDemandCallbacks.tla#CaptureAndReads
TLA tree/l4/flight-wire/FlightDemandCallbacks.tla#StableCapture
TLA tree/l4/flight-wire/FlightDemandCallbacks.tla#JointCompletion
TLA tree/l4/flight-wire/FlightDemandCallbacks.tla#ExcludeJointCompletionWitness

The root-submission schedules reserve both surplus chunks. In the
mixed-route schedule, issue all but the last call in the root grant
and issue the final surplus call in the serviced continuation after
normal EOF. In the all-fresh schedule, issue every call in that
continuation. Reserved surplus fills at C with no own `value`.
Fresh surplus has its own `value: undefined`. Each call retains its
distinct issued chunk and final result object.

Submit the complete frozen array once with the original React
positional renderer. Reads are `done`, the declared string or
index zero of the dense array, and literal text at undefined
positions. The mixed-route replay first renders the retained
recipes, then attaches the designated observer after the primary
sample. Precise coverage counts one invocation of Flight's original
`then` per unread recipe during this observed render window. The all-fresh replay attaches the observer immediately before
submission. Direct delivery at those readable sites is inline.
In every schedule sample the ordered primary tree and confirm
that its child nodes and outcome identities stay stable through
another host turn.

The continuation, dispatch and React service premises are those of
[R-095](0093-flight-wire.explainer.md#r-095) and LLP 0254 B3. Both
native application jobs are owed as in LLP 0126 B13. React's modeled
wake reaction is owed when its registration resolves.

## Boundary contract

Use the two exact B12 authors, the pinned bundles and the LLP 0254
row landmarks, with the original inputs replayed through normal EOF.
The four concrete schedules above run for each ordinal separately.
The model covers these three call cuts, single regular dispatches,
and independent application attachments and jobs at its abstract
step boundaries. It permits extra interleavings between projected
steps, including steps that run in one host continuation in the
replay. Per-registration order among different React entries and
the timing of a particular commit are outside the observation.

## Sources

LLP 0126 B12 describes the words and ordinal routing. LLP 0126 B13 and
LLP 0160 B3–B4 explain the callback projection. LLP 0254 B1–B3 records
bounded renderer evidence, and LLP 0162 B2–B9 explains the proposed
broader renderer correspondence.

## Invariants

The checked rules require common readiness and correct callback
delivery at the designated site, preservation of the complete
submission, and joint callback and primary completion.

## Model

[FlightDemandCallbacks](../tree/l4/flight-wire/FlightDemandCallbacks.tla)
uses the existing callback and renderer modules. It shares call,
dispatch and EOF steps and checks that both modules select the same
write boundary. The renderer chooses one slot at initialization and
keeps it fixed. Each callback step binds that ordinal as the focus of
a parameterized instance. `JointDelivery` checks the focus domain,
writer and pending state across the two modules.
`CaptureAndReads` checks the full capture and
primary reads, with the shorter root cuts preserving their call count
until EOF and submitting afterward. `StableCapture` preserves the
submission once made. `ExcludeJointCompletionWitness` uses a cut of
`-1` in ordinary checks, outside the initialized cut set. The witness
controls set it to one reachable cut at a time.
The callback model tracks readiness of the recipe,
while the renderer model abstracts readable recipes to result
tokens. A renderer read can initialize a recipe before the first
application registration. This projects to the same observable
application grant by B1. Fairness is over enabled program and
service actions. The model projects one React entry at the selected
ordinal and every position at primary commit.

## Rulings

The conjunction is checked for these successful programs and
schedules. Row 67 stays open for broader writer and producer
delivery, different receipt and demand schedules for the combined
program, and other callback programs. The row's separate stopped
and rejecting-program obligations remain open.

## Verification and completion

The recorded build uses `04437cff`. Run the model check on `HEAD` or from
the evidence checkout:

```sh
react-tla check \
  --only FlightDemandCallbacks --only FlightDemandCallbacks.alt --timings
```

The archived replay at `04437cff` used
`04437cff:docs/support/flight-demand-render/replay.mjs` with
`NODE_ENV=production` and `--b12-callbacks` (in the current checkout the replay script lives at
`conformance/flight/flight-demand-render/replay.mjs`).

The zero and mixed graphs exhausted 9,336 and 22,194 distinct
states at depths 19 and 25. Four registered controls caught a
lost application fill, outstanding calls completed before EOF,
rewritten capture, and unserviced native reaction. Six reachability
controls exclude joint completion at one demand cut at a time and
find a counterexample for each cut in both profiles. Each witness
has EOF, full demand, a primary commit and a completed application
registration program including its native reaction. The 36 positive
replays cover 12 zero and 24 mixed runs.
