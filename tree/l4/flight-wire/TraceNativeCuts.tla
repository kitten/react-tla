---- MODULE TraceNativeCuts ----
EXTENDS Naturals, Sequences
CONSTANT Runs
VARIABLE idx
Start == idx \in DOMAIN Runs
Hold == UNCHANGED idx
R == Runs[idx]
Shared == R.profile = "shared"
Size == IF Shared THEN 243 ELSE 229

\* @ref LLP 0098#b6
DemandCut ==
  /\ R.profile \in {"shared","fresh","metadata"}
  /\ R.cut \in 0..(Size+1)
  /\ R.sync = (R.cut >= Size)
  /\ R.owners = IF Shared
     THEN <<1, IF R.cut >= 148 THEN 1 ELSE 0, 3, 4, IF R.cut >= 243 THEN 4 ELSE 0>>
     ELSE <<1,2,3>>

\* @ref LLP 0098#b6
FileFields ==
  /\ R.keyOrder = <<"dup","other","dup","dup">>
  /\ R.fileName = "blob"
  /\ R.inWindow
  /\ R.fileBytes = <<4,10,5>>
====
