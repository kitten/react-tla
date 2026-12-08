# Final trees of successful mixed Flight roots on the pinned DOM path

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production client (Q18) and pinned React DOM production client (Q61)

## Intent and status

Q61 requires equal final rendered trees with fixed render inputs only
for renderers that do not retain delivery history
([R-088](../docs/support/rulings.md#r-088)).
[LLP 0111](0111-flight-quiescent-render.explainer.md) gives the abstract
rule (B1–B4) and one concrete witness, the R-088 primary tree (B5).
Item 5 of the plan for benign proofs in the
[coverage matrix](../docs/support/flight-wire-coverage-matrix.md) asks
to lift each covered row to the final tree.

This LLP proves that lift, at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, production profile, for
one class of inputs and one class of renderers:

- the inputs are those of `MRF` of
  [LLP 0159](0159-flight-blob-root-fields.explainer.md) B19 over the
  mixed roots of [LLPs 0156](0156-flight-multiple-iterator-fields.explainer.md),
  [0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md),
  with its B12, and
  [0158](0158-flight-blob-leaves-mixed-root.explainer.md), with a fixed
  call program on their successful iterator handles;
- the renderers are positional boundary renderers: function components
  with no hook other than `use`, ordinary host elements with text only,
  and one level of keyed `Suspense` boundaries.

B1 fixes the inputs, the program and the profile. B2 fixes the
renderer class. B3 shows what React does to a chunk that `use` reads,
that Flight delivers each of its registrations, that React does no
work inside a Flight client step (`RJ`), and that the extra React
registrations change neither the program nor the completed
observation (`EX`). B4 shows that a
settled decoded value does not change. B5 gives the congruence table
of the declared reads. B6 gives the finite derivation. B7 gives the
commit correspondence for several boundaries. B8 states and proves the
lift. B9 states the reusable rule. B10 lists the missing obligations.

The proof reuses only proved completed equality and delivery:
LLP 0159 B7 and B19 with the base classes, LLP 0155 B5, LLP 0157 B5,
B7 and B12, LLP 0160 B3 and B11, and LLP 0161 B5. For `EX` it also
reuses the parse forms and slot lemma of LLP 0159 B6 and B15,
LLP 0158 B6, the grant kinds of LLP 0160 B4 and LLP 0161 B7, and the
list lemmas of LLP 0160 B2 and LLP 0161 B3. It reuses the per-boundary commit
argument of LLP 0111 B5. It does not assume that the final tree is a
function of the decoded observation. It derives that for this class
from the component rules of B2.

This is a source proof in prose. It adds no model, probe, build or
ruling. It gives no Q60 cutoff, no Q62 qualified pass and no new gate
grade.

## Behaviour

### B1: Fix the inputs, the program and the profile

Prose-only. **Inputs.** Let `D` be the inputs of `MRF` of LLP 0159 B19
whose base input (LLP 0159 B1) is one of these:

- `M` of LLP 0156 B10 with `k ≥ 1`;
- `MX` of LLP 0157 B1;
- `MX1` of LLP 0157 B12;
- `MB` of LLP 0158 B1, `MB1` of its B12 or `MB1+` of its B14, with the
  widening of its B13.

**`MX1` in `D`.** These prerequisites hold for `MX1`, and they are the
ones that B3–B8 use for the other bases:

1. **Base of LLP 0159.** LLP 0159 B1 names `MX1` as a base input, and
   its B7 and B19 give the certified observation of `MRF` over it.
2. **Chunk delivery.** LLP 0161 B1 takes every input of `MRF` of
   LLP 0159 B19, with its base input. So the model chunks of an input
   over `MX1` are in the domain of LLP 0161.
3. **Site delivery.** LLP 0160 B11 gives B2–B7 and B9 of LLP 0160 for
   each site of the one handle of `MX1`, and LLP 0160 B1 item 3 names
   that handle. Every grant on such a site is eager or late.
4. **Family lemmas.** LLP 0157 B12 gives LLP 0157 B2–B8 for `MX1`.
   These include the site law, the outcome law and the identity
   relations of LLP 0157 B4–B5 that B3 and B5 read. The site law
   across handles of LLP 0156 B6 is vacuous with one handle.

An `MB1` whose `X` field has no Blob leaf is `MX1` (LLP 0158 B12
item 4), so it is in `D` by the same steps. The other inputs with no
Blob leaf are in `D` through their own bases: a single-shot `MB1` is
`M` with `k = 1`, `MB` is `MX` with `k ≥ 2` or `M`, and `MB1+` is `M`
with `k = 1` or `MX` (LLP 0158 B12 item 4 and B14). In this LLP a
citation of LLP 0160 B2–B7 or B9 for a site of `MX1` is through
LLP 0160 B11.

Every model chunk of an input of `D` is in the domain of LLP 0161 B1.
The handles of the base input keep their controllers, rows and
outcomes: no new work of LLP 0159 reads or writes a controller or a
value of a handle (LLP 0159 B4), the handles have the outcomes of the
base class (LLP 0159 B7), and a late root grant only removes schedules
(LLP 0159 B6). So each iterator site of an input of `D` is a site of
LLP 0160 B1 items 2–4, with LLP 0160 B11 for `MX1`. This is the one
composition step that this LLP adds between LLPs 0159 and 0160.

**Profile.** The pinned production Flight client, the pinned
production React DOM client, the pinned build with the ledger flag on
and no authored ledger use. The development profile is outside `D`:
LLPs 0160 and 0161 are production proofs.

**Family premises.** The producer, transport, service and delivery
premises of the base class, of LLP 0159 B8 and B19, NS, SV, IN and
H1–H3 of LLP 0160 B1, and A1–A7 of LLP 0161 B1. B3 widens A3 of
LLP 0161 B1, IN of LLP 0160 B1 and P3 of LLP 0155 B1 to the reads of
the renderer, and to nothing else.

**Program `Π`.** It is fixed before the schedule and has these parts:

1. One path-D registration `then(f0)` on chunk 0, made after
   `createFromNodeStream` returns.
2. `f0` gets the decoded root `v` (LLP 0161 B5). In `f0` the program
   makes, in a fixed order, the factory calls of each `X` field and
   the no-argument `next()` calls of each reader, with the counts of
   LLP 0156 B1 item 4 and LLP 0157 B1 item 5. It stores the chunk
   that each call returns in a fresh array `C` at the position
   (field, reader, ordinal). Then it calls `render(e)` once on the
   React root of `RS` item 1, where `e` is an element of the top
   component `A` of B2 with the props `v` and `C`.
3. Nothing else. The program makes no other registration on a chunk,
   reads no field of a chunk, and writes no decoded value, iterator,
   chunk or entry of `C` after `f0` returns. Its functions return
   normally.

`f0` runs at the root grant. That grant is in a `then` call of the
program, or in a client step at a step boundary of every controller:
LLP 0159 B6 puts the completion of the root in its parse, in the fill
of row 0, in the program call at a lazy parse, or in the dispatch of
the final base or Blob writer, and LLP 0161 B7 gives the grant kinds.
The counts of `Π` do not depend on outcomes, settlement order, timing
or identity, as LLP 0155 B1 P8 and LLP 0157 B1 item 5 require.

**Render service `RS`.** These are premises about React, not proved
here:

1. **Root.** One `createRoot` on an empty container of a DOM document,
   with default options and no hydration, called before the
   registration of `Π` item 1. Only this root writes the
   container. The program calls `render` once, in `f0`, and calls no
   other React API, in particular no `unmount`, `flushSync`,
   `startTransition` or `act`, before the sample.
2. **Service.** Every React task that is scheduled runs. Each React
   render, commit and listener that runs in a job returns normally.
   Each boundary that
   shows a fallback later gets a successful primary render, and the
   mutations of each commit complete without error (LLP 0111 B5
   item 1).
3. **Sample.** The container is sampled before unmount, after the last
   required commit, as in LLP 0111 B4.
4. **No writes to a chunk (`RW`).** Outside the lines that B3 reads,
   the reconciler writes no field of a chunk. B3 gives the evidence
   for this premise. It is not a complete inventory of the
   reconciler.

### B2: The positional boundary renderer

Prose-only. The class `PB` contains the component code of `A` and of
its descendants that satisfies items 1–8.

1. **Element kinds.** Host elements have a tag from this set: `main`,
   `section`, `div`, `p`, `ul`, `ol`, `li`, `h1`, `h2`, `h3`, `span`,
   `i` and `b`. None of these tags is a singleton or a hoistable type
   (`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4938@f732f2ad70f3`,
   `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6341@f732f2ad70f3`).
   None has a special branch of `setInitialProperties`: `div`, `span`,
   `p` and `li` take the fast branch, and the others the default branch
   (`Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1095@f732f2ad70f3`).
   The other element kinds are `Suspense`, arrays of elements and
   function components. There are no `Fragment` elements, keyed or
   not, no class components, portals, `lazy`, `memo`, `forwardRef`,
   context providers, `Activity`, `SuspenseList` or `ViewTransition`.
   Each function component returns one element of these kinds or an
   array of them. It never returns `null`, `undefined`, a boolean, a
   string or a number.
2. **Props.** A host element gets only `key` and `children`. Its
   children are one string, a list of elements, or absent. There is no
   attribute, `style`, event handler, `ref` or
   `dangerouslySetInnerHTML`. A `Suspense` gets only `key`, `fallback`
   and `children`.
3. **Hooks and effects.** No hook other than `use`. So there is no
   state, reducer, effect of any kind, ref, context, memo, callback,
   ID, transition, deferred value, optimistic state, action state or
   external store. No component reads a global, the time, a random
   source or any ambient value. No component writes a value that it
   can reach from its props.
4. **Boundaries.** Each `use` call is in a **boundary component** `Q`:
   a function component that is the only child of a `Suspense`
   element `S`. The key of `S` is a literal or a traversal index, and
   it is distinct among the siblings of `S`. The `fallback` of `S` is
   a fixed host subtree with literal text and no decoded read. The
   subtree that `Q` renders has no `Suspense` and no boundary
   component. The **static part**, all code outside boundary
   components, makes no `use` call.
5. **Use operands.** Each operand of `use` is an **admitted chunk**:
   a chunk that a `$@` names (an exposed chunk of LLP 0161 B2), or a
   chunk in `C` (an iterator site of LLP 0160 B1). `Q` has a
   fixed finite list of `use` positions. The operand of each position
   is reached from the props of `Q`, or from the result of an earlier
   position of `Q`, by declared reads (B5). Congruent tests (B5)
   decide which positions run.
6. **Traversals and keys.** A traversal goes over a dense array by
   index from `0` to `length - 1`, over the entries of a Map or the
   members of a Set in iteration order, over `C` by index, or over a
   literal list. The key of each element that it produces is the index
   as a string or a literal.
7. **Text.** A string child is a literal, a string from a declared
   read, `String(n)` of a number from a declared read, or a
   concatenation of these.
8. **Totality (`T`).** No declared read and no component throws on the
   decoded values of the input. The decoded values are fixed by the
   input (B5), so `T` is a check on the fixed input and the code, not
   a schedule fact.

### B3: React reads a chunk and registers on it

Prose-only. **Claim.** In the production build, `use(c)` on an
admitted chunk `c` acts on `c` only in the ways of items 1–3. Items
2–4 are the registrations on `c` that this LLP traces. Consequence 2
holds for every path-D registration that React makes on `c`, traced
or not.

1. `trackUsedThenable` reads `c.status`. On `'fulfilled'` it returns
   `c.value`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberThenable.js:217@f732f2ad70f3`).
2. Otherwise the status is a string, because every chunk status of the
   client is a string constant
   (`Source packages/react-client/src/ReactFlightClient.js:178@f732f2ad70f3`).
   So `trackUsedThenable` calls `c.then(noop, noop)` and writes
   nothing to `c`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:251@f732f2ad70f3`).
   Then it reads `c.status` again and returns `c.value` on
   `'fulfilled'`
   (`Source packages/react-reconciler/src/ReactFiberThenable.js:302@f732f2ad70f3`).
   Otherwise it suspends with `c`.
3. If the thenable tracked at the position is another object, it calls
   `then(noop, noop)` on `c` and uses the tracked one (line 171 of the
   same file).
4. The work loop reads `status` and can register
   `then(onResolution, onResolution)`
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2824@f732f2ad70f3`).
   The ping and retry listeners
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3`)
   attach through `attachContextPreservingListener`. With a native
   `Promise` and outside `act`, it registers `then(settle, settle)` on
   `c`. `settle` resolves a native promise, and the listener runs in a
   later job
   (`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4969@f732f2ad70f3`).

