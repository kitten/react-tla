----------------------- MODULE FlightMixedCallbackPair ---------------------
EXTENDS FlightMixedCallbacks

VARIABLES pair, jobs, queue, results
Ids == 1..2
Sibling == CHOOSE j \in 1..Len(Program) : Owner(j) = 2 /\ Ordinal(j) = 1
Targets == <<1, IF pair = "alias" THEN SecondSite ELSE Sibling>>
Release(h) == IF h = 1 THEN YieldRow
              ELSE CASE Profile = "x-main" -> 1 [] Profile = "x-alt" -> 3
                     [] Profile = "X-main" -> 1 [] OTHER -> 1
IsReady(i, p) == LET h == Owner(Targets[i]) IN p[h] >= Release(h)
PairResult(i) ==
  IF Owner(Targets[i]) = 1 THEN <<FALSE, Payload, TRUE>>
  ELSE CASE Profile = "x-main" -> <<FALSE, "long", TRUE>>
         [] Profile = "x-alt" -> <<TRUE, "long", TRUE>>
         [] Profile = "X-main" -> <<FALSE, "21", TRUE>>
         [] OTHER -> <<TRUE, "undefined", FALSE>>

pairVars == <<pair, jobs, queue, results>>
all == <<vars, pairVars>>
PairInit ==
  /\ Init
  /\ pair \in IF Repeatable THEN {"compete", "alias"} ELSE {"compete"}
  /\ jobs = <<"idle", "idle">> /\ queue = <<>> /\ results = <<<<>>, <<>>>>

Caller == (Root \/ Issue \/ Attach \/ End) /\ UNCHANGED pairVars
WakeJob(i) == jobs[i] = "waiting" /\ IsReady(i, pos')
JobEntries(i) == IF WakeJob(i) THEN <<<<"J2", i>>>> ELSE <<>>
PairDispatch ==
  /\ Dispatch
  /\ jobs' = [i \in Ids |-> IF WakeJob(i) THEN "queued" ELSE jobs[i]]
  /\ queue' = queue \o JobEntries(1) \o JobEntries(2)
  /\ UNCHANGED <<pair, results>>
PairSchedule ==
  /\ \E i \in Ids :
       /\ jobs[i] = "idle" /\ (i = 1 \/ jobs[1] # "idle")
       /\ Targets[i] <= Len(selected)
       /\ jobs' = [jobs EXCEPT ![i] = "scheduled"]
       /\ queue' = Append(queue, <<"J1", i>>)
  /\ UNCHANGED <<vars, pair, results>>
PairJ1 ==
  /\ Len(queue) > 0 /\ Head(queue)[1] = "J1"
  /\ LET i == Head(queue)[2]
     IN /\ jobs' = [jobs EXCEPT ![i] = IF IsReady(i, pos) THEN "queued" ELSE "waiting"]
        /\ queue' = IF IsReady(i, pos) THEN Append(Tail(queue), <<"J2", i>>) ELSE Tail(queue)
  /\ UNCHANGED <<vars, pair, results>>
PairJ2 ==
  /\ Len(queue) > 0 /\ Head(queue)[1] = "J2"
  /\ LET i == Head(queue)[2]
     IN /\ jobs' = [jobs EXCEPT ![i] = "reacted"]
        /\ results' = [results EXCEPT ![i] = <<Key(Targets[i]), PairResult(i)>>]
  /\ queue' = Tail(queue)
  /\ UNCHANGED <<vars, pair>>

PairService == PairJ1 \/ PairJ2
PairNext == Caller \/ PairDispatch \/ PairSchedule \/ PairService
PairSafety == PairInit /\ [][PairNext]_all
PairFair == PairSafety
  /\ WF_all(Root /\ UNCHANGED pairVars) /\ WF_all(Issue /\ UNCHANGED pairVars)
  /\ WF_all(Attach /\ UNCHANGED pairVars) /\ WF_all(End /\ UNCHANGED pairVars)
  /\ WF_all(PairDispatch) /\ WF_all(PairSchedule) /\ WF_all(PairService)

\* @ref LLP 0156#b45
PairDelivery ==
  /\ Selection /\ Delivery
  /\ \A i \in Ids :
       LET h == IF i = 1 \/ pair = "alias" THEN 1 ELSE 2
           ready == IF h = 1 THEN Ready ELSE
                      IF Profile \in {"x-main", "X-main"} THEN pos[2] > 0 ELSE Closed(2)
           expected == IF h = 1 THEN <<FALSE, Payload, TRUE>>
                       ELSE CASE Profile = "x-main" -> <<FALSE, "long", TRUE>>
                              [] Profile = "x-alt" -> <<TRUE, "long", TRUE>>
                              [] Profile = "X-main" -> <<FALSE, "21", TRUE>>
                              [] OTHER -> <<TRUE, "undefined", FALSE>>
           pending == {k \in 1..Len(queue) : queue[k][2] = i}
       IN /\ jobs[i] \in {"idle", "scheduled", "waiting", "queued", "reacted"}
          /\ (jobs[i] # "idle") => Targets[i] <= Len(selected)
          /\ CASE jobs[i] = "scheduled" -> Cardinality(pending) = 1 /\ queue[CHOOSE k \in pending : TRUE][1] = "J1"
                [] jobs[i] = "queued" -> Cardinality(pending) = 1 /\ queue[CHOOSE k \in pending : TRUE][1] = "J2"
                [] OTHER -> pending = {}
          /\ (jobs[i] = "waiting") => ~ready
          /\ (jobs[i] \in {"queued", "reacted"}) => ready
          /\ IF jobs[i] = "reacted" THEN results[i] = <<<<h, 1>>, expected>> ELSE results[i] = <<>>
  /\ (pair = "alias" /\ jobs[2] = "reacted") => jobs[1] = "reacted"
  /\ IF jobs = <<"reacted", "reacted">>
     THEN (results[1] = results[2]) <=> (pair = "alias")
     ELSE TRUE

\* @ref LLP 0156#b45
PairCompleted == Completed /\ <>(jobs = <<"reacted", "reacted">>)

PairWitness == "off"
\* @ref LLP 0156#b45
PairWitnessExcluded ==
  CASE PairWitness = "compete-pending" -> ~(pair = "compete" /\ jobs = <<"waiting", "waiting">>)
    [] PairWitness = "first-wins" -> ~(pair = "compete" /\ jobs = <<"reacted", "waiting">>)
    [] PairWitness = "second-wins" -> ~(pair = "compete" /\ jobs = <<"waiting", "reacted">>)
    [] PairWitness = "alias-wake" -> ~(pair = "alias" /\ queue = <<<<"J2", 1>>, <<"J2", 2>>>>)
    [] PairWitness = "alias-late" -> ~(pair = "alias" /\ eof /\ jobs = <<"reacted", "scheduled">>)
    [] OTHER -> TRUE
=============================================================================
