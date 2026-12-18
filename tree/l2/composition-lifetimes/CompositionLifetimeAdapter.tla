---- MODULE CompositionLifetimeAdapter ----
EXTENDS Naturals, Sequences, FiniteSets
LOCAL TLCValues == INSTANCE TLC
LOCAL C == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {},
                                                MaxChildren <- 0, observation <- 0

\* @ref LLP 0471#b2
\* A retained parent, uniquely keyed descriptions, and a fresh integer range.
Install(before, requested, firstFresh) ==
  [i \in DOMAIN requested |->
    LET prior == {row \in C!Members(before) : row[1] = requested[i]}
        life == IF prior = {} THEN firstFresh + i - 1 ELSE (CHOOSE row \in prior : TRUE)[2]
    IN <<requested[i], life>>]

Lost(before, after) ==
  C!Lifetimes(SelectSeq(before, LAMBDA row : row[2] \notin C!Members(C!Lifetimes(after))))

Notice(before, requested, after) ==
  C!Event(before, requested, after, Lost(after, before), Lost(before, after))

Retire(retired, notice) == retired \cup C!Members(notice.ended)

\* @ref LLP 0471#b2
NoticeAtPublication(before, after, retired, nextRetired, notice) ==
  LET ended == C!Members(C!Lifetimes(before)) \ C!Members(C!Lifetimes(after))
  IN /\ notice.before = before
     /\ notice.visible = after
     /\ C!Members(notice.ended) = ended
     /\ nextRetired = retired \cup ended

\* @ref LLP 0471#b5
\* Epochs are independent of keys, positions, visibility and ref values.
HostName(birth) == TLCValues!ToString(birth)
NoHost == "clear"
SelectedHost(host, shown) == IF shown THEN host ELSE NoHost
====