**Evidence for `RW`.** The writes to a thenable in `trackUsedThenable`
are in the branch for a status that is not a string (lines 281–294 of
`ReactFiberThenable.js`) and in a development block (line 199).
Neither runs for a chunk in production. A text search of the non-test sources of
`packages/react-reconciler/src` at the pin for assignments to a
`status`, `value`, `reason` or `_debugInfo` property finds these
others, and none of them writes a chunk:

- the thenables that React makes for async actions
  (`Source packages/react-reconciler/src/ReactFiberAsyncAction.js:126@f732f2ad70f3`
  and 164–174 of that file);
- the nodes of the `useActionState` queue
  (`Source packages/react-reconciler/src/ReactFiberHooks.js:2306@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2342@f732f2ad70f3`);
- the instance of `useSyncExternalStore`
  (`Source packages/react-reconciler/src/ReactFiberHooks.js:1856@f732f2ad70f3`);
- the `_debugInfo` field of fibers, in `ReactFiber.js`,
  `ReactChildFiber.js` and `ReactFiberBeginWork.js`.

The class has no actions and no hook other than `use` (B2 item 3), and
a fiber is not a chunk.

The search covers only `packages/react-reconciler/src`. Outside it,
`lazy` writes the `status` and `value` of a thenable
(`Source packages/react/src/ReactLazy.js:127@f732f2ad70f3`), and the
`Children` API writes `status`, `value` and `reason` of a thenable
child (`Source packages/react/src/ReactChildren.js:119@f732f2ad70f3`
and lines 120–132). `lazy` is outside the class (B2 item 1). The
`Children` API is not a declared read or rule of B5 and B6, so code of
the class does not call it. The search does not cover React DOM, the
Scheduler or the other packages. A text search also does not see a
write through a computed key, a spread or a helper. So `RW` stays a
premise.

