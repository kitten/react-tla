---- MODULE FBClient ----
EXTENDS Naturals, Sequences

VARIABLES fork, dev, phase, result
vars == <<fork, dev, phase, result>>
Init ==
  /\ fork \in {"classic", "modern", "npm"} /\ dev \in BOOLEAN
  /\ phase = "start" /\ result = <<>>

FB == fork # "npm"
Classic == fork = "classic"
Type(present) == IF present THEN "function" ELSE "undefined"
Exports == [find |-> Type(Classic), handle |-> Type(FB), priority |-> Type(FB)]
Lookup ==
  LET warnings == IF Classic /\ dev THEN <<"render", "strict">> ELSE <<>>
  IN [matched |-> TRUE, empty |-> TRUE, detached |-> TRUE, diagnostics |-> warnings]
Dispatch(first) ==
  LET bubble == IF first THEN <<"first", "second">> ELSE <<"second">>
  IN IF FB THEN <<"capture">> \o bubble \o <<"prop", "window">> ELSE <<"prop">>

\* A and C run at the outer idle priority. B throws after queuing
\* a discrete update. D is outside the scope at ordinary priority.
\* The npm control uses a flush around B and schedules C afterwards.
Queue == IF FB THEN <<"A", "B", "C", "D">> ELSE <<"A", "B", "C">>
Published ==
  LET priorities == IF FB THEN <<"idle", "discrete", "idle", "default">>
                    ELSE <<"default", "discrete">>
      ready == SelectSeq(<<1, 2, 3, 4>>, LAMBDA i :
                 IF i \in DOMAIN priorities THEN priorities[i] # "idle" ELSE FALSE)
  IN [j \in DOMAIN ready |-> Queue[ready[j]]]
Step(from, to, value) == phase = from /\ phase' = to /\ result' = value
Next ==
  /\ UNCHANGED <<fork, dev>>
  /\ \/ Step("start", "exports", Exports)
     \/ Step("exports", "lookup", Lookup)
     \/ Step("lookup", "registered", Dispatch(TRUE))
     \/ Step("registered", "partial", Dispatch(FALSE))
     \/ Step("partial", "disposed", <<"prop">>)
     \/ Step("disposed", "sync", Published)
     \/ Step("sync", "settled", Queue)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0415#b1
FindDOMNode ==
  /\ phase = "exports" => result.find = (IF Classic THEN "function" ELSE "undefined")
  /\ phase = "lookup" =>
       /\ result.matched /\ result.empty /\ result.detached
       /\ result.diagnostics = (IF dev /\ Classic THEN <<"render", "strict">> ELSE <<>>)

\* @ref LLP 0415#b2
EventHandles ==
  /\ phase = "exports" => result.handle = (IF FB THEN "function" ELSE "undefined")
  /\ phase = "registered" =>
       result = (IF FB THEN <<"capture", "first", "second", "prop", "window">> ELSE <<"prop">>)
  /\ phase = "partial" =>
       result = (IF FB THEN <<"capture", "second", "prop", "window">> ELSE <<"prop">>)
  /\ phase = "disposed" => result = <<"prop">>

\* @ref LLP 0415#b3
PriorityScope ==
  /\ phase = "exports" => result.priority = (IF FB THEN "function" ELSE "undefined")
  /\ phase = "sync" => result = (IF FB THEN <<"B", "D">> ELSE <<"A", "B">>)
  /\ phase = "settled" => result = (IF FB THEN <<"A", "B", "C", "D">> ELSE <<"A", "B", "C">>)
====
