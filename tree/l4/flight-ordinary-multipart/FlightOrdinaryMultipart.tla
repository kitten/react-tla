-------------------- MODULE FlightOrdinaryMultipart --------------------
VARIABLES encoded, handedOff, result
vars == <<encoded, handedOff, result>>

Pending == [label |-> "", mediaType |-> "", bytes |-> <<>>]
Authored == [label |-> "sample", mediaType |-> "text/plain",
             bytes |-> <<104, 101, 108, 108, 111>>]

Init == /\ encoded = FALSE
        /\ handedOff = FALSE
        /\ result = Pending

Encode == /\ ~encoded
          /\ encoded' = TRUE
          /\ UNCHANGED <<handedOff, result>>

Handoff == /\ encoded /\ ~handedOff
           /\ handedOff' = TRUE
           /\ UNCHANGED <<encoded, result>>

Complete == /\ handedOff
            /\ result = Pending
            /\ result' = Authored
            /\ UNCHANGED <<encoded, handedOff>>

Next == Encode \/ Handoff \/ Complete
Spec == /\ Init /\ [][Next]_vars
        /\ WF_vars(Encode) /\ WF_vars(Handoff) /\ WF_vars(Complete)

\* @ref LLP 0296#b2 @invariant INV-MULTIPARTORDER
CompletionOrder == result # Pending => (encoded /\ handedOff)

\* @ref LLP 0296#b2 @invariant INV-MULTIPARTVALUE
PreservedValue == result \in {Pending, Authored}

\* @ref LLP 0296#b3
NormalCompletion == <> (result = Authored)
=========================================================================
