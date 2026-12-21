---- MODULE FlightServerActions ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLES requests, effects, replies

vars == <<requests, effects, replies>>

Calls == {"a1", "a2", "b1"}
Caller(call) == IF call = "b1" THEN "b" ELSE "a"
Handlers == {"echo", "flip"}
Arguments == {0, 1}
Allowed(caller) == IF caller = "a" THEN Handlers ELSE {"echo"}

Result(handler, arg) == IF handler = "echo" THEN arg ELSE 1 - arg

Init ==
  /\ requests = [call \in Calls |-> <<>>]
  /\ effects = [call \in Calls |-> <<>>]
  /\ replies = [call \in Calls |-> <<>>]

Issue(call, handler, arg) ==
  /\ requests[call] = <<>>
  /\ handler \in Allowed(Caller(call))
  /\ requests' = [requests EXCEPT ![call] = <<handler, arg>>]
  /\ UNCHANGED <<effects, replies>>

Invoke(call) ==
  /\ requests[call] # <<>>
  /\ Len(effects[call]) < (IF Fault = "duplicate effect" THEN 2 ELSE 1)
  /\ effects' = [effects EXCEPT ![call] = Append(@, requests[call])]
  /\ UNCHANGED <<requests, replies>>

Deliver(call, origin) ==
  /\ replies[call] = <<>>
  /\ effects[call] # <<>>
  /\ effects[origin] # <<>>
  /\ origin = call \/ Fault = "crossed reply"
  /\ LET effect == effects[origin][1]
         arg == IF Fault = "wrong result" THEN 1 - effect[2] ELSE effect[2]
     IN replies' = [replies EXCEPT ![call] = <<origin, Result(effect[1], arg)>>]
  /\ UNCHANGED <<requests, effects>>

ForgetReply(call) ==
  /\ Fault = "forget reply"
  /\ replies[call] # <<>>
  /\ replies' = [replies EXCEPT ![call] = <<>>]
  /\ UNCHANGED <<requests, effects>>

Next ==
  \/ \E call \in Calls, handler \in Handlers, arg \in Arguments:
       Issue(call, handler, arg)
  \/ \E call \in Calls: Invoke(call)
  \/ \E call, origin \in Calls: Deliver(call, origin)
  \/ \E call \in Calls: ForgetReply(call)

Spec ==
  /\ Init /\ [][Next]_vars
  /\ \A call \in Calls:
       /\ WF_vars(Invoke(call))
       /\ (Fault # "unfair delivery" => WF_vars(Deliver(call, call)))

\* @ref LLP 0295#b1 @invariant INV-ACTIONCORRELATION
ReplyCorrelated ==
  /\ DOMAIN requests = {"a1", "a2", "b1"}
  /\ DOMAIN effects = DOMAIN requests /\ DOMAIN replies = DOMAIN requests
  /\ ~ENABLED (Next /\ \E i, j \in DOMAIN requests :
       /\ i # j
       /\ <<requests'[i], effects'[i], replies'[i]>> # <<requests[i], effects[i], replies[i]>>
       /\ <<requests'[j], effects'[j], replies'[j]>> # <<requests[j], effects[j], replies[j]>>)
  /\ \A call \in DOMAIN requests:
       /\ (requests[call] # <<>> => ~ENABLED (Next /\ requests'[call] # requests[call]))
       /\ (replies[call] # <<>> =>
            /\ requests[call] # <<>>
            /\ replies[call][1] = call)

\* @ref LLP 0295#b2 @invariant INV-ACTIONEFFECT
AuthorizedEffect ==
  \A call \in Calls:
    /\ (requests[call] = <<>> =>
         \A h \in (IF call = "b1" THEN {"echo"} ELSE {"echo", "flip"}), arg \in {0, 1} :
           ENABLED (Next /\ requests' = [requests EXCEPT ![call] = <<h, arg>>]
                         /\ UNCHANGED <<effects, replies>>))
    /\ (requests[call] # <<>> =>
         /\ requests[call][1] \in (IF call = "b1" THEN {"echo"} ELSE {"echo", "flip"})
         /\ requests[call][2] \in {0, 1}
         /\ (effects[call] = <<>> =>
              ENABLED (Next /\ Invoke(call) /\ effects'[call] = <<requests[call]>>
                            /\ UNCHANGED <<requests, replies>>)))
    /\ (effects[call] # <<>> /\ replies[call] = <<>> =>
         ENABLED (Next /\ Deliver(call, call) /\ replies'[call] # <<>>
                       /\ UNCHANGED <<requests, effects>>))
    /\ (effects[call] # <<>> => ~ENABLED (Next /\ effects'[call] # effects[call]))
    /\ Len(effects[call]) <= 1
    /\ effects[call] # <<>> =>
         /\ requests[call] # <<>>
         /\ effects[call][1] = requests[call]
    /\ replies[call] # <<>> => Len(effects[call]) = 1

\* @ref LLP 0295#b3 @invariant INV-ACTIONRESULT
CoherentResult ==
  \A call \in Calls:
    /\ replies[call] # <<>>
    /\ requests[call] # <<>>
    => replies[call][2] = (IF requests[call][1] = "echo" THEN requests[call][2]
                           ELSE IF requests[call][2] = 0 THEN 1 ELSE 0)

\* @ref LLP 0295#b4
IssuedCallDelivered ==
  \A call \in Calls: (requests[call] # <<>>) ~> (replies[call] # <<>>)

\* @ref LLP 0295#b3
StableSettlement ==
  [][\A call \in Calls: replies[call] # <<>> => replies'[call] = replies[call]]_vars

====
