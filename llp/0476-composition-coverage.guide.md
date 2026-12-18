# Composition coverage and strict checks

**Type:** Guide
**Status:** Active
**Systems:** Contract composition, evidence and strict gate

## Use the register

Of the 253 pairs, 168 have a conditional safety argument, 85 use a
bounded joint check and none are left on the composition allow-list.
The claim is specific to the observations, caller and bounds in the
owning LLP. In particular, an argument for independent observations
does not cover additional sharing through client callbacks.

| Assignment | Arguments | Joint checks by pair | Total |
| --- | ---: | ---: | ---: |
| Eight pilots, 0460–0467 | 11 | 44 | 55 |
| [Disjoint slices and shared publication only](0468-composition-discharge.guide.md) | 132 | 0 | 132 |
| Seven further families, 0469–0475 | 25 | 41 | 66 |
| Total | 168 | 85 | 253 |

Look up the two codes in the [assessment key](0459-composition-assessment.guide.md#pair-key).
Read the [directional inputs](composition/pairs.tsv) and find the ordered
two-letter ID in the register. The number is the LLP with the argument or
the exact bounded caller, property and conditions. Count a pair once even
when several properties are involved. An argument proves the stated
implication given the named caller premises. A joint row records finite
exploration of the named caller. Neither changes the import audit.
[Q115](0458-joint-profiles.guide.md) is unchanged.

## R-398

Q69 checked bound. Under [Q116](0003-sources-and-rulings.explainer.md#q116),
credit the 21 new callers at both profiles in the
[composition ledger](../conformance/composition-bound-evidence.ndjson).
BR also reruns the two existing ErrorBoundariesReconcilerComposition
profiles under [0023](0023-error-boundaries.explainer.md#b6), retaining
their [original ledger](../conformance/library-contracts-bound-evidence.ndjson)
and [reuse argument](0470-composition-boundary.explainer.md#b12-root-publication-retires-the-replaced-subtree).
Read the checked configurations and LLP for each property in the
[bound table](../conformance/bound-table.tsv). Passing a negative control
means reaching the expected violation. Two passing profiles establish no
cutoff. Evidence of an abstract caller conditional on authentic input
does not establish that React supplied it on other traces.

Run `pnpm check gate --mode both --host both` in the built workspace.
The strict gate reconstructs the unordered pairs from the contract key
and public exports. It checks the assignment, local property references,
primary and alternate profiles and recorded state counts. It executes
the composition models and their mutation controls afresh. Every joint
row must match its own property set in the register. The [control inventory](composition/controls.tsv)
binds each of the 274 required mutations to its identity, configuration
and violated property, including seven for the reused caller and thirteen for the projection and publication checks. The runner
checks the violation before reporting the control as passed. The full
suite additionally exercises the witness tests. Use
`pnpm check pairing` to verify reciprocal property links.

An allowance is a register entry with one exact pair and a citation
to a recorded ruling or decided question. The owning row must say
remaining and cite the same decision. The ruling section or decision
row itself must explicitly authorize that exact pair using the marker
`<!-- composition-exception XY -->` with its two-letter ID in place of XY. Missing, stale, duplicate and
unruled exceptions fail. The conformance report retains its own separate
per-failure adjudications. The [gate summary](0004-conformance-and-verification.explainer.md#b3-the-gate-enforces-the-strict-report)
lists those allowed failure classes and witness counts separately from
the composition register's remaining pairs.

## Companion properties

A joint row states the pair-specific obligation. Check that obligation
**together with** its companions in the same execution. For example, a
correctly attached effect can agree with a stored ref even if the caller
never published that ref through the public ref protocol. EF also needs
`RefProjection` to check the protocol itself. A proof lookup or a focused
property slice must retain both sets and the caller's original premises.

The Q116 source-coverage experiment examined the 85 joint rows at two
profiles and both endpoints. Of 340 observations, 280 exercised endpoint
expressions in the direct slice and 24 rejected a deliberately false
endpoint predicate. The other 36 exercised the endpoint in the expanded
slice below. Count each endpoint in CS and FW separately. This records
observed coverage, without claiming that the sets are minimal or that
each pair-specific property implies both endpoint contracts.

| Companion | Endpoint | Pairs | Additional projection |
| --- | --- | --- | --- |
| CompositionIdentity#ChildrenRoot | ChildReconcileContract | AC CS CV | The local descriptions and child events agree across the publication and epoch change. |
| CompositionIdentity#RootSuspense | SuspenseContract | CS | The published owner, view and primary satisfy the ready or fallback event. |
| CompositionIdentity#ChildrenTransitions | SuspenseTransitionsContract | RV | The before and after transition frames form an allowed visibility change. |
| CompositionCommit#RefProjection | EffectsRefsContract | EF FI FW | Publish and Finish follow the ref protocol through mutation and layout. |
| CompositionCommit#TicketProjection | RenderCommitContract | EW FW | Ticket start, mutation, layout, passive events and paint form a legal execution. |
| CompositionContext#TicketPublication | ContextPropagationContract | GR | The visible ticket changes at mutation with the projected context publication. |
| QueueComposition#QueueProjection | UpdateQueueContract | IQ PQ QR QW | The class-selection history projects to the queue ledger and legal steps. |
| CompositionWork#QueueMemoCut | MemoContract | MN | Hook, context and store work at the opening cut feed the memo props decision. |
| CompositionResource#ReadyView | SuspenseTransitionsContract | NV TV | Completion and waiting obey the visibility relation for the active ticket. |

Under Q118, the gate reconstructs 18 companion assignments for 16
pairs from this table and compares them to `companions` below. It checks
the pair, endpoint, caller, local rule and both profiles for each one.
The full configurations already run these nine properties and their
[13 control cases](composition/controls.tsv). Adding them to the register
changes no model, state bound, fairness assumption or public admission.

To repeat the Q118 slice check, keep the original config's specification,
constants and constraints. Restrict its invariant and property declarations
to the union of `properties` and `companions` for one pair, retaining their
original categories. Run both profiles with one worker. On everystate
0.4.13 all 32 slices passed with the full profile's generated and distinct
counts, 618,937 and 396,057 summed across slices. Repeated callers count
once per pair here. Matching search sizes checks the exploration only.
The gate still runs the complete profiles and negative controls.

## Re-estimate after commit and queue

The [original estimate](0459-composition-assessment.guide.md#effort-and-release-scope)
used an assumed six slots at 40–60 minutes per build round. At the
pilot checkpoint, two implementation runs took 585 and 504 seconds
from start to completion, including design, checks and writing. That
is 0.30 thread-hours together, excluding independent review and
integration. One solver worker per check gave the following replay.

| Family | Pair arguments | Joint rows | Models | Distinct primary / alternate | Solver seconds | Controls caught |
| --- | ---: | ---: | ---: | --- | --- | ---: |
| [Commit](0460-composition-commit.explainer.md) | 1 | 7 | 1 | 28,874 / 11,258 | 1.5 / 0.5 | 13 |
| [Queue](0461-composition-queue.explainer.md) | 1 | 5 | 1 | 3,160 / 3,448 | 0.2 / 0.2 | 15 |

The queue caller reaches three submissions and up to three attempts,
beyond the standalone samples. Commit reaches five commits and three
host names. Both check the larger histories directly. Neither relies
on saturation. The 14 pair assignments share these two models and
their enabledness and projection checks. The rate is per family.
Solver timings exclude staging the mutation copies.

For the other 151 overlaps after the eight pilots, the publication
proof handles 85. Seven more families cover the 66 data and protocol
rows. The revised plan is two overlapping implementation rounds
(eight and seven slots). Allow 10–20 minutes per implementation,
including splits such as the two store models. That is 2.5–5
thread-hours across 15 families. Allow two review rounds with
eight slots for 5–10 minutes each (1.33–2.67 thread-hours) and one
coordinator for 45–90 minutes including the common proof, controls,
suite and gate (0.75–1.5 thread-hours). Total budget 4.58–9.17
thread-hours for this conditional sweep. The coordinator overlaps
both rounds. Confidence is moderate for model reuse and low for
elapsed time given the two-family sample and possible review fixes.
This estimate does not cover unrestricted combinations or larger
runtime claims.

## Register

```json
{
  "families": {
    "0460": {
      "joint": "EF EI EL EW FI FW IW",
      "argument": "FL"
    },
    "0461": {
      "joint": "IQ PQ QR QT QW",
      "argument": "QU"
    },
    "0462": {
      "joint": "ER IR RW",
      "argument": "FR IP LR PW"
    },
    "0463": {
      "argument": "HN OR",
      "joint": "KN KO NO NR OW"
    },
    "0464": {
      "joint": "BS BV NV OV ST SV TV"
    },
    "0465": {
      "joint": "AC AR CR CS CV RS RV"
    },
    "0466": {
      "argument": "GJ GW JW",
      "joint": "GR JM JR"
    },
    "0467": {
      "joint": "AU EK EU FK IK KU KW"
    },
    "0468": {
      "argument": "AG AH AJ AN AO AP AT BD BG BH BI BJ BN BO BP BQ BW CG CH CI CJ CN CO CP CQ CT CW DE DF DG DH DI DJ DK DL DM DN DO DP DQ DS DT DU DV DW EG EH EJ EN EO EP EQ ET FG FH FJ FN FO FP FQ FT GH GI GK GL GM GN GO GP GQ GS GT GU GV HI HJ HK HL HM HO HP HQ HR HS HT HU HV HW IJ IL IM IN IO IS IT IV JK JL JO JP JS JT JU JV KQ KT LN LO LP LQ LT LW MO MT MW NP NS NT NU NW OP OQ OS OT OU PR PS QS SW TU TW VW"
    },
    "0469": {
      "joint": "AE AF AI AK AW FU IU RU UW",
      "argument": "AQ"
    },
    "0470": {
      "argument": "AB BC BE BF BK BL BM",
      "joint": "BR BT BU"
    },
    "0471": {
      "joint": "AD AL CD CF CL DR LU",
      "argument": "AM CE CK CM CU"
    },
    "0472": {
      "argument": "AS AV ES EV KS KV MS MV",
      "joint": "FS FV LS LV SU UV"
    },
    "0473": {
      "argument": "EM FM LM MR",
      "joint": "JN JQ MN MQ NQ"
    },
    "0474": {
      "joint": "KL KM KP KR MP MU PU"
    },
    "0475": {
      "joint": "PT PV QV RT"
    }
  },
  "allow": [],
  "reuse": [
    {
      "pair": "BR",
      "owner": "0023",
      "path": "tree/l2/reconciler/ErrorBoundariesReconcilerComposition.tla",
      "rule": "b6"
    }
  ],
  "companions": {
    "AC": "CompositionIdentity#ChildrenRoot",
    "CS": "CompositionIdentity#ChildrenRoot CompositionIdentity#RootSuspense",
    "CV": "CompositionIdentity#ChildrenRoot",
    "EF": "CompositionCommit#RefProjection",
    "EW": "CompositionCommit#TicketProjection",
    "FI": "CompositionCommit#RefProjection",
    "FW": "CompositionCommit#RefProjection CompositionCommit#TicketProjection",
    "GR": "CompositionContext#TicketPublication",
    "IQ": "QueueComposition#QueueProjection",
    "MN": "CompositionWork#QueueMemoCut",
    "NV": "CompositionResource#ReadyView",
    "PQ": "QueueComposition#QueueProjection",
    "QR": "QueueComposition#QueueProjection",
    "QW": "QueueComposition#QueueProjection",
    "RV": "CompositionIdentity#ChildrenTransitions",
    "TV": "CompositionResource#ReadyView"
  },
  "properties": {
    "AC": "CompositionIdentity#ActivityChildren",
    "AD": "CompositionChildPaths#ActivityPath CompositionChildPaths#RootUsesRequest",
    "AE": "VisibilityCommit#EffectSegments",
    "AF": "VisibilityCommit#RefRetention",
    "AI": "VisibilityCommit#VisibilityDebt",
    "AK": "VisibilityCommit#ReplaySeparated",
    "AL": "CompositionRefLifetimes#ActivityRef CompositionRefLifetimes#EffectsRefWindow",
    "AR": "CompositionIdentity#ActivityRoot",
    "AU": "HiddenBatchComposition#RetainedBatch",
    "AW": "VisibilityCommit#OrdinaryCommit",
    "BR": "ErrorBoundariesReconcilerComposition#BoundaryPublicationAgrees ErrorBoundariesReconcilerComposition#ErrorBoundaryContractAgrees ErrorBoundariesReconcilerComposition#RefinesRenderCommitAndReconciler ErrorBoundariesReconcilerComposition#ReplacementRetiresFailedSubtree",
    "BS": "CompositionResource#ReadyView CompositionResource#RejectedRoute",
    "BT": "BoundaryActionRoute#ActionCohort BoundaryActionRoute#PublicationCut BoundaryActionRoute#ReadBeforeSearch BoundaryActionRoute#RoutedFault",
    "BU": "BoundaryEpochReducer#BoundaryOutcome BoundaryEpochReducer#DispatchReceipts BoundaryEpochReducer#FreshReducer BoundaryEpochReducer#OwnedDispatch BoundaryEpochReducer#RetiresAtCut",
    "BV": "CompositionResource#FaultSeparate CompositionResource#RejectedRoute",
    "CD": "CompositionChildPaths#ChildNotice CompositionChildPaths#ChildNoticeEdge CompositionChildPaths#PathNormalization",
    "CF": "CompositionRefLifetimes#ChildHostBinding CompositionRefLifetimes#EffectsRefWindow CompositionRefLifetimes#HostNoticeEdge",
    "CL": "CompositionRefLifetimes#ChildHostBinding CompositionRefLifetimes#HostNoticeEdge",
    "CR": "CompositionIdentity#ChildrenRoot",
    "CS": "CompositionIdentity#ChildrenSuspense",
    "CV": "CompositionIdentity#ChildrenTransitions",
    "DR": "CompositionChildPaths#PathNormalization CompositionChildPaths#RootUsesRequest",
    "EF": "CompositionCommit#EffectAttachment",
    "EI": "CompositionCommit#EffectDebt",
    "EK": "ReplayBatchComposition#OrdinaryAndReplay",
    "EL": "CompositionCommit#EffectDetach",
    "ER": "RootComposition#EffectLog",
    "EU": "ReplayBatchComposition#OrdinaryBatch",
    "EW": "CompositionCommit#CallbackWord",
    "FI": "CompositionCommit#RefCommitWindow",
    "FK": "ReplayBatchComposition#RefBoundary",
    "FS": "HiddenView#PublicationHandoff HiddenView#RefHandoff HiddenView#ViewAndOwner",
    "FU": "HookFollowupCommit#AttachedHookSite HookFollowupCommit#TicketHookBatch",
    "FV": "HiddenView#PublicationHandoff HiddenView#RefHandoff HiddenView#ViewAndOwner",
    "FW": "CompositionCommit#RefTicket",
    "GR": "CompositionContext#RootProtocol CompositionContext#RootReads",
    "IK": "ReplayBatchComposition#CommitBoundary",
    "IQ": "QueueComposition#MutationReceipt",
    "IR": "RootComposition#ServiceEnabled RootComposition#SharedWindow",
    "IU": "HookFollowupCommit#PhaseHookSite HookFollowupCommit#TicketHookBatch",
    "IW": "CompositionCommit#TicketLifecycle CompositionCommit#TicketProjection",
    "JM": "CompositionContext#SelectedMemoWork",
    "JN": "CompositionWork#ContextStoreFrame",
    "JQ": "CompositionWork#ContextQueueFrame",
    "JR": "CompositionContext#RootProtocol CompositionContext#RootReads",
    "KL": "CompositionReplay#RefEffectOrder CompositionReplay#RefReplay",
    "KM": "CompositionAttempt#MemoVisit CompositionAttempt#OnlyCompletedTicket CompositionAttempt#StrictVisit",
    "KN": "StoreReplay#ListenerOwnership StoreReplay#RefreshHandoff StoreReplay#ReplayObservations",
    "KO": "StoreReplay#ReplayBatch StoreReplay#ReplayPublications",
    "KP": "CompositionAttempt#JournalKeepsVisits CompositionAttempt#OnlyCompletedTicket CompositionAttempt#ResumeKeepsVisits CompositionAttempt#StrictVisit",
    "KR": "CompositionReplay#DriverCanAdvance CompositionReplay#MountWindow CompositionReplay#OrdinaryCallbacks CompositionReplay#ReplayFramesRoot CompositionReplay#SeenPublishes CompositionReplay#StrictRoot",
    "KU": "ReplayBatchComposition#ReplayBatch",
    "KW": "ReplayBatchComposition#RenderCommitBoundary",
    "LS": "HiddenView#PublicationHandoff HiddenView#RefHandoff HiddenView#ViewAndOwner",
    "LU": "CompositionRefLifetimes#ReducerCaptureEdge CompositionRefLifetimes#ReducerRef",
    "LV": "HiddenView#PublicationHandoff HiddenView#RefHandoff HiddenView#ViewAndOwner",
    "MN": "CompositionWork#StoreMemoCut",
    "MP": "CompositionAttempt#MemoVisit",
    "MQ": "CompositionWork#QueueMemoCut",
    "MU": "CompositionAttempt#MemoVisit CompositionAttempt#ReducerVisit",
    "NO": "StoreCut#BatchOnMutation StoreCut#PublicationFresh StoreCut#SampledAndReviewed",
    "NQ": "CompositionWork#NoticeRouting",
    "NR": "StoreCut#PublicationFresh StoreCut#RootSteps",
    "NV": "CompositionResource#StoreUrgency",
    "OV": "CompositionResource#CommonSample CompositionResource#ReadyView CompositionResource#StoreUrgency",
    "OW": "StoreCut#BatchOnMutation",
    "PQ": "QueueComposition#RenderBinding QueueComposition#ReservationCut",
    "PT": "CompositionCohort#CaptureUsesSubmissionCut CompositionCohort#WorkClassAndPreemption",
    "PU": "CompositionAttempt#OnlyCompletedTicket CompositionAttempt#ReducerVisit",
    "PV": "CompositionCohort#SealUsesReceivedReply CompositionCohort#SelectedViewAndOwner",
    "QR": "QueueComposition#RootReceipts",
    "QT": "QueueComposition#SearchBinding",
    "QV": "CompositionCohort#AppliedReceiptsAndResult CompositionCohort#SealUsesReceivedReply",
    "QW": "QueueComposition#BatchPayload QueueComposition#MutationReceipt",
    "RS": "CompositionIdentity#RootSuspense",
    "RT": "CompositionCohort#MembershipAndFinish CompositionCohort#SealUsesReceivedReply",
    "RU": "HookFollowupCommit#RootHookFrame HookFollowupCommit#TicketHookBatch",
    "RV": "CompositionIdentity#RootTransitions",
    "RW": "RootComposition#EffectLog RootComposition#PublicationOwners RootComposition#SharedCycle",
    "ST": "CompositionResource#RejectedAction CompositionResource#RejectedRoute",
    "SU": "HiddenView#PublicationHandoff HiddenView#ReducerHandoff",
    "SV": "CompositionResource#ReadyView CompositionResource#WakeOwnership",
    "TV": "CompositionResource#PendingFlags",
    "UV": "HiddenView#PublicationHandoff HiddenView#ReducerHandoff",
    "UW": "HookFollowupCommit#TicketHookBatch"
  }
}
```
