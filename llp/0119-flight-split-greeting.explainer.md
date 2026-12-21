# Split Flight greeting with one console entry

**Type:** Explainer
**Status:** Active
**Systems:** Pinned Flight webpack Node development transport (Node webpack, explicit configuration)

## Intent and status

**Coverage.** Only the cited finite profiles earn checked credit. See the
[scope of the source arguments](0099-flight-wire-value-eof.explainer.md#intent-and-status).

Refine LLP 0095's two-endpoint graph for a synchronous, owned host
greeting with one authored console entry. The same owner outline feeds
both consumers. The host stack and console arguments do not, but
debug FIFO still orders the two observations when replay is enabled.
This is a conditional source explanation at `f732f2ad70f3334c7631b4cf7da413b0471521ea`.
The sealed public greeting is evidence for whole-endpoint delivery cuts,
not a row inspection or a test of the optional argument below.

## Behaviour

### B1: Derive two words from one ordinary render

Prose-only. Use LLP 0095's `Greeting`: one top-level unkeyed synchronous
component with empty ordinary props, one `console.log` of a short scalar
marker, and a fresh unkeyed `span` with short string children. Permit one
additional log argument, a fresh, distinct, live empty Uint8Array with
stable backing and no aliases to authored element data. The console
capture runs with the component as owner. Use a write-only server debug
destination and both attached client readers, no tee, deferred storage,
ledgers, temporary references, async forwards, other components, warnings
or other diagnostic producers. Fix the environment and a benign stack
filter retaining at most one short ordinary frame at each capture. Use
normal successful serialization, no detached-buffer warning, and the
inert host and retention conditions of LLPs 0115–0118, including no
source-map callback, no console task and no cross-capture. Consider both
timer and component track off, or both on with finite timestamps and
normally serviced bookkeeping. The off case is a source profile.

Use symbolic occurrences, not captured IDs. At the component entry,
the owner outline O is produced before calling the component. Its
short scalar fields, empty props, and optional one-frame stack fit
inside that outline. Its debug and main dedupe entries refer to the
same ID. The component D on main reuses O, with no extra wrapper.
The console capture uses that same O and outlines its own fresh
stack C before W. The returned host element resets task debug context
from its own development fields. Its owner is O again and its non-null
creation stack is outlined as S, **after** W, even if filtering yields
an empty array. S is a newline model, not an empty length frame.
The host tuple in the regular root model M refers to O and S.

With timing off these prefixes give the entire successful words.
With timing on, N is queued before work, and component start and
task end each reserve a time recipe (Tb and Te). The first advance
emits even on an equal clock reading because the task is not yet timed.
The end emits even without further clock advance. Each adds a D on
the regular queue referring to its debug recipe. No host lookup,
warning or environment-change attachment is involved.

| Profile | Main FIFO | Debug FIFO |
| --- | --- | --- |
| Off | D(O), M | O, C, [B, A], W, S |
| On | D(Tb), D(O), D(Te), M | N, O, Tb, C, [B, A], W, S, Te |

Brackets are the optional log argument. It has no parent debug
address at the W wrapper, so the fresh view first takes the generic
outline A. In A's registered-root serialization the typed-array
branch reserves B and enqueues its header/body before A's by-value
reference to B. W refers to A. There is no main occurrence for either.

### B2: Certify each endpoint separately

TLA tree/l4/flight-wire/FlightSplitGreeting.tla#SameEndpointSuffix

After root zero, charge one reservation each for O, C and S, two for
the optional A and B, and two for split timing if enabled. All uses of
zero, including implicit zero headers, and all D attachments reuse
existing slots. The owner dedupe hits and interior frame/props paths
do not reserve. All admitted strings are short and the wrapper
budgets fit their fresh arrays, tuples and scalar fields. There is
no fallback attempt or other reservation in this slice. Thus the
LLP 0109 count is at most seven post-root advances (three when both
options are absent), with no ledger charge. Main has no length
fields and the only possible debug length field is B's zero.
Both bounds are per-field, not bounds on newline payload size.

In the cut just after B's comma, the empty body is not input. The
alias model A has a later nonempty header on **debug**, regardless
of main delivery. LLP 0100 completes B before consuming that
header. A and then W can read B by value without waiting for a
missing native definition. Main input, an empty callback, main EOF
and debug EOF cannot discharge the obligation. Normal debug EOF
comes after A, not in lieu of it. The decoder has independent framing
state per readable even though it shares one response table.

### B3: Share retention, not publication gates

TLA tree/l4/flight-wire/FlightSplitGreeting.tla#Observation
TLA tree/l4/flight-wire/FlightSplitGreeting.tla#ReplayCut

The ordinary destination is the completed authored projection
(host type, key and children), not just notification of a root
thenable with a possibly lazy element. A pre-existing pending chunk
can take an outline's recipe and wake its waiting destinations.
A debug-first recipe instead remains retained until read. Referencing
it initializes that same recipe, not a fresh copy per endpoint.
In both directions O supplies D's private metadata and the host
owner slot, and W reads O for replay. The private C stack and optional
A/B are W-only, with no edge into the element's authored or debug
destinations. S is element-only. N and Tb/Te (if present) serve timing
attachments, not W. A D can arrive before its recipe, but the debug
word places N before those recipes, so timing adjustment has its
origin at successful initialization.

Main's D rows precede M. With the reader attached a missing O or S
at an element tuple slot registers its destination and handler
rather than taking the unwired fallback. A blocked current D head
can additionally hold the ordinary handler before parsing M. Off,
that head names O. On, it names Te, without assuming the head check
waits for *every* earlier D. All earlier timing and owner recipes are
in the debug prefix before Te. The element contributes the O/S
by-value dependencies regardless of which D is current. Under prompt
local handler service, with demand the projection becomes readable
after M and S (and Te when enabled). Erase metadata and private
revival and the installed host type, key and children are the
same fixed authored values in every completed observation.

At W dispatch all its recipes precede it on debug, so a single W
with replay on initializes and invokes the selected console method
in that dispatch. With replay off W does not initialize its payload.
No effect waits for M or for an end. In both cases O and S remain
required by the value. Successful stack/owner bookkeeping only
writes private metadata under the inert host premises. Performance
callbacks can also inspect component metadata with the track on.
Neither their firing nor external console retention is a renderer
prerequisite or part of the selected W attempt.

### B4: Distinguish producer close, reader ends and service

TLA tree/l4/flight-wire/FlightSplitGreeting.tla#CloseCut
TLA tree/l4/flight-wire/FlightSplitGreeting.tla#CanDrain

All rows here are built in one successful task, with no pending
future debug work. With the separate writable installed before the
task and complete sink service, the flush drains debug before
regular model output. Producer debug close requires main pending
work to be zero as well as debug pending work to be zero. In the
joint drain it closes the debug destination before closing the main
destination. This is **not** an independent producer-close
permutation. With downstream buffering the reader ends are separate
edges. Each follows full delivery of its own word. Main end also
takes the ledger-totals path, with no owed ledger in this profile.
Only the second reader end calls response close, synchronously.

Neither end synthesizes parser work, grants a value, or stands in
for a late read. With the response retained and complete input, a
needed chunk is either already initialized, blocked only on received
recipes being serviced, or a retained recipe that can initialize
under demand. Normal nonpartial close rejects unresolved pending
inputs, not the retained complete recipes in this family. No emitted
reference lacks its input at that cut, including when demand is made
after both ends. Readiness follows data and handler service, and
observation still takes demand. Finite acyclic recipes, complete
delivery and normal service give a finite drain, without a fairness
or timing guarantee for either endpoint or callback. The check keeps
each next FIFO milestone and each eligible end independently available
in the actual driver, including while the other reader is idle. It rejects
steps skipping milestones or combining readers. Demand must be able
to change the read flag at every ready prefix, both before and after close.

### B5: Witness only delivery orders allowed by the source

Prose-only. Fix the produced words first. Independent FIFO buffers may hold one
whole word while delivering the other and its reader end. This is
the delivery construction of the sealed LLP 0095 cases, not an
assumption that producer flush actions commute. Main-first can
reach main end with the greeting unavailable. Debug-first can log
and reach debug end with M withheld. To witness the finer prefix,
buffer both produced words, deliver main through M without EOF and
debug through W without its suffix. With replay on the console
attempt has occurred but S has not arrived and the greeting is
still unavailable. Then deliver the debug tail and service demand
before either EOF. The same buffered construction admits a demand
after both ends. The whole-word cuts have public precedent; the
proper-prefix and late-demand cuts are source arguments only.

The reverse observation order with replay on is impossible here:
S is required and debug FIFO puts W, including its synchronous
dispatch effect, before S. The timing-on profile also puts Te
after W. This is a transport precedence, not a readiness edge from
a console effect to the authored value. Muting replay removes the
effect without opening the FIFO or removing any value dependency.
LLP 0095's abstract value-first witness is therefore not a witness
for this source family.

<a id="b6"></a>
### B6: Deliver a greeting through two public input streams

TLA tree/l4/flight-wire/TraceSplitSource.tla#GreetingRead

Replay the [LLP 0095 B4](0095-flight-debug-sideband.explainer.md#b4)
captures on two PassThrough inputs. Offer main including EOF
before the debug prefix, between prefix and suffix, or after debug
EOF. Each segment gets a turn. Subscribe before input or after
both ends. Require the log replay on the prefix, with signal and
the Promise argument. Early root delivery requires main and prefix.
Late root delivery is at demand. Traverse the host after EOF and
check the span, hello and all padding. Connect before input or after the first segment has waited a turn.
Check the readable backlog before connecting. In both cases observe
the public client installing the debug data listener then main.
The API does not independently schedule these two installations.

## Boundary contract

B6 checks a separate Promise greeting. For B1–B5 use the sealed public scope only for the supplied scalar
greeting, not for placement of individual rows or the added empty
argument. The earlier scope narrows the
LLP 0095 graph to one successful component and does not generalize
LLP 0118's async I/O descriptor to split transport. In particular
the neighboring producer branch that closes main with pending debug
work is outside B1–B5. Late debug settlement or halt, bidirectional
debug requests and retained objects, unwired or partial delivery,
ledger completion, failures, error/abort races, and GC/lifetime
without the retention premise require their own correspondence.
Multiple W entries, different owners, sharing with authored data
and families capable of value-before-replay also remain open.
This does not close INV-WIRE or establish release parity.

## Sources

- OBSERVED B6, `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:141@bd1b10d8245d`.

- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:5328@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react-client/src/ReactFlightClient.js:6570@bd1b10d8245d`.

- LLP 0095 indexes endpoint selection, split draining, reader ends and
  unresolved-input close. LLP 0100 supplies parser framing.
- `Source packages/react-server/src/ReactFlightServer.js:2427@f732f2ad70f3`
  outlines the owner and attaches D.
  `Source packages/react-server/src/ReactFlightServer.js:2557@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4839@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:2810@f732f2ad70f3`
  trace host context, the owner reuse and the separate host stack.
- `Source packages/react-server/src/ReactFlightServer.js:450@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6269@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7246@f732f2ad70f3`
  cover console capture, owner dedupe and W append.
- `Source packages/react-server/src/ReactFlightServer.js:6233@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:6683@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:4444@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:6518@f732f2ad70f3`
  cover split D, generic debug outlining and the native pair.
- `Source packages/react-server/src/ReactFlightServer.js:924@f732f2ad70f3`,
  `Source packages/react-server/src/ReactFlightServer.js:7498@f732f2ad70f3`
  and `Source packages/react-server/src/ReactFlightServer.js:7741@f732f2ad70f3`
  cover timing origin, split timing and final task append.
- `Source packages/react-client/src/ReactFlightClient.js:3738@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2664@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1117@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:5327@f732f2ad70f3`
  cover resuming or retaining models, reading outlines, checking the D head
  and replaying W.

## Invariants

- INV-SPLITGREETING-SUFFIX TLA tree/l4/flight-wire/FlightSplitGreeting.tla#SameEndpointSuffix
- INV-SPLITGREETING-READY TLA tree/l4/flight-wire/FlightSplitGreeting.tla#Observation
- INV-SPLITGREETING-REPLAY TLA tree/l4/flight-wire/FlightSplitGreeting.tla#ReplayCut
- INV-SPLITGREETING-END TLA tree/l4/flight-wire/FlightSplitGreeting.tla#CloseCut
- INV-SPLITGREETING-DRAIN TLA tree/l4/flight-wire/FlightSplitGreeting.tla#CanDrain

## Model

Fix both produced words before reader scheduling. Model their selected
prefix milestones, merging the opening debug prefix, regular D
attachments, argument outlines and local successful wakeups where
indicated. The binary bit marks dispatch, not a header receipt. W
receipt includes its synchronous selected replay attempt. The final
side milestone includes Te when profiled, and otherwise is S.
Read models a successful demand after readiness. It may take place
later than the readiness cut. End records only the corresponding
complete prefix and the second end marks the synchronous close call.
Production, bytes, IDs, actual renderer/host calls and performance
callback service are in the source argument, not executed by TLC.

Each action consumes at least one remaining FIFO milestone, reader
end or read. Until done either a prefix can advance, an end can be
recorded, or the read is enabled, checking finite drain capability
rather than fairness. Controls check empty completion from main EOF,
first-end response close, missing value-tail debt, a read gated on
replay, and a console effect gated on main. The witness checks negate
the four reachable cuts in B5.

## Rulings

A bounded pass does not establish all arrival orders. The [failure summary](0486-ruling-catalogue.explainer.md#verification-on-the-pin) records
the counted failures. Explicit configuration profiles are in the configs. Primary is profiled with
the empty argument, alt varies both independently, and zero retains only the
mandatory owner/host/log transport skeleton, without timing, optional argument
or replay.

## Verification and completion

At bd1b10d8245d, `pnpm flight split-source` checks 120 reader histories. Reversed installation, lost backlog, premature delivery and lost log violate `GreetingRead`. These are R-129 observations.

From a current commit archive with its locked dependencies, run the
abstract checks with Everystate 0.4.7.

The [property pairing](0485-reading-evidence.guide.md#pairing) applies at the cited revision.

```sh
pnpm flight split-greeting -- "$report_dir"
```

The recorded build uses `66bae221`. The profile and control counts apply to that revision.

`Flight case: split-greeting`.

Prior LLP 0118 and LLP 0095 SHA256SUMS digests, respectively:

- `71d893271f9e79942612eb8283fd6b47c4ac7a08b64a03065a16e006b79714e3`
- `8e087bc13fdd91750edcc6727eaa2aeee6c166e0b9e61e5f7f736ede2f55f75d`

The model checker runs main and alt and the mutant in
`tree/l4/flight-wire/split-greeting.mutants.mjs`. It makes the early close
control unconditional in alt and violates `CloseCut`.
