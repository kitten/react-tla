---- MODULE StrictModeContract ----
EXTENDS Integers, Sequences
CONSTANTS MaxEffects, Values
VARIABLE observation

\* A completed operation on one visible function component. The caller
\* supplies its ordinary layout/passive callback lists as observable events.
Event(dev, strict, operation, value, layout, passive, trace) ==
  [dev |-> dev, strict |-> strict, operation |-> operation, value |-> value,
   layout |-> layout, passive |-> passive, trace |-> trace]
Enabled(e) == e.dev /\ e.strict
Calls(e) == IF e.operation = "unmount" THEN <<>>
            ELSE IF Enabled(e) THEN <<<<"render", e.value>>, <<"render", e.value>>>>
            ELSE <<<<"render", e.value>>>>
Publication(e) == <<<<"publish", e.value>>>>
Cleanup(xs) == [i \in 1..Len(xs) |-> <<"cleanup", xs[i][2]>>]
Replay(e) ==
  IF Enabled(e) /\ e.operation = "mount"
  THEN Cleanup(e.layout) \o Cleanup(e.passive) \o e.layout \o e.passive
  ELSE <<>>

\* Render and publication entries are paired with their visible value.
Visible(e) == SelectSeq(e.trace, LAMBDA x: x[1] \in {"render", "publish"})
Callbacks(e) == SelectSeq(e.trace, LAMBDA x: x[1] \in {"setup", "cleanup"})
RenderAgrees(e) == Visible(e) = (Calls(e) \o Publication(e))
EffectsAgree(e) == Callbacks(e) = e.layout \o e.passive \o Replay(e)
LayoutClean(e) == SelectSeq(e.layout, LAMBDA x: x[1] = "cleanup")
LayoutSetup(e) == SelectSeq(e.layout, LAMBDA x: x[1] = "setup")
Ordered(e) == Calls(e) \o LayoutClean(e) \o Publication(e) \o LayoutSetup(e)
              \o e.passive \o Replay(e)
OrderAgrees(e) == e.trace = Ordered(e)
Allows(e) ==
  /\ e.operation \in {"mount", "update", "unmount"}
  /\ RenderAgrees(e) /\ EffectsAgree(e) /\ OrderAgrees(e)
Offer(e) == Allows(e) /\ observation' = e

\* Explorer only. The observation relation does not enumerate caller values
\* or impose any maximum on the supplied callback lists.
Init == observation = Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>)
ExplorerList(n, kind, operation) ==
  LET cleans == [i \in 1..n |-> <<"cleanup", <<kind, i>>>>]
      setups == [i \in 1..n |-> <<"setup", <<kind, i>>>>]
  IN CASE operation = "mount" -> setups
       [] operation = "update" -> cleans \o setups
       [] OTHER -> cleans
Next ==
  \E dev, strict \in BOOLEAN, op \in {"mount", "update", "unmount"},
     value \in Values, l, p \in 0..MaxEffects:
    LET e == Event(dev, strict, op, value, ExplorerList(l, "layout", op),
                   ExplorerList(p, "passive", op), <<>>)
    IN Offer([e EXCEPT !.trace = Ordered(e)])

\* @ref LLP 0024#b1
PublicRender == RenderAgrees(observation)
\* @ref LLP 0024#b2
PublicEffects == EffectsAgree(observation)
\* @ref LLP 0024#b3
PublicOrder == OrderAgrees(observation)
====
