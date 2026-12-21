---- MODULE FabricProp ----
\* See react-native.sha and react.sha for the source pins.
\* Native UIManager.cpp and DynamicPropsUtilities.cpp.
EXTENDS FabricPropContract, Naturals
CONSTANT Values, Initial, Reset, MaxWrites
VARIABLES holder, committed, candidate, remaining, resolution
vars == <<holder, committed, candidate, remaining, resolution>>

NoCandidate == [ready |-> FALSE, value |-> Initial,
                patch |-> [kind |-> "empty", value |-> Initial]]
Omit == [kind |-> "omit", value |-> Initial]
Patches == {NoCandidate.patch, Omit} \cup [kind : {"set"}, value : Values \cup {Reset}]
Init ==
  /\ holder = [owned |-> FALSE, value |-> Initial]
  /\ committed = Initial
  /\ candidate = NoCandidate
  /\ remaining = MaxWrites
  /\ resolution = "none"

WriteProp(value) ==
  /\ holder' = Own(value)
  /\ committed' = value
  /\ UNCHANGED <<candidate, resolution>>

PrepareProp(patch) ==
  /\ ~candidate.ready
  /\ holder' = ReactSlot(holder, patch)
  /\ candidate' = [ready |-> TRUE, value |-> ReactValue(holder', committed, patch),
                 patch |-> patch]
  /\ UNCHANGED <<committed, resolution>>

Charge ==
  /\ remaining > 0
  /\ remaining' = remaining - 1

Imperative(value) == WriteProp(value) /\ Charge
Prepare(patch) == PrepareProp(patch) /\ Charge

Publish ==
  /\ candidate.ready
  /\ committed' = candidate.value
  /\ resolution' = "publish"
  /\ candidate' = NoCandidate
  /\ UNCHANGED <<holder, remaining>>

Discard ==
  /\ candidate.ready
  /\ resolution' = "discard"
  /\ candidate' = NoCandidate
  /\ UNCHANGED <<holder, committed, remaining>>

Next ==
  \/ \E value \in Values \cup {Reset}: Imperative(value)
  \/ \E patch \in Patches: Prepare(patch)
  \/ Publish
  \/ Discard

Spec == Init /\ [][Next]_vars

\* @ref LLP 0303#b3
InputChoices ==
  /\ (Init => remaining = MaxWrites /\ ~candidate.ready)
  /\ remaining \in 0..MaxWrites
  /\ (remaining = MaxWrites =>
        holder = [owned |-> FALSE, value |-> Initial] /\ committed = Initial
        /\ candidate = NoCandidate /\ resolution = "none")
  /\ \A v \in Values \cup {Reset} :
       /\ (ENABLED Imperative(v)) = (remaining > 0)
       /\ ~ENABLED (Imperative(v) /\
             (committed' # v \/ remaining' + 1 # remaining \/ candidate' # candidate \/ resolution' # resolution))
       /\ (remaining > 0 => ENABLED (Next /\ committed' = v /\ candidate' = candidate /\ remaining' + 1 = remaining))
  /\ Patches = [kind : {"omit", "empty"}, value : {Initial}] \cup
                [kind : {"set"}, value : Values \cup {Reset}]
  /\ Omit.kind = "omit" /\ NoCandidate.patch.kind = "empty"
  /\ \A patch \in Patches :
       /\ (ENABLED Prepare(patch)) = (remaining > 0 /\ ~candidate.ready)
       /\ ~ENABLED (Prepare(patch) /\
             (~candidate'.ready \/ candidate'.patch # patch \/ remaining' + 1 # remaining \/ resolution' # resolution))
       /\ (remaining > 0 /\ ~candidate.ready =>
             ENABLED (Next /\ candidate'.ready /\ candidate'.patch = patch /\ remaining' + 1 = remaining))
  /\ (ENABLED Publish) = candidate.ready
  /\ (ENABLED Discard) = candidate.ready
  /\ ~ENABLED (Publish /\ resolution' # "publish")
  /\ ~ENABLED (Discard /\ resolution' # "discard")
  /\ (candidate.ready =>
        \A decision \in {"publish","discard"} :
          ENABLED (Next /\ resolution' = decision /\ candidate' = NoCandidate /\ remaining' = remaining))

\* @ref LLP 0303#b1
Ownership == [][
  /\ (holder.owned => holder'.owned)
  /\ ((remaining' < remaining /\ UNCHANGED candidate) =>
        holder'.owned /\ holder'.value = committed')
]_vars

\* @ref LLP 0303#b2
CandidateValues == [][
  (~candidate.ready /\ candidate'.ready) =>
    /\ UNCHANGED committed
    /\ holder'.owned = holder.owned
    /\ IF candidate'.patch.kind = "set"
          THEN /\ candidate'.value = candidate'.patch.value
               /\ holder'.value = (IF holder.owned THEN candidate'.patch.value ELSE holder.value)
          ELSE /\ UNCHANGED holder
               /\ candidate'.value =
                    (IF candidate'.patch.kind = "omit" /\ holder.owned
                     THEN holder.value ELSE committed)
]_vars

\* @ref LLP 0303#b3 @invariant INV-ATOMIC
PublishOrDiscard == [][
  (candidate.ready /\ ~candidate'.ready) =>
    /\ UNCHANGED holder
    /\ CASE resolution' = "publish" -> committed' = candidate.value
         [] resolution' = "discard" -> committed' = committed
         [] OTHER -> FALSE
]_vars

====
