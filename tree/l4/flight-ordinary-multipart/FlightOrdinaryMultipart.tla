-------------------- MODULE FlightOrdinaryMultipart --------------------
VARIABLES encoded, handedOff, result
vars == <<encoded, handedOff, result>>

Init == /\ encoded = FALSE
        /\ handedOff = FALSE
        /\ result = "pending"

Encode == /\ ~encoded
          /\ encoded' = TRUE
          /\ UNCHANGED <<handedOff, result>>

Handoff == /\ encoded /\ ~handedOff
           /\ handedOff' = TRUE
           /\ UNCHANGED <<encoded, result>>

Complete == /\ handedOff
            /\ result = "pending"
            /\ result' = "authored"
            /\ UNCHANGED <<encoded, handedOff>>

Next == Encode \/ Handoff \/ Complete
Spec == /\ Init /\ [][Next]_vars
        /\ WF_vars(Encode) /\ WF_vars(Handoff) /\ WF_vars(Complete)

\* @ref LLP 0296#b2 @invariant INV-MULTIPARTORDER
CompletionOrder == result # "pending" => (encoded /\ handedOff)

\* @ref LLP 0296#b2 @invariant INV-MULTIPARTVALUE
PreservedValue == result \in {"pending", "authored"}

\* @ref LLP 0296#b3
NormalCompletion == <> (result = "authored")
=========================================================================
