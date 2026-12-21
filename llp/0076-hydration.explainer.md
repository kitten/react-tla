# Hydration

**Type:** Explainer
**Status:** Active
**Systems:** React DOM hydration, jsdom, TLA+

## Intent and status

The L0 library contract models reuse, replacement and independent readiness
of named regions. This LLP also owns the L3 hydration host grammar because
the two checks use the same markup and publication observations. Fizz
streaming and the L4 server/client pairing have separate contracts.

## Behaviour

### B1: Reuse matching content

A successful match adopts the existing node, including its identity.
Host matching distinguishes elements, nonempty text, and boundary markers.
Matching a text node by kind is separate from checking its contents when
binding it. The public contract keeps the server identity on reuse.
TLA tree/l0/hydration/HydrationCaller.tla#Reuse

### B2: Recover at the failing region

An incompatible tag or text cannot be treated as a successful match.
In the examples, recovery replaces the affected boundary or the whole
root if there is no enclosing recoverable boundary. An unaffected sibling
outside a recovered boundary retains its identity. A failed attempt does
not itself publish a replacement.
TLA tree/l0/hydration/HydrationCaller.tla#Recovery

### B3: Publish the settled view

Settling publishes the region's selected version together with its readiness
and leaves other regions unchanged. Before settlement, a prepared replacement
does not change the public view. The explorer checks each change of
readiness against the working region and its prepared result, including the
identities of previously settled siblings. Settlement removes only that
region from the selections. Other changes of the selection set must add
one unready region without changing the rest of the view.
With a request left it must admit
both match outcomes for a fresh attempt and settlement of a prepared one.
This settled-view requirement gives no guarantee about raw DOM reads
between host mutation operations or from every layout callback.
TLA tree/l0/hydration/HydrationContract.tla#SettledView

### B4: Select and unblock independently

Existing content can be visible without being interactive. A request can
select a region without making it ready, and an attempt that waits can leave
it unchanged while a sibling becomes interactive. Delivery requires the
target region to be ready before the delivery step. Settlement alone
cannot append an event. Count one request per explorer turn, including
a repeated selection that leaves the view unchanged. Never exceed the
configured budget. While the explorer has a request left,
each unready region can be selected and, when idle, begun independently of
prior selections. A fresh attempt can pause, and every ready region can
receive an event. These choices carry no latency or eventual-delivery
guarantee. The click fixture shows a blocked click is not delivered, a
different click hydrates its target synchronously, and the original region
can resume later.
TLA tree/l0/hydration/HydrationContract.tla#Interactive
TLA tree/l0/hydration/HydrationCaller.tla#Selection

### B5: Use caller-sized regions

A caller supplies a finite set of nonempty region identifiers and owns its
action schedule. The fixed caller exercises the imported actions at
zero local exploration budget.
The caller advances one imported request per step and ends at eleven
with the explorer counter unchanged. Its working region must reflect the
initial pause and later retry. Each settlement and delivery must occur
at its appointed position, including the final delivery to `later`.

TLA tree/l0/hydration/HydrationCaller.tla#CallerIndependent

### B6: Check the DOM host word

During traversal the host tracks ordered children, node identities, marker
ranges and the saved body position while visiting head. It records which
nodes have been matched and bound, which boundaries have been entered and
finished, and the commit phase and surviving server identities. Traversal
ignores ordinary comments, stops at closing markers, and skips an entire
nested range when leaving a boundary. An entered boundary cannot complete
on the strength of the after-boundary lookup alone. In these fixtures, each
eligible element or text in its range must be matched and bound in the
current attempt, with the corresponding sibling lookup and, for elements,
the child lookup. A nested boundary may defer its interior only if this
attempt matches and binds its marker and observes the skip past its paired
end. A match must start at a previously reached position and the returned
node must have been reached too, including when a hidden or hoisted node
was skipped. A binding follows advancement, even when text fails to match.
Leaving a boundary requires the sibling search from its paired end.
Closing markers and ordinary comments do not require bindings.