**Consequences.**

1. **Reads are stutters.** `status`, `value` and `reason` are own data
   properties that the constructor sets
   (`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
   `then` is a data property of the chunk prototype
   (`Source packages/react-client/src/ReactFlightClient.js:404@f732f2ad70f3`),
   and the rest of the chain is the unmodified `Promise.prototype` and
   `Object.prototype` of IN and A3. So a read of a property of a chunk
   runs no code. It changes no field of a chunk, a controller or the
   response. So each step of the proofs of LLPs 0155, 0160 and 0161
   has the same effect when such reads are inserted between steps.
   This is the only widening of A3, IN and P3. `RW` is the premise
   that React writes no field.
2. **Delivery.** Each React registration of items 2–4 is a path-D
   registration with a resolve function: `noop`, `onResolution` or
   `settle`. On an iterator site, LLP 0160 B3 gives it exactly one
   call, with the result object of the site. On a `$@` chunk,
   LLP 0161 B5 gives it exactly one call, with the value of the
   chunk. No reject function is called. The same holds for any other
   path-D registration by React. `noop`, `onResolution` and `settle`
   return normally and act on no Flight state (`RJ` below). So every
   entry that precedes another entry in a dispatched array returns,
   and the loop reaches each later entry. A `then` on a recipe parses
   it inside the call (L1 of LLP 0160 B2, M1 of LLP 0161 B3), also
   inside a React render.
3. **The Flight half of render service.** LLP 0111 B5 item 1 takes as
   a premise that resolution can reach React's ping and retry
   listeners. For an admitted chunk, item 2 proves it. That React then
   renders and commits stays `RS` item 2.
4. **No pairing of React registrations.** The number of React
   registrations depends on the number of render attempts, so it
   depends on the schedule. LLP 0160 B9 and LLP 0161 B10 pair the
   registrations of a fixed program, so they do not apply to them.
   This LLP uses only the claims per registration, and the outcome of
   each site and chunk. `EX` below shows that this outcome does not
   depend on the React registrations.

**`RJ`: no React work inside a Flight client step.** A **client step**
is a row dispatch with the fills, `close` calls and wakes inside it, or
the parse and grants inside one `then` call. A **job** is a microtask,
a promise job, or a callback of `setImmediate`, `MessageChannel` or a
timer. **Host premise `EL`:** a job starts only when no other code of
the realm runs. This is ECMAScript job semantics and the Node event
loop. LLP 0160 B5 uses the same fact for promise jobs.

**Claim.** Under `RS` item 1, the only React code that runs inside a
client step is `noop`, `settle`, `onResolution` and, when the root
grant is inside a client step, the `render` call of `f0`. None of them
renders, commits, reads a chunk, registers on a chunk or calls the
client. Each returns normally. Every React render and commit, and so
every `use` read and every registration of items 2–4, runs in a job,
after `f0` returns.

*Proof.* `noop` is the empty function
(`Source packages/shared/noop.js:10@f732f2ad70f3`). `settle` calls the
resolve function of a native promise, and the reaction that calls the
listener is a later job (line 4969 of `ReactFiberWorkLoop.js`).
`onResolution` writes a variable of the work loop and calls
`ensureRootIsScheduled`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2809@f732f2ad70f3`).
`render` calls `updateContainer`
(`Source packages/react-dom/src/client/ReactDOMRoot.js:107@f732f2ad70f3`),
which makes an update, puts it on the root fiber and calls
`scheduleUpdateOnFiber`
(`Source packages/react-reconciler/src/ReactFiberReconciler.js:347@f732f2ad70f3`).
That marks the lanes of the root and calls `ensureRootIsScheduled`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:957@f732f2ad70f3`).
`ensureRootIsScheduled` adds the root to the schedule and, outside
`act`, schedules at most one microtask at a time
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:114@f732f2ad70f3`,
`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:620@f732f2ad70f3`)
with `queueMicrotask`
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:866@f732f2ad70f3`).
That microtask processes the schedule
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:229@f732f2ad70f3`).
It renders a sync lane in the microtask, or it schedules
`performWorkOnRootViaSchedulerTask` with the Scheduler
(`Source packages/react-reconciler/src/ReactFiberRootScheduler.js:470@f732f2ad70f3`),
which runs it from `setImmediate`, a `MessageChannel` message or a
timer
(`Source packages/scheduler/src/forks/Scheduler.js:531@f732f2ad70f3`).

