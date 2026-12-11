---- MODULE FlightAcceptedAbort ----
EXTENDS Naturals, Sequences, FiniteSets

CONSTANT Fault
Slots == 1..3
KeptSlot == 1
Scalar == 42
ReasonId == 0
Digest == "public-mixed-abort-fixture"
Modes == {"development", "production"}
AbortOutcome(mode) ==
  <<ReasonId, Digest,
    IF mode = "development" THEN "authored render abort" ELSE "redacted production message">>
Result(slot, owner, terminal, payload) == <<slot, owner, terminal, payload>>
Entries(word) == {word[i] : i \in 1..Len(word)}

VARIABLES accepted, terminal, units, pub, recv, installed, grants, demands, answers, closed, mode
vars == <<accepted, terminal, units, pub, recv, installed, grants, demands, answers, closed, mode>>

Definition == <<ReasonId, ReasonId, "definition", AbortOutcome(mode)>>
Cancelled == {s \in Slots : terminal[s] = "cancelled"}
Expected(s) ==
  Result(s, s, terminal[s], IF terminal[s] = "kept" THEN Scalar ELSE ReasonId)
ExpectedAnswer(s) ==
  <<s, terminal[s], IF s \in Cancelled THEN AbortOutcome(mode) ELSE Scalar>>
DefinitionDue == Cancelled # {} /\ Definition \notin Entries(pub)
Unpublished == {s \in Slots : \A r \in Entries(pub): r[1] # s}

Init ==
  /\ mode \in Modes
  /\ accepted = FALSE
  /\ terminal = [s \in Slots |-> "outstanding"]
  /\ units = Cardinality(Slots)
  /\ pub = <<>> /\ recv = <<>>
  /\ installed = FALSE
  /\ grants = {} /\ demands = {}
  /\ answers = [s \in Slots |-> <<>>]
  /\ closed = FALSE

Prepare(s) ==
  /\ ~accepted /\ s = KeptSlot /\ terminal[s] = "outstanding"
  /\ terminal' = [terminal EXCEPT ![s] = "kept"]
  /\ UNCHANGED <<accepted, units, pub, recv, installed, grants, demands, answers, closed>>

AcceptAbort ==
  /\ ~accepted /\ terminal[KeptSlot] = "kept"
  /\ accepted' = TRUE
  /\ terminal' = [s \in Slots |->
       IF terminal[s] = "outstanding" \/ Fault = "overwrite prepared"
       THEN "cancelled" ELSE terminal[s]]
  /\ units' = IF Cancelled' = {} \/ Fault = "omit definition charge"
              THEN units ELSE units + 1
  /\ UNCHANGED <<pub, recv, installed, grants, demands, answers, closed>>

PublishDefinition ==
  /\ DefinitionDue
  /\ pub' = Append(pub, Definition)
  /\ units' = units - 1
  /\ UNCHANGED <<accepted, terminal, recv, installed, grants, demands, answers, closed>>

PublishResult(s) ==
  /\ s \in Unpublished /\ terminal[s] # "outstanding"
  /\ (s \in Cancelled => ~DefinitionDue \/ Fault = "definition after use")
  /\ pub' = Append(pub, IF Fault = "foreign owner" /\ s \in Cancelled
                        THEN Result(s, ReasonId, terminal[s], ReasonId) ELSE Expected(s))
  /\ units' = units - 1
  /\ UNCHANGED <<accepted, terminal, recv, installed, grants, demands, answers, closed>>

Receive ==
  /\ Len(recv) < Len(pub)
  /\ recv' = Append(recv, pub[IF Fault = "lifo" THEN Len(pub) ELSE Len(recv) + 1])
  /\ UNCHANGED <<accepted, terminal, units, pub, installed, grants, demands, answers, closed>>

InstallDefinition ==
  /\ Definition \in Entries(recv) /\ ~installed
  /\ installed' = TRUE
  /\ UNCHANGED <<accepted, terminal, units, pub, recv, grants, demands, answers, closed>>

Ready(s) ==
  /\ terminal[s] # "outstanding"
  /\ Expected(s) \in Entries(recv)
  /\ (s \in Cancelled => installed)

Grant(s) ==
  /\ s \notin grants
  /\ (Ready(s)
      \/ (Fault = "skip installation" /\ s \in Cancelled /\ Expected(s) \in Entries(recv))
      \/ (Fault = "skip slot receipt" /\ s \in Cancelled /\ installed))
  /\ grants' = grants \cup {s}
  /\ UNCHANGED <<accepted, terminal, units, pub, recv, installed, demands, answers, closed>>

Demand(s) ==
  /\ s \notin demands
  /\ demands' = demands \cup {s}
  /\ UNCHANGED <<accepted, terminal, units, pub, recv, installed, grants, answers, closed>>

Owed(s) == s \in demands \cap grants /\ answers[s] = <<>>

