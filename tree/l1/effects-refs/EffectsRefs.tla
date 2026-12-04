---- MODULE EffectsRefs ----
EXTENDS Integers

CONSTANTS Instances, Handles, InitialHandle, MaxTreeSize, MaxDep, MaxCommits
VARIABLES live, requested, proposedDep
VARIABLES currentInstance, mode, held, refDebt
VARIABLES phase, commits, layouts, owed, passive, tree, finished
VARIABLES placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives

B == INSTANCE RefAttachmentBoundary
R == INSTANCE RefsContract WITH owed <- refDebt
C == INSTANCE CommitPhaseContract WITH NodeIds <- Instances
E == INSTANCE EffectsContract WITH MaxSlots <- 2

RVars == <<currentInstance, mode, held, refDebt>>
CVars == <<phase, commits, layouts, owed, passive, tree, finished>>
EVars == <<placed, mounted, stage, cause, kinds, deps, previous, installed, layout, passives>>
BVars == <<live, requested>>
vars == <<RVars, CVars, EVars, BVars, proposedDep>>

Init == B!Init /\ R!Init /\ C!Init /\ E!Init /\ proposedDep = 0
Clear == B!Clear
Kinds == <<"layout", "passive">>
Values(v) == <<v, v>>
HostModes == {"object", "callback"}

Place ==
  /\ E!Place(Kinds)
  /\ UNCHANGED <<RVars, CVars, BVars, proposedDep>>

Begin(id, kind, value) ==
  /\ placed
  /\ IF id = Clear THEN live # Clear /\ kind = "none"
     ELSE /\ (live # Clear \/ ~mounted)
          /\ kind \in HostModes
          /\ id = live => kind = mode
  /\ C!Begin(IF id = Clear THEN <<>> ELSE <<id>>,
              live = Clear \/ id = Clear \/ deps[1] # value)
  /\ B!Request(kind)
  /\ proposedDep' = value
  /\ UNCHANGED <<RVars, EVars>>

EffectStep(id) ==
  IF live = Clear THEN E!Mount(Values(proposedDep))
  ELSE IF id = Clear THEN E!Unmount
  ELSE E!Update(Values(proposedDep))

ReleaseOld ==
  IF live # Clear /\ B!Replacing(tree) THEN R!Detach
  ELSE UNCHANGED RVars

Mutate ==
  /\ C!Mutate
  /\ B!Publish(B!Target(tree))
  /\ ReleaseOld
  /\ EffectStep(B!Target(tree))
  /\ UNCHANGED proposedDep

AttachNew ==
  IF live # Clear /\ ~R!attached THEN R!Attach(B!ReadForAttach, requested)
  ELSE UNCHANGED RVars

Layout ==
  /\ C!Layout
  /\ AttachNew
  /\ IF passive THEN UNCHANGED EVars ELSE E!Passive
  /\ UNCHANGED <<BVars, proposedDep>>

Flush ==
  /\ C!Flush
  /\ E!Passive
  /\ UNCHANGED <<RVars, BVars, proposedDep>>

Next ==
  \/ Place \/ Mutate \/ Layout \/ Flush
  \/ \E id \in Instances, kind \in HostModes, value \in 0..MaxDep : Begin(id, kind, value)
  \/ Begin(Clear, "none", 0)

\* Constrain the exploration, not the caller's Begin action.
Bound == commits <= MaxCommits
Spec == Init /\ [][Next]_vars

Window == IF phase = "mutation" THEN "await-layout" ELSE "settled"
Public == INSTANCE EffectsRefsContract WITH published <- live, refValue <- held,
  window <- Window
PublicNext == Public!Publish(live') \/ Public!Finish

\* @ref LLP 0042#b1 @source DERIVED
BoundaryReady ==
  /\ phase = "before-mutation" =>
      IF live = Clear THEN ~mounted /\ stage = "open" ELSE stage = "settled"
  /\ phase = "mutation" =>
      /\ live = B!Target(tree)
      /\ stage = "layout"
      /\ IF live = Clear THEN requested = "none" ELSE requested \in HostModes
  /\ finished /\ owed = 1 => stage = "layout"
  /\ finished /\ owed = 0 => stage # "layout"

\* @ref LLP 0042#b2 @invariant INV-REFS @source DERIVED
RefsAfterCommit ==
  /\ R!Paired
  /\ R!attached => held = currentInstance /\ currentInstance = live /\ mode \in HostModes
  /\ refDebt = IF mode = "callback" THEN 1 ELSE 0
  /\ finished => held = live

\* @ref LLP 0042#b2 @invariant INV-REFS @source DERIVED
RefPairing == [][
  /\ (currentInstance' # currentInstance =>
        IF R!attached THEN
          /\ currentInstance' = Clear
          /\ phase = "before-mutation" /\ phase' = "mutation"
          /\ B!Replacing(tree)
        ELSE
          /\ phase = "mutation" /\ phase' = "idle"
          /\ currentInstance' = live)
  /\ (phase = "before-mutation" /\ phase' = "mutation" /\ B!Replacing(tree) =>
        currentInstance' = Clear)
  /\ (phase = "mutation" /\ phase' = "idle" =>
        currentInstance' = live /\ mode' = requested)
]_vars

\* @ref LLP 0042#b3 @source DERIVED
EffectReader ==
  /\ E!CleanupThenSetup /\ E!PassiveNotInLayout
  /\ finished /\ stage = "layout" => owed = 1
  /\ finished /\ owed = 0 /\ stage = "gone" => live = Clear

\* @ref LLP 0042#b4 @source DERIVED
RefinesPublic == [][PublicNext \/ UNCHANGED <<live, held, Window>>]_vars
====
