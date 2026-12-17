# Context consumers, refs and lazy client wrappers

**Type:** Explainer
**Status:** Active
**Systems:** React client and reconciler mutation host

## Intent and status

Check what the component receives during a render, what the host publishes,
and what survives the next attempt. The comparison uses the uninstrumented
reconciler and the mock scheduler on a non-strict root. The pin is
`bd1b10d8245dafb4aa78bd459ea546464fd0faa0`. The release client is
React 19.3.1 with its published reconciler.

## Behaviour

<a id="b1"></a>
### B1: Read one provider through two interfaces

The Provider is the context itself. The Consumer is a separate object
with the consumer brand. With no provider the Consumer callback and
`useContext` both read the default 0. With a stable provider and values
2, 3 and 4 they see the same new value on every publication.

TLA tree/l0/client-wrappers/ClientWrappers.tla#ContextShape
TLA tree/l0/client-wrappers/ClientWrappers.tla#ConsumerRead

<a id="b2"></a>
### B2: Distinguish allocation from retention

Each `createRef` during render returns a fresh object initialized to null.
Writing its current field leaves the next allocation independent.
Development seals the object. The `useRef` cell instead retains identity
and ignores later initializers. Initializers 1, 2 and 3 and layout writes
of the input plus ten give render reads 1, 11 and 12.

TLA tree/l0/client-wrappers/ClientWrappers.tla#NewObject
TLA tree/l0/client-wrappers/ClientWrappers.tla#HeldObject

<a id="b3"></a>
### B3: Deliver the ref as a separate argument

The forward-ref wrapper retains its render function and carries the
forward-ref brand. Its invocation receives the original object as the
second argument and omits the ref from its own props. The ref reads null
on mount, points to the published host instance after each commit and
returns to null on removal.

TLA tree/l0/client-wrappers/ClientWrappers.tla#Forwarded

<a id="b4"></a>
### B4: Observe the attachment at insertion and layout

The initial insertion setup sees the unattached child ref. Layout sees it
attached. An equal dependency repeats only layout. On changing 1 to 2 the
old insertion cleanup precedes the new setup, both with the stable child
ref attached. Removing the parent runs its cleanup before detaching the
child ref. The event sequence concerns this parent and child ordering.

TLA tree/l0/client-wrappers/ClientWrappers.tla#InsertionOrder

<a id="b5"></a>
### B5: Capture the owner during a forwarded render

Outside render the development export returns null. During the forwarded
render the first frame names the Consumer callback `child` that creates
the forwarded element. The next frame names `WrapOwner`, which created
the Consumer. The check ignores paths and line numbers. Production
omits the export.

TLA tree/l0/client-wrappers/ClientWrappers.tla#OwnerCapture

<a id="b6"></a>
### B6: Count prefixed optimistic calls and warnings

The experimental client exposes the prefixed alias. Each development
call warns about removing the prefix. Production is silent. The alias
passes through 1, 2 and 3 without a pending action. The release control
checks absence of the alias separately and invokes the ordinary export.

TLA tree/l0/client-wrappers/ClientWrappers.tla#AliasWarning

<a id="b7"></a>
### B7: Reuse a lazy wrapper across fresh boundaries

Construction gives a lazy-branded wrapper without running the loader.
The same wrapper suspends twice on one pending load. Resolve the promise
with a default component or reject it with a distinguished error.
Two further mounts under fresh error boundaries render the component
or report the identical thrown object twice. Neither retry calls the
loader again. Each observation uses the committed host child.

TLA tree/l0/client-wrappers/LazyLoader.tla#LoadOnce
TLA tree/l0/client-wrappers/LazyLoader.tla#Settled

## Sources

- OBSERVED B1, `Source packages/react/src/ReactContext.js:14@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:3715@bd1b10d8245d`.
- OBSERVED B2, `Source packages/react/src/ReactCreateRef.js:12@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberHooks.js:2689@bd1b10d8245d`.
- OBSERVED B3, `Source packages/react/src/ReactForwardRef.js:12@bd1b10d8245d` and `Source packages/react-reconciler/src/ReactFiberBeginWork.js:403@bd1b10d8245d`.
- OBSERVED B4, `Source packages/react-reconciler/src/ReactFiberCommitEffects.js:140@bd1b10d8245d`.
- OBSERVED B5, `Source packages/react/src/ReactOwnerStack.js:12@bd1b10d8245d`.
- OBSERVED B6, `Source packages/react/index.experimental.js:70@bd1b10d8245d`.
- OBSERVED B7, `Source packages/react/src/ReactLazy.js:68@bd1b10d8245d` and `Source packages/react/src/ReactLazy.js:224@bd1b10d8245d`.

## Invariants

B1–B6 check the shape, reads and lifecycle at the four commit boundaries.
B7 checks the load count separately from the settled value and error count.

## Model

ClientWrappers crosses the two sources and two modes. The model carries
the dependency, attachment and last layout write between renders.
LazyLoader takes one pending promise through either settlement and counts
reports made by fresh boundaries. Both compare complete finite traces,
including an initial observation before the first wrapped render.

## Rulings

R-213 gives the finite profiles. R-214 distinguishes the release surface.

## Verification and completion

Run `pnpm check --only ClientWrappers --only LazyLoader` and
`pnpm exec vitest run tree/l0/client-wrappers/wrappers.test.mjs`. The trace controls drop
an insertion cleanup, remove the immediate development frame while
keeping its ancestor and change the last rejected load count to two.

## R-213

Q69 checked bound under Q4. ClientWrappers exhausts 20 states and
LazyLoader exhausts 10. Eight mutations change the default, Consumer
read, seal, current cell, forwarded props, dependency comparison, owner
or warning. Two more repeat the load or discard its rejection. Each
fails its named property. Both builds agree in both modes on the shared
operations, including the cleanup order and the cached rejection.

## R-214

INTENDED under Q4. The prefixed alias is confined to the experimental
entry and warns in development. React 19.3.1 omits it in both modes.
The absence check and ordinary call are the release observations.
The release makes no claim about an invocation of the absent alias.