**What runs in a client step.** A client step runs client code and
the functions that the client calls. With the unmodified intrinsics
of IN and A3, those are the functions in the lists of a chunk, and
every such entry is a function passed to `then` or a reference (L2 of
LLP 0160 B2, LLP 0161 B1). The program passes only `f0`, and React
passes only `noop`, `onResolution` and `settle` (items 2–4). So React
code runs in a client step only when one of these four functions
reaches it. `noop` reaches none. `settle` reaches only the resolve
function of a native promise. `onResolution` and `render` reach only
the lines above, which end in `ensureRootIsScheduled`. It adds the
root and schedules a microtask, or, in its fallbacks, a Scheduler task
(line 620 of `ReactFiberRootScheduler.js`). It renders nothing. So no
other entry point of React runs in a client step.

The list of other entry points is a search result, not a complete
inventory. The claim does not depend on it. The search finds these
callers of a render or of a sync flush: `flushSync`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1863@f732f2ad70f3`),
`act`, `flushRoot`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1800@f732f2ad70f3`),
the exported `flushSyncWork`
(`Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1894@f732f2ad70f3`),
which the event batching of React DOM calls
(`Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:41@f732f2ad70f3`),
the `flushSyncWork` of the React DOM dispatcher
(`Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5212@f732f2ad70f3`),
and the flushes inside a commit or a passive effect pass. The program
calls neither `flushSync` nor `act` (`RS` item 1). `flushRoot` is
called only by `attemptSynchronousHydration`, for a root that is
dehydrated, and the root of `RS` item 1 has no hydration. The class
has no event handler (B2 item 2), so no event batching runs. Hints are
outside the class (LLP 0156 B1 item 3, B10 below), so the client calls
no React DOM dispatcher. The other flushes run inside a render job.
By `EL` no job starts inside a client step, which is synchronous code.
`f0` calls `render` last, and `f0` is on the stack until it returns,
so every React job runs after `f0` returns. ∎

So React gives no bytes to the response and does not end it: A6 of
LLP 0161 B1 and P4 of LLP 0155 B1 hold with React. Each `then` by React
is made in a job, at a step boundary of every controller. It is a call
in a job of LLP 0161 B7 item 4, and on an iterator cell a call of the
late or eager kind of LLP 0160 B4. React makes no `next()` call and no
factory call, so the site law of LLP 0157 B4 sees only the calls of
`Π`. `RS` item 2 is still the
premise that the React jobs run and return.

**`EX`: extra React registrations.** **Claim.** Take a run of an input
of `D` under `Π` with the React registrations of a render. These parts
of the run are those that the family proofs specify for `Π` alone:

1. the call program of `Π`;
2. the outcome of each call, by the outcome law of its site
   (LLP 0155 B5, LLP 0157 B5): an item, the return, or done with
   `undefined`;
3. the decoded value at each authored position, from the step at
   which the chunk that holds it is settled;
4. the delivery of each registration of `Π`.

So the run has the certified observation `≈` of B5. This holds for any
number of React registrations, at any steps, in any order.

The claim compares specified outcomes and decoded values. It does not
compare a chunk of this run with the same chunk in a run of `Π` alone.
In a run of `Π` alone a cell with a late write that no `then` reaches
stays a recipe, with no result object (LLP 0160 B4), so that run can
have no settled value at the chunk. The family proofs fix the outcome
of a call by its ordinal and the decoded value of a position by the
input. This holds whatever step parses the chunk: in a write with a
listener, or at a later first `then` (LLP 0155 B5, LLP 0160 B4).

*Proof.* **The call program.** By `RJ` no React step that acts on a
chunk runs before `f0` returns. `Π` makes all its calls in `f0`, and
none after `f0` returns (B1). So the prefix of the run up to the
return of `f0` is a prefix of a run of `Π` alone, and `Π` makes the
same calls, with the same arguments, in the same order. Each call
returns the chunk of its site by the site law at the call: LLP 0155 B7
for a single-shot reader, LLP 0157 B4 for an `X` reader, and LLP 0156
B6 across handles. React makes no call (`RJ`), so no later step
changes a cursor or a reservation.

