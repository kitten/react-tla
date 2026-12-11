---- MODULE FlightOrdinaryTransport ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLES authored, supplied, received, ended, callbacks, producerPaid

vars == <<authored, supplied, received, ended, callbacks, producerPaid>>

Root == "root with child handle"
Value == "child value"
AuthoredError == "authored E: fixture-error"
Missing == "missing-slot rejection"

Init ==
  /\ authored \in {Value, AuthoredError}
  /\ supplied \in BOOLEAN
  /\ received = FALSE
  /\ ended = FALSE
  /\ callbacks = <<>>
  /\ producerPaid = FALSE

ReceiveChild ==
  /\ supplied /\ ~received /\ ~ended
  /\ received' = TRUE
  /\ UNCHANGED <<authored, supplied, ended, callbacks, producerPaid>>

End ==
  /\ ~ended /\ received = supplied
  /\ ended' = TRUE
  /\ UNCHANGED <<authored, supplied, received, callbacks, producerPaid>>

ServeRoot ==
  /\ callbacks = <<>>
  /\ callbacks' = <<Root>>
  /\ UNCHANGED <<authored, supplied, received, ended, producerPaid>>

ChildResult ==
  IF received /\ ~(Fault = "overwrite E at EOF" /\ ended /\ authored = AuthoredError)
    THEN authored
    ELSE IF Fault = "invent authored result" THEN authored ELSE Missing

ServeChild ==
  /\ Len(callbacks) = 1
  /\ received \/ ended
  /\ Fault # "omit missing callback" \/ received
  /\ callbacks' = IF Fault = "erase root callback"
                    THEN <<ChildResult>> ELSE Append(callbacks, ChildResult)
  /\ producerPaid' = (received \/ Fault = "credit missing slot")
  /\ UNCHANGED <<authored, supplied, received, ended>>

Next == ReceiveChild \/ End \/ ServeRoot \/ ServeChild

Spec == Init /\ [][Next]_vars
        /\ WF_vars(ReceiveChild) /\ WF_vars(End)
        /\ WF_vars(ServeRoot) /\ WF_vars(ServeChild)

Complete == Len(callbacks) = 2

\* @ref LLP 0290#b1 @invariant INV-ORDINARYCALLBACKS
CallbackHistory ==
  \/ callbacks = <<>>
  \/ callbacks = <<Root>>
  \/ /\ received
     /\ callbacks = <<Root, authored>>
  \/ /\ ended /\ ~supplied
     /\ callbacks = <<Root, Missing>>

\* @ref LLP 0290#b2 @invariant INV-ORDINARYDEBT
ProducerCredit ==
  producerPaid = (Complete /\ received)

\* @ref LLP 0290#b3
ProgramService == <>(ended /\ Complete)
====
