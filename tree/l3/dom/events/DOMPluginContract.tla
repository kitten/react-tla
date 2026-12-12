---- MODULE DOMPluginContract ----
EXTENDS Sequences

(* Filtered events and wrappers without handlers emit no synthetic event. *)
Simple(event) ==
  CASE event.kind = "click" /\ event.button # 2 -> "click"
    [] event.kind = "focusin" -> "focus"
    [] event.kind = "scroll" -> "scroll"
    [] event.kind = "input" -> "input"
    [] OTHER -> "none"

Extract(event) ==
  LET simple == Simple(event)
      simpleQueue == IF simple # "none" /\ event.simpleListener
                     THEN <<simple>> ELSE <<>>
      changeQueue == IF event.kind = "input" /\ event.phase = "bubble"
                        /\ event.changed /\ event.changeListener
                     THEN <<"change">> ELSE <<>>
  IN simpleQueue \o changeQueue
====
