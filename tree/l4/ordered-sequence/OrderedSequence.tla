---- MODULE OrderedSequence ----
EXTENDS OrderedSequenceView, FiniteSets

CONSTANTS MaxItems, Values, Budget, Fault
VARIABLES n, certificate, runs
vars == <<n, certificate, runs>>
Sides == {"left", "right"}

Init ==
  /\ n \in 0..MaxItems
  /\ certificate \in [Ordinals(n) -> Values]
  /\ runs = [side \in Sides |-> Empty]

Supply(side, s) ==
  \E batch \in SUBSET (Ordinals(n) \ s.ready):
    /\ batch # {}
    /\ Budget = 0 \/ Cardinality(batch) <= Budget
    /\ runs' = [runs EXCEPT ![side] = Grant(s, batch)]

Publish(side, s) ==
  LET i == Owner(s) IN
    /\ i \in Ordinals(n)
    /\ (CanPublish(s, n) \/ (Fault = "unready" /\ i \in Items(n)))
    /\ ~(Fault = "stall" /\ i = n+1)
    /\ LET j == IF Fault = "swap" /\ i = 1 /\ 2 \in s.ready /\ n >= 2
                  THEN 2 ELSE i
           value == IF (Fault = "unstable" /\ side = "right" /\ i = n+1)
                          \/ (Fault = "wrong" /\ i = 1)
                    THEN CHOOSE v \in Values : v # certificate[j]
                    ELSE certificate[j]
       IN runs' = [runs EXCEPT ![side] = Record(s, j, value)]

EarlyTerminal(side) ==
  /\ Fault = "early"
  /\ n+1 \in runs[side].ready
  /\ Owner(runs[side]) \in Items(n)
  /\ runs' = [runs EXCEPT ![side] = Record(@, n+1, certificate[n+1])]

Next ==
  /\ \E side \in Sides :
       LET s == runs[side] IN Supply(side, s) \/ Publish(side, s) \/ EarlyTerminal(side)
  /\ UNCHANGED <<n, certificate>>
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)

\* @ref LLP 0102#b1 @invariant INV-SEQUENCEOWNERSHIP
OrdinalPrefix ==
  \A side \in Sides :
    LET log == runs[side].log IN
      /\ Len(log) <= n+1
      /\ \A i \in 1..Len(log) : log[i][1] = i

\* @ref LLP 0102#b2 @invariant INV-SEQUENCEREADINESS
ItemReadiness ==
  \A side \in Sides :
    LET s == runs[side] IN
      \A i \in 1..Len(s.log) :
        s.log[i][1] \in Items(n) => s.log[i][1] \in s.ready

\* @ref LLP 0102#b3 @invariant INV-SEQUENCETERMINAL
TerminalAfterItems ==
  \A side \in Sides :
    LET s == runs[side] IN
      \A i \in 1..Len(s.log) :
        s.log[i][1] = n+1 => (i = n+1 /\ n+1 \in s.ready)

\* @ref LLP 0102#b4 @invariant INV-SEQUENCECERTIFICATE
CertifiedPrefix ==
  \A side \in Sides :
    LET log == runs[side].log IN
      /\ Len(log) <= n+1
      /\ \A i \in 1..Len(log) : log[i][2] = certificate[i]

\* @ref LLP 0102#b4 @invariant INV-SEQUENCEAGREEMENT
CompletedAgreement ==
  IF \A side \in Sides : Completed(runs[side], n)
  THEN Observation(runs["left"], n) = Observation(runs["right"], n)
  ELSE TRUE

\* @ref LLP 0102#b5
FixtureDrains == <>(\A side \in Sides : Completed(runs[side], n))
====
