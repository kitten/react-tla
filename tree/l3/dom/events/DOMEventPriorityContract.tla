---- MODULE DOMEventPriorityContract ----

Classify(kind) ==
  CASE kind \in {"click", "input", "keydown"} -> "sync"
    [] kind \in {"mousemove", "scroll", "pointermove"} -> "continuous"
    [] OTHER -> "default"

(* The synchronous wrapper overrides the ambient priority for discrete
   and continuous input. Default uses normal priority resolution. *)
UpdateClass(kind, ambient) ==
  IF Classify(kind) # "default" \/ ambient = "none"
  THEN Classify(kind) ELSE ambient

====
