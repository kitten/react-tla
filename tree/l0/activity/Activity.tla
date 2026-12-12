---- MODULE Activity ----
EXTENDS Sequences
VARIABLES state, observation
Public == INSTANCE ActivityContract WITH MaxDepth <- 0, MaxChanges <- 0, Changes <- {}

\* One hidden boundary with outstanding child work. Selected includes the
\* effective root render lanes, including root entanglements at bd1b10d8245d.
\* Complete retires the tag of the one tracked update. A new pending update
\* in the same lane is outside this state projection. Base is the work
\* deferred at the boundary. A tagged
\* update is still waiting for its root lane, even when that lane is in Base.
Lanes == {"urgent", "ordinary", "transition", "offscreen"}
Init ==
  /\ state = [hidden |-> TRUE, spawned |-> FALSE, base |-> {}, last |-> "init",
              tagged |-> FALSE, lane |-> "ordinary", selected |-> {}, retired |-> "ordinary", used |-> FALSE]
  /\ Public!Init

Render(hidden, selected) ==
  LET carry == state.base \cup selected
      deferred == hidden /\ "offscreen" \notin selected
      eligible == IF state.tagged THEN selected ELSE carry
  IN /\ state' = [state EXCEPT !.hidden = hidden, !.selected = selected,
                     !.last = "render", !.spawned = deferred,
                     !.base = IF deferred THEN carry ELSE {},
                     !.used = ~deferred /\ state.lane \in eligible]
     /\ Public!Offer(Public!Event("display",
           <<<<IF hidden THEN "hidden" ELSE "visible">>, ~hidden>>))

Dispatch(lane) ==
  /\ state' = [state EXCEPT !.lane = lane, !.tagged = state.hidden, !.last = "dispatch"]
  /\ UNCHANGED observation

Complete(lane) ==
  /\ state' = [state EXCEPT !.tagged = @ /\ state.lane # lane, !.last = "complete", !.retired = lane]
  /\ UNCHANGED observation

Next ==
  \/ \E hidden \in BOOLEAN, selected \in (SUBSET Lanes) \ {{}}: Render(hidden, selected)
  \/ \E lane \in Lanes \ {"offscreen"}: Dispatch(lane) \/ Complete(lane)

\* @ref LLP 0022#b5
HiddenDeferral ==
  state.last = "render" /\ state.hidden /\ "offscreen" \notin state.selected
    => state.spawned /\ ~state.used /\ state.selected \subseteq state.base

\* @ref LLP 0022#b5
CarryDeferredBase ==
  [][(state'.last = "render" /\ state'.hidden /\ "offscreen" \notin state'.selected)
    => state.base \subseteq state'.base]_state

\* @ref LLP 0022#b5
BackgroundResumes ==
  state.last = "render" /\ state.hidden /\ "offscreen" \in state.selected
    => ~state.spawned /\ state.base = {}

\* @ref LLP 0022#b6
RootAdmission ==
  state.last = "render" /\ state.tagged /\ state.used => state.lane \in state.selected

\* @ref LLP 0022#b6
RecoverDeferred ==
  [][(state'.last = "render" /\ ~state'.hidden /\ ~state.tagged /\ state.lane \in state.base)
    => state'.used]_state

\* @ref LLP 0022#b6
ClearTagOnCompletion ==
  [][(state'.last = "complete") =>
      state'.tagged = (state.tagged /\ state.lane # state'.retired)]_state
====
