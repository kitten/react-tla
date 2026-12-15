# Ordered and settled values in webpack Node replies

**Type:** Explainer
**Status:** Draft
**Systems:** Round 4, Q18, Q69, webpack Node reply APIs

## Intent and status

Record one finite positive reply check for five independently authored
data profiles. The evidence starts at react-tla coordinator `ffdb6202`.

## Behaviour

### B1: Observe each authored data profile through the public reply APIs

Prose-only. Each profile runs in its own process and authors the dense
argument list `['reply', value]`. Await public `client.node`'s
`encodeReply` and pass its returned body directly to public
`server.node`'s `decodeReply` with an empty manifest. Await the root,
verify both argument positions, then verify the second position using
the following projections.

| Profile | Authored value and completed observation | Encoder body on all four builds |
| --- | --- | --- |
| Date | Native Date at epoch millisecond `1712345678901`. Read its time value. | String |
| Map | Native Map with entries `[['z', 7], ['a', 0]]`. Compare the entry sequence. | FormData |
| Set | Native Set with values `['z', 'a']`. Compare the iteration sequence. | FormData |
| FormData | String entries `[['tag', 'first'], ['note', 'middle'], ['tag', 'last']]`. Compare the full entry sequence, including both occurrences of `tag`. | FormData |
| Promise | Native Promise already fulfilled with `['done', 7]`. Require a decoded thenable and compare its awaited value. | FormData |

### B2: Preserve the completed projection

TLA tree/l4/flight-wire/FlightReplyValues.tla#CompletedProjection

Every completed observation carries the authored argument positions
and value projection. The collections use sequences with significant
order.

### B3: Observe the Promise profile after fulfillment

TLA tree/l4/flight-wire/FlightReplyValues.tla#SettledAtObservation

The completed Promise observation includes the fulfillment value of
the decoded thenable. The model checks the settlement flag at Promise
observation and checks the payload separately in B2.

### B4: Eventually complete the observation

TLA tree/l4/flight-wire/FlightReplyValues.tla#EventuallyObserved

Under weak fairness for encode, decode, decoded fulfillment, and
observation, each selected profile reaches a completed observation.

## Boundary contract

One fully produced encoder body per decode, consumed as the returned
string or FormData object under the React server condition. The
Promise profile includes one additional await on the decoded value.
The concrete bound is one observation per profile per build using
this delivery schedule.

## Sources

- The [runner](../scripts/flight/reply-values.mjs) checks the
  artifact checkout's lockfile, pin stamps, resolved package versions,
  and loaded bundle paths. It emits bundle hashes and completed values.
- [Round 4 evidence](0294-flight-ordinary-reply.explainer.md#action-correspondence) defines
  the client-reply observation. The
  [artifact build recipe](../scripts/build/flight.sh) identifies the
  existing pinned tracing patches in the separate Flight render and
  client response paths.

## Invariants

- INV-REPLYVALUEPROJECTION — TLA tree/l4/flight-wire/FlightReplyValues.tla#CompletedProjection
- INV-REPLYVALUESETTLED — TLA tree/l4/flight-wire/FlightReplyValues.tla#SettledAtObservation

## Model

The [model](../tree/l4/flight-wire/FlightReplyValues.tla) selects one
profile initially, then advances through encode, decode, and
observation. For the Promise it represents the decoded fulfillment
as an extra transition, independent of the state of the original
already fulfilled Promise. Each initial profile reaches decode.
Date, Map, Set and FormData can then observe directly. The Promise
first enables settlement, which enables its observation. The model
uses a decimal string for the fixed Date epoch to fit Everystate's
integer bound. Its transitions
describe the public observation stages. B1 supplies concrete
evidence for the reply implementations and B2–B4 check the finite
projection and completion contract.

## Rulings

Proposed [Q69](0003-sources-and-rulings.explainer.md#q69-model-checking-evidence) credit for the five listed arguments with complete-body
delivery under Q18. General cutoffs for argument values, mixed
profiles, and delivery schedules remain open.

## Verification and completion

Run the historical matrix from archived tree `9f29778a`. Set
`artifacts` to a lock-matched checkout with the stamped bundles for
the archived `react.sha` and the installed release artifacts. The
current launcher’s `pin` target follows the newer workspace pin.

```sh
for target in pin release; do
  for mode in development production; do
    for profile in date map set form promise; do
      NODE_ENV="$mode" pnpm --offline exec node --conditions=react-server \
        scripts/check-flight-reply-values.mjs "$target" "$artifacts" "$profile" || exit 1
    done
  done
done
```

Run the current model and controls with workspace dependencies
installed using `pnpm check --only FlightReplyValues --workers 1`.

All 20 independent runs completed on Node v24.22.3, Darwin arm64.
The development and production runs each covered all five profiles
on pin `f732f2ad70f3334c7631b4cf7da413b0471521ea` (package version
19.3.0) and lock-pinned release 19.3.1. Both pinned modes used the
existing trace-capable bundles with the public reply paths and no
trace hooks installed. The client and server bundle SHA-256 hashes
were as follows.

| Build | Client Node | Server Node |
| --- | --- | --- |
| Pin development | `c5b2bfd8584fcaf5dba0a356ae49ae45ef0c2f747743c58a78b4fb6ec4425d3b` | `9a9dd7eb4564c4c9269f6480ca6512775c752e5891e6568fc946ff05484f0b36` |
| Pin production | `a0293199f0e02edb1d37e621518cfdad1a90bf83a6521d3c9a4b54ebb5c5b076` | `4efafce0e79b820c42df284119c95118f525ee57735ddfdcdd34d0b8fd2cf5dc` |
| Release development | `09addbfcccfb4195054068e83b6b5c6b97e948bf0ea5de954c82ceabdbdc4210` | `66b23b645952f037c532fdef0da340c4181968ef27827ab7f1b3ff1dd93992b5` |
| Release production | `72747b5877956983d587effd3502cd357d4b8a9bf6409380e4eefcb1c562a9a4` | `5ccf49ef1504f7e6819b55122363f1dd3ae107dcf3ac7ba0ea7d86534ca211d0` |

Everystate 0.4.7 exhausted 21 distinct states from five initial
states. The [abstract faults](../tree/l4/flight-wire/reply-values.mutants.mjs)
group the repeated FormData entries, permit an early Promise
observation, or omit decoded fulfillment. Each triggered its paired
property. The evidence comes from the standalone runner and targeted
model check.
