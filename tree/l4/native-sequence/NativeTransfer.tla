---- MODULE NativeTransfer ----
EXTENDS NativeSequence, OrderedSequenceView

VARIABLE run
allVars == <<vars, run>>
Grants(k) == {i \in Ordinals(2) : Ready(k,i)}

\* A stream appends the effects performed so far. The iterator appends
\* the longest consecutive ready prefix, even for retained results.
Commit(s, log) ==
  LET i == Owner(s)
  IN IF CanPublish(s,2) /\ (iterator \/ i <= Len(log))
     THEN Record(s, i, IF iterator THEN Certificate[i] ELSE log[i])
     ELSE s
Reconcile(s, log) == Commit(Commit(Commit(s,log),log),log)

Start == Init /\ run = Empty
Transfer ==
  /\ Advance
  /\ run' = Reconcile(Grant(run,Grants(step')),effects')

Bridge == Start /\ [][Transfer]_allVars /\ WF_allVars(Transfer)

\* @ref LLP 0412#b3
NativePrefix ==
  /\ run.ready = Grants(step)
  /\ Len(run.log) = (IF step < 4 THEN 0 ELSE IF iterator /\ step = 4 THEN 2 ELSE 3)
  /\ (\A i \in DOMAIN run.log :
       /\ i \in run.ready /\ run.log[i] = <<i, Certificate[i]>>
       /\ (~iterator => effects[i] = run.log[i][2])
       /\ ((~late \/ step = 7) => slots[i] = run.log[i][2]))
  /\ (step = 7 => Completed(run,2) /\ Observation(run,2) =
        [items |-> <<slots[1],slots[2]>>, terminal |-> slots[3]])

\* @ref LLP 0412#b4
NativeDrain == <>(step = 7 /\ Completed(run,2))
====
