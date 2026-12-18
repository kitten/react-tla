---- MODULE CacheObservations ----
EXTENDS Naturals, Sequences
CONSTANTS Tokens, Props
VARIABLES scenario, sample
C == INSTANCE CacheObservationEnvironment
M == INSTANCE MemoContract

Init == /\ scenario = "start" /\ sample = <<>>
Dependencies == {<<>>} \cup {<<x>> : x \in Tokens} \cup (Tokens \X Tokens)
Snapshot(deps, memo, callback, cell, current) ==
  [deps |-> deps, memo |-> memo, callback |-> callback, cell |-> cell, current |-> current]

Update ==
  \E old, new \in Dependencies, retained \in BOOLEAN :
    LET same == \A i \in DOMAIN old : old[i] = new[i]
        hit == retained /\ same
    IN /\ Len(old) = Len(new)
       /\ scenario' = "update"
       /\ sample' = [before |-> Snapshot(old,1,2,3,"written"),
                     after |-> Snapshot(new,IF hit THEN 1 ELSE 4,IF hit THEN 2 ELSE 5,
                                        IF retained THEN 3 ELSE 6,IF retained THEN "written" ELSE "empty"),
                     retained |-> retained]

MountRetry ==
  \E deps \in Dependencies :
    LET first == Snapshot(deps,1,2,3,"empty")
        retry == Snapshot(deps,4,5,6,"empty")
    IN /\ scenario' = "mount"
       /\ sample' = [attempt |-> first, retry |-> retry, publications |-> <<retry>>]

UpdateRetry ==
  \E old, new \in Dependencies :
    LET original == Snapshot(old,1,2,3,"written")
        attempt == Snapshot(new,4,5,3,"written")
    IN /\ Len(old) = Len(new) /\ old # new
       /\ scenario' = "restore"
       /\ sample' = [before |-> original, attempt |-> attempt, restored |-> original,
                     publications |-> <<original>>]

Comparison ==
  \E a, b \in Props, refChanged, work \in BOOLEAN, table \in [Props \X Props -> BOOLEAN] :
    LET replace == refChanged \/ ~table[<<a,b>>]
        observation == [calls |-> <<<<a,b>>>>, caught |-> FALSE,
                        rendered |-> replace \/ work, observed |-> IF replace THEN b ELSE a]
    IN /\ scenario' = "compare"
       /\ sample' = [previous |-> a, incoming |-> b, refChanged |-> refChanged,
                     work |-> work, table |-> table, observation |-> observation]

Fault ==
  \E a,b \in Props :
    /\ scenario' = "fault"
    /\ sample' = [previous |-> a, incoming |-> b,
                  observation |-> [calls |-> <<<<a,b>>,<<a,b>>>>, caught |-> TRUE,
                                   rendered |-> FALSE, observed |-> "fallback"]]

Next == scenario = "start" /\ (Update \/ MountRetry \/ UpdateRetry \/ Comparison \/ Fault)

\* @ref LLP 0455#b1
DependencyReuse ==
  scenario = "update" => C!Reuse(sample.before, sample.after, sample.retained)

\* @ref LLP 0455#b1
CommittedCell ==
  scenario = "update" => C!RefCell(sample.before, sample.after, sample.retained)

\* @ref LLP 0455#b2
DiscardedMount ==
  scenario = "mount" => C!Discard(sample.attempt, sample.retry, sample.publications)

\* @ref LLP 0455#b2
RestoredCommit ==
  scenario = "restore" => C!Restore(sample.before, sample.attempt, sample.restored, sample.publications)

\* @ref LLP 0455#b3
ComparatorResult ==
  scenario = "compare" => C!Compare(Props, sample.table, sample.previous, sample.incoming,
                                   sample.refChanged, sample.work, sample.observation)

\* @ref LLP 0455#b3
DefaultMemoAgreement ==
  IF scenario = "compare"
  THEN LET a == sample.previous
           b == sample.incoming
           seen == sample.observation
       IN sample.table[<<a,b>>] = (a = b) =>
            M!Props([label |-> a], [label |-> b], FALSE, sample.refChanged,
                    sample.work, seen.rendered, [label |-> seen.observed])
  ELSE TRUE

\* @ref LLP 0455#b4
ComparatorError ==
  scenario = "fault" => C!ComparatorFault(sample.previous, sample.incoming, sample.observation)
====
