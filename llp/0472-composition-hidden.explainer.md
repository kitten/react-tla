# Hidden-view composition

**Type:** Explainer
**Status:** Active
**Systems:** Activity, Suspense, SuspenseTransitions, Effects, EffectsRefs, StrictMode, Refs, Memo and UseReducer

## Intent and status

The fourteen [measured pair claims](0459-composition-assessment.guide.md#pair-key)
close under the observation conditions below. Each claim binds the two projections to one
execution. The arguments use ordinary host nodes in one client mutation root.
The joint profiles check a bounded caller with one Suspense boundary position,
one primary component and one fallback host at a time. The joint profiles have
abstract attempt and layout service. Their state counts give neither a React
trace correspondence nor a cutoff.

## Behaviour

### B1: Name the owner, attempt and host separately

This rule is prose-only. The boundary owner is the matched child of a retained
parent, by position/key and type. The primary owner is the stable child inside
that boundary. For this single-primary shape the boundary generation can name
the mounted primary after first reveal. Zero means no mounted primary.
Physical primary host, physical fallback host, and a currently attached object
ref use separate roles. A fallback can be mounted without a primary or beside
a retained hidden primary. Reveal can reattach the same primary host while
deleting the fallback host. Replacing the boundary retires the old generation
and begins a new empty projection, even when the author subsequently reuses a key.

### B2: Define which phase owns each observation

This rule is prose-only. Resource delivery affects eligibility of a current
request. Render may calculate a result, compare memo props or invoke a body.
Only a successful sealed attempt gives mutation its primary result. Fallback
and preview can have their own mutation tickets while the primary attempt
remains blocked. Mutation owns the committed frame, host lifetime and
disconnect. Layout owns attach and setup, and passive service has its own
boundary. Observations inside mutation, layout or passive callbacks require
a finer projection than a drained frame.

### B3: Project one attachable host from the committed view

Empty selects the clear sentinel. Fallback selects its fallback host even
when a primary host remains physically present. Content selects the retained
or newly mounted primary host. Each host token is tagged by its role and
creation owner, and a retired primary cannot supply a current host. The
object ref at the end of layout holds the selected host or clear.
At each settled cut the caller can start every admitted kind and word
when idle with budget left, abandon any live request, and retire the
first generation on a nonempty screen. A blocked request admits delivery
for exactly its serial, a first or urgent fallback when eligible, and a
transition preview on content without a pending marker. Ready work can
seal and sealed work can publish. Every outstanding layout can finish.
Each choice must have a common successor with `Next`. The checks establish
availability and allow the caller to stutter indefinitely.
TLA tree/l2/composition-hidden/HiddenView.tla#ViewAndOwner

### B4: Split target selection from attaching the ref

At mutation a target change clears the old attachment. Layout attaches the
selected target, or leaves clear on deletion. A stable target retains
attachment through mutation. Attempts and readiness changes preserve this
projection. The check compares the caller's object-ref operations from
[RefsContract](../tree/l0/refs/RefsContract.tla) with the mutation/layout
projection from [EffectsRefsContract](../tree/l1/effects-refs/EffectsRefsContract.tla).
TLA tree/l2/composition-hidden/HiddenView.tla#RefHandoff

### B5: Bind adjacent screens to one publication and generation

The caller publishes the Suspense screen and the transition frame from the
same mutation. An unready first fallback has identity zero. An urgent
fallback retains the mounted primary and its committed fields. Each
fallback publication takes its host token from the creating request's
serial. The serial increases at Start across both generations, and a
request can create at most one fallback. The initial serial is zero. Only
opening a live record increments it, by exactly one within the attempt bound.
Delivery must record that serial before sealing, even on abandoned paths.
The request keeps its owner and work class through delivery and sealing.
A preview or hide marks the same request, layout leaves it alone and a
completed publication or retirement consumes it. A later hide after reveal therefore
allocates a different token. A transition
preview preserves the primary and sets a previously clear pending marker.
A pending snapshot that survives abandonment prevents another preview. Completion is
a sealed current-owner result and requires readiness before sealing.
Retirement requires a nonempty first-generation screen and resets both
projections at the lifetime boundary. Exhausting the request budget must
not create an extra retirement opportunity. All other
steps frame the committed screen and host allocation.
TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff

### B6: Hand off the reducer result belonging to the sealed attempt

First reveal installs an ordinary mount value. Start records the admitted
word. Every action from a live request record to a live request record must
preserve that word, including delivery and sealing. Terminating a request
clears the record and a subsequent Start admits its own word. A retained
primary result folds the sealed batch from the same owner's prior committed
value. The adjacent-step check links that batch back to Start even if a
substituted word would agree with the calculator and the fold.
Fallback, preview, settlement, sealing and abandonment preserve that
committed value. A replacement starts without an inherited reducer cell.
The check applies `UseReducerContract.Dispatch` to the isolated completed
urgent event-batch shape with a single measured body entry, a changed value
and one primary frame. For result commits following a preview or fallback,
the check uses the ordered-fold clause. Render counts across several
attempts and fallback publications have a different observation boundary.
TLA tree/l2/composition-hidden/HiddenView.tla#ReducerHandoff

## Boundary contract

### Ownership and shared state

| State or event | Writer and read mapping |
| --- | --- |
| Boundary and primary generation, retired tokens | Key/type/parent matching owns allocation and true deletion. S and V read the primary generation, zero at the initial screen of each boundary. A reads an independently matched keyed lifetime. E and K use this generation for bookkeeping, M reads its committed props, U reads its hook cell. |
| Resource and ticket | The caller labels the attempt, owner, work class, resource and selected inputs. Delivery changes eligibility. A render that completes seals its reads and results. Settle and retry can leave the committed frame unchanged. |
| Local view and primary fields | Mutation owns the adjacent S screen and V frame. S reads `view/identity`. V also reads result value and pending/input fields. M reads the previous committed prop row and the attempted one separately. U reads the prior cell, selected batch and installed result. A preview may update a marker in a different component. |
| Activity mode and compound exposure | The Activity boundary owns its committed ancestor modes. In AS and AV a plain host wrapper inside those modes encloses the Suspense boundary. The wrapper's Activity exposure gates both branches. Primary exposure requires both an open gate and a content screen. Fallback exposure requires an open gate and a fallback screen. |
| Host topology and attachment | Mutation changes `hosts.primary`, `hosts.fallback`, and `hosts.target`. It clears a changed ref before layout. Layout installs the ref for the chosen host. F reads target, ref and window. L reads the object ref's attachment and value. The component lifetime is never used as the ref value. |
| Effects and StrictMode words | Commit supplies independent installed-slot and callback identities. E reads the fixed dependencies and cleanup/setup log of each admitted connection. K reads successful body entries, one publication and the associated layout, passive and development replay records. |

In the joint caller, `hosts.target` is a single selected-ref observation
over branch-local object refs. A nonempty selection reads the ref for that
branch. The protocol clears the old selected attachment before installing
the new one, and neither branch writes through a third party's ref.
Independent probes of the old branch's ref must still see its detach.
The bridge applies to an ordinary one-host-per-branch shape, including a
retained host through hide and reveal. It excludes persistence clones,
portals, singletons, hydration, callback/imperative refs, shared user-owned
ref objects, nested Suspense and re-entrant user writes. The ancestor-gate
argument also excludes a descendant escaping the ordinary host subtree or
an external writer overriding its wrapper visibility. The existing
EffectsRefs work model has a terminal unmount for its effect owner. The
joint caller reuses its public target/window relation and the object-ref
actions, with no identification of hide and that terminal unmount.

### Conditional arguments

Each argument uses the same induction cut. At the preceding drained cut,
the owner is matched and the two projected stores have their own initial
or previously established state. An admitted attempt reads this state.
Private rendering stutters on the committed slice. A mutation ticket writes
only its own fields, with attachment and callback observations made at
the indicated later phase. A superseding mutation cannot cross a reader's
cut. The following cases establish the new coupling from the preceding
cut and the actual owner actions. In particular, passing a contract's
predicate for two unlinked rows cannot establish that their before/after
evidence belongs to the same ticket.

**AS and AV.** Take an Activity wrapper with ordinary host visibility and
a stable Suspense child at a fixed parent/type/key. Read the Activity mode
path from its commits, and use the plain wrapper as the witness for
`Activity.Display`. Its mode path does not read the Suspense screen.
Independently classify S by real resource status and a linked local
boundary event, or V by the selected urgent/transition attempt and sealed
completion. For an Activity-only visibility mutation the local S/V
projection stutters when the boundary has no publication. For a
boundary-only mutation the wrapper modes stutter. For a shared mutation
read both values after their respective writers finish. A hidden wrapper
gates both ordinary descendants by host ancestry. With an open wrapper,
the committed Suspense view determines which branch is eligible to be
exposed. These facts establish the conjunction for both branches even if
the same ticket changes both gates. An S suspension/settle/try or a blocked
V attempt without mutation leaves both host observations unchanged.
Readiness or the V pending bit cannot be used to infer that the wrapper
opened. An exposed fallback cannot be used to infer that a primary mounted.
For a key replacement match the actual parent/type/key again, retire the
old primary if it existed, and start S/V at empty on the new boundary.
Activity's own ordered state changes and callback rows remain scoped to
its admitted fixture and are not identified with the V value, primary
layout lifecycle or resource status.

**ES and EV.** Use one fixed layout slot on the primary, with ordinary
dependency comparison and no StrictMode replay. Attach the slot's effect instance to the maximal *connected*
interval of the primary. The primary lifetime is maintained independently
by S/V.

In a visible interval, ordinary mount starts the slot, update
with equal deps leaves it installed, and changed deps clean before setup.
These are the installed bit and dependency comparisons consumed by
`Effects.Mount` and `Effects.Update`. An effective Suspense hide
disconnects the installed layout slot once. Project it as
`Effects.Unmount` of the connection and close the empty passive phase
privately. Dropping the effect instance preserves the generation and its
committed hook data. A reveal uses a fresh effect connection with the
current complete dependency vector. Its mount setup is required even if
those dependencies compare equal to the last visible vector. A true
deletion while hidden has no live layout connection left to clean.
Never re-enter an Effects instance at its terminal stage. Failed
attempts and marker-only previews with no primary effect work stutter on
this projection. An ordinary primary effect update that does publish with
content uses its own installed dependency comparison at that same cut.

For a passive slot with stable deps, admit the direct Suspense Offscreen
path on which the passive connection bit stays set during fallback. The
passive disconnect traversal explicitly bypasses this parent tag at the
cited React revision. Read that topology and bit independently.

Project the passive slot to its own E instance, mounted once with the primary
and stuttering on hide/reveal with no dependency churn. On true deletion
project its own unmount and service its cleanup once. Closing the empty
passive phase of the layout-only instance privately does not discharge
the real passive slot's service. The two instances order only their
own lists. This makes no whole-tree callback order claim.

**KS and KV.** Enroll ordinary visible completed operations on one
function-component primary. In dev StrictMode use the supported root
configuration; read the dev/strict flags independently. Keep body entries
tagged by the actual attempt and leave failed or discarded entries in the
attempt log. Capture the ordinary callback lists from the installed slots
and phase transitions of a successful ticket, then associate the
publication by ticket equality. With effect replay enabled for the
admitted fresh visible mount, the ordinary word has the development body
pair, layout cleanup before mutation where present, layout setup after
mutation, passive service, then the development disconnect/reconnect.
An ordinary visible update uses the same phase cut without the mount
replay. A measured true visible deletion can enroll an unmount word with
no body entry, its cleanup lists and the same removal publication token.
The owner ledger then closes that generation. Deletion of a hidden
primary is outside the ordinary visible K words. The first enrolled mount is an actual mount, established by the
generation ledger. A retained hide or reconnect is excluded from these
ordinary K words, as are retries or marker-only V previews. Their
effects and render entries may be present in the unprojected trace.
Disallow store/subscription writes in this fixture by using only ordinary
non-reentrant slots with no external subscription. The window is then
`NoWindow` by absence of a writer, and the K next-offer premise holds
without inferring a missing visible operation. The next ordinary K offer
is still linked to the previous measured offer. K cannot make S ready or
force V to complete. For KV a V content-shaped preview alone cannot
establish a K body call or an ordinary update.

**MS and MV.** Bind M's previous props and prior ref input to this
primary's last committed row. Bind incoming enumerable own string prop
tokens and ref input to the currently selected attempt. The supported
default-memo comparator is shallow `Object.is` equality and the
bailout route independently inspects selected own/context work. Equality
of the DOM view alone gives none of these premises. From the actual
bailout branch, a skipped attempt has equal prop domains/tokens and stable
ref with no selected work. If the body runs, the attempt's row is its
incoming props. Successful mutation installs the chosen row. Failed
and abandoned attempts leave the previous committed row in force.
Fallback and marker-only preview retain the committed primary prop row.
The ref input is a comparison operand even while the host's ref is
detached. On reveal use the retained row and the actual work of that
attempt, with resource readiness supplied separately. A new owner
starts outside the retained M operation. Thus both pairs preserve a
single committed row through hidden attempts, and neither derives
bailout eligibility or completion from a retained identity.

### Assessment rows

| Pair | Discharge | Shared-use claim |
| --- | --- | --- |
| AS | argument | Activity gates both ordinary branch hosts through the wrapper. Independently linked S events distinguish first fallback from retained hide and ready reveal. |
| AV | argument | Combine the independently committed wrapper modes and V screen at mutation. A preview cannot advance the primary lifetime, and replacement gives V a fresh empty owner. |
| ES | argument | An S hide ends the layout connection while the primary retains its generation. A ready reveal starts a fresh connection with current deps. A stable admitted passive slot keeps its own connection through fallback. |
| EV | argument | Protected or marker-only preview stutters on the slot. Urgent fallback disconnects layout once and completed reveal reconnects the retained owner. The admitted passive slot survives fallback on its separate connection. |
| FS | joint | Align S fallback/reveal to the same mutation that selects a distinct fallback or retained primary host. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff, TLA tree/l2/composition-hidden/HiddenView.tla#ViewAndOwner and TLA tree/l2/composition-hidden/HiddenView.tla#RefHandoff. |
| FV | joint | V preview retains the target, urgent fallback replaces it, and layout attaches the selected host separately from the atomic V mutation. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff, TLA tree/l2/composition-hidden/HiddenView.tla#ViewAndOwner and TLA tree/l2/composition-hidden/HiddenView.tla#RefHandoff. |
| KS | argument | Link each actual completed visible body/callback word to its own publication. Suspension, retry and retained reveal do not supply evidence for an ordinary StrictMode mount. |
| KV | argument | A content-shaped preview can omit the primary operation entirely. Only the successful ordinary ticket and its drained callback word supplies a K offer. |
| LS | joint | A retained S primary can have a clear branch-local ref while the fallback host has the selected attachment. Reveal selects the same physical primary after fallback deletion. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff, TLA tree/l2/composition-hidden/HiddenView.tla#ViewAndOwner and TLA tree/l2/composition-hidden/HiddenView.tla#RefHandoff. |
| LV | joint | Interpret the V lifetime through branch-local object-ref detach and layout attach, including a stable preview and fresh attachment after retirement. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff, TLA tree/l2/composition-hidden/HiddenView.tla#ViewAndOwner and TLA tree/l2/composition-hidden/HiddenView.tla#RefHandoff. |
| MS | argument | S can retain a hidden primary and its committed memo row. The successful retry reads that same row and independently checks its actual props, ref and selected work. |
| MV | argument | A V preview or urgent fallback can keep the memo row without a memo operation. Only an admitted attempt can install its permitted prop row, and retirement ends the eligible lifetime. |
| SU | joint | First S fallback mounts no reducer. Ready initial content mounts it, and retained reveal uses its prior value and the sealed batch. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff and TLA tree/l2/composition-hidden/HiddenView.tla#ReducerHandoff. |
| UV | joint | The preview and fallback preserve the installed reducer value. V's result uses the current owner's ordered sealed fold, without exposing a speculative or abandoned calculation. TLA tree/l2/composition-hidden/HiddenView.tla#PublicationHandoff and TLA tree/l2/composition-hidden/HiddenView.tla#ReducerHandoff. |

### Reachable examples for the arguments

The eight release tests ([source checkout](0485-reading-evidence.guide.md#reading-source-evidence) `test/contracts/composition-hidden.test.mjs`) use the
installed React and React DOM 19.3.1 development builds with jsdom. Every
row observes both sides in one root. The last column identifies a wrong
coupling that the measured example distinguishes. These are selected
executions of the argument premises, with no claim about arbitrary
interleavings or pin behavior.

| Pair | Observed execution | Rejected coupling |
| --- | --- | --- |
| AS | Render fallback, hide the Activity wrapper, then settle. Content replaces the fallback while the wrapper remains hidden. Opening the wrapper exposes the same primary node. | Equating the primary's locally visible style with exposure through its ancestor. |
| AV | A blocked transition publishes pending with the old primary and no fallback. Close the Activity gate during the preview. The transition completes into the same hidden wrapper with updated primary text and pending false. | Treating completion as an Activity reveal, or treating pending work as an urgent fallback. |
| ES | Urgent fallback hides the mounted primary and cleans layout once. Reveal of the same host reinstalls layout with unchanged dependencies. The stable passive slot records neither cleanup nor setup on those edges. | Keeping the layout connection because the owner survives, or treating reconnect as an ordinary equal-deps update. |
| EV | A protected preview keeps the primary attached and records no layout or passive change. A later urgent fallback disconnects layout and its completed reveal reconnects it, on the same host. | Running cleanup at the preview or using its content view as evidence that an urgent hide cannot disconnect. |
| KS | A first suspended StrictMode render enters the body while fallback is the sole published branch. After delivery, the successful mount supplies the body pair and layout/passive replay. | Counting failed body entries as a completed operation or requiring mount replay before first primary publication. |
| KV | The preview keeps the old host value and pending becomes true. The only primary renders at this checkpoint are blocked attempts at the new value. The eventual update supplies the body pair and dependent cleanup/setup without mount replay. | Creating an ordinary K offer from the marker publication or using the blocked renders as that offer's body entries. |
| MS | A speculative changed-prop memo body runs before a sibling suspends. Urgent fallback hides the original host, and a successful update back to its old props reuses the committed row without entering Memo. Changing consumed context then runs Memo with the same props. | Installing the failed attempt's props as the previous memo row, or using equal props alone to skip selected context work. |
| MV | The same failed memo attempt happens on a protected transition with the original host exposed. An urgent return to the old props skips Memo. A later context change forces the body on the same host. | Treating a content-shaped pending preview as installation of the speculative memo row. |

### Service and interference

The safety claims allow stalled requests, finitely many commits and infinite
stuttering. The common progress premises follow scheduler guarantee/weak fairness.
For a particular still-current request, require no later cancellation,
replacement or conflicting arrival, eventual stable resource readiness
and delivery to that request, and service of the corresponding enabled
host and scheduler turns. No clock or fallback deadline is modeled.

| Pairs | Conditional progress from these premises |
| --- | --- |
| AS, AV | A selected ready Activity mode commit must be serviced too. It opens the ancestor gate independently of whether S/V can reveal. With both the open mode and completed primary enabled, their mutation service exposes the branch. Hidden background work and reactivation of intermittently eligible lanes are outside the argument. |
| ES, EV | Given an admitted hide/reveal mutation, service of its layout disconnect/setup gives the prescribed layout slot observation. A separately admitted passive mount or deletion needs passive drain. An unsettled resource can prevent the reveal forever. |
| FS, LS | After an admitted mutation, `Layout` stays enabled until serviced, with the target framed. A ready current request yields a reveal and its matching attachment under the joint caller's service premises. |
| FV, LV | Same layout reasoning on preview, fallback, completion and deletion. Retiring or abandoning an obligation removes it from this progress premise. A preview itself promises neither settlement nor another publication. |
| KS, KV | Only an admitted visible ordinary ticket owes the rest of its word. Require layout, passive and enabled development replay service without an intervening ticket. The no-write fixture carries no `seen` follow-up; K contributes no reveal or scheduler fairness. |
| MS, MV | Only a serviced completed mutation can install an attempted prop row. Require stable eligible work and S/V's reveal premises. Memo eligibility is safety and contributes no service or retry guarantee. |
| SU, UV | Stable delivery makes the current work ready. With no cancel/replace, sealing and result mutation remain enabled at the relevant settled cuts, then layout finishes. These premises service that admitted batch, and say nothing about other queued or rebased actions. |

In the model, for a retained request after stable delivery the remaining
steps are the current layout (if necessary), seal, result and final layout.
Each serviced step reduces this finite list. Weak fairness of each enabled
host turn and of sealing after matching delivery suffices under the stated
stability premises. Select the current request's delivery externally
rather than assuming fairness of an arbitrary delivery choice. Strong
fairness would need a named intermittently enabled obligation. The
configured joint check has no fairness operators and tests safety only.

## Sources

The source branches and replays supporting the premises have different
scopes. [Suspense B1–B5](0020-suspense.explainer.md#b1) separate capture,
notification, visibility mutation and the primary layout lifecycle.
[Activity B1–B3](0022-activity.explainer.md#b1) supplies the ancestor
visibility and stable-child observations. [Suspense and transitions B1–B7](0044-suspense-transitions.explainer.md#b1)
supplies the protected work and urgent fallback evidence, including the
pin/release observations of the retained primary frame.
[Child lifetime B5 and B8](0442-child-lifetime.explainer.md#b5) separates
visibility and keyed deletion. [Quiescent rendering B5](0111-flight-quiescent-render.explainer.md#b5)
traces fallback deletion and primary host unhide as distinct consequences
of commit.

[Effects](0016-effects.explainer.md), [Refs](0017-refs.explainer.md) and
[EffectsRefs](0042-effects-refs.explainer.md) provide the ordinary
layout-phase observations. The direct Suspense exemption from passive
disconnect is indexed as
Source packages/react-reconciler/src/ReactFiberCommitWork.js:5028@bd1b10d8245d.
Use that branch premise only when the caller has verified the matching
topology and passive behavior. [StrictMode](0024-strict-mode.explainer.md)
covers the visible-operation/replay word. [Memo B4](0317-memoization.explainer.md#b4)
and [UseReducer B5](0333-usereducer-bailout.explainer.md#b5) give the default
comparison and ordinary hook-batch scopes. These references justify the
specific owner and phase mechanisms. A consumer still needs evidence
that the actual common run has the admitted shape, phase cuts, attachment
policy and selected inputs. The release examples exercise the argument
rows. The joint profiles use an abstract caller.

## Invariants

B3–B6 check local and adjacent-step safety for the bounded caller. This
lane adds no catalogue backwards invariant.

## Model

[HiddenView](../tree/l2/composition-hidden/HiddenView.tla) starts a numbered
request under the current generation. Matching delivery enables a
separate Seal. Abandon can discard even a sealed candidate. The serial
is never reset when replacing the boundary. A stale delivery cannot
advance another request. Start, Ready, Seal and Abandon leave the
committed frame and host phase alone. Only Result reads the sealed
reducer calculation. Preview and Hide use the previous installed
value. The pending flag is a published snapshot bit that can outlast
abandonment until a later result commits. The modeled caller has no
other live owner whose pending obligation could be cleared by that
result. Retire clears the frame and host selection and records the
retired primary when present. While layout is outstanding, the next
mutation, attempt and delivery wait for the normalized layout cut.

S and V read adjacent frames produced by this caller. Their relations
are checked after the action rather than used as gates to disable an
invalid publication. Live ref operations come from L, and F checks
their composition with the selected host/window independently.
The reducer owner explicitly calculates a one- or two-action result,
and U checks its ordered fold. Start is the only action opening a live
work record. While one exists, a new Start is disabled, so batch
preservation across two live records proves by induction that delivery,
preview, hide and sealing carry the original admission word up to Result.
Ordinary mount takes argument 1 and lazy
initialization adds 1. A dispatch in the profiled words always changes
a mounted value. The batch chosen before a first primary mount is
unused by that mount. A profiled result following fallback uses the
fold only for a previously mounted cell.

### Bound transfer

For the arguments above, the product proof is stepwise. It reuses
relations and action schemas, with a fresh projection for each lifetime
or layout connection. It does not splice together finite runs from the
leaves. Activity's explorer samples depth 2/3 and change length 1/3.
S samples one unlinked row over 2/3 identities; V's work explorer
samples one identity and 4/3 commits. Those limits do not restrict
`Activity.Display`, S's screen predicates or `V.Allows` on direct
calls. A retaining-name argument requires an injective map over all
live and retired identities in its observation. Reuse of an author
key cannot supply that injection by itself. E does use configured
`MaxSlots` and `MaxDep` in its action representation. The admitted
layout slot fits either recorded explorer when the caller supplies
complete dependency vectors encoded by equality-preserving integers
in range. The layout and stable passive projections use separate
one-slot instances and each reconnect begins from `Init`. K's list
lengths and values in the explorer do not cap `Offer`. M's one-step
two-token explorer does not cap `Props`; the proof compares actual
finite prop records with faithful equality tokens.

In the joint profiles, `MaxAttempts` guards Start, including rejected,
superseded and abandoned attempts. Per attempt, at most one marker
preview or fallback mutation (the view and work class exclude both),
and at most one result mutation can occur. Retirement contributes at
most one further mutation. Thus the respective upper bounds are seven
and nine distinct mutation occurrences in a prefix, each with at most
one layout. The profiles use up to two primary generations, one
retained primary host, one fallback host at a time, separate host and
clear tokens, and at most one outstanding request. The host alphabet admits five/six
names, with two at most physically live at once. Fallback names
come from the monotone request serial. A transfer into these profiles
must preserve the action sequence, attached phase, role tags, freshness,
attempt serial/owner and whole input tuple. In particular, two live
host objects do not establish coverage by the one-host L explorer or
the 3/4-commit EffectsRefs explorer. L requires disjoint `Instances`
and `Handles`, `InitialHandle` in `Handles`, and the `"clear"`
sentinel outside both sets. The selected object instance belongs to
`Instances`. F's Publish
and Finish have no such explorer bounds. U's direct operators take
the caller's pure reducer, initializer and action word. The sampled
UseReducer fixtures do not establish a batch-size or schedule cutoff.
The check supports exactly the two configured reducer word sets and
mount policies below, with no overflow-pruning state constraint.

## Rulings

Pair assessment evidence is scoped to these mapped callers. Joint profiles and exact matching
continue to govern public joint guarantees and exact-match audit
discharge. These claims keep the audit notice. Unsupported React
shapes require their own projection and evidence for any later
extension.

## Verification and completion

```sh
output=$(mktemp -d)
printf 'Results in %s\n' "$output"
react-tla check --only HiddenView --only HiddenView.alt --timings-json "$output/composition-hidden-timings.json"
```

Source checkout only.

```sh
pnpm test test/contracts/composition-hidden.test.mjs
```

| Profile | Maximum attempts | Admitted update words | Mount | Generated / distinct |
| --- | ---: | --- | --- | ---: |
| HiddenView | 3 | `<<inc>>` | plain | 604 / 283 |
| HiddenView.alt | 4 | `<<inc,double>>`, `<<double,inc>>` | lazy | 3,275 / 1,401 |

Both profiles drained the state queue on everystate 0.4.13. Primary
reachable schedules include first fallback then first reveal, ordinary
content followed by urgent hide and ready reveal, a transition preview
then abandonment, and retirement while hidden followed by fresh mount.
For example, complete attempt 1, hide with urgent attempt 2, retire in
fallback after its layout, then complete attempt 3 under the new owner.
The alternate reaches these schedules with either ordered word.

All twenty declared mutants produced their named counterexamples.

| Profile | Fault | Detected by |
| --- | --- | --- |
| HiddenView | Select the retained primary as the fallback ref target | `ViewAndOwner` |
| HiddenView | Remove transitions from the caller | `ViewAndOwner` |
| HiddenView | Leave the replacement without layout service | `ViewAndOwner` |
| HiddenView | Disallow abandonment after sealing | `ViewAndOwner` |
| HiddenView.alt | Remove the double-first word from the caller | `ViewAndOwner` |
| HiddenView | Attach a replacement during mutation before layout | `RefHandoff` |
| HiddenView | Hide revealed content on a protected transition | `PublicationHandoff` |
| HiddenView | Use the first request's fallback token for every hide | `PublicationHandoff` |
| HiddenView | Seal before matching resource delivery | `PublicationHandoff` |
| HiddenView | Reset the serial on retirement, allowing a second request 1 | `PublicationHandoff` |
| HiddenView | Convert a transition to urgent work on delivery | `PublicationHandoff` |
| HiddenView | Leave a completed request live after publishing its result | `PublicationHandoff` |
| HiddenView | Retire again after the last budgeted request | `PublicationHandoff` |
| HiddenView | Retire an empty screen | `PublicationHandoff` |
| HiddenView | Publish a pending marker that survived abandonment | `PublicationHandoff` |
| HiddenView | Forget to retire a mounted primary on deletion | `PublicationHandoff` |
| HiddenView | Seal the old reducer value rather than apply the batch | `ReducerHandoff` |
| HiddenView.alt | Accept the old request's delivery after replacing its owner | `PublicationHandoff` |
| HiddenView.alt | Reverse the two-action calculation for a retained reducer | `ReducerHandoff` |
| HiddenView.alt | Replace the admitted increment/double word at delivery before either calculation or fold reads it | `ReducerHandoff` |

Only the alternate has two-action words. With value 2 after lazy
mount, increment then double yields 6 and double then increment yields
5. Reversing the calculator alone fails the fold, and substituting the
word at delivery fails the live-record check before sealing. The stale
delivery control uses a published first generation,
retires it, starts a second-generation request and settles it using
the first request's serial. The fallback reuse control can show fallback
on request 1, reveal, and hide again on request 2. The second hide must
allocate request 2's host even though request 1's host has been deleted.

Resetting the serial on retirement previously passed at 455 primary and
2,297 alternate distinct states. The new check fails at retirement itself.
For example, show fallback 1, finish layout and retire the boundary.
Resetting would let the next generation reuse the old fallback token and
accept a delayed delivery for the deleted request as its own.

Deleting sealed abandonment alone leaves both distinct-state counts
unchanged. Generated states drop from 604 to 541 and from 3,275 to 2,927.
The caller check detects the missing successor at a sealed candidate.

Allowing a second retirement at the attempt limit previously added eight
distinct states to each profile. Since the budget is exhausted, no later
mount could expose the third generation. The publication check now fails
on that second retirement. A repeat preview after abandonment used to
preserve the distinct counts and is rejected at the preview itself.