Container completion also requires the current attempt to cover the
nodes outside deferred ranges. This includes the footer and the document
singletons, whose own traversal calls replace ordinary child and sibling
lookups. Each singleton must exit in nesting order before binding, even
when the exit simply returns the incoming position. In this document
fixture the saved body position must point to the first hydratable child
of the body, independently of the position returned on leaving head. The fixtures skip the injected hidden input and the hoisted
meta element. The matching b element and the footers bind their text
directly, so their text nodes need no separate binding.

Container completion admits its deferred markers. A nested marker becomes
eligible for entry only when its enclosing traversal commits and the
enclosing boundary's completion callback runs. Merely binding the nested
marker during an interrupted attempt cannot authorize a later entry.
Reset discards unfinished traversal evidence. Binding does not itself
make a region interactive. Container completion runs inside the mutation
window and boundary completion follows reset. A successful reset records
the traversed boundary as committed and no longer dehydrated. Later resets,
including empty commits, preserve that commitment. The marker cannot be
entered again, even while its separate completion callback is pending.
Recovery clears the failing range during mutation. In the root replacement
fixtures the container append must follow the clear before reset. A
boundary clear can instead insert content before its surviving sibling. The clear operation
must match the marker kind and use the container variant for a boundary
directly inside the fixture container. Clearing a boundary preserves
identities outside it. The observed call result, binding presence and retained identities must match the model.
TLA tree/l3/dom/TraceDOMHydration.tla#NeverAccepted

### B7: Check settled observations

The library projection replays independently observed node identity, layout
readiness and delivered events at the settled checkpoints. The replay
preserves the order of layout and event callbacks, including within a
checkpoint. On pinned rows, each reported ready region needs both its
layout observation and the corresponding host completion by the checkpoint
and before delivery to that region. Reuse requires the container completion
and reset, or the completion of the innermost enclosing boundary's committed
attempt. An intervening reset cannot let a second traversal of a committed
marker borrow its original callback to justify settlement or event delivery. A
replacement requires the corresponding recovery clear and reset. A layout
callback can run before its boundary's completion and is not itself proof
that the boundary has unblocked. Release rows check public order and
settled identities without private completion evidence. The eight fixtures
also check each recorded frame in traversal order, including node identity,
parent, kind and text. The selective fixture checks both buttons at their
own layout positions and the callback prefix at all four checkpoints.
Layout requires a successful reset for the region. A settled fixture
checkpoint cannot split an active attempt, a traversal waiting for
commit or a committed boundary waiting for its completion callback.
The pinned blocked checkpoint also requires evidence that the first
button's innermost boundary was entered and its unfinished attempt
reset without a mismatch since the shell checkpoint.
Each other fixture records exactly one layout callback at settlement and
dispatches no clicks. A ready region alone cannot justify a click in these traces.
Recovery replaces the affected subtree with fresh identities and preserves
the footer outside the failed boundary. A rejected
observation must not be mistaken for a completed trace.
TLA tree/l0/hydration/TraceHydration.tla#NeverAccepted

### B8: Qualify the projection

Prose-only. Attribute-only differences in the fixture warn in development
without regenerating or patching the attribute (R-078). This does not assert
that all properties are inert. In particular, the host can initialize form
state and event listeners while binding. Text normalization, suppression,
DOM nesting diagnostics, detailed matching heuristics for special tags,
form-state markers, pending/fallback classification and retry registration,
event queue internals and priority escalation on updates are source rules
outside the checked projection. The skipped hidden input and document
metadata cases do not assert a general rule for arbitrary injected markup.

## Sources

- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:162@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:248@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:385@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:554@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:750@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:845@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberBeginWork.js:2791@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:939@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberCompleteWork.js:1022@f732f2ad70f3`
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:3988@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:1235@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4074@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4427@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4571@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:3136@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:3368@f732f2ad70f3`
- `Source packages/react-dom-bindings/src/events/ReactDOMEventListener.js:197@f732f2ad70f3`

## Invariants

