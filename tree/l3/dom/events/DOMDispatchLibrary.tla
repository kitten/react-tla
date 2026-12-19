---- MODULE DOMDispatchLibrary ----
EXTENDS Naturals, Sequences
VARIABLES stop, pos, log
Dispatch == INSTANCE DOMDispatchContract
Path(container) == Dispatch!Route(container,"portal",<<"target","parent">>,{"root"},[root |-> <<"parent">>])
Order(i) == Dispatch!Handlers([path |-> Path(IF i \in {1,4} THEN "root" ELSE "portal"),
                               phase |-> IF i <= 2 THEN "capture" ELSE "bubble", direct |-> FALSE])
Init == stop \in {"none","native","synthetic"} /\ pos = 0 /\ log = <<>>
Next ==
  /\ pos < 4 /\ pos' = pos+1
  /\ LET last == IF stop = "none" THEN 0 ELSE 2
         tail == IF Dispatch!AllowedAfterStop(2,last,stop = "synthetic") THEN Order(2) ELSE <<Order(2)[1]>>
     IN log' = log \o (CASE pos' = 2 -> tail
                         [] pos' > 2 /\ ~Dispatch!AllowedAfterStop(pos',last,FALSE) -> <<>>
                         [] OTHER -> Order(pos'))
  /\ UNCHANGED stop
Spec == Init /\ [][Next]_<<stop,pos,log>>

\* @ref LLP 0308#b1 @ref LLP 0308#b2
PortalOrder ==
  /\ pos < 4 => ENABLED Next
  /\ pos = 4 => log = CASE stop = "synthetic" -> <<"parent">>
                         [] stop = "native" -> <<"parent","target">>
                         [] OTHER -> <<"parent","target","target","parent">>
====