**The effect of one React `then`.** By L1 of LLP 0160 B2 and M1 of
LLP 0161 B3, a `then(f, g)` with React functions does at most three
things:

1. It calls `f(c.value)` on an `INITIALIZED` chunk. `f` acts on no
   Flight state (`RJ`), so the call is a stutter.
2. It appends `f` and `g` to the live arrays of a `PENDING` or
   `BLOCKED` chunk. The dispatch calls `f` once (consequence 2), which
   is a stutter, and drops `g` (L6 of LLP 0160 B2, M5 of LLP 0161 B3).
   Each React entry returns, so it does not stop the loop before a
   later entry. `Π` registers only on chunk 0, which React never holds
   (B2 item 5), so no program function shares an array with a React
   entry. A reference on the array of a `$@` chunk is fulfilled as
   before (LLP 0161 B6). The only other effect of the entry is that a
   later fill of the chunk has a resolve list, so the fill parses at
   once (M3 of LLP 0161 B3, L4 of LLP 0160 B2), where it could keep a
   recipe.
3. It parses a recipe inside the call. That parse writes the chunk,
   the recipes it initializes through `getOutlinedModel`, and the
   references it adds to the lists of its targets (M1 of LLP 0161 B3,
   LLP 0161 B8). The parse of an iterator cell reads only its
   definitions, chunk `U` or a Blob chunk (LLP 0160 B6). No parse
   writes a controller field: an iterator cell is not in
   `response._chunks` (L2 of LLP 0160 B2).

So React changes only the step at which an admitted chunk, or a recipe
that it reaches, is parsed: in the fill, or at a later `then`. React
adds no row, no call and no write to a controller.

**Parse timing.** The family proofs already range over both steps.
LLP 0159 B6 gives the fill form and the subscription form of the root
and of a Promise result, and its B12–B14 and B19 use the same two
forms for each holder chunk. The slot and release lemma of LLP 0159 B15
gives the same slot value for an inline use and for a use that waits.
LLP 0158 B6 gives a cell parse before or after the row at each `b`.
LLP 0160 B4 and LLP 0161 B7 give the eager, late and deferred grant
kinds, with one value that is made once and filled before each grant.
LLP 0160 B4 states the late kind for a `then` of the program. L1 of
LLP 0160 B2 and M1 of LLP 0161 B3 do not depend on the caller. A
`then` by React is made in a job, at a step boundary of every
controller (`RJ`), which is a call in a job of LLP 0161 B7 item 4. So
the late form applies to it with the same proof.
In each form the parse reads the same row and the same settled targets
(B4), so each slot gets the same value. The time of the first parse of
a chunk is a schedule fact in those proofs, not a fact of the program,
and their claims hold for a parse at any step boundary. `RJ` puts each
React parse at a step boundary of every controller.

**Delivery.** Each React registration gets one call with the value of
its chunk (consequence 2). `f0` gets one call with `v`: chunk 0 has no
React entry, and LLP 0161 B5 counts per registration. The handles keep
the outcomes of the base class (LLP 0159 B7), because their
controllers see the same rows and the same calls.

So the calls, their outcomes and the decoded value at each authored
position are those that the family proofs specify for `Π` alone, and
LLP 0159 B7 and B19 with the base classes give `≈` for two runs. ∎

`EX` does not prove the parse-form lemmas again. It uses them as the
family LLPs state them. It also does not pair React registrations
across runs (consequence 4), and it claims no equality of the grant
step, the grant kind or the parse step between runs.

### B4: Settled values do not change

Prose-only. **Claim.** Let `c` be chunk 0 or an admitted chunk. From
the step that sets `c.status` to `'fulfilled'` until the sample,
`c.value` does not change, and no slot of a decoded object in the
value of `c` changes. Here the value of `c` includes the objects of other chunks that it
reaches by a readiness edge, but not the inside of a chunk that it
names by `$@` or holds in `C`.

*Proof.* `c.value` is written once (LLP 0160 B3, LLP 0161 B5).
LLP 0161 B3–B6 and B11 and LLP 0160 B2–B4 trace these client steps
that write a slot of a decoded value in the domain: the parse that
makes the object, the fulfillment of a reference of that parse, a
self-reference patch of that parse, and the fill of a Blob position of
a deferred iterator cell. **Premise `WS`:** these are all the write
sites. This LLP does not search the client for others. A reference
writes `parentObject[key]`
(`Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2221@f732f2ad70f3`).
`waitForReference` counts it in the dependencies of the handler of the
parse that made `parentObject`
(`Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`).
The chunk of that handler becomes `INITIALIZED` only when its
dependency count is zero
(`Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`).
A2 of LLP 0161 B1 excludes the error path. A self reference is
patched before its chunk is `INITIALIZED` (LLP 0161 B11), and every
Blob position of an iterator result object is filled before its grant
(LLP 0160 B4). So every write precedes the step that sets the status.
A readiness edge from `c` to `t` makes `c` wait until `t` is
`INITIALIZED` (LLP 0161 B4), so the objects of `t` are settled first.
The accessor that the client can define on a decoded parent is made
only in development branches
(`Source packages/react-client/src/ReactFlightClient.js:2928@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:3341@f732f2ad70f3`).
The program writes no decoded value (B1), the renderer writes none
(B2 item 3), and the reconciler writes no chunk field (B3, `RW`). ∎

So in one run, a declared read on a settled path gives the same result
in every render. This is the immutability premise of LLP 0111 B5,
derived here for `D`, with `WS` on the client and `RW` on React as
premises.

### B5: Congruence of the declared reads

