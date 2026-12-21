# Fizz streaming paired with hydration

**Type:** Explainer
**Status:** Active
**Systems:** L4 server/client pairing, DOM hydration

## Intent and status

This contract composes [Fizz streaming](0077-fizz-streaming.explainer.md)
with [hydration and its DOM host](0076-hydration.explainer.md) for independent
sibling Suspense regions. As in [the server scope](0077-fizz-streaming.explainer.md#b8-transport-and-client-scope),
dependencies may stay pending or fulfill. Render errors and rejections
can hand off individual regions independently and are excluded.
This internal composition checks the rules below without
assuming when bytes arrive, when a region is selected, or how React
implements either side.

## Behaviour

### B1: The client receives an ordered prefix

Only sent output can be received, once and in order. The opening
identifies waiting regions. A continuation uses the opening's original
boundary addresses and each waiting region gets at most one disposition,
content or handoff. Server progress, postponement, abort and transport
end alone do not advance receipt.

TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#ReceivedPrefix

### B2: Selection is distinct from eligibility

The client attaches only after receiving the opening. It may select a
waiting region, but the fallback is not reusable content and selection
does not make it ready. A sibling with content can hydrate while another
waits. A postponed region remains waiting until its disposition is
received, including when the server has already resumed. A region can
start an attempt with received content or a received handoff.

TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Eligible

### B3: The disposition and match determine what settles

Matching content settles with its original identity. A structural or
text mismatch replaces only the failing region. An explicit handoff
also settles with client content, not an adoption of the fallback.
Receiving content is not itself a successful hydration. Whether the
expected content matches is a caller input.

TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Origin

### B4: Readiness and origin agree in the settled view

Publish readiness and the origin of the corresponding content together
at settlement. The contract samples settled post-layout snapshots.
It does not make intermediate stream or host writes atomic.

TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Settled

### B5: Deliver only to a settled region

An event delivered to the region observes its settled content,
whether retained or replaced. Selection of a waiting region does not
imply delivery or guarantee that a particular earlier event will be
replayed.

TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Interactive

### B6: Explorer budgets do not govern callers

The caller supplies a finite set of nonempty region identifiers, the
inputs and the action word. The empty identifier marks the absence of
an active hydration attempt.
Even with empty explorer regions and zero budgets it can consume
multiple chunks, select, recover and deliver repeated interactions.

The caller must take one offered step at a time through all 19 positions
without charging the explorer. It receives two chunks, selects the right
region, reuses the left and replaces the right. Deliveries must target
left, right and left in order. Repeating the wrong region preserves the
state count and still exercises repeated delivery, but loses this witness.

TLA tree/l4/fizz-hydration/FizzHydrationCaller.tla#CallerProgress

### B7: The paired fixture must finish on both sides

The paired replay checks every observed Fizz instruction in stream order,
including multiple instructions in a single script. Each instruction must
use the opening's original boundary address, and a publication must name
its preceding payload. Reject even helper-only batches between prelude
end and continuation or after transport end, before projecting script
calls. Finding the expected node does not establish that
the wire word is valid. The observed word must be consumed in full. The
stream must have ended, all output must have been received, and both
regions must have settled and delivered the intended interactions.
Each fixture must exercise its own server inputs, wire disposition and
client outcome. The late selection precedes the early delivery, which
precedes release, continuation or abort. Early layout can occur on
either side of that selection. A legal live trace cannot stand in for
a resumed trace. A valid handoff cannot establish streamed reuse.
Each snapshot must contain exactly one main element with the early
button, the waiting template and fallback or the late button, then
the original footer in that order. Ignore Suspense marker comments
when checking this order. A duplicate button invalidates the snapshot
even if the first match retains its identity and handles the click.
Transport end, a layout callback alone, and an accepted prefix are not
sufficient evidence.

TLA tree/l4/fizz-hydration/TraceFizzHydration.tla#NeverAccepted

### B8: Scope

Prose-only. This is the stable client tree and same server continuation
case. The model excludes navigation, early root updates and their races
with streaming, nested boundaries, parser scheduling, and attribute-only
mismatches (see LLP 0076). It does not guarantee liveness without a
consumer, available inputs and client scheduling. It does not model
individual event replay policies or arbitrary effects of events.

## Sources

- B1–B2, Node begins the live and continuation streams.
  `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:135@f732f2ad70f3`
  `Source packages/react-dom/src/server/ReactDOMFizzServerNode.js:320@f732f2ad70f3`
- B1–B3, the receiver reveals content at the designated boundary or
  marks it for client rendering and notifies a waiting client.
  `Source packages/react-dom-bindings/src/server/fizz-instruction-set/ReactDOMFizzInstructionSetShared.js:90@f732f2ad70f3`
  `Source packages/react-dom-bindings/src/server/fizz-instruction-set/ReactDOMFizzInstructionSetShared.js:378@f732f2ad70f3`
  `Source packages/react-dom-bindings/src/server/fizz-instruction-set/ReactDOMFizzInstructionSetShared.js:408@f732f2ad70f3`
- B2–B3, client adoption, waiting and recovery.
  `Source packages/react-dom/src/client/ReactDOMRoot.js:276@f732f2ad70f3`
  `Source packages/react-reconciler/src/ReactFiberBeginWork.js:2791@f732f2ad70f3`
  `Source packages/react-reconciler/src/ReactFiberHydrationContext.js:385@f732f2ad70f3`
- B4–B5, LLP 0076 B6–B7 and the discrete event path.
  `Source packages/react-dom-bindings/src/events/ReactDOMEventListener.js:197@f732f2ad70f3`
- B6–B8 are the exploration and observation boundaries for this composition.

## Boundary contract

| Shared field group | Owner | Readers | Writer or clearer and window | Obligation outside that window |
|---|---|---|---|---|
| Sent and received output, addressed region disposition | Server owns sent output. Receiver owns its received prefix. | Receiver reads sent output. Hydration reads received disposition. The server reads neither client field. | LLP 0077 appends opening, content and handoff. Receiver appends the next sent item when consumed. Neither clears the history. | Receipt is a prefix. A region's received disposition cannot be reassigned after content or handoff. |
| Visible region and settled readiness | Hydrating client | Interaction and library observers | Before settlement the receiver makes received content available to hydrate. Hydration may retain it or replace its region during recovery and publishes the settled view. The server has no write to that view. | An already settled region cannot receive another disposition. Recovery must preserve sibling identities, and interaction sees a settled view. |

The projections are `pairing.server` and `pairing.client`. `Initial` calls
both leaf initializers with the same region set. A server action satisfies
LLP 0077's `Offer` and leaves the client unchanged. A receipt or attachment
step stutters on both leaves. The server's append-only and addressed guarantees
supply `StreamReceipt` with a stable next item and a single disposition
for each region. Starting from an empty prefix, a receipt extends it by
exactly one item, while server append and client steps preserve it.
Consequently an eligible region's disposition cannot change during a
client attempt. With that assumption, client steps satisfy LLP 0076's
`Offer` and leave the server unchanged. The composition checks eligibility
at entry and restricts the result to reuse or replacement according to the
received disposition and the caller-supplied mismatch set. Receipt and
server steps require no client progress.

## Invariants

- INV-HOST, receipt preserves announced addresses and order. TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#ReceivedPrefix
- INV-HOST, unsettled stream output is not eligible content. TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Eligible
- INV-HOST, admitted content retains identity on match and recovery is local. TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Origin
- INV-ATOMIC, readiness and origin agree in the settled post-layout snapshot. TLA tree/l4/fizz-hydration/FizzHydrationContract.tla#Settled

## Model

The existing L4 branch layout puts this composition next to its server
leaf, in `tree/l4/fizz-hydration/`. Internal models import `FizzHydrationContract` and use
`Initial(kind, regions, available, openable, different)`,
`ServerAction`, `Consume`, `Attach`, `ClientAction` and
`Offer(before, action, after)`. A caller can distinguish sent from
received histories and inspect `pairing.settled`. Its content-origin
entries are claims only for ready regions. The public relation does
not consult `Boundaries`, `MaxChunks` or `MaxActions`.

The standalone primary explores regions `"a"` and `"b"` and up to three
chunks. The alternate uses `"single"` and sets `MaxChunks = 4`. Its only
region can receive one disposition, so at most two chunks are reachable.
Both bound external stream actions at two, as in LLP 0077. Receipt, attachment and
client actions do not spend that budget. The explorer samples at most one
delivery per region and omits the client `pause` action. The imported
relation admits both repeated delivery and `pause` where enabled.
Server pause and abort carry the available regions still awaiting retry
under [LLP 0077](0077-fizz-streaming.explainer.md#model). A handoff for
such a region requires the same client replacement as any other handoff.
With these stops Everystate 0.4.13 exhausts 54,856 primary, 1,106 alternate
and 20 zero-budget caller distinct states.

## Rulings

R-072 applies to the settled view. The existing DOM and hydration
qualifications, including R-076–R-078, stand. No new ruling or allowance.

## Verification and completion

Four real stream fixtures cover live and resumed retention, text
mismatch after streamed publication, and recovery after an explicit
abort handoff. The harness feeds the opening bytes into the live jsdom
document and attaches the client before allowing the server to continue.
It parses complete fixture batches and runs the actual stream scripts in
that same document. It controls document readiness until stream end.
This is not a browser parser or network timing test.

A waiting snapshot shows the inline sibling responding while the late
region remains pending. The settled snapshots compare streamed node
identity, sibling and footer retention, recovery diagnostics and layout
readiness. A subsequent click must change the visible count. Pinned
observations also compare the opening's hexadecimal address with the
server writer's numeric ID. Renaming both the opening and its instruction
preserves public replay but breaks this writer check. The original boundary's
host completion or recovery clear must occur in the appropriate commit window.
The 16 report rows cover the pin and published React in both modes.
R-129 credits these words as witnesses for the observed cases. To
establish rewrite equivalence beyond them, check both that implementation
steps project to this relation and that every required public action
can reach a matching projected successor under the same premises,
allowing internal steps.

There are nine named model mutants. The replay additionally rejects
`pairing-drop-client-receipt` and `pairing-truncate-delivery`.
The wire check rejects `pairing-extra-misaddress-continuation`, which
prepends a publication naming an absent payload to the valid publication
in the same script. Both instructions in `pairing-duplicate-handoff` reach
public replay, which rejects the second disposition. Both controls run
on the pin and the release in development and production.
`pairing-duplicate-streamed-button` appends a stale copy of the streamed
button after the footer. The pinned live, resumed and mismatch fixtures
reject the extra node in both build modes.
`pairing-published-content-marked-client-only` plants a fault in the
pinned bundle's browser runtime. It still publishes the same addressed
content, but marks it client-only. The client wrongly replaces that
node and both the paired word and settled snapshot checks reject it.
Reproduce with `pnpm exec node tree/l4/fizz-hydration/self-test.mjs`.
