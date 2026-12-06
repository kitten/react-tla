------------------------ MODULE FlightDebugSideband ------------------------
EXTENDS Naturals

CONSTANTS Profiles, Depth, Fault
ASSUME /\ Profiles \subseteq {"inline", "omitted", "paired", "production"}
       /\ Profiles # {}
       /\ Depth \in Nat
       /\ Fault \in {"none", "one end", "skip dependency", "couple publication",
                     "require side", "production listens"}

VARIABLES profile, main, received, ready, mainEnd, sideEnd, closed, value, notice
vars == <<profile, main, received, ready, mainEnd, sideEnd, closed, value, notice>>

Paired == profile = "paired"
Diagnostic == profile \in {"paired", "inline"} /\ Depth > 0
ReadsSide == Paired \/ (Fault = "production listens" /\ profile = "production")
InputDepth == IF Diagnostic THEN Depth ELSE 0

Init ==
  /\ profile \in Profiles
  /\ main = 0 /\ received = 0 /\ ready = 0
  /\ mainEnd = FALSE /\ sideEnd = FALSE /\ closed = FALSE /\ value = FALSE /\ notice = FALSE

MainRow ==
  /\ main < 2 /\ main' = main + 1
  /\ UNCHANGED <<profile, received, ready, mainEnd, sideEnd, closed, value, notice>>

DebugRow ==
  /\ received < InputDepth
  /\ received' = received + 1
  /\ UNCHANGED <<profile, main, ready, mainEnd, sideEnd, closed, value, notice>>

Resolve ==
  /\ ready < received
  /\ ready' = ready + 1
  /\ UNCHANGED <<profile, main, received, mainEnd, sideEnd, closed, value, notice>>

EndMain ==
  /\ ~mainEnd /\ main = 2
  /\ profile = "inline" => received = InputDepth
  /\ mainEnd' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, sideEnd, closed, value, notice>>

EndSide ==
  /\ ReadsSide /\ ~sideEnd /\ received = InputDepth
  /\ sideEnd' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, closed, value, notice>>

Close ==
  /\ ~closed
  /\ IF Fault = "one end" /\ Paired
        THEN mainEnd \/ sideEnd
        ELSE mainEnd /\ (~ReadsSide \/ sideEnd)
  /\ closed' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, value, notice>>

PublishValue ==
  /\ ~value /\ main = 2
  /\ IF Diagnostic THEN ready = Depth \/ Fault = "skip dependency"
                    ELSE Fault # "require side"
  /\ value' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, closed, notice>>

PublishNotice ==
  /\ ~notice /\ Diagnostic /\ ready = Depth
  /\ (Fault = "couple publication" => value)
  /\ notice' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, closed, value>>

Next == MainRow \/ DebugRow \/ Resolve \/ EndMain \/ EndSide \/ Close
        \/ PublishValue \/ PublishNotice
Spec == Init /\ [][Next]_vars

\* @ref LLP 0095#b1 @invariant INV-ENDS
EndpointClose ==
  /\ sideEnd => Paired
  /\ closed => mainEnd /\ (~Paired \/ sideEnd)

\* @ref LLP 0095#b2 @invariant INV-SIDEBAND
Publication ==
  /\ ready <= received /\ received <= InputDepth
  /\ value => main = 2 /\ (~Diagnostic \/ ready = Depth)
  /\ notice => Diagnostic /\ ready = Depth

\* Check the independence of the enabled actions, not eventual scheduling.
\* @ref LLP 0095#b2
Independent ==
  /\ (~value /\ main = 2 /\ (~Diagnostic \/ ready = Depth))
     => ENABLED PublishValue
  /\ (~notice /\ Diagnostic /\ ready = Depth)
     => ENABLED PublishNotice

\* @ref LLP 0095#b3 @invariant INV-DRAIN
CanDrain == (closed /\ value /\ (~Diagnostic \/ notice)) \/ ENABLED Next
=============================================================================