- INV-HOST — TLA tree/l0/hydration/HydrationCaller.tla#Reuse and TLA tree/l0/hydration/HydrationCaller.tla#Recovery
- INV-HOST — TLA tree/l3/dom/TraceDOMHydration.tla#NeverAccepted
- INV-ATOMIC — TLA tree/l0/hydration/HydrationContract.tla#SettledView
- INV-ATOMIC — TLA tree/l0/hydration/TraceHydration.tla#NeverAccepted

## Model

The public interface is `Initial(regions)`, `Request(op, region)` and
`Offer(before, request, after)`. The state records the existing or replaced
version of each region, the selected and ready regions, the outstanding
attempt and result, delivered events, and the last settled view. Region
identity is opaque. Match classification and the order in which ready
work runs are caller inputs. The primary explores `"one"` and `"two"`
for up to six requests. The alternate explores `"a"`, `"b"` and `"c"`
for up to seven requests. Each explorer step spends one request, including
selection, pause and delivery. The zero-budget caller supplies different
region identifiers and checks that each request in its fixed word is
enabled.

The DOM adapter assumes the existing ordinary mutation, resources and
singleton contracts (LLPs 0073–0075). It checks hydration-specific
retention and traversal, not creation of replacement subtrees, ownership
of metadata, or acquisition of document nodes. The document scan uses
the existing head/body nodes and traverses metadata without taking over
resource ownership. To compare a replacement implementation, project
layout readiness, node identity and deliveries at settlement and check
the projected requests with `Offer`. Host traversal has a separate pinned
replay, which also checks the evidence required before a layout or click
is counted as settled. The eight fixtures supply finite trace evidence.
General refinement requires an initial-state mapping and a simulation
for every implementation step, including stuttering on internal work.
Release builds expose public checks only.

## Rulings

R-078 is intended behavior and adds no gate allowance. Existing settled
snapshot qualifications R-072, R-076 and R-077 are unchanged.

## Verification and completion

Four jsdom build variants exercise eight fixtures each. The public replay
runs on all 32 rows and the host-call replay runs on the 16 pinned rows.
Reports name the pin or release dependencies.
Run `pnpm check --only HydrationContract --only HydrationContract.alt --only HydrationCaller`
for the model controls in `hydration.mutants.mjs`. Charging two
requests per action formerly passed the explorer checks at just 40
and 188 distinct states. Interactive now rejects that edit.
Begin, replace and settle
one region, then begin, reuse and settle another within six steps. The
controls reject resetting the replaced sibling on the second settlement
and blocking the second begin without a selection. Selecting two
regions before beginning either exposes a different fault. Settling
one selected region and removing both selections used to preserve
all 247 and 1,299 distinct states. The controls reject that change,
losing a selection during replacement, and
inventing a delivery when settling without a selection. The replay self-test rejects
`hydration-skip-stops-at-inner-end`, `hydration-recovery-omits-boundary-clear`, `hydration-unblocks-before-mutation`
and `hydration-replay-publishes-stale-frame`. In both modes it also rejects
deleting a section, text, footer or head binding from the container
attempt, omitting the blocked attempt or delaying its reset until after
the checkpoint, clearing a Suspense boundary as Activity or using an
element clear for a container child, deleting the second boundary's
child traversal, deleting container or
boundary completion, re-entering the first selective boundary immediately
after reset and before completion, replaying its full attempt after an
intervening empty commit, moving boundary completion after delivery, and
reversing layout and delivery in a public-only row. The same self-test rejects
the pinned React build with `reject-matching-hydration-text` in both modes.
The control runs in `tree/l3/dom/hydration-self-test.mjs`.

<!-- Ruling records -->

## R-078

INTENDED. For a matching element with an
ordinary attribute difference, the tested `data-value` stays at its
server value when hydration settles. Development warns, production does
not, and neither reports a recoverable mismatch. This is not the recovery
path for incompatible structure or text.
`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4571@f732f2ad70f3`
separates binding and property checks from development diffs.
The `hydration/attributes` rows observe this on the pin and react-dom
19.3.1 in both modes. No gate allowance.
