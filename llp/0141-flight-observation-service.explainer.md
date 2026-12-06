# Observation service for Flight iterator cells

**Type:** Explainer
**Status:** Active
**Systems:** Plan 9 round 3, pinned webpack Node main production client (Q18)

## Intent and status

[LLP 0110](0110-flight-iterator-service.explainer.md) B6,
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B5 and B7, and
[LLP 0139](0139-flight-rejecting-x-induction.explainer.md) B5 keep one
service premise: a listener on a settled cell runs.
[LLP 0140](0140-flight-rejecting-x-receipt.explainer.md) proves that
every issued site of Ordinary Rejecting X settles under fairness
premises. It does not prove that a listener runs.

This LLP gives that step from the pinned client source at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, production profile. It
states when a registration on an iterator cell is notified, with which
outcome, and under which premises. It treats the direct `then` path
and native promise assimilation separately. It states the exact
premises for callbacks that throw and for host promise jobs. It then
composes the lemma with LLPs 0110, 0130, 0139 and 0140 where their
premises hold.

The lemma is a source derivation for every finite program. It has no
model and no execution. It adds no gate result and no ruling.

## Behaviour

### B1: Fix the vocabulary

Prose-only. The terms are:

- **Site.** One `next()` invocation of one reader. It returns one
  chunk: a cell of the shared buffer or a fresh done/undefined chunk
  (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
  LLP 0139 B4 and B6 bind each site to its chunk.
- **Registration.** One call of `then(f, g)` on a chunk. The client
  keeps `f` only if it is a function, and `g` only if it is a
  function.
- **Path D.** Code calls `then` on the chunk itself. The inherited
  `catch` and `finally` of `Promise.prototype` also call it.
- **Path N.** Native promise resolution with the chunk as the
  resolution value. `await`, `for await`, `Promise.resolve`,
  `Promise.all` and the resolve function of a native promise take this
  path. B7 shows that path N is one path-D registration made by a
  promise job.
- **Notification.** One call of the kept `f` or `g` by the client.
  For path N, the observation is the later job that runs the awaiting
  code.
- **Outcome.** The settled state of the chunk: fulfilled with its
  result object, or rejected with its reason.

The chunk states are those of the pinned client: `INITIALIZED`,
`ERRORED`, `RESOLVED_MODEL`, `PENDING`, `BLOCKED` and `HALTED`. A
buffer cell starts `PENDING` or is created settled or `RESOLVED_MODEL`
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`).
A fresh done chunk is `INITIALIZED`. **Settled** means `INITIALIZED`
or `ERRORED`. **Waiting** means `PENDING` or `BLOCKED`. Iterator cells
in the domain of this LLP are never `HALTED` (B13).

### B2: Separate the claims

Prose-only. The parts of the result have different status:

| Part | Status | Basis |
|---|---|---|
| Path-D registration by state (B3) | Holds | Source |
| Settling steps write the state first and call each waiting function once, in order (B4) | Holds | Source |
| Reentrant registration and demand (B5) | Holds under a finite program | Source |
| Consequences of a throwing callback (B6) | Holds as a source consequence | Source. No execution |
| Path N is a job that makes one path-D registration (B7) | Holds under host premises H1 and H2 | ECMAScript promise semantics on the Node host, and the source comment at line 345 |
| Eventual notification lemma (B8) | Proved for every finite program | B3–B7 |
| Ordering (B9) | Only the listed facts hold | B4, B7 |
| Composition for Ordinary Rejecting X (B10) | Holds where LLP 0140 B6 premises hold | LLP 0139, LLP 0140, B8 |
| Composition for successful x and X (B11) | Holds where LLP 0110 B6 and LLP 0130 B5 premises hold | B8 |
| Q63 outcomes, Q64 and Q65 (B12) | No change | B8 |
| Settlement of each cell | Not proved here | LLP 0140 B5, LLP 0110 B6, LLP 0130 B5 |
| Host job service H3 | A premise | Not derived from settlement, receipt or EOF |

### B3: A path-D registration acts on the state at the call

Prose-only. In production `then`
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
does this:

1. If the chunk is `RESOLVED_MODEL`, it initializes the chunk at once
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   The chunk is then `INITIALIZED`, `BLOCKED` or `ERRORED`.
2. It then reads the state again:
   - `INITIALIZED`: it calls `f(value)` before it returns.
   - `ERRORED`: it calls `g(reason)` before it returns.
   - `PENDING` or `BLOCKED`: it appends `f` to the resolve list and
     `g` to the reject list of the chunk.
   - `HALTED`: it does nothing.

`then` returns `undefined`, not a promise. It never calls both `f`
and `g`. In development `then` also wraps the functions in a native
promise
(`Source packages/react-client/src/ReactFlightClient.js:345@f732f2ad70f3`),
so path D is not synchronous there. This LLP covers production only.

### B4: A settling step writes the state, then calls each waiting function once

Prose-only. Every step that moves an iterator cell out of a waiting
state has the same form. It reads the two lists, writes the new state
and value or reason into the chunk, and only then calls the functions
of one list in list order. The other list is dropped. The steps are:

- Item fill of a reserved cell
  (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`)
  sets `INITIALIZED`, then wakes the resolve list
  (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
- Model fill, C and the close loop resolve the cell with a model
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
  If the resolve list is not null, the step initializes the cell at
  once. `INITIALIZED` wakes the resolve list. `ERRORED` calls the
  reject list. `BLOCKED` puts both lists back on the chunk, in order.
- A blocked cell whose last dependency is fulfilled
  (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`)
  sets `INITIALIZED`, then wakes its resolve list.
- The error loop rejects each cell
  (`Source packages/react-client/src/ReactFlightClient.js:865@f732f2ad70f3`)
  by setting `ERRORED` and the reason, then calling the reject list
  (`Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`).

So:

1. Every function in a list is called at most once. The loop runs over
   the list object that the step read. That object is no longer on the
   chunk, so a later `then` cannot append to it.
2. A function is called only with the outcome that the step wrote.
3. No step catches an exception from a called function.

One case drops a reject registration without a call. If a cell has
only reject functions and a model fill resolves it, the step does not
initialize it. The cell stays `RESOLVED_MODEL` and the reject list is
gone. If that model later initialized to an error, no kept `g` would
see it. Premise S3 (B8) excludes this case: the models of the domain
initialize without error.

### B5: Reentrant registration and demand

Prose-only. A function called by a settling step can call `next()`
and `then` again, on either reader.

- `then` on the cell that is now settling sees the new state (B4) and
  notifies at once (B3). It is a nested call, not a list entry.
- `then` on another cell acts on the state of that cell (B3). On a
  waiting cell it appends, and a later settling step of that cell
  calls it.
- `next()` binds a site as in LLP 0130 B9 and LLP 0139 B6. Inside the
  error loop it can select a cell that the loop has not reached yet.
  A registration there appends to that cell, and the loop reaches it
  with the same reason.

A **finite program** makes finitely many `next()` and `then` calls in
the run, and every function it gives the client returns. Each nested
call then ends, and each loop of B4 reaches the end of its list. The
error loop reaches `F`, as LLP 0130 B7 says for returning listeners.
The close loop reaches the end of the reserved suffix. A function that
registers itself again on the same settled cell does not end: each
call makes a nested call. Such a program is not finite, and it leaves
the domain when the host throws.

### B6: Throwing callbacks

Prose-only. **Premise NT.** Every function that the client calls
during a settling step returns normally. This includes code that it
calls synchronously, such as a nested `then` on a settled cell.

When NT fails, the source gives these consequences. They are a source
derivation, not an observed run:

- The loop of B4 stops at the throw. Later functions in the same list
  are never called. No chunk keeps them, so no later step can call
  them. This includes the resolve functions of path-N registrations in
  that list.
- In an item or model fill, the write index increments only after the
  wake
  (`Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`).
  After a throw the write index stays at the filled cell, so it no
  longer equals the abstract `wi` of LLP 0139 B6.
- In the close loop and the error loop the index advances before each
  cell
  (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4192@f732f2ad70f3`).
  After a throw the rest of the reserved suffix stays `PENDING` and
  `closed` stays true. A later close or error returns at the latch. An
  item fill does not test the latch. So if input dispatch continued, a
  late item could fill a suffix cell that LLP 0139 B5 binds to the
  reason.
- The exception leaves the controller method and the row dispatch.
  The Node `data` listener has no catch
  (`Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:76@f732f2ad70f3`).
  What the host does next is outside this LLP.

A throw from a path-D registration on a settled cell that no settling
step calls reaches only the code that called `then`. NT does not
restrict it. Path-N functions never throw (B7). So NT restricts only
path-D functions on waiting cells, and code that they call.

### B7: Native promise assimilation

Prose-only. A chunk is not a native promise. It is made by a plain
constructor, and its prototype is an object whose prototype is
`Promise.prototype`
(`Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`).
The source comment on the development wrapper records the effect:
only native promises are picked up when code awaits
(`Source packages/react-client/src/ReactFlightClient.js:345@f732f2ad70f3`).

The host premises are:

- **H1.** ECMAScript promise semantics on the Node host. `await v` and
  `Promise.resolve(v)` make a new native promise and resolve it with
  `v` when `v` is not a native promise. Resolution with an object
  reads its `then` once. If it is callable, resolution enqueues one
  promise job. That job calls `then` with a fresh pair of resolve
  functions, and turns a throw from `then` into a rejection. Resolve
  functions do not throw.
- **H2.** No callable `then` is reachable from the result object
  `{done, value}`. The client makes it as a plain object, so this
  holds unless `Object.prototype` has a callable `then`. Under H2 the
  native promise fulfils with the result object itself.
- **H3.** Host job service. Every enqueued promise job runs. On Node
  this holds when jobs run in FIFO order, every job and every callback
  returns, and the process does not stop first. H3 is a host premise.
  Settlement, complete receipt and EOF do not imply it.

So a path-N registration is this sequence:

1. Job J1 calls the chunk's `then` with resolve functions. This is a
   path-D registration, so B3 applies to the state when J1 runs, not
   when the `await` was evaluated. A cell that was waiting at the
   `await` and settled before J1 is notified at once in J1.
2. A resolve function settles the native promise. This happens in J1
   or in a later settling step (B4).
3. Job J2 runs the code after the `await`, or the reaction of the
   native promise.

On X, `for await` calls the iterable's factory, so each loop is a new
reader (LLP 0130 B3). On x, the stored iterator returns itself, so
each loop continues the one reader. Each step calls `next()` and then
awaits the result.
The loop makes its next call only after J2 of the previous call. This
is the serial drain of LLP 0110 B4.

### B8: Eventual notification lemma

Prose-only. Fix a run of the pinned production client. Let `s` be an
issued site, `c` the chunk that its `next()` returned and `ρ` a
registration on `c` by path D or path N. Assume:

- **S1.** `c` is settled at the registration, or a later step settles
  it.
- **S2.** `c` is never `HALTED`.
- **S3.** If `c` holds a model, it initializes without error. If it
  is `BLOCKED`, the writer service of its dependencies runs, and the
  step of B4 for blocked cells sets it `INITIALIZED`.
- **NT** (B6) and a finite program (B5).
- For path N, H1–H3 (B7).

Then `ρ` gets exactly one notification. It carries the outcome of `c`:
the result object if `c` is fulfilled, the reason if `c` is rejected.
The other function of `ρ` is never called.

*Proof.* For path N, H3 runs J1, and J1 is a path-D registration with
functions that do not throw (H1). Take the state of `c` at the
path-D registration.

- Settled: B3 calls the matching function once, at once.
- `RESOLVED_MODEL`: B3 initializes `c` first. By S3 it becomes
  `INITIALIZED` or `BLOCKED`. Continue with that state.
- Waiting: B3 appends `ρ` to both lists. A `BLOCKED` step of B4 puts
  the lists back in order. By S1 and S3 a step of B4 settles `c`. It
  calls the functions of the matching list in order. By NT and B5
  every earlier function in the list returns, so the step reaches
  `ρ`. By B4 it calls `ρ` once.

No later step calls `ρ` again, because the list is gone (B4) and a
settled chunk does not change state. For path N, the resolve function
then enqueues J2, and H3 runs it. With H2, J2 sees the result object.
∎

**Aliases and several listeners.** Two registrations on one chunk get
the same result object or the same reason object. This covers two
`then` calls on one site, an `await` and a `then` on one site, and the
two readers of LLP 0130 B4 at one shared cell. Each fresh done chunk
is its own object, so two done sites share no result object.

**No fairness from settlement or EOF.** Settlement alone notifies a
waiting path-D registration only if every earlier function in its list
returns. A path-N registration also needs H3. EOF makes no
registration and runs no job. Demand and registration have no
fairness: a site that nobody registers on is never notified, and this
LLP does not say that any program registers.

### B9: Ordering versus eventual notification

Prose-only. Under the premises of B8, these order facts hold:

1. The functions of one list are called in registration order.
2. The close loop and the error loop handle cells in increasing index
   order. All functions of one cell, with their nested calls, return
   before the next cell is settled.
3. A path-D registration on a settled cell is notified before `then`
   returns. A path-N registration on a cell that is settled at J1 is
   notified in J1.
4. J2 runs after J1 and after the step that called the resolve
   function. Jobs run in FIFO order (H3).

Nothing else is ordered. Notification order need not follow call
order, index order or the order of the two paths. For example, a
reader makes calls 1 and 2 while both cells are waiting. It passes
call 1 to `Promise.resolve` and adds a reaction (path N), and it calls
`then` on call 2 (path D). On Node, J1 runs before the next input
event and appends the resolve function to cell 1. One input slice then fills cell 1 and
cell 2. The fill of cell 1 only enqueues J2. The fill of cell 2 calls
the call-2 function at once. So the call-2 function runs first,
although cell 1 settled first.

The compared projections use the outcome at each site, not time or
order: LLP 0110 B3 and B4 and the Q63 observation. So this LLP claims
no order equality between schedules.

### B10: Composition for Ordinary Rejecting X

Prose-only. Take the domain of LLP 0140 B1 and a concrete run whose
steps refine the model, under the service premises of LLP 0140 B6.
LLP 0139 B6 maps the abstract cells to chunks:

| Abstract cell or site | Chunk | Premises of B8 |
|---|---|---|
| Item `yk`, text | `INITIALIZED` at the fill | S3 is empty |
| Item `yk`, model | `RESOLVED_MODEL`, or initialized by a waiting resolve list. A scalar model initializes at once | S3 holds: a scalar has no dependency |
| Reason | `ERRORED` with the one reason | S1 needs the error loop to reach the cell. NT gives that |
| Pending | `PENDING` | |
| Done site | A fresh `INITIALIZED` done/undefined chunk | Settled at the call |

The abstract error latch is one step. The source loop settles one cell
at a time. With NT the loop reaches `F` (B5), and each suffix cell gets
the same reason. A cell that the loop has not reached is pending in
the source and the reason in the model. B8 waits for the source state,
so the notification carries the reason.

LLP 0140 B5 (`IssuedSettle`) gives, under `FairSpec`, a later state
where every issued site is settled. It gives the same under
`ExceptionSpec`, where a final empty owed row is not dispatched. So S1
holds for every issued site. S2 holds because the domain has no halt
(LLP 0136 B7). Then B8 gives: with NT and a finite program, and with
H1–H3 for path N, every registration on every issued site gets exactly
one notification, with the value `Obs(r, i)` of LLP 0139 B5. This
includes calls after the first rejection of a reader, calls past the
frontier and a late read after a done site.

So the listener premise that LLP 0139 B5 and LLP 0140 B6 keep becomes
NT, a finite program and, for path N, H1–H3. The fairness premises of
LLP 0140 B6 stay premises.

### B11: Composition for successful x and X

Prose-only. Take the successful single-shot family of LLP 0110 and
the repeatable family of LLP 0130 B1–B5. LLP 0110 B6 and LLP 0130 B5
give, after complete receipt and under their writer, initialization
and settlement service premises, that every issued site settles. That
is S1. Their cells are:

- A text item is `INITIALIZED` at the fill.
- A model item or C is `RESOLVED_MODEL`, or is initialized by a
  waiting resolve list. With a late writer, such as a Blob input of
  [LLP 0128](0128-flight-iterator-blob-yields.explainer.md), it can be
  `BLOCKED`. S3 is then the writer service of LLP 0110 B6.
- A reserved extra is resolved by the close loop with done/undefined.
- A call at the closed boundary returns a fresh done chunk.

So B8 gives the observation part of LLP 0110 B6 and LLP 0130 B5: with
NT, a finite program and, for path N, H1–H3, every registration on an
issued site is notified once with its outcome of LLP 0110 B3. Writer
and initialization service (S3) stay premises of LLP 0110 B6. The
observed prefix of LLP 0110 B4 completes when the program registers on
every site through `t`.

### B12: Q63 outcomes, Q64 and Q65

Prose-only. By B8 each notification carries the outcome of its site.
The path, the time of registration, aliases and order do not change
it. So the observation of a registration is a function of the outcome
of its site:

- Two schedules that agree on the outcome of every serviced site
  agree on every notification value.
- Two schedules that differ at a serviced site differ at every
  registration on that site.

The LLP 0130 B8 pair differs at A's third call: the reason in one
schedule, done/undefined in the other. A registration on that site
observes that difference. The LLP 0138 B6 pair differs at an authored
item, and a registration observes that difference too. So the Q64
failure and the Q65 failure stay, each as one counted FAIL. Q63 still
includes every serviced `next()` outcome. This LLP removes no site
from the comparison and adds no pass.

### B13: Limits

Prose-only. This LLP covers the production client at the pin. It does
not cover the development wrapper (B3), debug rows, ledgers, halt,
partial streams, abort, tee or the renderer (Q61, R-088). It does not
prove S1 or S3; LLPs 0140, 0110 and 0130 give them under their own
premises. H1–H3 are host premises. NT and a finite program are
premises on the consumer program. It gives no time bound, no
concrete reachability of a schedule and no Q60 reduction. It does not
discharge Q62.

## Boundary contract

**Premises.** S1–S3 from the composing LLP. NT and a finite program
from the consumer. H1–H3 from the host, for path N only.

**Guarantee.** Each registration on the chunk of an issued site gets
exactly one notification, with the outcome of that chunk. Only the
order facts of B9 hold.

## Sources

- `Source packages/react-client/src/ReactFlightClient.js:309@f732f2ad70f3`
  makes chunks, and
  `Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`
  is `then`.
  `Source packages/react-client/src/ReactFlightClient.js:345@f732f2ad70f3`
  is the development wrapper and its comment.
- `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`
  call the lists.
- `Source packages/react-client/src/ReactFlightClient.js:865@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`
  settle a chunk.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4192@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  are the iterator controller and `next`.
- `Source packages/react-server-dom-webpack/src/client/ReactFlightDOMClientNode.js:76@f732f2ad70f3`
  is the Node `data` listener.
- LLPs 0110, 0130, 0139 and 0140 give the settlement results that
  B10 and B11 compose.

## Invariants

Prose-only. Each registration on the chunk of an issued site is
notified at most once, and only with the outcome of that chunk. Under
the premises of B8 it is notified exactly once.

## Model

No model. The lemma is a case analysis over the source steps for
every finite program. No TLC profile checks it.

## Rulings

Q1–Q65 and R-088 are unchanged. Q64 and Q65 each remain one exact
counted FAIL. Q62 remains open with no qualified pass. The
[decision index](../docs/decisions.md) names the next question.

## Verification and completion

1. **Proof.** B3–B8 with the cited lines. B10 and B11 with the cited
   LLPs.
2. **Checks.** Run `pnpm check:llp-refs` and `pnpm check:pairing` on
   the exact committed archive. No runtime, wire or boundary probe is
   part of this LLP.
3. **Gate grading.** Unchanged.
