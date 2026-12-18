---- MODULE SchedulerEnvironmentCheck ----
EXTENDS QueueSearch
E == INSTANCE SchedulerEnvironment

\* Keep just the queue prefix of the independent search composition.
StartCheck == Init /\ ~form /\ ~early /\ policy = "new"
QueueStep == ~Finished /\ Next
Schedule == QueueStep /\ ticket' > ticket
Run == QueueStep /\ ticket' = ticket
QueueSpec == StartCheck /\ [][QueueStep]_vars /\ E!FairService(vars, Schedule, Run)
Snapshot == [staged |-> staged, shared |-> sharedPending, durable |-> durable]
\* @ref LLP 0456#b1
Reservations ==
  /\ (selected # {} =>
       LET live == {Kinds[i] : i \in {j \in Waiting : j < work.cut}}
       IN E!RootChoice(live, work.class, selected \ {work.class}, selected))
  /\ \A root \in Deferred : E!RootChoice(Deferred, root, {}, {root})
  /\ ~E!RootChoice({"d", Sync}, "d", {}, {"d"})
  /\ ~E!RootChoice({"d", Sync}, Sync, {"d"}, {Sync, "d"})
  /\ ~E!RootChoice({"d"}, "d", {"linked"}, Deferred)
  /\ ~E!RootChoice(Deferred, "d", {}, Deferred)
  /\ (Finished \/ ENABLED QueueStep)

\* @ref LLP 0456#b1
Transfers ==
  [][ /\ (Len(staged') < Len(staged) => E!Transfer(submitted, Snapshot, Snapshot', "transfer"))
      /\ (ticket' > ticket => E!Transfer(submitted, Snapshot, Snapshot', "read"))
      /\ submitted' = durable' \o sharedPending' \o staged'
    ]_vars

\* @ref LLP 0456#b2
Interruptions ==
  LET stage == IF interrupted[2] THEN "commit" ELSE interrupted[1]
      batch == [i \in 1..Width |-> i]
      frames == [i \in DOMAIN commits |->
        [owner |-> commits[i].owner, cut |-> commits[i].cut, ids |-> commits[i].ids]]
  IN Finished =>
       /\ E!Preemption(stage, batch, Urgent, canceled, frames)
       /\ ~E!Preemption(stage, batch, Urgent, canceled, [frames EXCEPT ![1].owner = 0])
       /\ ~E!Preemption(stage, batch, Urgent, canceled, [frames EXCEPT ![1].cut = 1])
       /\ ~E!Preemption(stage, batch, Urgent, {2}, frames)
       /\ ~E!Preemption(stage, batch, Urgent, canceled, [frames EXCEPT ![2].ids = batch])

\* @ref LLP 0456#b4
PublicationProgress ==
  \A id \in 1..Urgent :
    E!Progress(id \in Waiting, id \in DOMAIN durable, id \in receipts)
====
