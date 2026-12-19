---- MODULE DOMHostLibrary ----
EXTENDS Naturals, Sequences
VARIABLES view, pos
Host == INSTANCE DOMHostContract WITH host <- view, calls <- pos,
  Objects <- {}, Values <- {}, MaxCalls <- 0

Box == Host!Create("box","element","box","")
Finish == Host!Surface("finish","box","","","",FALSE)
Attach == Host!Edge("insert","box","","")
Word == <<Box, Finish, Host!Control("prepare"), Attach, Host!Control("reset"),
          Host!Control("prepare"), Host!Write("hide","box","element",""), Host!Control("reset")>>
Init == view = Host!Start /\ pos = 0
Next == pos < Len(Word) /\ Host!Offer(view,Word[pos+1],view') /\ pos' = pos+1
Spec == Init /\ [][Next]_<<view,pos>>

\* @ref LLP 0073#b7
ResetOutput ==
  /\ pos < Len(Word) => ENABLED Next
  /\ pos = 1 => ~Host!Allows(view,Box)
  /\ pos = 5 \/ pos = 8 =>
       /\ view.published.roots = <<"box">>
       /\ view.published.nodes["box"].display = (IF pos = 5 THEN "" ELSE "none")
====