Prose-only. Take two completed schedules of one input of `D` under
`Π`. Let `≈` be the certified observation of LLP 0159 B7 with the
additions of its B12–B14, B17 and B19, and of the base class: LLP 0156
B6 and B10 for the single-shot handles and the ordinary part,
LLP 0157 B5 and B7 for each `X`, and LLP 0158 B7 for Blob leaves. It
includes the outcome of every serviced call of `Π`, by (field, reader,
ordinal). Two decoded values correspond when they have the same
authored position: the same path from the root, or the same path from
the same call site. Wrapper shape, wrapper identity and relation 3 of
LLP 0157 B5 are outside `≈` (LLP 0157 B7). LLP 0159 B7 and LLP 0161
B10 give agreement of the alias partition and of each position. These
family proofs are about `Π` alone. `EX` of B3 carries `≈` to the runs
with the React registrations of the renderer.

| Declared read | Congruence under `≈` |
| --- | --- |
| `x.k` for a literal key `k` on a record | Corresponding records have the same own fields (LLP 0107, LLP 0159 B19), so `x.k` gives corresponding values. For a key that is not an own field, both sides read the same inherited value of the unmodified `Object.prototype` (A3), for example `undefined`, or the same intrinsic for `constructor`. |
| `a.length` and `a[i]` on a dense array, `i` a literal or traversal index | The same length and corresponding elements (LLP 0159 B19, LLP 0112). |
| `m.size` and the entries of a Map in iteration order | The same size and keys in the same order with corresponding values (LLP 0159 B13 and B19, LLP 0117 for the base). A key is used as text only when `typeof` gives `string` or `number`. |
| `s.size` and the members of a Set in iteration order | The same size and corresponding members in the same order (LLP 0159 B19, LLP 0117). |
| `typeof x`, `x === null`, `Array.isArray(x)`, `x instanceof Map`, `Set` or `Blob` | The decoded kind is part of `≈`. A3 keeps `Symbol.hasInstance` and the prototypes unmodified. |
| A scalar compared with a literal, `String(n)`, concatenation | Scalars are equal by the leaf rules of LLP 0107: SameValue, and code units for strings. These operations are deterministic. |
| `b.size` and `b.type` of a Blob | The same bytes and normalized type (LLP 0158 B7, LLP 0159 B7). The bytes need an asynchronous read and are not declared. |
| `C[i][ρ][m]` | The program puts the chunk of the same call site at the same position in both runs (B1). |
| `use(c)` on an admitted chunk | It returns only `c.value` after `'fulfilled'` (B3). Chunk 0 is not an operand: `Π` passes its value `v`, not the chunk (B1, B2 item 5). For a `$@` chunk the value is its decoded result (LLP 0161 B5), and for a site the result object of its ordinal (LLP 0160 B3, LLP 0155 B5, LLP 0157 B5, LLP 0156 B6). Corresponding chunks have corresponding values. A pending status only causes a suspension, and no value comes from it (LLP 0111 B5). |
| `r.done` and `r.value` of a result object | A designated site gives `{done: false, value: item}` or `{done: true, value: return}`. A surplus site gives `{done: true}` from a reserved extra or `{done: true, value: undefined}` from the fast path (LLP 0155 B5). Under IN, `Object.prototype` has no `value` property, so `r.value` is `undefined` for both surplus shapes. So the two reads are congruent, but the shape is not part of `≈`. |

No other read is declared. In particular these are not declared: an
identity test between decoded objects, chunks or result objects; a
decoded object as a key of a Map, Set or WeakMap; `in`, own keys,
spread or serialization of a result object; the own-key order of a
record; Dates, symbols, binary leaves, BigInts and the other LLP 0107
leaves; Blob bytes; a method of an iterator other than the calls of
`Π`; any field of a chunk other than through `use`.

### B6: The finite derivation

Prose-only. Each render of code of `PB` is an evaluation by the rules
of LLP 0111 B2. The fixed inputs are the component code, the literals
and the DOM environment. The input edges are the props `v` and `C`
and the results of `use`. The rules are the declared reads of B5,
the deterministic operations of B2 items 6 and 7, the branch tests of
B5 and the host constructors of B2 item 1. Delivery history, the
fallbacks and retained render state have no rule. The evaluation is
finite: the code is finite, each traversal is over a finite container
or `C`, boundaries are not nested, and each boundary component has a
fixed finite list of `use` positions. `T` makes it total.

Let the **derived tree** of a run be this evaluation with each
`use(c)` replaced by the settled value of `c`. It is a tree of host
tags, text and ordered children, with no attributes. Fallbacks are not
in it. By B5 each leaf of the evaluation is related by `≈` or is a
fixed input, and each operation preserves the relation. So LLP 0111 B3
gives equal derived trees for the two runs. A conditional takes the
same branch, a traversal makes the same number of children in the same
order with the same keys, and each host constructor gets equal tags
and text.

### B7: Commit correspondence for several boundaries

Prose-only. LLP 0111 B5 proves items 1–3 of its commit argument for
two sibling boundaries under one host parent. This section shows that
each step is local to one boundary or to one host parent, so it holds
for every element tree of `PB`.

1. **The static part.** `f0` runs after chunk 0 is `INITIALIZED`, so
   `v` is settled (B4). The static part makes no `use`, so its first
   render does not suspend at the root. Its host nodes get their text
   from settled reads and are committed in the first commit. A later
   render of a static component evaluates the same elements with the
   same keys and text (B4, B6). Reconciliation then keeps each fiber,
   and a text update writes the same text. So after the first commit
   the static part has no placement and no deletion, and its text does
   not change.
