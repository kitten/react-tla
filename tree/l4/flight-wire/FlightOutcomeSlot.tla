---- MODULE FlightOutcomeSlot ----
CONSTANT Fault
VARIABLE st

ActiveFault == Fault
Witness == "off"
None == "none"
Unread == [chunk |-> None, status |-> None]
Outcomes == {"value", "error"}
Entries == {"fulfilled", "rejected", "pending", "custom-pending",
            "weak-status", "suspended-node"}

Init ==
  \E entry \in Entries, experimental \in BOOLEAN, partial \in BOOLEAN,
     early \in BOOLEAN:
  \E retryResult \in (IF entry = "suspended-node" THEN Outcomes ELSE {None}):
    st = [entry |-> entry, experimental |-> experimental, partial |-> partial,
          early |-> early, retryResult |-> retryResult,
          marker |-> CASE entry = "suspended-node" -> "$L"
                       [] entry = "weak-status" /\ experimental -> "$w"
                       [] OTHER -> "$@",
          otherTask |-> TRUE, notice |-> None, gateAtNotice |-> FALSE,
          admitted |-> entry # "weak-status" \/ ~experimental,
          queued |-> IF entry = "rejected" THEN "error" ELSE None,
          received |-> None, eof |-> None,
          chunk |-> None, retained |-> None, status |-> None,
          first |-> Unread, repeated |-> Unread]

Open == st.eof = None
LiveWriter == st.admitted /\ st.queued = None
Ready == st.entry = "fulfilled" \/ st.notice \in Outcomes

FinishOther ==
  /\ Open /\ st.otherTask
  /\ st' = [st EXCEPT !.otherTask = FALSE]

Notify(result) ==
  /\ Open /\ st.notice = None
  /\ st.entry \notin {"fulfilled", "rejected"}
  /\ LET admits == st.admitted \/ st.otherTask \/ ActiveFault = "admit after gate"
     IN st' = [st EXCEPT !.notice = result, !.gateAtNotice = st.otherTask,
                         !.admitted = admits,
                         !.queued = IF admits /\ st.marker # "$L" /\ result = "error"
                                    THEN "error" ELSE @]

Write ==
  /\ Open /\ LiveWriter /\ Ready
  /\ st' = [st EXCEPT !.queued =
       CASE st.marker = "$L" /\ ActiveFault # "write wake outcome" -> st.retryResult
         [] st.entry = "fulfilled" -> "value"
         [] OTHER -> st.notice]

Receive ==
  /\ Open /\ st.queued \in Outcomes /\ st.received = None
  /\ ActiveFault # "omit receipt"
  /\ st' = [st EXCEPT !.received = st.queued, !.chunk = "target", !.status = st.queued]

RetainEarly ==
  /\ Open /\ st.early /\ st.retained = None
  /\ st' = [st EXCEPT !.retained = "target", !.chunk = "target",
                      !.status = IF st.received = None THEN "pending" ELSE st.received]

MissingAtEOF == IF st.partial \/ st.marker = "$w" THEN "halted" ELSE "connection-error"

End(kind) ==
  /\ Open /\ (st.early => st.retained # None)
  /\ IF kind = "drained"
     THEN ~st.otherTask /\ ~LiveWriter /\ st.received = st.queued
     ELSE st.received = None
  /\ st' = [st EXCEPT !.eof = kind,
                      !.status = IF st.status = "pending" THEN MissingAtEOF ELSE @]

Probe ==
  /\ ~Open /\ st.first = Unread
  /\ LET status == IF st.chunk = None
                   THEN IF ActiveFault = "late weak rejects" /\ st.marker = "$w"
                        THEN "connection-error" ELSE MissingAtEOF
                   ELSE st.status
     IN st' = [st EXCEPT !.chunk = "target", !.status = status,
                         !.first = [chunk |-> "target", status |-> status]]

Repeat ==
  /\ st.first # Unread /\ st.repeated = Unread
  /\ ActiveFault # "omit repeat"
  /\ st' = [st EXCEPT !.repeated =
       [chunk |-> IF ActiveFault = "rebind target" THEN "replacement" ELSE st.chunk,
        status |-> st.status]]

Drain == End("drained")
Cut == End("cut")
Next == FinishOther \/ (\E result \in Outcomes: Notify(result)) \/ Write
        \/ Receive \/ RetainEarly \/ Drain \/ Cut \/ Probe \/ Repeat
Spec == Init /\ [][Next]_st
        /\ WF_st(FinishOther) /\ WF_st(Write) /\ WF_st(Receive)
        /\ WF_st(RetainEarly) /\ WF_st(Drain) /\ WF_st(Probe) /\ WF_st(Repeat)

ProgramEnded == st.repeated # Unread
Qualifies ==
  /\ ProgramEnded
  /\ IF st.admitted
     THEN st.first.status \in Outcomes
          \/ (ActiveFault = "count owed halt" /\ st.first.status = "halted")
     ELSE ~st.otherTask /\ st.first.status = "halted"

\* @ref LLP 0282#b1
Writer ==
  /\ st.marker = CASE st.entry = "suspended-node" -> "$L"
                    [] st.experimental /\ st.entry = "weak-status" -> "$w"
                    [] OTHER -> "$@"
  /\ st.admitted <=> (st.marker # "$w" \/ (st.notice # None /\ st.gateAtNotice))
  /\ st.queued # None =>
       /\ st.admitted
       /\ st.queued = CASE st.entry = "suspended-node" -> st.retryResult
                         [] st.entry = "fulfilled" -> "value"
                         [] st.entry = "rejected" -> "error"
                         [] OTHER -> st.notice

\* @ref LLP 0282#b2
Receiver ==
  /\ st.received # None => st.received = st.queued
  /\ st.eof = "drained" => ~st.otherTask /\ ~LiveWriter /\ st.received = st.queued
  /\ st.retained # None => st.chunk = st.retained
  /\ st.first # Unread => st.first = [chunk |-> st.chunk, status |-> st.status]
  /\ ProgramEnded => st.repeated = st.first
  /\ st.chunk # None =>
       st.status = CASE st.received # None -> st.received
                      [] Open -> "pending"
                      [] st.partial \/ st.marker = "$w" -> "halted"
                      [] OTHER -> "connection-error"

\* @ref LLP 0282#b3
Qualification ==
  ProgramEnded =>
    (Qualifies <=> (st.received # None \/ (st.marker = "$w" /\ ~st.admitted /\ ~st.otherTask)))

\* @ref LLP 0282#b4
Service ==
  /\ ~Open ~> ProgramEnded
  /\ st.admitted /\ (Ready \/ st.queued # None) ~> (Qualifies \/ st.eof = "cut")
  /\ ~st.admitted /\ ~st.otherTask ~> Qualifies

\* @ref LLP 0282#b4
ExcludeWitness ==
  CASE Witness = "weak-admitted" ->
         ~(Qualifies /\ st.marker = "$w" /\ st.gateAtNotice /\ st.received \in Outcomes)
    [] Witness = "weak-dropped" ->
         ~(Qualifies /\ st.marker = "$w" /\ st.notice \in Outcomes /\ ~st.admitted)
    [] Witness = "lazy-retry-differs" ->
         ~(Qualifies /\ st.marker = "$L" /\ st.notice \in Outcomes
                     /\ st.received \in Outcomes /\ st.received # st.notice)
    [] Witness = "queued-owed-halt" ->
         ~(ProgramEnded /\ ~Qualifies /\ st.admitted /\ st.queued \in Outcomes
                        /\ st.eof = "cut" /\ st.first.status = "halted")
    [] OTHER -> TRUE
====
