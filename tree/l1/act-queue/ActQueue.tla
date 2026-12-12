---- MODULE ActQueue ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea, ReactAct.js:29,269.
EXTENDS Naturals, Sequences
CONSTANTS Budget, MaxDepth
VARIABLES left, depth, pending, published, issued, waiting, draining
vars == <<left, depth, pending, published, issued, waiting, draining>>

Init == left = Budget /\ depth = 0 /\ pending = <<>> /\ published = <<>>
        /\ issued = <<>> /\ waiting = FALSE /\ draining = FALSE

Enter ==
  /\ ~draining /\ ~waiting
  /\ depth' = depth + 1
  /\ UNCHANGED <<left, pending, published, issued, waiting, draining>>
Enqueue ==
  /\ depth > 0 \/ draining
  /\ LET n == Len(issued) + 1
     IN pending' = Append(pending, n) /\ issued' = Append(issued, n)
  /\ UNCHANGED <<depth, published, waiting, draining>>
Exit(defer) ==
  /\ depth > 0 /\ ~waiting
  /\ waiting' = defer /\ depth' = IF defer THEN depth ELSE depth - 1
  /\ draining' = (~defer /\ depth = 1)
  /\ UNCHANGED <<left, pending, published, issued>>
Resolve ==
  /\ waiting /\ depth' = depth - 1
  /\ waiting' = FALSE /\ draining' = (depth = 1)
  /\ UNCHANGED <<left, pending, published, issued>>
FlushOne ==
  /\ draining /\ pending # <<>>
  /\ pending' = Tail(pending) /\ published' = Append(published, Head(pending))
  /\ UNCHANGED <<left, depth, issued, waiting, draining>>
Finish ==
  /\ draining /\ pending = <<>> /\ draining' = FALSE
  /\ UNCHANGED <<left, depth, pending, published, issued, waiting>>
Next ==
  \/ depth < MaxDepth /\ Enter
  \/ left > 0 /\ left' = left - 1 /\ Enqueue
  \/ \E defer \in BOOLEAN : Exit(defer)
  \/ Resolve \/ FlushOne \/ Finish
Spec == Init /\ [][Next]_vars

\* @ref LLP 0320#b1
FlushOutsideScope == draining => depth = 0 /\ ~waiting

\* @ref LLP 0320#b2
FIFOWork == published \o pending = issued
====
