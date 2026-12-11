---- MODULE FlightJointProduction ----
EXTENDS Naturals, Sequences, FiniteSets, JointProductionWords

VARIABLES word, latePipe, program, piped, published, received, eof, ready, asked, ledger
vars == <<word, latePipe, program, piped, published, received, eof, ready, asked, ledger>>

Fault == "none"
Rows == JointProductionWords[word].rows
Role == JointProductionWords[word].role
TransportProfile == JointProductionWords[word].transport
Shared == TransportProfile = "shared"
Extended == TransportProfile \in {"control", "pressure"}
Pressure == TransportProfile = "pressure"
RootHome == JointProductionWords[word].home = "root"
N == Len(Rows)
Pos(kind) == CHOOSE r \in 1..N : Rows[r].kind = kind
Owner(kind) == Rows[Pos(kind)].id
ExtraSymbols == {r \in 1..N : Rows[r].kind \in {"long symbol", "short symbol"}}
SequenceRoles == Role # "none"
Calls == IF Role = "X" THEN 5..10 ELSE IF Role = "x" THEN 5..7 ELSE {}
Results == (2..4) \cup (IF Shared THEN {11} ELSE {})
Sites == {1} \cup Results \cup Calls
Ordinal(s) == IF s <= 7 THEN s - 4 ELSE s - 7
ReceivedRows == 1..received
Missing == <<0, "pending">>
Seen == {s \in Sites : ledger[s] # Missing}

Init ==
  /\ word \in 1..Len(JointProductionWords)
  /\ latePipe \in (IF Extended THEN {TRUE} ELSE BOOLEAN)
  /\ program \in (IF Extended THEN {"both early", "all late"}
                  ELSE IF Shared THEN {"both early", "results early", "calls early", "all late"}
                  ELSE IF SequenceRoles THEN {"results early", "calls early", "all late"}
                  ELSE {"results early", "all late"})
  /\ piped = ~latePipe
  /\ published = 0
  /\ received = 0
  /\ eof = FALSE
  /\ ready = {}
  /\ asked = IF program = "all late" THEN {} ELSE {1}
  /\ ledger = [s \in Sites |-> Missing]

Publish ==
  /\ published < N
  /\ published' = published + 1
  /\ UNCHANGED <<piped, received, eof, ready, asked, ledger>>

Attach ==
  /\ ~piped /\ published = N
  /\ piped' = TRUE
  /\ UNCHANGED <<published, received, eof, ready, asked, ledger>>

Receive ==
  /\ piped /\ received < N
  /\ (received < published \/ Fault = "unpublished")
  /\ received' = received + 1
  /\ UNCHANGED <<piped, published, eof, ready, asked, ledger>>

End ==
  /\ received = N /\ ~eof
  /\ eof' = TRUE
  /\ UNCHANGED <<piped, published, received, ready, asked, ledger>>

Groups == {{1}, Results} \cup (IF SequenceRoles THEN {Calls} ELSE {})
EarlyResults == program \in {"results early", "both early"}
EarlyCalls == program \in {"calls early", "both early"}
CanAsk(group) ==
  IF group = {1} THEN eof
  ELSE 1 \in Seen /\
    (eof \/ (IF group = Calls THEN EarlyCalls ELSE EarlyResults)
         \/ Fault = "late demand")

Demand(group) ==
  /\ group \cap asked = {}
  /\ CanAsk(group)
  /\ asked' = asked \cup group
  /\ UNCHANGED <<piped, published, received, eof, ready, ledger>>

FirstVisitor == IF Pos("result") < Pos("other") THEN "result" ELSE "other"
OtherVisitor == IF FirstVisitor = "result" THEN "other" ELSE "result"
SharedNeeds(kind) ==
  IF ~Shared THEN {}
  ELSE IF kind = FirstVisitor THEN {Pos("binary"), Pos("text")}
  ELSE {Pos(FirstVisitor)}

InitNeeds(r) ==
  CASE Pressure /\ r = Pos("result") /\ Fault = "ignore short symbol" ->
         Rows[r].need \ {Pos("short symbol")}
    [] Pressure /\ r = Pos("alias") /\ Fault = "wait for first result" ->
         Rows[r].need \cup {Pos("result")}
    [] Shared /\ r = Pos(OtherVisitor) /\ Fault = "ignore shared owner" ->
         Rows[r].need \ {Pos(FirstVisitor)}
    [] OTHER -> Rows[r].need

Initialize(r) ==
  /\ r \notin ready /\ (InitNeeds(r) \subseteq ready \/ Fault = "ignore dependency")
  /\ ready' = ready \cup {r}
  /\ UNCHANGED <<piped, published, received, eof, asked, ledger>>

Source(s) ==
  CASE s = 1 -> Pos("root")
    [] s \in {2, 3} -> Pos("result")
    [] s = 4 -> Pos("alias")
    [] s = 11 -> Pos("other")
    [] Ordinal(s) = 1 -> Pos("item")
    [] OTHER -> Pos("terminal")

CollectionHome == IF RootHome THEN "root" ELSE "result"
AliasHome == CHOOSE r \in Rows[Pos("alias")].need : TRUE

Payload(s) ==
  IF s <= 3 THEN
    <<IF s = 3 /\ Fault = "split result" THEN Owner("alias") ELSE Rows[Source(s)].id,
      Rows[Source(s)].kind>>
  ELSE IF s = 4 THEN
    <<IF Fault = "alias identity" THEN Owner("alias") ELSE Rows[AliasHome].id, "set">>
  ELSE IF s = 11 THEN <<Owner("other"), "other">>
  ELSE CASE Ordinal(s) = 1 ->
           <<IF Fault = "split retained item" /\ s = 8 THEN N + 1 ELSE Pos("item"), "item">>
         [] Ordinal(s) = 2 -> <<Owner("return"), "done">>
         [] OTHER -> <<0, "surplus">>

EarlySurplus(s) ==
  Fault = "early surplus" /\ s \in Calls /\ Ordinal(s) = 3 /\ s - 2 \in Seen

Grant(s) ==
  /\ s \in asked \ Seen
  /\ (Source(s) \in ready \/ EarlySurplus(s))
  /\ (s \notin Calls \/ Ordinal(s) = 1 \/ s - 1 \in Seen \/ EarlySurplus(s))
  /\ ledger' = [ledger EXCEPT ![s] = Payload(s)]
  /\ UNCHANGED <<piped, published, received, eof, ready, asked>>

Fixed == UNCHANGED <<word, latePipe, program>>
Transport == Fixed /\ (Publish \/ Attach \/ Receive \/ End)
Ask == Fixed /\ (\E group \in Groups : Demand(group))
Service == Fixed /\ ((\E r \in ReceivedRows : Initialize(r)) \/ (\E s \in Sites : Grant(s)))
Next == Transport \/ Ask \/ Service
Spec == Init /\ [][Next]_vars /\ WF_vars(Transport) /\ WF_vars(Ask)
  /\ (Fault # "unfair service" => WF_vars(Service))

(* @ref LLP 0249#b1 @invariant INV-JOINT-PRODUCTION-OWNERS *)
Owners ==
  /\ Pos("symbol") = 1
  /\ Owner("root") = 0 /\ Owner("symbol") = 1
  /\ Owner("result") = (IF RootHome THEN 4 ELSE 2)
  /\ Owner("alias") = Owner("result") + 1
  /\ Pos("root") < Pos("result") /\ Pos("result") < Pos("alias")
  /\ Owner("set") =
       (IF RootHome THEN 2 ELSE Owner("alias") + 1 +
          (IF SequenceRoles THEN 1 + (IF Pos("terminal") < Pos("result") THEN 1 ELSE 0) ELSE 0))
  /\ Owner("map") = Owner("set") + 1
  /\ Rows[Pos("set")].need = (IF RootHome THEN {} ELSE {Pos("root")})
  /\ Rows[Pos("map")].need =
       {Pos("set")} \cup (IF RootHome THEN {} ELSE {Pos("root")})
  /\ Rows[Pos("root")].need =
       {1} \cup (IF RootHome THEN {Pos("set"), Pos("map")} ELSE {})
           \cup (IF SequenceRoles THEN {Pos("start")} ELSE {})
  /\ Rows[Pos("result")].need =
       {1, Pos("root"), Pos("set")} \cup (IF RootHome THEN {} ELSE {Pos("map")})
         \cup (IF Extended THEN ExtraSymbols ELSE {}) \cup SharedNeeds("result")
  /\ Rows[Pos("alias")].need = {Pos(CollectionHome)}
  /\ \A r \in 1..N :
       /\ Rows[r].need \subseteq
            (1..(r - 1) \cup (IF Pressure /\ r = Pos("result") THEN ExtraSymbols ELSE {}))
       /\ Rows[r].end > (IF r = 1 THEN 0 ELSE Rows[r - 1].end)
       /\ \A t \in 1..(r - 1) :
            Rows[t].id = Rows[r].id =>
              Rows[t].kind \in {"start", "item"} /\ Rows[r].kind \in {"item", "terminal"}
  /\ IF SequenceRoles THEN
       /\ Owner("start") = Owner("alias") + 1 + (IF Shared THEN 1 ELSE 0)
       /\ Owner("item") = Owner("start") /\ Owner("terminal") = Owner("start")
       /\ Owner("return") = Owner("start") + 1 +
            (IF Extended THEN 7 ELSE IF Shared THEN 2 ELSE 0) +
            (IF ~RootHome /\ Pos("result") < Pos("terminal") THEN 2 ELSE 0)
       /\ Pos("return") + 1 = Pos("terminal")
       /\ Rows[Pos("item")].need = {Pos("start")}
       /\ Rows[Pos("terminal")].need = {Pos("start"), Pos("item"), Pos("return")}
     ELSE TRUE

(* @ref LLP 0249#b5 @invariant INV-JOINT-PRODUCTION-SHARED *)
SharedDefinitions ==
  IF ~Shared THEN TRUE ELSE
    /\ RootHome /\ Role = "X"
    /\ Owner("other") = Owner("alias") + 1
    /\ Owner("binary") = Owner("start") + 1
    /\ Owner("text") = Owner("binary") + 1
    /\ Pos("root") < Pos("binary")
    /\ Pos("binary") + 1 = Pos("text")
    /\ Pos("text") + 1 = Pos(FirstVisitor)
    /\ Pos(OtherVisitor) = Pos(FirstVisitor) + 1
    /\ Pos(OtherVisitor) < Pos("alias")
    /\ Rows[Pos("other")].need = SharedNeeds("other")
    /\ Rows[Pos("binary")].need = {} /\ Rows[Pos("text")].need = {}

(* @ref LLP 0249#b2 @invariant INV-JOINT-PRODUCTION-FIFO *)
FIFO ==
  /\ received <= published /\ published <= N
  /\ received > 0 => piped
  /\ latePipe /\ piped => published = N
  /\ eof => received = N
  /\ ready \subseteq ReceivedRows
  /\ \A r \in ready : Rows[r].need \subseteq ready

(* @ref LLP 0249#b3 @invariant INV-JOINT-PRODUCTION-SERVICE *)
ServiceRoles ==
  /\ 1 \notin asked => asked = {}
  /\ asked \ {1} # {} => 1 \in Seen
  /\ ~eof =>
       /\ program = "all late" => asked = {}
       /\ ~EarlyResults => asked \cap Results = {}
       /\ ~EarlyCalls => asked \cap Calls = {}
  /\ Seen \subseteq asked
  /\ \A s \in Seen :
       /\ Source(s) \in ready
       /\ s \in Calls /\ Ordinal(s) > 1 => s - 1 \in Seen

(* @ref LLP 0249#b3 @invariant INV-JOINT-PRODUCTION-IDENTITY *)
Observed ==
  /\ {2, 3} \subseteq Seen => ledger[2] = ledger[3]
  /\ 4 \in Seen => ledger[4] = <<Owner(CollectionHome), "set">>
  /\ {5, 8} \subseteq Seen => ledger[5] = ledger[8]
  /\ \A s \in Calls \cap Seen :
       CASE Ordinal(s) = 1 -> ledger[s] = <<Pos("item"), "item">>
         [] Ordinal(s) = 2 -> ledger[s] = <<Owner("return"), "done">>
         [] OTHER -> ledger[s] = <<0, "surplus">>

(* @ref LLP 0276#b2 @invariant INV-JOINT-PRESSURE-READINESS *)
PressureReadiness ==
  IF ~Extended THEN TRUE ELSE
    LET short == Pos("short symbol")
        first == Pos("result")
        second == Pos("alias")
    IN /\ IF Pressure
          THEN /\ first + 2 = second /\ second + 1 = short
               /\ ExtraSymbols \ (1..first) = {first + 1, short}
          ELSE ExtraSymbols \subseteq 1..(Pos("root") - 1)
       /\ Pressure /\ received = second =>
            /\ first \notin ready
            /\ InitNeeds(second) = {Pos("root")}

(* @ref LLP 0249#b4 *)
Finishes == <>(eof /\ Seen = Sites)
====
