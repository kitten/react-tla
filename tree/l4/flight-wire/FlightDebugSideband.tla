------------------------ MODULE FlightDebugSideband ------------------------
EXTENDS Naturals

CONSTANTS Profiles, Depth, Fault
ASSUME /\ Profiles \subseteq {"inline", "omitted", "paired", "paired-muted", "production"}
       /\ Profiles # {}
       /\ Depth \in Nat
       /\ Fault \in {"none", "one end", "skip dependency", "skip diagnostic",
                     "couple publication", "couple value", "require side",
                     "production listens", "replay muted"}

VARIABLES profile, main, received, ready, mainEnd, sideEnd, closeCalled, value, notice
vars == <<profile, main, received, ready, mainEnd, sideEnd, closeCalled, value, notice>>

Paired == profile \in {"paired", "paired-muted"}
HasDebug == Paired \/ profile = "inline"
ReadsSide == Paired \/ (Fault = "production listens" /\ profile = "production")

Shared == {"shared"} \X (1..Depth)
ValueOnly == {"value"} \X (1..Depth)
NoticeOnly == {"notice"} \X (1..Depth)
ValueGraph == IF HasDebug THEN Shared \cup ValueOnly ELSE {}
Replay == HasDebug /\ Depth > 0 /\ profile # "paired-muted"
NoticeGraph == IF Replay THEN Shared \cup NoticeOnly ELSE {}
\* Muting skips console initialization, not receipt of the emitted rows.
Input == IF HasDebug THEN Shared \cup ValueOnly \cup NoticeOnly ELSE {}

Parents(n) ==
  LET kind == n[1]
      i == n[2]
  IN (IF i > 1 THEN {<<kind, i - 1>>} ELSE {})
     \cup (IF kind # "shared" THEN {<<"shared", i>>} ELSE {})

Init ==
  /\ profile \in Profiles
  /\ main = 0 /\ received = {} /\ ready = {}
  /\ mainEnd = FALSE /\ sideEnd = FALSE /\ closeCalled = FALSE
  /\ value = FALSE /\ notice = FALSE

MainRow ==
  /\ main < 2 /\ main' = main + 1
  /\ UNCHANGED <<profile, received, ready, mainEnd, sideEnd, closeCalled, value, notice>>

DebugRow ==
  /\ \E n \in Input \ received: received' = received \cup {n}
  /\ UNCHANGED <<profile, main, ready, mainEnd, sideEnd, closeCalled, value, notice>>

Resolve ==
  /\ \E n \in ((ValueGraph \cup NoticeGraph) \cap received) \ ready:
       /\ Parents(n) \subseteq ready
       /\ ready' = ready \cup {n}
  /\ UNCHANGED <<profile, main, received, mainEnd, sideEnd, closeCalled, value, notice>>

EndMain ==
  /\ ~mainEnd /\ main = 2
  /\ profile = "inline" => received = Input
  /\ mainEnd' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, sideEnd, closeCalled, value, notice>>

EndSide ==
  /\ ReadsSide /\ ~sideEnd /\ received = Input
  /\ sideEnd' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, closeCalled, value, notice>>

EndThreshold == mainEnd /\ (~Paired \/ sideEnd)
CallClose ==
  /\ ~closeCalled
  /\ IF Fault = "one end" /\ Paired
        THEN mainEnd \/ sideEnd
        ELSE mainEnd /\ (~ReadsSide \/ sideEnd)
  /\ closeCalled' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, value, notice>>

ValueReady == main = 2 /\ ValueGraph \subseteq ready
NoticeReady == Replay /\ NoticeGraph \subseteq ready

PublishValue ==
  /\ ~value /\ main = 2
  /\ ValueGraph \subseteq ready \/ Fault = "skip dependency"
  /\ Fault # "require side" \/ HasDebug
  /\ Fault # "couple value" \/ ~Replay \/ notice
  /\ value' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, closeCalled, notice>>

PublishNotice ==
  /\ ~notice
  /\ NoticeReady \/ (Fault = "skip diagnostic" /\ Replay)
                  \/ (Fault = "replay muted" /\ profile = "paired-muted" /\ Depth > 0)
  /\ Fault # "couple publication" \/ value
  /\ notice' = TRUE
  /\ UNCHANGED <<profile, main, received, ready, mainEnd, sideEnd, closeCalled, value>>

Next == MainRow \/ DebugRow \/ Resolve \/ EndMain \/ EndSide \/ CallClose
        \/ PublishValue \/ PublishNotice
Spec == Init /\ [][Next]_vars

\* @ref LLP 0095#b1 @invariant INV-ENDS
EndpointClose ==
  /\ sideEnd => Paired
  /\ closeCalled => EndThreshold
  /\ (~mainEnd /\ main = 2 /\ (profile # "inline" \/ received = Input) => ENABLED (EndMain /\ Next /\ mainEnd'))
  /\ (Paired /\ ~sideEnd /\ received = Input => ENABLED (EndSide /\ Next /\ sideEnd'))
  /\ (EndThreshold /\ ~closeCalled) => ENABLED (CallClose /\ Next /\ closeCalled')

\* @ref LLP 0095#b2 @invariant INV-SIDEBAND
Publication ==
  /\ ready \subseteq received
  /\ received \subseteq Input
  /\ \A n \in ready: Parents(n) \subseteq ready
  /\ value => ValueReady
  /\ notice => NoticeReady

\* @ref LLP 0095#b2
Independent ==
  /\ ~ENABLED (Next /\ main' # main /\ main' # 1 + main)
  /\ (main < 2 => ENABLED (MainRow /\ Next /\ main' = 1 + main))
  /\ \A row \in Input \ received : ENABLED (Next /\ received' = received \cup {row})
  /\ \A row \in (received \cap (ValueGraph \cup NoticeGraph)) \ ready :
       Parents(row) \subseteq ready => ENABLED (Next /\ ready' = ready \cup {row})
  /\ (~value /\ ValueReady) => ENABLED (PublishValue /\ Next /\ value')
  /\ (~notice /\ NoticeReady) => ENABLED (PublishNotice /\ Next /\ notice')

\* Negated witnesses, checked separately by expecting a counterexample.
\* @ref LLP 0095#b2
NoValueFirst ==
  ~(profile = "paired" /\ Replay /\ value /\ ~notice /\ ~NoticeReady
    /\ ~mainEnd /\ ~sideEnd)

\* @ref LLP 0095#b2
NoNoticeFirst ==
  ~(profile = "paired" /\ Replay /\ notice /\ ~value /\ ~(ValueGraph \subseteq ready)
    /\ ~mainEnd /\ ~sideEnd)

\* @ref LLP 0095#b2
NoMutedCompletion ==
  ~(profile = "paired-muted" /\ Depth > 0 /\ value /\ ~notice /\ closeCalled)

\* @ref LLP 0095#b3 @invariant INV-DRAIN
CanDrain == (closeCalled /\ value /\ (~Replay \/ notice)) \/ ENABLED (Next /\ vars' # vars)
=============================================================================
