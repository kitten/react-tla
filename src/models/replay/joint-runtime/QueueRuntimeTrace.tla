---- MODULE QueueRuntimeTrace ----
EXTENDS QueueComposition

CONSTANTS Observations, Inspect
VARIABLE observed

\* The runtime is mounted before the first request. Its two bootstrap effect
\* cleanups are omitted, as are empty host bookkeeping and paint opportunities.
Evidence(public, private) == IF Inspect THEN public \o private ELSE public
Classes(set) == SelectSeq(<<"d", "sync">>, LAMBDA class: class \in set)
HasOwnerEvent(log, kind) ==
  \E i \in DOMAIN log : log[i] = Batch!Event(1, 1, kind)

\* Bounded queue view of a captured cut. The first skipped update fixes
\* the base; acknowledged entries after it survive as unconditional copies.
QueueView(cut, ids) ==
  LET skipped == {id \in 1..(cut - 1) : id \notin Ids(ids)}
      base == SelectSeq(ids, LAMBDA id: \A skippedId \in skipped : id < skippedId)
      rest == SelectSeq(SubSeq(P!Indices(cut - 1), Len(base) + 1, cut - 1),
                        LAMBDA id: skipped # {})
  IN <<ids, base, [i \in DOMAIN rest |->
      <<rest[i], IF rest[i] \in Ids(ids) THEN "none" ELSE Kinds[rest[i]]>>]>>

RuntimeNext ==
  CASE Len(submitted') > Len(submitted) ->
       LET id == Len(submitted')
           kind == Kinds'[id]
           pending == Pending' \ (IF committing THEN selected ELSE {})
       IN <<Evidence(<<"submit", id>>, <<kind, Classes(pending)>>)>>
    [] ticket' > ticket ->
       IF Inspect THEN <<<<"start", work'.class, ticket'>>>> ELSE <<>>
    [] ~yielded /\ yielded' ->
       LET view == CaptureSeal
       IN <<Evidence(<<"yield", screen, view.ids>>,
                     <<work.class>> \o QueueView(view.cut, view.ids) \o <<Classes(Pending)>>)>>
    [] work.stage = "paused" /\ work'.stage = "running" ->
       IF Inspect THEN <<<<"resume", work'.class, ticket'>>>> ELSE <<>>
    [] ~committing /\ committing' ->
       <<Evidence(<<"begin", screen, batchTicket'.values[1]>>,
                  <<work.class>> \o QueueView(seal.cut, seal.ids) \o <<seal.owner>>)>>
    [] Len(commits') > Len(commits) ->
       (IF HasOwnerEvent(callbacks', "layout-clean") THEN <<<<"layout-clean", screen>>>> ELSE <<>>)
       \o <<Evidence(<<"publish", batchScreen'.values[1], visible'.context>>,
                    <<screen, commits'[Len(commits')].owner>>)>>
    [] laidOut' > laidOut ->
       LET publication == commits[Len(commits)]
           frame == batchScreen.values[1]
           applied == SelectSeq(P!Indices(Len(submitted)), LAMBDA id: id \in visible.applied)
       IN <<Evidence(<<"layout", frame, applied>>,
                    QueueView(publication.cut, publication.ids) \o <<Classes(Pending)>>)>>
    [] owed > 0 /\ owed' = 0 ->
       (IF HasOwnerEvent(SubSeq(callbacks', Len(callbacks) + 1, Len(callbacks')), "passive-clean")
        THEN <<<<"passive-clean", commits[Len(commits) - 1].ids>>>> ELSE <<>>)
       \o <<<<"passive", batchScreen.values[1], screen>>>>
    [] OTHER -> <<>>

TraceInit == PilotInit /\ observed = 0 /\ policy = "empty" /\ ~early /\ ~form /\ hasPassive
TraceNext ==
  /\ JointHost /\ UNCHANGED app
  /\ (ticket' > ticket =>
         Lanes!RootChoice(Pending, work'.class, selected' \ {work'.class}, selected'))
  /\ LET rows == RuntimeNext
         last == observed + Len(rows)
     IN /\ last <= Len(Observations)
        /\ rows = SubSeq(Observations, observed + 1, last)
        /\ observed' = last

\* A counterexample is an existential witness. Mutations must exhaust with
\* no counterexample. CommitClear requires actual service of layout/passive.
WitnessAbsent ==
  ~(observed = Len(Observations) /\ Finished /\ CommitClear)

PrefixAbsent == observed # Len(Observations)
====