Serve(s) ==
  LET rows == {r \in Entries(recv) : r[1] = s}
      row == CHOOSE r \in rows: TRUE
      definitions == {r \in Entries(recv) : r[1] = row[4] /\ r[3] = "definition"}
      payload == IF row[3] = "kept" THEN row[4]
                 ELSE (CHOOSE r \in definitions: TRUE)[4]
  IN /\ Owed(s) /\ rows # {}
     /\ answers' = [answers EXCEPT ![s] =
          IF Fault = "wrong answer" THEN <<s, "kept", 0>>
          ELSE <<row[2], row[3], payload>>]
     /\ UNCHANGED <<accepted, terminal, units, pub, recv, installed, grants, demands, closed>>

Close ==
  /\ ~closed /\ accepted /\ units = 0 /\ recv = pub
  /\ closed' = TRUE
  /\ grants' = IF Fault = "close grants" THEN Slots ELSE grants
  /\ UNCHANGED <<accepted, terminal, units, pub, recv, installed, demands, answers>>

Next ==
  /\ UNCHANGED mode
  /\ \/ AcceptAbort \/ PublishDefinition \/ Receive \/ InstallDefinition \/ Close
     \/ \E s \in Slots: Prepare(s) \/ PublishResult(s) \/ Grant(s) \/ Demand(s) \/ Serve(s)

Spec ==
  /\ Init /\ [][Next]_vars
  /\ WF_vars(PublishDefinition /\ UNCHANGED mode)
  /\ (Fault # "undelivered" => WF_vars(Receive /\ UNCHANGED mode))
  /\ WF_vars(InstallDefinition /\ UNCHANGED mode)
  /\ \A s \in Slots:
       /\ WF_vars((accepted /\ PublishResult(s)) /\ UNCHANGED mode)
       /\ (Fault # "ungranted" => WF_vars(Grant(s) /\ UNCHANGED mode))
       /\ (Fault # "unserved" => WF_vars(Serve(s) /\ UNCHANGED mode))

\* @ref LLP 0264#b2
CutPreserves ==
  [][(accepted => UNCHANGED <<accepted, terminal>>) /\
      ((~accepted /\ accepted') =>
       /\ terminal' = [s \in Slots |->
            IF terminal[s] = "outstanding" THEN "cancelled" ELSE terminal[s]]
       /\ UNCHANGED <<pub, recv, installed, grants, demands, answers, closed>>)]_vars

\* @ref LLP 0264#b2 @invariant INV-ABORTOWNERS
OriginalOwners ==
  /\ \A r \in Entries(pub) \ {Definition}:
       r[1] \in Slots /\ r = Expected(r[1]) /\ terminal[r[1]] # "outstanding"
  /\ Cardinality({pub[i][1] : i \in 1..Len(pub)}) = Len(pub)
  /\ (accepted => Cancelled = Slots \ {KeptSlot} /\ terminal[KeptSlot] = "kept")

\* @ref LLP 0264#b3 @invariant INV-ABORTCHARGE
OutputAccounting ==
  /\ units = Cardinality(Unpublished) + (IF DefinitionDue THEN 1 ELSE 0)
  /\ (Definition \in Entries(pub) => Cancelled # {})

\* @ref LLP 0264#b3 @invariant INV-ABORTPREFIX
DefinitionAndPrefix ==
  /\ recv = SubSeq(pub, 1, Len(recv))
  /\ Len(recv) <= Len(pub)
  /\ \A i \in 1..Len(pub):
       pub[i][1] \in Cancelled => Definition \in Entries(SubSeq(pub, 1, i - 1))
  /\ (installed => Definition \in Entries(recv))
  /\ (closed => accepted /\ units = 0 /\ recv = pub)

\* @ref LLP 0264#b4 @invariant INV-ABORTGRANT
GrantRequiresReceipt == \A s \in grants: Ready(s)

\* @ref LLP 0264#b4 @invariant INV-ABORTANSWER
IssuedAnswers ==
  \A s \in Slots:
    answers[s] # <<>> => s \in demands \cap grants /\ answers[s] = ExpectedAnswer(s)

\* @ref LLP 0264#b4
CloseIsSilent ==
  [][closed' # closed =>
       UNCHANGED <<accepted, terminal, units, pub, recv, installed, grants, demands, answers>>]_vars

\* @ref LLP 0264#b5
OwedService == \A s \in Slots: Owed(s) ~> (answers[s] # <<>>)

\* @ref LLP 0264#b5
ReceivedService ==
  \A s \in Slots:
    (s \in demands /\ Expected(s) \in Entries(recv) /\
       (s \in Cancelled => Definition \in Entries(recv))) ~> (answers[s] # <<>>)

\* @ref LLP 0264#b5
PostCloseService ==
  \A s \in Slots: (closed /\ s \in demands) ~> (answers[s] # <<>>)

\* @ref LLP 0264#b5
AcceptedDelivery ==
  accepted ~> (units = 0 /\ recv = pub)

====
