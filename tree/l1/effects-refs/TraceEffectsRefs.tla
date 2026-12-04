---- MODULE TraceEffectsRefs ----
EXTENDS EffectsRefs, RefObservation, Sequences

VARIABLE cursor
TraceInit == Init /\ cursor = 1

TraceStep(s) ==
  CASE s.op = "place" -> Place
    [] s.op = "observe" ->
         /\ finished /\ owed = 0 /\ s.id = live /\ s.kind = mode /\ s.dep = deps[1]
         /\ live = s.live /\ held = s.held /\ UNCHANGED vars
    [] s.op = "begin" -> Begin(s.id, s.kind, s.dep) /\ live = s.live /\ held = s.held
    [] s.op = "publish" -> Mutate /\ live' = s.live /\ held' = s.held
         /\ s.codes = SelectSeq(layout', LAMBDA c: c = 1)
         /\ s.values = [i \in DOMAIN s.codes |-> deps[1]]
         /\ s.callback = (IF mode = "callback" /\ B!Replacing(tree) THEN <<currentInstance>> ELSE <<>>)
    [] s.op = "layout" -> Layout /\ live' = s.live /\ held' = s.held
         /\ s.codes = SelectSeq(layout, LAMBDA c: c = 3)
         /\ s.values = [i \in DOMAIN s.codes |-> deps[1]]
         /\ s.callback = (IF ~R!attached /\ requested = "callback" THEN <<live>> ELSE <<>>)
    [] s.op = "flush" ->
         /\ (IF owed = 1 THEN Flush ELSE UNCHANGED vars)
         /\ live' = s.live /\ held' = s.held
         /\ s.codes = (IF owed = 1 THEN SelectSeq(passives', LAMBDA c: c # 0) ELSE <<>>)
         /\ s.values = [i \in DOMAIN s.codes |-> IF s.codes[i] = 2 /\ cause = "update" THEN previous[2] ELSE deps[2]]

TraceNext ==
  /\ cursor <= Len(Steps)
  /\ TraceStep(Steps[cursor])
  /\ cursor' = cursor + 1

\* @ref LLP 0042#b5 @source DERIVED
NeverAccepted == cursor <= Len(Steps)
====
