---- MODULE FabricCompat ----
EXTENDS Naturals, Sequences

VARIABLES dev, phase, result
vars == <<dev, phase, result>>
Init == dev \in BOOLEAN /\ phase = "fresh" /\ result = <<>>
\* Child allocated first, then parent. The tag allocator survives stop.
Tags(start) == <<start + 2, start>>
Delivery ==
  [commands |-> << <<2, "select", 1, 2>>, <<4, "focus">> >>,
   warnings |-> IF dev THEN <<"dispatchCommand", "sendAccessibilityEvent">> ELSE <<>>,
   contains |-> IF dev THEN <<TRUE, FALSE>> ELSE "throws"]
Step(from, to, view) == phase = from /\ phase' = to /\ result' = view
Next ==
  /\ UNCHANGED dev
  /\ \/ Step("fresh", "mounted", [root |-> TRUE, tags |-> Tags(2), value |-> 1, instances |-> 2])
     \/ Step("mounted", "commands", Delivery)
     \/ Step("commands", "updated", [same |-> TRUE, cloned |-> TRUE, value |-> 2, instances |-> 2])
     \/ Step("updated", "stopped", [empty |-> TRUE, detached |-> TRUE, gone |-> TRUE])
     \/ Step("stopped", "restarted", [fresh |-> TRUE, value |-> 1, tags |-> Tags(6)])
Spec == Init /\ [][Next]_vars

\* @ref LLP 0424#b1
PublicInstances ==
  /\ phase = "mounted" =>
       /\ result.tags = <<4, 2>> /\ result.root /\ result.value = 1 /\ result.instances = 2
  /\ phase = "updated" =>
       /\ result.same /\ result.cloned /\ result.value = 2 /\ result.instances = 2
\* @ref LLP 0424#b2
CommandTargets ==
  phase = "commands" =>
    /\ result.commands = << <<2, "select", 1, 2>>, <<4, "focus">> >>
    /\ result.warnings = (IF dev THEN <<"dispatchCommand", "sendAccessibilityEvent">> ELSE <<>>)
    /\ result.contains = (IF dev THEN <<TRUE, FALSE>> ELSE "throws")
\* @ref LLP 0424#b3
SurfaceRestart ==
  /\ phase = "stopped" => result.empty /\ result.detached /\ result.gone
  /\ phase = "restarted" => result.fresh /\ result.value = 1 /\ result.tags = <<8, 6>>
====
