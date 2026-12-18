# Observation service for Flight iterator cells

**Type:** Explainer
**Status:** Active
**Systems:** pinned webpack Node main production client (Node webpack)

## Intent and status

**Coverage.** Source and hand arguments explain the proposed behaviour.
Checked credit is limited to the properties and bounds in the cited model
evidence and rulings. Claims outside those bounds, including every-size
claims, remain open beyond the checked profiles.

[LLP 0110](0110-flight-iterator-service.explainer.md) B6,
[LLP 0130](0130-flight-repeatable-iterator.explainer.md) B5 and B7, and
[LLP 0139](0139-flight-rejecting-x-induction.explainer.md) B5 keep one
service premise: a listener on a settled cell runs.
[LLP 0140](0140-flight-rejecting-x-receipt.explainer.md) gives a
prose settlement argument for issued Ordinary Rejecting X sites
under fairness premises. Notification needs the argument below.

This LLP gives that step from the pinned client source at React
`f732f2ad70f3334c7631b4cf7da413b0471521ea`, production profile. It
states when a registration on an iterator cell is notified, with which
outcome, and under which premises. It treats the direct `then` path
and native promise assimilation separately. It separates a retained
model recipe from an initialized outcome. It then composes the lemma
with LLPs 0110, 0130, 0139 and 0140 where their premises hold.

The scope is normal service only. Every callback returns, and every
cell is in an admitted state (B6). This LLP makes no claim about a
run with a throwing callback or an unadmitted state.

B3–B8 give a prose derivation for finite programs in the domain.
At the recorded bounds, the general argument is prose evidence. Model-checking
evidence covers only the recorded profiles. A broader checked claim
needs a cutoff, and finite acceptance without one needs an explicit
checked-bound ruling for that bound.
`FlightObservationService` supplies fixed-profile regressions.

## Behaviour

### B1: Fix the vocabulary

Prose-only. The terms are:

- **Site.** One `next()` invocation of one reader. It returns one
  chunk: a cell of the shared buffer or a fresh done/undefined chunk
  (`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).
  LLP 0139 B4 and B6 bind each site to its chunk.
- **Registration.** One call of `then(f, g)` on a chunk. The client
  keeps `f` only if it is a function, and `g` only if it is a
  function. A kept function is **present**.
- **Matching function.** `f` for a fulfilled chunk and `g` for a
  rejected chunk.
- **Path D.** Code calls `then` on the chunk itself. The inherited
  `catch` and `finally` of `Promise.prototype` also call it (H1, B7).
  So `catch(g)` is a registration with no `f`.
- **Path N.** Native promise resolution with the chunk as the
  resolution value. `await`, `for await`, `Promise.resolve`,
  `Promise.all` and the resolve function of a native promise take this
  path. B7 shows that path N is one path-D registration made by a
  promise job, with both functions present.
- **Notification.** One call of a kept function by the client. For
  path N, the observation is the later job that runs the awaiting
  code.
- **Outcome.** The settled state of the chunk: fulfilled with its
  result object, or rejected with its reason.
- **Recipe.** A `RESOLVED_MODEL` chunk. It keeps the unparsed model
  text. It is not an outcome. It gets an outcome only when the client
  initializes it.

The chunk states are those of the pinned client: `INITIALIZED`,
`ERRORED`, `RESOLVED_MODEL`, `PENDING`, `BLOCKED` and `HALTED`. A
buffer cell starts `PENDING` or is created `INITIALIZED` or as a
recipe
(`Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
A fresh done chunk is `INITIALIZED`. **Settled** means `INITIALIZED`
or `ERRORED`. **Waiting** means `PENDING` or `BLOCKED`.

### B2: Separate the claims

Prose-only. The parts of the result have different status:

| Part | Status | Basis |
|---|---|---|
| Path-D registration by state, at most one call, only to a present matching function (B3) | Holds | Source. Model regression |
| Recipes, settling steps and write-index order (B4) | Holds in the admitted domain | Source. Model regression |
| Reentrant registration and demand (B5) | Source explanation. General claim open | Fixed reentrant actions in the model profiles |
| Normal service domain (B6) | Definition | Excludes throwing callbacks and unadmitted states |
| Path N is a job that makes one path-D registration (B7) | Holds under host premises H1 and H2 | ECMAScript promise semantics on the Node host, and the source comment at line 345 |
| Eventual notification (B8) | Checked on the fixed profiles in R-108. Every-size claim open | `AtMostOnce` and `ExactlyOnce` in `FlightObservationService`. B3–B7 explain the candidate extension |
| Ordering (B9) | Only the listed facts hold | B4, B7 |
| Composition for Ordinary Rejecting X (B10) | General composition open | Source explanation under LLP 0140 B6 and B8 premises |
| Composition for successful x and X (B11) | General composition open | Source explanation under LLP 0110 B6, LLP 0130 B5 and B8 premises |
| post-rejection service outcomes, the surplus-read and late-pipe failures (B12) | No change | B8 |
| Settlement of each cell | Not proved here | LLP 0140 B5, LLP 0110 B6, LLP 0130 B5 |
| Successful initialization of each recipe | A premise (S3) | Not derived here |
| Host job service H3 | A premise | Not derived from settlement, receipt or EOF |

### B3: A path-D registration acts on the state at the call

TLA tree/l4/flight-wire/FlightObservationService.tla#OutcomeOnly
TLA tree/l4/flight-wire/FlightObservationService.tla#AbsentSilent

In production `then`
(`Source packages/react-client/src/ReactFlightClient.js:325@f732f2ad70f3`)
does this:

1. If the chunk is a recipe, it initializes the chunk on demand
   (`Source packages/react-client/src/ReactFlightClient.js:1337@f732f2ad70f3`).
   A successful parse makes the chunk `INITIALIZED`, or `BLOCKED` when
   the model has a dependency. A failed parse makes it `ERRORED`.
2. It then reads the state again:
   - `INITIALIZED`: it calls `f(value)` before it returns, if `f` is
     present.
   - `ERRORED`: it calls `g(reason)` before it returns, if `g` is
     present.
   - `PENDING` or `BLOCKED`: it appends `f`, if present, to the
     resolve list and `g`, if present, to the reject list.
   - `HALTED`: it does nothing.

`then` returns `undefined`, not a promise. It never calls both `f`
and `g`. So a registration gets at most one call. On a settled chunk
it gets exactly one call if its matching function is present, and
none if it is absent. For example, `catch(g)` on a fulfilled chunk
and `then(f)` on a rejected chunk get no call. In development `then`
also wraps the functions in a native promise
(`Source packages/react-client/src/ReactFlightClient.js:345@f732f2ad70f3`),
so path D is not synchronous there. This LLP covers production only.

### B4: Recipes and settling steps

TLA tree/l4/flight-wire/FlightObservationService.tla#RecipeNotOutcome
TLA tree/l4/flight-wire/FlightObservationService.tla#Stable

**Recipe versus outcome.** A model write makes a recipe in two cases.
A fill at a new index creates the cell as a recipe
(`Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`).
A model fill of a pending cell whose resolve list is null writes the
recipe and does not initialize it
(`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
In the second case the reject list of the cell is dropped with no
call. So a recipe is a retained cell with no outcome, and no
registration on it has been notified. Its outcome exists only after
an initialization: on demand by a later `then` (B3), or at once by a
model fill that finds a resolve list. This LLP requires, as premise S3
(B8), that each such initialization succeeds and makes the chunk
`INITIALIZED`, or `BLOCKED` with a later step that makes it
`INITIALIZED`. Under S3 the outcome of a recipe is fulfilled, so a
dropped reject function was never a matching function. Without S3 a
dropped `g` would not see a rejection. B8 then does not apply.

**Settling steps.** Every step that moves an iterator cell out of a
waiting state reads the two lists, writes the new state and value or
reason into the chunk, and only then calls the functions of one list
in list order. The other list is dropped. The steps are:

- Item fill of a reserved cell
  (`Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`)
  sets `INITIALIZED`, then wakes the resolve list
  (`Source packages/react-client/src/ReactFlightClient.js:785@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:723@f732f2ad70f3`).
- Model fill, C and the close loop resolve the cell with a model
  (`Source packages/react-client/src/ReactFlightClient.js:1014@f732f2ad70f3`).
  If the resolve list is not null, the step initializes the cell at
  once. `INITIALIZED` wakes the resolve list. `BLOCKED` puts both
  lists back on the chunk, in order. If the resolve list is null, the
  cell becomes a recipe as above.
- A blocked cell whose last dependency is fulfilled
  (`Source packages/react-client/src/ReactFlightClient.js:2016@f732f2ad70f3`)
  sets `INITIALIZED`, then wakes its resolve list.
- The error loop rejects each cell
  (`Source packages/react-client/src/ReactFlightClient.js:865@f732f2ad70f3`)
  by setting `ERRORED` and the reason, then calling the reject list
  (`Source packages/react-client/src/ReactFlightClient.js:743@f732f2ad70f3`).

So, in the domain of B6:

1. Every function in a list is called at most once. The loop runs over
   the list object that the step read. That object is no longer on the
   chunk, so a later `then` cannot append to it.
2. A function is called only with the outcome that the step wrote.
3. A settled cell keeps its state, and a notified outcome does not
   change.

**Write-index order.** The controller orders its writes as follows:

- An item fill and a model fill write the cell at the write index and
  run its wake. They increment the write index after the wake
  (`Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`).
- Close sets `closed` first
  (`Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`).
  It writes C at the write index and runs the C resolve, with any
  wake. It increments the write index after the C resolve
  (`Source packages/react-client/src/ReactFlightClient.js:4171@f732f2ad70f3`).
  Only then does it resolve the reserved suffix. For each suffix cell
  it increments the write index before it resolves that cell with
  done/undefined
  (`Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`).
- The error loop sets `closed` first
  (`Source packages/react-client/src/ReactFlightClient.js:4186@f732f2ad70f3`).
  For each cell it increments the write index before it rejects that
  cell
  (`Source packages/react-client/src/ReactFlightClient.js:4192@f732f2ad70f3`).

In the domain of B6 each of these steps ends before the next row is
dispatched. After it, `nextWriteIndex` is the `wi` of the mapping in
LLP 0139 B6. During the wake of an item or model fill, the write index
is still the filled cell. Because close sets `closed` first, a
reentrant `next()` during the C wake reserves no new cell. It returns
an existing cell or a fresh done chunk
(`Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`).

### B5: Reentrant registration and demand

Prose-only. A function called by a settling step can call `next()`
and `then` again, on either reader.

- `then` on the cell that is now settling sees the new state (B4) and
  acts at once (B3). It is a nested call, not a list entry.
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
registers itself again on the same settled cell makes unboundedly
many nested calls. Such a program is not finite and is outside the
domain.

### B6: The normal service domain

Prose-only. The claims of B4 and B8 hold only in this domain:

- **NT.** Every function that the client calls returns normally. This
  includes code that it calls synchronously, such as a nested `then`
  on a settled cell.
- **Admitted states.** Each iterator cell is `PENDING`, a recipe that
  meets S3, `BLOCKED` with the writer service of S3, `INITIALIZED` or
  `ERRORED`. No cell is `HALTED`. Each write of the controller goes to
  a new cell or a `PENDING` cell, in the order of LLP 0139 B6.
- A finite program (B5).

A run with a throwing callback, or with a cell outside the admitted
states, is outside this LLP. For such a run this LLP makes no claim
about list service, state stability, the write index or the latch.

### B7: Native promise assimilation

TLA tree/l4/flight-wire/FlightObservationService.tla#NativeContinuation

The check covers J2 notification at the head of the queue in the fixed
one-cell model. The host premises below are assumptions. ECMAScript
assimilation and its correspondence to those assumptions remain open.
A chunk is not a native promise. It is made by a plain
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
  functions. Resolve functions return normally. `catch` and `finally`
  of `Promise.prototype` call the `then` of the chunk.
- **H2.** No callable `then` is reachable from the result object
  `{done, value}`. The client makes it as a plain object, so this
  holds unless `Object.prototype` has a callable `then`. Under H2 the
  native promise fulfils with the result object itself.
- **H3.** Host job service. Every enqueued promise job runs, in FIFO
  order. H3 is a host premise. Settlement, complete receipt and EOF
  do not imply it.

So a path-N registration is this sequence:

1. Job J1 calls the chunk's `then` with resolve functions. This is a
   path-D registration with both functions present, so B3 applies to
   the state when J1 runs, not when the `await` was evaluated. A cell
   that was waiting at the `await` and settled before J1 is handled at
   once in J1. A recipe is initialized in J1.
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

The two configured profiles check `AtMostOnce` and `ExactlyOnce`
under the conditions in [R-108](0090-flight.explainer.md#r-108).
The following premises and explanation describe the open every-size claim.

TLA tree/l4/flight-wire/FlightObservationService.tla#AtMostOnce
TLA tree/l4/flight-wire/FlightObservationService.tla#ExactlyOnce

Fix a run of the pinned production client in the domain of B6. Let
`s` be an issued site, `c` the chunk that its `next()` returned and
`ρ` a registration on `c` by path D or path N. Assume:

- **S1.** `c` is settled at the registration, or a later step settles
  it or makes it a recipe.
- **S2.** `c` is never `HALTED`.
- **S3.** Each initialization of `c` succeeds. On demand or at a model
  fill, it makes `c` `INITIALIZED`, or `BLOCKED`. If `BLOCKED`, the
  writer service of its dependencies runs, and the step of B4 for
  blocked cells makes it `INITIALIZED`.
- **NT** and a finite program (B5, B6).
- For path N, H1–H3 (B7).

The proposed notification correspondence has three obligations:

1. At most one call for `ρ`, to its present matching function with the outcome of `c`.
2. One notification for a path-D registration with a present matching function, and none if it is absent.
3. One resolve call and one observation in J2 for a path-N registration, with the outcome of `c`.

The outcome is the result object if `c` is fulfilled and the reason
if `c` is rejected.

*Explanation.* For path N, H3 runs J1, and J1 is a path-D registration with
both functions present (H1). Take the state of `c` at the path-D
registration.

- Settled: B3 calls the matching function once, at once, if it is
  present, and nothing otherwise.
- Recipe: B3 initializes `c` first. By S3 it becomes `INITIALIZED` or
  `BLOCKED`. Continue with that state.
- Waiting: B3 appends each present function to its list. A `BLOCKED`
  step of B4 puts the lists back in order. By S1 a step of B4 settles
  `c` or makes it a recipe. A recipe step happens only when the
  resolve list is null, so `ρ` had no `f`. By S3 the later outcome is
  fulfilled, so the dropped `g` was not the matching function.
  Otherwise the step calls the functions of the matching list in
  order. By NT and B5 every earlier function in the list returns, so
  the step reaches the present matching function of `ρ` and calls it
  once (B4).

No later step calls `ρ` again, because the list is gone and a settled
chunk keeps its state (B4). For path N, the first resolve call
enqueues J2, and H3 runs it. With H2, J2 sees the result object.

**Aliases and several listeners.** Two registrations on one chunk get
the same result object or the same reason object. This covers two
`then` calls on one site, an `await` and a `then` on one site, and the
two readers of LLP 0130 B4 at one shared retained cell. Each fresh
done chunk is its own object, so two done sites share no result
object.

**Explicit fairness.** The model states the service as weak fairness
of three steps. `Fill` is the settling step of S1. `Call` is the next
call of a running list, which NT and a finite program give. `RunJob`
is H3. Registration is demand and has no fairness. A site that
nobody registers on is never notified, and this LLP does not say that
any program registers. Settlement alone notifies a waiting path-D
registration only if every earlier function in its list returns. EOF
makes no registration and runs no job.

**Exact accounting in the finite profiles.** The model increments
each call and notification counter exactly. The one-shot registration,
matching list and native-job rules bound the normal state graph. In
the kept-list mutant, the faulty action can repeat a call and becomes
disabled after the second call at that site. The isolated `AtMostOnce`
check detects that second call. No later increment is folded onto two.
Both R-108 profiles retain their 1,040 and 1,034 distinct states, and
all seven registry controls trigger their named properties.

### B9: Ordering versus eventual notification

Under the premises of B8, these are the proposed order relations. The B7 check covers
the separate J2 notification in item 4 at the fixed model profiles.
The general ordering argument is prose-only.

1. The functions of one list are called in registration order.
2. The close loop and the error loop handle cells in increasing index
   order. All functions of one cell, with their nested calls, return
   before the next cell is settled.
3. A path-D registration on a settled cell is notified before `then`
   returns. A path-N registration on a cell that is settled at J1 is
   resolved in J1.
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
order: LLP 0110 B3 and B4 and the post-rejection service observation. So this LLP claims
no order equality between schedules.

### B10: Composition for Ordinary Rejecting X

Prose-only. Take the domain of LLP 0140 B1 and a concrete run whose
steps refine the model, under the service premises of LLP 0140 B6 and
in the domain of B6. LLP 0139 B6 maps the abstract cells to chunks:

| Abstract cell or site | Chunk | Premises of B8 |
|---|---|---|
| Item `yk`, text | `INITIALIZED` at the fill | S3 is empty |
| Item `yk`, model | A recipe, or initialized by a waiting resolve list | S3: the scalar model initializes successfully on demand. A scalar has no dependency, so it is never `BLOCKED`. Success is a premise here |
| Reason | `ERRORED` with the one reason | S1 needs the error loop to reach the cell. NT gives that |
| Pending | `PENDING` | |
| Done site | A fresh `INITIALIZED` done/undefined chunk | Settled at the call |

The abstract error latch is one step. The source loop settles one cell
at a time. With NT the loop reaches `F` (B5), and each suffix cell gets
the same reason. A cell that the loop has not reached is pending in
the source and the reason in the model. B8 waits for the source state,
so the notification carries the reason.

The proposed composition uses settlement of issued sites from the LLP 0140 B5 `IssuedSettle` argument. Its two cases use `FairSpec` and `ExceptionSpec`, the latter without dispatch of a final empty owed row. The proposed service correspondence uses these cases for S1 at issued sites. For S2 it uses the no-halt premise
(LLP 0136 B7). The proposed transfer of B8, in the B6 domain and with H1–H3 for path N, targets at most one call per registration. It requires one notification with `Obs(r, i)` of LLP 0139 B5 for path N or matching path D, and none for path D without a matching function. This includes calls after the first
rejection of a reader, calls past the frontier and a late read after
a done site.

So the listener premise that LLP 0139 B5 and LLP 0140 B6 keep becomes
the domain of B6, S3 for model items and, for path N, H1–H3. The
fairness premises of LLP 0140 B6 stay premises.

### B11: Composition for successful x and X

Prose-only. Take the successful single-shot family of LLP 0110 and
the repeatable family of LLP 0130 B1–B5, in the domain of B6. The proposed S1 transfer uses issued-site settlement after complete receipt, under the writer, initialization and settlement service premises of LLP 0110 B6 and LLP 0130 B5. Their cells are:

- A text item is `INITIALIZED` at the fill.
- A model item or C is a recipe, or is initialized by a waiting
  resolve list. With a late writer, such as a Blob input of
  [LLP 0128](0128-flight-iterator-blob-yields.explainer.md), it can be
  `BLOCKED`. S3 is then the successful initialization and the writer
  service of LLP 0110 B6.
- A reserved extra is resolved by the close loop with done/undefined.
- A call at the closed boundary returns a fresh done chunk.

The proposed observation correspondence uses B8 to target at most one call per registration on issued sites. With H1–H3 for path N, the notification target is one call with the LLP 0110 B3 outcome for path N or matching path D. Writer and initialization service (S3) stay premises of
LLP 0110 B6. The observed prefix of LLP 0110 B4 completes when the
program registers, with a matching function, on every site through
`t`.

### B12: post-rejection service outcomes, the surplus-read and late-pipe failures

Prose-only. By B8 each notification carries the outcome of its site.
The path, the time of registration, aliases and order do not change
it. So the observation of a registration is a function of the outcome
of its site and of which functions it has:

- Two schedules that agree on the outcome of every serviced site
  agree on every notification.
- Two schedules that differ at a serviced site differ at every path-N
  registration on that site and at every path-D registration on it
  with both functions present.

The LLP 0130 B8 pair differs at A's third call: the reason in one
schedule, done/undefined in the other. A registration with both
functions, or an `await`, observes that difference. The LLP 0138 B6
pair differs at an authored item, and such a registration observes
that difference too. So the surplus-read failure failure and the late-pipe failure failure stay, each
as one counted FAIL. Post-rejection service still includes every serviced `next()`
outcome. This LLP removes no site from the comparison and adds no
pass.

### B13: Limits

Prose-only. This LLP covers the production client at the pin, in the
domain of B6. It does not cover the development wrapper (B3), debug
rows, ledgers, halt, partial streams, abort, tee or the renderer
(decoded convergence, R-088). It makes no claim about throwing callbacks or unadmitted
states. It does not prove S1 or S3; LLPs 0140, 0110 and 0130 give S1
under their own premises, and successful initialization stays a
premise. H1–H3 are host premises. NT and a finite program are premises
on the consumer program. It gives no time bound, no concrete
reachability of a schedule and no cutoff argument reduction. It does not discharge
All-order coverage.

<a id="b14"></a>
### B14: Distinguish a direct call from native adoption

TLA tree/l4/flight-wire/TraceMixedCallbacks.tla#ServiceJobs

Use both Node builds at bd1b10d8245d on the
[LLP 0156 B48](0156-flight-multiple-iterator-fields.explainer.md#b48)
orders. Start direct then and native Promise adoption of the same
pending child when the root arrives. Record the direct call, the
adopted continuation and a chained job. The second Blob prerequisite
of the child completes at ordinary row 17. Only the production direct
call runs inside that write. Development wraps the callback in a
native Promise. All three observations arrive before the next row.
The checks compare these three events in order and the write flag.
They do not count internal jobs or infer fairness.

## Boundary contract

**Premises.** S1–S3 from the composing LLP. NT, a finite program and
admitted states (B6). H1–H3 from the host, for path N only.

**Proposed correspondence.** The notification target is at most one call per registration, to its present matching function with the chunk outcome. It requires exactly one notification for path N and for path D with its matching function present. The proposed correspondence uses only the order cases of B9.

## Sources

- OBSERVED B14, `Source packages/react-client/src/ReactFlightClient.js:344@bd1b10d8245d`.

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
  settle or initialize a chunk.
  `Source packages/react-client/src/ReactFlightClient.js:988@f732f2ad70f3`
  creates a recipe cell.
- `Source packages/react-client/src/ReactFlightClient.js:4096@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4106@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4133@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4150@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4152@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4171@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4176@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4186@f732f2ad70f3`,
  `Source packages/react-client/src/ReactFlightClient.js:4192@f732f2ad70f3`
  and
  `Source packages/react-client/src/ReactFlightClient.js:4207@f732f2ad70f3`
  are the iterator controller and `next`.
- LLPs 0110, 0130, 0139 and 0140 give the settlement results that
  B10 and B11 compose.

## Invariants

Prose-only. The proposed B6 correspondence requires at most one call per registration on an issued site, with only the matching function and chunk outcome. A recipe carries no
outcome. A settled state and a notified outcome do not change. The proposed B8 correspondence requires exactly one notification for a path-N registration or a path-D registration with its matching function present.

## Model

`FlightObservationService` is an abstract model of one retained
iterator cell and the registrations on it, in the normal service
domain. Every callback returns. The cell is never `HALTED` or
`BLOCKED`. The constants are external (explicit configuration):

- `Out` is the written outcome: `"ful"` or `"rej"` (the error loop).
- `Form` is `"text"` (settled at the fill) or `"model"` (a recipe, or
  initialized at once when a resolve list is present).
- `InitOK` is S3 for the recipe.
- `Enabled` is the set of registrations that the program may make.

The module fixes eight registrations. Four are top-level path-D
registrations with `f` and `g`, only `f`, only `g` (`catch`) and
neither. One is a top-level path-N registration. Two are made by the
returning `f` or `g` of the first registration: one path D, one path
N. One is a path-D registration made by the code after the first
path-N `await`. So the model has several listeners on one list,
reentrant registrations during a settling step, registrations on the
retained settled cell, on-demand initialization of a recipe, and the
J1 and J2 jobs of path N in one FIFO queue.

`FairSpec` adds weak fairness of `Fill`, `Call` and `RunJob` (B8).
`Register` is demand with no fairness. The properties are
`AtMostOnce`, `OutcomeOnly`, `AbsentSilent`, `RecipeNotOutcome`,
`Stable`, `ExactlyOnce` and `NativeContinuation`. `seen` records the
value of a path-D call or the value in J2.

The profiles are:

- **Main.** `Out = "ful"`, `Form = "model"`, all eight registrations.
  A recipe is reachable, and a later registration initializes it.
  Both matching path D and path N can trigger the notification checks.
- **Alt.** `Out = "rej"`, all eight registrations. The error loop
  calls the reject list, and `catch` is notified.
- **Zero.** `Out = "ful"`, `Form = "text"`, only the `catch`
  registration and the registration with no functions. No matching
  function is present, so nothing is notified. This profile exercises
  `AbsentSilent`. It has no matching registration to trigger
  `ExactlyOnce` and no path-N registration to trigger
  `NativeContinuation`.

The script also runs a fulfilled text profile with all eight
registrations. It runs eight witnesses, each a reachability check: a
retained recipe, an on-demand initialization by a `catch` with no
call, three functions on one list, a reentrant call during a
settling loop, a nested `await`, a `then` after an `await`, a J1 that
runs after the cell settled, and a `catch` notified with a rejection.
It runs three controls. With no fairness, `ExactlyOnce` fails. Without
`RunJob` fairness (no H3), `ExactlyOnce` fails. With
`InitOK = FALSE`, an unadmitted recipe, `ExactlyOnce` fails: a
`catch` registered before a recipe fill is dropped, and the later
on-demand initialization rejects.

Each property has a mutant: a list that the step does not consume, a
rejection called with the fulfilled value, a missing presence test on
a fulfilled cell, a recipe that wakes its reject list, a settled
rejection initialized again, and a registration during a settling
loop that does not see the settled state. The native-continuation control
notifies directly in the resolve call, bypassing its separate J2 job.

The profiles check the listed properties at the recorded bounds.
B3–B8 explain why a broader property is proposed. Its every-size scope remains open.
The model has one cell, a fixed registration table and a local J2
ordering check. It abstracts the host checkpoint and the order of
distinct cells. It does not model `BLOCKED`, the write index, done chunks
or the development wrapper.

## Rulings

[R-108](0090-flight.explainer.md#r-108) records the exact checked profiles.
The every-size extension remains open.

the surplus-read and late-pipe failures each remain one exact counted FAIL. All-order coverage remains open with no
qualified pass. The [failure summary](0003-sources-and-rulings.explainer.md#verification-on-the-pin) records the
applicable decisions.

## Verification and completion

At bd1b10d8245d, `pnpm flight mixed-callbacks` checks six histories per build. Inline continuation and omitted job violate `ServiceJobs`. These are R-129 observations.

1. **Prose derivation.** B3–B8 with the cited lines. B10 and B11 with the cited
   LLPs.
2. **Regressions.**

   ```sh
   pnpm flight observation-service -- "$report_dir"
   ```

   Use a new report directory. The script runs main, alt, zero and text,
   the eight witnesses and the three controls. `pnpm check` runs main and
   alt with the mutants. Run `pnpm check llp-refs` and `pnpm check pairing` on the
   exact committed archive. No runtime, wire or boundary probe is part
   of this LLP.
3. **Gate grading.** Unchanged.

<!-- Ruling records -->

See [finite verification finite ruling for iterator attachment and callback order](0126-flight-iterator-producer.explainer.md#finite-verification-finite-ruling-for-iterator-attachment-and-callback-order).
