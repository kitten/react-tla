---- MODULE StrictModeContract ----
EXTENDS Integers, Sequences
CONSTANTS MaxEffects, Values
VARIABLE observation

\* Store value at the second setup, after the replayed subscription cleanup.
\* An "effect" reader misses the write unless its own setup re-reads the
\* store. The "store" reader (useSyncExternalStore) always sees it.
NoWindow == [reader |-> "none", outcome |-> "none", value |-> 0]
Window(reader, outcome, value) == [reader |-> reader, outcome |-> outcome, value |-> value]

\* A completed operation on one visible function component. The caller
\* supplies its ordinary layout/passive callback lists as observable events.
Event(dev, strict, operation, value, layout, passive, trace, replayWindow) ==
  [dev |-> dev, strict |-> strict, operation |-> operation, value |-> value,
   layout |-> layout, passive |-> passive, trace |-> trace, replayWindow |-> replayWindow]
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

WindowAgrees(e) ==
  /\ e.replayWindow.reader \in {"none", "effect", "store"}
  /\ e.replayWindow.outcome \in {"none", "missed", "seen"}
  /\ (e.replayWindow.reader = "none") = (e.replayWindow.outcome = "none")
  /\ (e.replayWindow.reader = "none" => e.replayWindow = NoWindow)
  /\ (e.replayWindow.reader # "none" =>
        (Enabled(e) /\ e.operation = "mount" /\ e.replayWindow.value # e.value))
  /\ (e.replayWindow.reader = "store" => e.replayWindow.outcome = "seen")

\* "seen" requires the next operation to publish the snapshot in an update.
\* "missed" imposes no obligation on the next operation.
Follows(prev, e) ==
  prev.replayWindow.outcome = "seen" =>
    (e.operation = "update" /\ e.value = prev.replayWindow.value)

Allows(e) ==
  /\ e.operation \in {"mount", "update", "unmount"}
  /\ RenderAgrees(e) /\ EffectsAgree(e) /\ OrderAgrees(e)
  /\ WindowAgrees(e)
Offer(e) == Allows(e) /\ Follows(observation, e) /\ observation' = e

\* @ref LLP 0024#b6
\* Separate from the mount-only Window. These are settled projections
\* for the named interleavings, with a changed write in each case.
LayoutWrite(written, active, parent, child) ==
  /\ active = 0
  /\ parent = written /\ child = written

Resubscribe(written, active, store, heldBefore, held, notified, follow) ==
  /\ active = 0
  /\ store = written /\ held = heldBefore
  /\ follow = <<notified, notified>>

TwoReaders(written, expected, active, values) ==
  /\ expected \in {0, 1} /\ active = expected
  /\ values = <<written, written>>

RenderWrite(initial, written, dev, values, published) ==
  /\ initial # written /\ published = written
  /\ values = (IF dev THEN <<initial, written, written>> ELSE <<initial, written>>)

\* Explorer only. The observation relation does not enumerate caller values
\* or impose any maximum on the supplied callback lists.
Init == observation = Event(FALSE, FALSE, "unmount", 0, <<>>, <<>>, <<<<"publish", 0>>>>, NoWindow)
ExplorerList(n, kind, operation) ==
  LET cleans == [i \in 1..n |-> <<"cleanup", <<kind, i>>>>]
      setups == [i \in 1..n |-> <<"setup", <<kind, i>>>>]
  IN CASE operation = "mount" -> setups
       [] operation = "update" -> cleans \o setups
       [] OTHER -> cleans
ExplorerWindows ==
  {NoWindow} \cup {Window(r, o, v): r \in {"effect", "store"}, o \in {"missed", "seen"}, v \in Values}
Next ==
  \E dev, strict \in BOOLEAN, op \in {"mount", "update", "unmount"},
     value \in Values, l, p \in 0..MaxEffects, w \in ExplorerWindows:
    LET e == Event(dev, strict, op, value, ExplorerList(l, "layout", op),
                   ExplorerList(p, "passive", op), <<>>, w)
    IN Offer([e EXCEPT !.trace = Ordered(e)])

\* @ref LLP 0024#b1
PublicRender == RenderAgrees(observation)
\* @ref LLP 0024#b2
PublicEffects == EffectsAgree(observation)
\* @ref LLP 0024#b3
PublicOrder == OrderAgrees(observation)

\* Check the cases independently of the offer guards.
\* @ref LLP 0024#b5
PublicWindow ==
  LET w == observation.replayWindow
  IN w = NoWindow \/
     (/\ observation.dev /\ observation.strict /\ observation.operation = "mount"
      /\ w.value # observation.value
      /\ <<w.reader, w.outcome>> \in {<<"effect", "missed">>, <<"effect", "seen">>, <<"store", "seen">>})
\* @ref LLP 0024#b5
PublicFollow ==
  [][(observation.replayWindow.outcome = "seen" =>
        (observation'.operation = "update" /\ observation'.value = observation.replayWindow.value))]_observation
====
