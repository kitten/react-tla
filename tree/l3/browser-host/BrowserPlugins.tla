---- MODULE BrowserPlugins ----
EXTENDS Naturals, Sequences

VARIABLES suite, previous, tracked, next, op, index, log, prevented
vars == <<suite, previous, tracked, next, op, index, log, prevented>>
Init ==
  /\ suite \in {"edit", "events"}
  /\ previous = "a" /\ tracked = "a" /\ next = "a" /\ op = "start"
  /\ index = 0 /\ log = <<>> /\ prevented = FALSE

Edit ==
  /\ suite = "edit" /\ op' = "input"
  /\ \E v \in {"a", "b"} :
       /\ previous' = next /\ next' = v /\ tracked' = v
       /\ log' = IF v = tracked THEN <<"input">> ELSE <<"input", "change">>
  /\ UNCHANGED <<suite, index, prevented>>

Order == <<"select", "repeat", "drag", "release", "compositionstart", "compositionupdate",
           "compositionend", "cross", "arrival", "submit">>
Extract(kind) ==
  CASE kind \in {"select", "release"} -> <<"select">>
    [] kind \in {"repeat", "drag", "arrival"} -> <<>>
    [] kind = "cross" -> <<"mouseleave", "mouseenter">>
    [] kind = "submit" -> <<"submit", "action-b">>
    [] OTHER -> <<kind>>

SequenceStep ==
  /\ suite = "events" /\ index < Len(Order) /\ index' = index + 1
  /\ op' = Order[index + 1] /\ log' = Extract(Order[index + 1])
  /\ prevented' = (Order[index + 1] = "submit")
  /\ UNCHANGED <<suite, previous, tracked, next>>

Next == Edit \/ SequenceStep
Spec == Init /\ [][Next]_vars

\* @ref LLP 0417#b1
TrackedEdits ==
  suite = "edit" =>
    /\ \A value \in {"a", "b"} :
         ENABLED (Next /\ next' = value /\ previous' = next /\ op' = "input")
    /\ (op # "start" =>
         /\ tracked = next
         /\ log = (IF previous # next THEN <<"input", "change">> ELSE <<"input">>))

\* @ref LLP 0417#b1
PluginOrder ==
  suite = "events" =>
    /\ (index < 10 => ENABLED (Next /\ index' = index + 1))
    /\ (index > 0 =>
         /\ prevented = (index = 10)
         /\ log = (CASE index \in {1, 4} -> <<"select">>
                      [] index = 5 -> <<"compositionstart">>
                      [] index = 6 -> <<"compositionupdate">>
                      [] index = 7 -> <<"compositionend">>
                      [] index = 8 -> <<"mouseleave", "mouseenter">>
                      [] index = 10 -> <<"submit", "action-b">>
                      [] OTHER -> <<>>))
====
