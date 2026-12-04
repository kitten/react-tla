---- MODULE ChildReconcileContract ----
EXTENDS Integers, Sequences, FiniteSets
CONSTANTS Keys, Kinds, MaxChildren
VARIABLE observation

\* A description is <<key, kind>>. A visible child is <<description, lifetime>>.
\* Lifetimes are caller-supplied, opaque names for component state.
Indices(xs) == 1..Len(xs)
Members(xs) == {xs[i] : i \in Indices(xs)}
Descriptions(xs) == [i \in Indices(xs) |-> xs[i][1]]
Lifetimes(xs) == [i \in Indices(xs) |-> xs[i][2]]
Unique(xs) == Cardinality(Members(xs)) = Len(xs)
SiblingList(xs) == Unique([i \in Indices(xs) |-> xs[i][1]])

Event(before, requested, visible, began, ended) ==
  [before |-> before, requested |-> requested, visible |-> visible, began |-> began, ended |-> ended]

Ordered(e) == Descriptions(e.visible) = e.requested
Continuity(e) ==
  /\ Unique(Lifetimes(e.visible))
  /\ Unique(e.began)
  /\ Members(e.began) = Members(Lifetimes(e.visible)) \ Members(Lifetimes(e.before))
  /\ \A old \in Members(e.before), child \in Members(e.visible):
       (old[1] = child[1]) <=> (old[2] = child[2])
Removal(e) ==
  /\ Unique(e.ended)
  /\ Members(e.ended) =
       {old[2] : old \in {c \in Members(e.before) : c[1] \notin Members(e.requested)}}

Allows(e) ==
  /\ SiblingList(Descriptions(e.before))
  /\ Unique(Lifetimes(e.before))
  /\ SiblingList(e.requested)
  /\ Ordered(e) /\ Continuity(e) /\ Removal(e)
Offer(e) == Allows(e) /\ observation' = e

\* Only the standalone explorer uses the constants.
Lists(bound, keys, kinds) ==
  UNION {[1..n -> (keys \X kinds)] : n \in 0..bound}
Samples == {xs \in Lists(MaxChildren, Keys, Kinds) : SiblingList(xs)}
Numbered(xs) == [i \in Indices(xs) |-> <<xs[i], i>>]
Example(before, requested) ==
  LET visible == [i \in Indices(requested) |->
    LET prior == {j \in Indices(before) : before[j][1] = requested[i]}
        life == IF prior = {} THEN Len(before) + i ELSE CHOOSE j \in prior : TRUE
    IN <<requested[i], life>>]
      retired == SelectSeq(before, LAMBDA c: c[1] \notin Members(requested))
      began == SelectSeq(Lifetimes(visible), LAMBDA t: t > Len(before))
  IN Event(before, requested, visible, began, Lifetimes(retired))

Init == observation = Event(<<>>, <<>>, <<>>, <<>>, <<>>)
Next ==
  /\ Init
  /\ \E old, requested \in Samples: Offer(Example(Numbered(old), requested))

\* @ref LLP 0025#b1
PublicOrder == Ordered(observation)
\* @ref LLP 0025#b2
PublicContinuity == Continuity(observation)
\* @ref LLP 0025#b3
PublicRemoval == Removal(observation)
====
