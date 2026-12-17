---- MODULE TraceAttachment ----
EXTENDS Naturals, Sequences
CONSTANT Observed
VARIABLE cursor
Start == cursor = 0
Step == /\ cursor < Len(Observed)
        /\ cursor' = cursor + 1

\* Each pair is a renderer and root. A standalone registration has root 0.
Expected ==
  << <<"register",1,0>>, <<"attach",1,0>>,
     <<"register",2,0>>, <<"attach",2,0>>,
     <<"register",3,0>>, <<"attach",3,0>>,
     <<"register",4,0>>, <<"unsupported",4,0>>,
     <<"initial",1,1>>, <<"initial",1,4>>, <<"initial",3,7>>,
     <<"remove",3,7>>, <<"remove",1,1>>, <<"remove",1,4>> >>

\* @ref LLP 0328#b7
Attachment ==
  /\ Len(Observed) = Len(Expected)
  /\ (cursor > 0 => Observed[cursor] = Expected[cursor])
====
