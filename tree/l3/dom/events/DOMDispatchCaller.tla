---- MODULE DOMDispatchCaller ----
EXTENDS DOMDispatch
CallerInit == topology = "portal" /\ stop = "none" /\ Start
CallerNext == Next
CallerSpec == CallerInit /\ [][CallerNext]_vars

\* @ref LLP 0308#b1
CallerProgress ==
  /\ (CallerInit => index = 0 /\ queue = <<>> /\ log = <<>> /\ ~live
                    /\ currentTarget = "" /\ retained = <<>>)
  /\ topology = "portal" /\ stop = "none"
  /\ index \in 0..4 /\ nativeStop = 0 /\ ~syntheticStop
  /\ (ENABLED CallerNext) = (index < 4 \/ live)
  /\ ~ENABLED (CallerNext /\
       ~(IF ~live THEN Enter
         ELSE IF currentTarget # "" THEN Return
         ELSE IF queue # <<>> THEN Invoke ELSE Leave))
  /\ PhaseOrder /\ RootIsolation /\ EventLifetime
  /\ (index = 4 => ~live /\ Len(retained) = 2 /\
         log = <<[phase |-> "capture", target |-> "parent", wrapper |-> 2],
                 [phase |-> "capture", target |-> "target", wrapper |-> 2],
                 [phase |-> "bubble", target |-> "target", wrapper |-> 3],
                 [phase |-> "bubble", target |-> "parent", wrapper |-> 3]>>)
====
