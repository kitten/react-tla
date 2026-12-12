---- MODULE FlightOrdinaryTransport ----
EXTENDS Naturals, Sequences

CONSTANT Fault
VARIABLES authored, supplied, received, ended, requested, callbacks, producerPaid,
          childService

vars == <<authored, supplied, received, ended, requested, callbacks, producerPaid,
          childService>>

Root == "root with child handle"
Value == "child value"
AuthoredError == "authored E: fixture-error"
Missing == "missing-slot rejection"
Witness == "none"

Init ==
  /\ authored \in {Value, AuthoredError}
  /\ supplied \in BOOLEAN
  /\ received = FALSE
  /\ ended = FALSE
  /\ requested = FALSE
  /\ callbacks = <<>>
  /\ producerPaid = FALSE
  /\ childService = "none"

AnswerChild(outcome, hasRow, service) ==
  /\ callbacks' = IF Fault = "erase root callback"
                    THEN <<outcome>> ELSE Append(callbacks, outcome)
  /\ producerPaid' = (hasRow \/ Fault = "credit missing slot")
  /\ childService' = service

KeepObservation == UNCHANGED <<callbacks, producerPaid, childService>>

ReceiveChild ==
  /\ supplied /\ ~received /\ ~ended
  /\ received' = TRUE
  /\ IF requested /\ ~(Fault = "defer pending callback until EOF")
        THEN AnswerChild(authored, TRUE, "receipt")
        ELSE KeepObservation
  /\ UNCHANGED <<authored, supplied, ended, requested>>

ChildResult ==
  IF received /\ ~(Fault = "overwrite E at EOF" /\ ended /\ authored = AuthoredError)
    THEN authored
    ELSE IF Fault = "invent authored result" THEN authored ELSE Missing

End ==
  /\ ~ended /\ received = supplied
  /\ ended' = TRUE
  /\ IF requested /\ childService = "none"
        /\ (Fault # "omit missing callback" \/ received)
        THEN AnswerChild(ChildResult, received, "end")
        ELSE KeepObservation
  /\ UNCHANGED <<authored, supplied, received, requested>>

ServeRoot ==
  /\ callbacks = <<>>
  /\ callbacks' = <<Root>>
  /\ UNCHANGED <<authored, supplied, received, ended, requested, producerPaid,
                 childService>>

RequestChild ==
  /\ callbacks = <<Root>> /\ ~requested
  /\ requested' = TRUE
  /\ IF received \/ ended
        THEN AnswerChild(ChildResult, received, "subscribe")
        ELSE KeepObservation
  /\ UNCHANGED <<authored, supplied, received, ended>>

Next == ReceiveChild \/ End \/ ServeRoot \/ RequestChild

Spec == Init /\ [][Next]_vars
        /\ WF_vars(ReceiveChild) /\ WF_vars(End)
        /\ WF_vars(ServeRoot) /\ WF_vars(RequestChild)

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

InlineServiceStep ==
  /\ (~received /\ received' /\ requested)
       => (Complete' /\ childService' = "receipt")
  /\ (~ended /\ ended' /\ requested /\ ~received)
       => (Complete' /\ childService' = "end")
  /\ (~requested /\ requested' /\ (received \/ ended))
       => (Complete' /\ childService' = "subscribe")

\* @ref LLP 0290#b4
InlineService == [][InlineServiceStep]_vars

\* @ref LLP 0290#b4
ExcludeWitness ==
  ~ (Complete /\ CASE Witness = "pending fulfillment" ->
                       authored = Value /\ childService = "receipt" /\ ~ended
                   [] Witness = "pending explicit E" ->
                       authored = AuthoredError /\ childService = "receipt" /\ ~ended
                   [] Witness = "pending missing" ->
                       ~received /\ childService = "end"
                   [] Witness = "retained explicit E" ->
                       authored = AuthoredError /\ received /\ ended /\ childService = "subscribe"
                   [] Witness = "late missing" ->
                       ~received /\ ended /\ childService = "subscribe"
                   [] OTHER -> FALSE)
====
