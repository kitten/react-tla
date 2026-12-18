---- MODULE ActivityContract ----
EXTENDS Integers, Sequences
CONSTANTS MaxDepth, MaxChanges, Changes
VARIABLE observation

Visible(modes) == \A i \in DOMAIN modes: modes[i] = "visible"
Lifecycle(before, after) ==
  IF before = after THEN <<>>
  ELSE IF after THEN <<"setup">> ELSE <<"cleanup">>

RECURSIVE Apply(_, _)
Apply(value, changes) ==
  IF Len(changes) = 0 THEN value
  ELSE Apply(value + Head(changes), Tail(changes))

Display(modes, shown) == shown = Visible(modes)
Effects(before, modes, layout, effect) ==
  /\ layout = Lifecycle(before, Visible(modes))
  /\ effect = Lifecycle(before, Visible(modes))
Retain(before, changes, after) == after = Apply(before, changes)
\* @ref LLP 0022#r-357
Lifetime(previousKey, nextKey, previousToken, nextToken, retired) ==
  /\ previousToken \notin retired
  /\ nextToken \notin retired
  /\ (previousKey = nextKey) = (previousToken = nextToken)

Paired(outside, inside) == outside = inside

Event(kind, args) == [kind |-> kind, args |-> args]
DisplayEvent(e) == IF e.kind = "display" THEN Display(e.args[1], e.args[2]) ELSE TRUE
EffectsEvent(e) == IF e.kind = "effects"
  THEN Effects(e.args[1], e.args[2], e.args[3], e.args[4]) ELSE TRUE
StateEvent(e) == IF e.kind = "state" THEN Retain(e.args[1], e.args[2], e.args[3]) ELSE TRUE
PairEvent(e) == IF e.kind = "pair" THEN Paired(e.args[1], e.args[2]) ELSE TRUE
Allows(e) ==
  /\ e.kind \in {"display", "effects", "state", "pair"}
  /\ DisplayEvent(e) /\ EffectsEvent(e) /\ StateEvent(e) /\ PairEvent(e)
Offer(e) == Allows(e) /\ observation' = e

\* Only the standalone explorer uses these finite alphabets.
Init == observation = Event("display", <<<<"visible">>, TRUE>>)
Paths == UNION {[1..n -> {"visible", "hidden"}] : n \in 1..MaxDepth}
Scripts == UNION {[1..n -> Changes] : n \in 0..MaxChanges}
Callbacks == {<<>>, <<"setup">>, <<"cleanup">>}
Next ==
  \/ \E modes \in Paths, shown \in BOOLEAN: Offer(Event("display", <<modes, shown>>))
  \/ \E modes \in Paths, before \in BOOLEAN, l, p \in Callbacks:
      Offer(Event("effects", <<before, modes, l, p>>))
  \/ \E before \in Changes, script \in Scripts:
      LET result == Apply(before, script) IN
      \E after \in {result, result + 1}: Offer(Event("state", <<before, script, after>>))
  \/ \E a, b \in Changes: Offer(Event("pair", <<a, b>>))

\* @ref LLP 0022#b1
PublicDisplay == DisplayEvent(observation)
\* @ref LLP 0022#b2
PublicEffects == EffectsEvent(observation)
\* @ref LLP 0022#b3
PublicState == StateEvent(observation)
\* @ref LLP 0022#b4
PublicPair == PairEvent(observation)
====
