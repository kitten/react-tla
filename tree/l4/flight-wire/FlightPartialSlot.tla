---- MODULE FlightPartialSlot ----
CONSTANT Fault
VARIABLE st

ActiveFault == Fault
Witness == "off"
None == "none"
Unread == [handle |-> None, outcome |-> None]
Roles == {"fulfilled", "intentional strong", "intentional weak"}

Init ==
  \E role \in Roles, experimental \in BOOLEAN, partial \in BOOLEAN,
     early \in BOOLEAN:
  \E cut \in (IF role = "fulfilled" THEN BOOLEAN ELSE {TRUE}):
    st = [role |-> role, experimental |-> experimental, partial |-> partial,
          early |-> early, cut |-> cut, queued |-> FALSE, received |-> FALSE, eof |-> FALSE,
          handle |-> None, status |-> None, retained |-> None,
          first |-> Unread, repeated |-> Unread]

Weak == st.experimental /\ st.role = "intentional weak"
Owed == st.role = "fulfilled"
MissingAtEOF == IF st.partial \/ Weak THEN "halted" ELSE "connection error"

Write ==
  /\ Owed /\ ~st.queued /\ ~st.eof
  /\ st' = [st EXCEPT !.queued = TRUE]

Receive ==
  /\ st.queued /\ ~st.received /\ ~st.eof
  /\ st' = [st EXCEPT !.received = TRUE, !.handle = "original",
                      !.status = "value 42"]

RetainEarly ==
  /\ st.early /\ ~st.eof /\ st.retained = None
  /\ st' = [st EXCEPT !.handle = "original", !.retained = "original",
                      !.status = IF st.received THEN "value 42" ELSE "pending"]

End ==
  /\ ~st.eof /\ (st.early => st.retained # None)
  /\ st.cut \/ st.received
  /\ st' = [st EXCEPT !.eof = TRUE,
            !.handle = IF ActiveFault = "replace at eof" /\ st.status = "pending"
                       THEN "replacement" ELSE @,
            !.status = IF st.status # "pending" THEN @
                       ELSE IF ActiveFault = "eof invents value" THEN "value 42"
                       ELSE MissingAtEOF]

FirstRead ==
  /\ st.eof /\ st.first = Unread
  /\ LET handle == IF st.handle = None THEN "original" ELSE st.handle
         status == IF st.handle # None THEN st.status
                   ELSE IF ActiveFault = "late weak rejects" /\ Weak /\ ~st.partial
                        THEN "connection error" ELSE MissingAtEOF
     IN st' = [st EXCEPT !.handle = handle, !.status = status,
                         !.first = [handle |-> handle, outcome |-> status]]

RepeatRead ==
  /\ st.first # Unread /\ st.repeated = Unread
  /\ ActiveFault # "omit repeat"
  /\ LET handle == IF ActiveFault = "recreate late handle" /\ ~st.early
                    /\ ~st.received THEN "replacement" ELSE st.handle
     IN st' = [st EXCEPT !.repeated = [handle |-> handle, outcome |-> st.status]]

Next == Write \/ Receive \/ RetainEarly \/ End \/ FirstRead \/ RepeatRead
Spec == Init /\ [][Next]_st
        /\ WF_st(Write) /\ WF_st(Receive)
        /\ WF_st(RetainEarly) /\ WF_st(End)
        /\ WF_st(FirstRead) /\ WF_st(RepeatRead)

ProgramEnded == st.repeated # Unread

Qualifies ==
  /\ ProgramEnded
  /\ IF Owed
     THEN IF ActiveFault = "count owed halt" THEN st.first.outcome # "connection error"
          ELSE st.first.outcome = "value 42"
     ELSE st.first.outcome = "halted"

\* @ref LLP 0273#b1
Retention ==
  /\ st.retained # None => st.handle = st.retained
  /\ st.first # Unread => st.first.handle = st.handle
  /\ ProgramEnded => st.repeated = st.first

\* @ref LLP 0273#b2
EOFPolicy ==
  /\ (st.status = "value 42") <=> st.received
  /\ st.eof /\ st.handle # None /\ ~st.received =>
       st.status = IF st.partial \/ (st.experimental /\ st.role = "intentional weak")
                   THEN "halted" ELSE "connection error"

\* @ref LLP 0273#b3
Qualification ==
  /\ Qualifies /\ Owed => st.received
  /\ ProgramEnded /\ st.received => Qualifies
  /\ ProgramEnded /\ ~Owed => (Qualifies <=> (st.partial \/ Weak))

\* @ref LLP 0273#b4
Service ==
  /\ TRUE ~> ProgramEnded
  /\ ~st.cut ~> Qualifies

\* @ref LLP 0273#b4
ExcludeWitness ==
  CASE Witness = "retained-owed-halt" ->
         ~(ProgramEnded /\ Owed /\ st.queued /\ st.early /\ ~Qualifies
                        /\ st.first.handle = st.retained /\ st.first.outcome = "halted")
    [] Witness = "late-weak-halt" ->
         ~(Qualifies /\ Weak /\ ~st.partial /\ ~st.early /\ st.retained = None)
    [] Witness = "late-ordinary-error" ->
         ~(ProgramEnded /\ ~Owed /\ ~Weak /\ ~st.partial /\ ~st.early
                        /\ st.first.outcome = "connection error")
    [] Witness = "received-before-eof" ->
         ~(Qualifies /\ Owed /\ ~st.cut /\ st.received)
    [] OTHER -> TRUE
====
