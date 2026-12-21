----------------------- MODULE FlightAsyncDiagnostic -----------------------
EXTENDS Naturals

CONSTANTS SequenceModes, ReplayModes, ResultModes, Prefix, Fault
ASSUME /\ SequenceModes \subseteq BOOLEAN /\ SequenceModes # {}
       /\ ReplayModes \subseteq BOOLEAN /\ ReplayModes # {}
       /\ ResultModes \subseteq {"absent", "scalar", "empty"} /\ ResultModes # {}
       /\ Prefix \in Nat
       /\ Fault \in {"none", "skip charge", "early descriptor",
                      "lost successor", "await result", "await timer", "muted log"}

VARIABLES seq, replay, result, reserved, prefix, j, d, payload,
          ordinary, observed, logged, timer
profile == <<seq, replay, result>>
diagnostic == <<reserved, prefix, j, d, payload>>
effects == <<logged, timer>>
vars == <<profile, diagnostic, ordinary, observed, effects>>

HasResult == seq /\ result # "absent"
Empty == result = "empty"
Cost == 1 + Prefix + (IF HasResult THEN 1 ELSE 0) + (IF Empty THEN 1 ELSE 0)
Ready == ordinary /\ (~seq \/ d)

Init ==
  /\ seq \in SequenceModes /\ replay \in ReplayModes
  /\ result \in IF seq THEN ResultModes ELSE {"absent"}
  /\ reserved = 0 /\ prefix = 0 /\ j = FALSE /\ d = FALSE /\ payload = 0
  /\ ordinary = FALSE /\ observed = "none" /\ logged = FALSE /\ timer = FALSE

Reserve ==
  /\ seq /\ reserved = 0
  /\ reserved' = Cost - (IF HasResult /\ Fault = "skip charge" THEN 1 ELSE 0)
  /\ UNCHANGED <<profile, prefix, j, d, payload, ordinary, observed, effects>>

Prelude ==
  /\ reserved > 0 /\ prefix < Prefix
  /\ prefix' = prefix + 1
  /\ UNCHANGED <<profile, reserved, j, d, payload, ordinary, observed, effects>>

Descriptor ==
  /\ reserved > 0 /\ ~j /\ (prefix = Prefix \/ Fault = "early descriptor")
  /\ j' = TRUE
  /\ UNCHANGED <<profile, reserved, prefix, d, payload, ordinary, observed, effects>>

Attach ==
  /\ j /\ ~d /\ d' = TRUE
  /\ UNCHANGED <<profile, reserved, prefix, j, payload, ordinary, observed, effects>>

Result ==
  /\ HasResult /\ reserved > 0 /\ payload < 2
  /\ IF Empty /\ payload = 0
       THEN payload' = 1
       ELSE /\ ~(Empty /\ Fault = "lost successor")
            /\ payload' = 2
  /\ UNCHANGED <<profile, reserved, prefix, j, d, ordinary, observed, effects>>

Ordinary ==
  /\ ~ordinary /\ (~seq \/ d) /\ ordinary' = TRUE
  /\ UNCHANGED <<profile, diagnostic, observed, effects>>

Publish ==
  /\ Ready /\ observed = "none"
  /\ Fault # "await result" \/ ~HasResult \/ payload = 2
  /\ Fault # "await timer" \/ timer
  /\ observed' = "baseline scalar"
  /\ UNCHANGED <<profile, diagnostic, ordinary, effects>>

Log ==
  /\ j /\ (replay \/ Fault = "muted log") /\ ~logged
  /\ ~HasResult \/ payload = 2
  /\ logged' = TRUE
  /\ UNCHANGED <<profile, diagnostic, ordinary, observed, timer>>

Timer ==
  /\ ordinary /\ ~timer /\ timer' = TRUE
  /\ UNCHANGED <<profile, diagnostic, ordinary, observed, logged>>

Work == Reserve \/ Prelude \/ Descriptor \/ Attach \/ Result \/ Ordinary \/ Publish \/ Log \/ Timer

Done == observed # "none" /\ timer
        /\ (~seq \/ (d /\ (~HasResult \/ payload = 2) /\ (~replay \/ logged)))

Next == Work \/ (Done /\ UNCHANGED vars)
Spec == Init /\ [][Next]_vars

\* @ref LLP 0118#b2 @invariant INV-ASYNCRESERVE
Reservation ==
  /\ reserved > 0 => seq /\ reserved = Cost
  /\ reserved = 0 => prefix = 0 /\ ~j /\ ~d /\ payload = 0

\* @ref LLP 0118#b2 @invariant INV-ASYNCSUFFIX
SameEndpointSuffix ==
  Empty /\ payload = 1 => ENABLED (Result /\ Next /\ payload' = 2)

\* @ref LLP 0118#b3 @invariant INV-ASYNCDESCRIPTOR
DescriptorReady ==
  /\ j => prefix = Prefix
  /\ d => j

\* @ref LLP 0118#b4 @invariant INV-ASYNCVALUE
OrdinaryObservation ==
  /\ observed # "none" => Ready /\ observed = "baseline scalar"
  /\ Ready /\ observed = "none" => ENABLED (Publish /\ Next /\ observed' # "none")

\* @ref LLP 0118#b5 @invariant INV-ASYNCEFFECTS
Effects ==
  /\ logged => j /\ replay /\ (~HasResult \/ payload = 2)
  /\ j /\ replay /\ ~logged /\ (~HasResult \/ payload = 2) => ENABLED (Log /\ Next /\ logged')
  /\ ordinary /\ ~timer => ENABLED (Timer /\ Next /\ timer')

\* @ref LLP 0118#b5 @invariant INV-ASYNCDRAIN
CanDrain ==
  /\ ~ENABLED (Next /\ prefix' # prefix /\ prefix' # 1 + prefix)
  /\ ~ENABLED (Next /\ payload' # payload /\ payload' # (IF Empty /\ payload = 0 THEN 1 ELSE 2))
  /\ (~Done => ENABLED (Work /\ Next /\ vars' # vars))
  /\ (seq /\ reserved = 0 => ENABLED (Reserve /\ Next /\ reserved' = Cost))
  /\ (reserved > 0 /\ prefix < Prefix => ENABLED (Prelude /\ Next /\ prefix' = 1 + prefix))
  /\ (reserved > 0 /\ prefix = Prefix /\ ~j => ENABLED (Descriptor /\ Next /\ j'))
  /\ (j /\ ~d => ENABLED (Attach /\ Next /\ d'))
  /\ (HasResult /\ reserved > 0 /\ payload = 0 => ENABLED (Result /\ Next /\ payload' = (IF Empty THEN 1 ELSE 2)))
  /\ (~ordinary /\ (~seq \/ d) => ENABLED (Ordinary /\ Next /\ ordinary'))

\* @ref LLP 0118#b4
NoPendingResultWitness == ~(HasResult /\ observed # "none" /\ payload < 2 /\ ~timer)
=============================================================================
