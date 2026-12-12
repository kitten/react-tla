---- MODULE DOMPlugins ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea
\* DOMPluginEventSystem.js:102-175; SimpleEventPlugin.js:56-247; ChangeEventPlugin.js:35-64,271.
EXTENDS DOMPluginContract, Naturals
CONSTANTS Kinds, Budget
VARIABLES remaining, event, emitted
vars == <<remaining, event, emitted>>
Inputs == [kind : Kinds, phase : {"capture", "bubble"}, button : {0, 2},
           changed : BOOLEAN, simpleListener : BOOLEAN, changeListener : BOOLEAN]
Init ==
  /\ remaining = Budget
  /\ event = [kind |-> "none", phase |-> "capture", button |-> 0,
               changed |-> FALSE, simpleListener |-> FALSE, changeListener |-> FALSE]
  /\ emitted = <<>>
Deliver(input) ==
  /\ event' = input
  /\ emitted' = Extract(input)

Next ==
  /\ remaining > 0
  /\ \E input \in Inputs : Deliver(input)
  /\ remaining' = remaining - 1
Spec == Init /\ [][Next]_vars

\* @ref LLP 0307#b1
SimpleTypes ==
  LET simple == SelectSeq(emitted, LAMBDA item : item # "change")
  IN CASE ~event.simpleListener \/ event.kind \in {"unknown", "none"}
             \/ (event.kind = "click" /\ event.button = 2) -> simple = <<>>
       [] event.kind = "focusin" -> simple = <<"focus">>
       [] OTHER -> simple = <<event.kind>>

\* @ref LLP 0307#b2
ChangeOnBubble ==
  (\E i \in DOMAIN emitted : emitted[i] = "change") =
    (event.kind = "input" /\ event.phase = "bubble" /\ event.changed /\ event.changeListener)

\* @ref LLP 0307#b2
SimpleBeforeChange ==
  Len(emitted) = 2 => emitted = <<"input", "change">>
====
