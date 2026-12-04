---- MODULE ChildReconcile ----
EXTENDS Integers, Sequences
CONSTANTS Keys, Kinds, MaxChildren
VARIABLE diff


Published ==
  [before |-> diff.before, requested |-> diff.requested,
   visible |-> diff.host, began |-> diff.mounts, ended |-> diff.deletions]
Contract == INSTANCE ChildReconcileContract WITH observation <- Published

Indices(xs) == 1..Len(xs)
IndexOf(xs, x) ==
  LET hits == {i \in Indices(xs) : xs[i] = x}
  IN IF hits = {} THEN 0 ELSE CHOOSE i \in hits : TRUE

\* Keyed lookup abstracts the equal-key prefix and remaining-key map.
Matches(old, requested) == [i \in Indices(requested) |-> IndexOf(old, requested[i])]
Places(matches, i) ==
  matches[i] = 0 \/ (\E j \in 1..(i-1): matches[j] > matches[i])
PlacementPlan(matches) == [i \in Indices(matches) |-> Places(matches, i)]
Tokens(old, matches) ==
  [i \in Indices(matches) |-> IF matches[i] = 0 THEN Len(old) + i ELSE matches[i]]
Unmatched(old, matches) ==
  {j \in Indices(old) : \A i \in Indices(matches): matches[i] # j}

Init ==
  diff = [phase |-> "idle", before |-> <<>>, requested |-> <<>>, host |-> <<>>,
          deletions |-> <<>>, mounts |-> <<>>, tokens |-> <<>>, placements |-> <<>>, cursor |-> 1]
Begin(old, requested) ==
  LET matches == Matches(old, requested)
      before == Contract!Numbered(old)
      stale == Unmatched(old, matches)
  IN diff' = [phase |-> "apply", before |-> before, requested |-> requested,
             host |-> SelectSeq(before, LAMBDA c: c[2] \notin stale),
             deletions |-> Contract!Lifetimes(SelectSeq(before, LAMBDA c: c[2] \in stale)),
             mounts |-> <<>>, tokens |-> Tokens(old, matches), placements |-> PlacementPlan(matches),
             cursor |-> 1]

\* Insert or relocate before the next stationary sibling, or append.
Put(xs, child, anchor) ==
  LET rest == SelectSeq(xs, LAMBDA c: c[2] # child[2])
      at == IF anchor = 0 THEN Len(rest)+1 ELSE IndexOf(Contract!Lifetimes(rest), anchor)
  IN SubSeq(rest, 1, at-1) \o <<child>> \o SubSeq(rest, at, Len(rest))
Apply ==
  /\ diff.cursor <= Len(diff.tokens)
  /\ LET i == diff.cursor
         anchors == {j \in (i+1)..Len(diff.tokens) : ~diff.placements[j]}
         anchor == IF anchors = {} THEN 0
                   ELSE diff.tokens[CHOOSE j \in anchors : \A k \in anchors: j <= k]
         child == <<diff.requested[i], diff.tokens[i]>>
     IN diff' = [diff EXCEPT !.cursor = i+1,
            !.host = IF diff.placements[i] THEN Put(diff.host, child, anchor) ELSE diff.host,
            !.mounts = IF child[2] > Len(diff.before) THEN Append(@, child[2]) ELSE @]
Finish ==
  /\ diff.cursor > Len(diff.tokens)
  /\ diff' = [diff EXCEPT !.phase = "published"]
Next ==
  \/ /\ diff.phase = "idle"
     /\ \E old, requested \in Contract!Samples: Begin(old, requested)
  \/ /\ diff.phase = "apply"
     /\ Apply \/ Finish

\* @ref LLP 0025#b1
OrderRefines == diff.phase = "published" => Contract!PublicOrder
\* @ref LLP 0025#b2
ContinuityRefines == diff.phase = "published" => Contract!PublicContinuity
\* @ref LLP 0025#b3
RemovalRefines == diff.phase = "published" => Contract!PublicRemoval
====