2. **One boundary.** For each `S`, items 1 and 2 of LLP 0111 B5 use only
   `S`, its primary Offscreen child, its fallback fragment and its
   retry listeners. B3 supplies the Flight half of item 1 for each
   operand of `Q`. When all operands that the run of `Q` reads are
   fulfilled, the successful primary render evaluates `Q` to its part
   of the derived tree. Each `use` position reads the same chunk in
   every render, because its path is over settled values (B4). So the
   tracked thenable of item 3 of B3 is the same chunk. A fulfilled
   chunk stays fulfilled (A2), so a revealed boundary never suspends
   again. On reveal, the fallback fragment is deleted, and its host
   nodes leave the host parent.
3. **One host parent.** A placement finds its anchor with
   `getHostSibling`. It stops at the nearest host parent and searches
   forward in fiber order through fibers that are not host fibers, and
   it skips fibers that wait for placement
   (`Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:256@f732f2ad70f3`,
   `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:268@f732f2ad70f3`).
   So item 3 of LLP 0111 B5 holds for each host parent separately, with
   any number of boundaries and static host children in its child
   list, and in any reveal order. A revealed primary goes before the
   next stable host node in fiber order, or it is appended. Boundaries
   are not nested, so the host nodes of a revealed primary have the
   host parent of its `S`. After the last required commit, the DOM
   children of each host parent are the host nodes of its committed
   fiber children in fiber order. Keys and indices make that order the
   order of the derived tree.
4. **Visibility and text.** As in item 3 of LLP 0111 B5: no author
   style, and the visible primary path restores the inline display
   from props, which is empty. Static nodes are not in a boundary, so
   they are never hidden. String children set the text of their host
   node at creation, and reuse can keep only the same text.
5. **Quiescence.** After every boundary has committed its primary
   (`RS` item 2), every chunk that a `use` reads is fulfilled and its
   value does not change (B4). There is no state and no other
   `render`. A later retry of a revealed boundary evaluates the same
   subtree. So no outstanding work can change an observed field.

So the sampled host observation of each run, as LLP 0111 B5 defines
it, is the derived tree of that run.

### B8: Equal final trees

Prose-only. **Claim.** Take an input of `D`, the program `Π` of B1,
component code of `PB` with `T`, and two schedules that complete and
satisfy `RS`. The schedules can differ in job order, flush cut, byte
partition, the interleaving of rows with calls and attachments, the
grant kinds, React renders, retries, reveals and commits, and EOF at
any time after complete receipt. Then the two sampled host
observations are equal.

*Proof.* The family proofs give `≈` for runs of `Π` alone, and `EX`
of B3 carries it to the two runs with their React registrations (B5).
B5 makes
each declared read congruent under `≈`. B6 and LLP 0111 B3 give equal
derived trees. B7 shows that in each run the sampled observation is
its derived tree. ∎

The claim is about the final sample only. It does not claim equal
intermediate trees, reveal order, the number of commits, timing, DOM
or Fiber identity, focus, computed style or diagnostics. The R-088
companion renderer is outside `PB`, because it uses state and a layout
effect (B2 item 3).

### B9: The reusable rule

Prose-only. A family `F` and a renderer class get the conclusion of B8
when all of these are proved, not assumed:

- **L1, completed equality.** `≈F` for every legal completed schedule
  of `F`, with every serviced call of a fixed program, and stable
  under any number of extra registrations whose functions return and
  act on no Flight state, made in jobs at any step boundary (`EX` of
  B3).
- **L2, delivery.** Each React registration on a chunk that the
  renderer reads gets one call with the value of the chunk, in the
  domain of `F` widened by the reads of B3, and no React work runs
  inside a client step (`RJ` of B3).
- **L3, settlement.** The value of each such chunk is fixed from its
  fulfillment (B4).
- **L4, congruence.** Each read of the renderer is in a table like
  B5, which also states how a wrapper or an identity outside `≈F` is
  normalized or excluded.
- **L5, derivation.** A finite LLP 0111 B2 certificate with only those
  reads (B6).
- **L6, commit.** A commit correspondence for the element shapes of the
  renderer (B7), under render service.

This LLP proves L1–L6 for `D` and `PB` only. LLP 0111 B5 is the
instance for the R-088 primary tree. For another row of the matrix,
each item that this LLP does not prove stays open.

### B10: Missing obligations

Prose-only. These cases are outside B8. Each names its first missing
obligation.

- **Development profile and other builds.** L2 and L3: LLPs 0160 and
  0161 are production proofs, the development `then` wraps each
  callback in a native promise, and `trackUsedThenable` writes
  `_debugInfo` in development. React 19.3.1 and other builds have no
  source correspondence here.
- **The families outside `D`.** L1 or L2 for the input: LLPs 0126,
  0130 and 0143–0154 as standalone roots, LLP 0112 B7–B13, LLP 0133
  outside the base class, hints and authored ledger use need their own
  L1–L3.
- **Other reads.** L4: identity tests (relation 3 of LLP 0157 B5 and
  wrapper identity depend on the schedule), the shape of a result
  object, the own-key order of a record, Dates, symbols, binary leaves,
  Blob bytes and the other LLP 0107 leaves.
- **Other renderers.** L5 and L6: nested boundaries, `use` in the
  static part, `use` on a thenable that is not an admitted chunk (React
  writes its `status`), `next()` calls in render (their count depends
  on render attempts), outcome-dependent programs, hooks other than
  `use`, attributes, `style`, event handlers, the other tags,
  hoistables, singletons, portals, custom elements, transitions,
  `Activity`, `SuspenseList`, hydration, several roots or several
  `render` calls, and error boundaries.
- **Unsuccessful runs.** L1: rejection, Rejecting X with Q64, the Q65
  pair, abort, halt, partial streams, throwing callbacks and a render
  that throws.
- **Write sites, host and React service.** `WS`, `RS`, `RW` and `EL`
  stay premises. The search for `RW` covers only the reconciler. `RJ`
  uses `RS` item 1: a program that calls
  `flushSync`, `act` or another React API, or a renderer with event
  handlers or hydration, needs its own `RJ`. This LLP proves no React
  scheduling, retry or commit liveness, and no general renderer
  theorem.

## Boundary contract

**Premises.** An input of `D` with the family premises of B1, the
program `Π`, code of `PB` with `T`, `RS` with `RW`, `WS`, and the host
premise `EL` of B3.

**Guarantee.** Two completed schedules give equal sampled host
observations, as LLP 0111 B5 defines them. The Flight half of the
render service premise of LLP 0111 B5 is proved for the admitted
chunks (B3). No React work runs inside a Flight client step (`RJ`),
and the React registrations change neither `Π` nor the completed
observation (`EX`). Completed decoded equality for `Π` alone is the
premise that the family LLPs prove. This LLP does not change it.

**Exclusions.** Renderers that retain delivery or reveal history are
outside `PB`, as Q61 and R-088 require. B10 lists the other
exclusions. The list is not complete.

## Sources

- [LLP 0111](0111-flight-quiescent-render.explainer.md) B1–B5 give the
  abstract rule and the per-boundary commit argument.
- [LLP 0159](0159-flight-blob-root-fields.explainer.md) B4, B6, B7 and
  B19, [LLP 0156](0156-flight-multiple-iterator-fields.explainer.md)
  B6 and B10, [LLP 0157](0157-flight-repeatable-x-readers-mixed-root.explainer.md)
  B5, B7 and B12, [LLP 0158](0158-flight-blob-leaves-mixed-root.explainer.md)
  B7 and [LLP 0155](0155-flight-iterator-surplus-next.explainer.md) B5
  give the completed observation.
- [LLP 0160](0160-flight-iterator-callback-delivery.explainer.md) B2–B4
  and B11 and [LLP 0161](0161-flight-chunk-callback-delivery.explainer.md)
  B3–B5 and B11 give delivery and the write sites.
- LLP 0159 B6 and B15, LLP 0158 B6, LLP 0160 B2, B4 and B6, and
  LLP 0161 B3, B7 and B8 give the list lemmas, the parse forms and the
  grant kinds that `EX` uses. LLP 0155 B7, LLP 0156 B6 and LLP 0157 B4
  give the site law.
- `Source packages/react-reconciler/src/ReactFiberAsyncAction.js:126@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:1856@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberHooks.js:2306@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberHooks.js:2342@f732f2ad70f3`
  are the other writes that the `RW` search of the reconciler finds.
  `Source packages/react/src/ReactLazy.js:127@f732f2ad70f3` and
  `Source packages/react/src/ReactChildren.js:119@f732f2ad70f3` are
  writes to a thenable outside that search.
- `Source packages/shared/noop.js:10@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2809@f732f2ad70f3`,
  `Source packages/react-dom/src/client/ReactDOMRoot.js:107@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberReconciler.js:347@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:957@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:114@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:229@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:470@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberRootScheduler.js:620@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:866@f732f2ad70f3`
  and `Source packages/scheduler/src/forks/Scheduler.js:531@f732f2ad70f3`
  put React render work in jobs (`RJ`).
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1800@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1863@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:1894@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/events/ReactDOMUpdateBatching.js:41@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:5212@f732f2ad70f3`
  are other entry points of sync work that the `RJ` search finds.
- `Source packages/react-reconciler/src/ReactFiberThenable.js:122@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberThenable.js:217@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberThenable.js:251@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberThenable.js:302@f732f2ad70f3`
  are the reads and registrations of `use`.
- `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:2824@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4916@f732f2ad70f3`,
  `Source packages/react-reconciler/src/ReactFiberWorkLoop.js:4969@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberCommitWork.js:1909@f732f2ad70f3`
  register the work loop, ping and retry listeners.
- `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:256@f732f2ad70f3`
  and `Source packages/react-reconciler/src/ReactFiberCommitHostEffects.js:268@f732f2ad70f3`
  find the host parent and the placement anchor.
- `Source packages/react-dom-bindings/src/client/ReactDOMComponent.js:1095@f732f2ad70f3`,
  `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:4938@f732f2ad70f3`
  and `Source packages/react-dom-bindings/src/client/ReactFiberConfigDOM.js:6341@f732f2ad70f3`
  classify the admitted tags.
- `Source packages/react-client/src/ReactFlightClient.js:178@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2041@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2083@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2221@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2328@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:2928@f732f2ad70f3`
  and `Source packages/react-client/src/ReactFlightClient.js:3341@f732f2ad70f3`
  are the chunk fields, the reference writes and the development
  accessor.

## Invariants

Prose-only. For an input of `D` under `Π` and code of `PB`, each `use`
returns only the settled value of an admitted chunk, each React
registration on an admitted chunk gets one call with that value, no
React work runs inside a Flight client step, the React registrations
change neither the calls of `Π` nor their outcomes, and no settled
decoded slot changes before the sample. Two completed and
render-serviced runs commit the same derived tree.

## Model

No model. The abstract model of LLP 0111 checks the rule of B1–B4 of
that LLP. No model run checks `D` or `PB`.

## Rulings

Q1–Q65 and R-088 are unchanged. Q61 is applied as ruled: the lift
covers only renderers that do not retain delivery history. Q64 and Q65
each remain one exact counted FAIL. Q62 remains open with no qualified
pass. No Q60 cutoff and no Q66.

## Verification and completion

1. **Proof.** B3–B8 with the cited lines and LLPs.
2. **Checks.** Run `pnpm check:llp-refs` and `pnpm check:pairing` on
   the exact committed archive. No model, build, runtime, wire or
   boundary probe is part of this LLP.
3. **Gate grading.** Unchanged.
