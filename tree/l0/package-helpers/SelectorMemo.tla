---- MODULE SelectorMemo ----
EXTENDS Naturals, Sequences
VARIABLES shim, compare, step, id, count, key
vars == <<shim,compare,step,id,count,key>>
Init ==
  /\ shim \in BOOLEAN /\ compare \in BOOLEAN /\ step = 0
  /\ id = 0 /\ count = 0 /\ key = 0
Next ==
  /\ step < 5
  /\ LET n == step + 1
         same == n = 2
         nextKey == IF n < 4 THEN 1 ELSE 2
         reuse == same \/ (compare /\ nextKey = key)
     IN /\ step' = n /\ key' = nextKey
        /\ count' = IF same THEN count ELSE count + 1
        /\ id' = IF reuse THEN id ELSE count + 1
  /\ UNCHANGED <<shim,compare>>
Spec == Init /\ [][Next]_vars
\* @ref LLP 0431#b3
SelectionIdentity ==
  /\ compare \in BOOLEAN /\ shim \in BOOLEAN
  /\ (ENABLED Next) = (step < 5)
  /\ ~ENABLED (Next /\ (step' # step + 1 \/ shim' # shim \/ compare' # compare))
  /\ key = (<<0,1,1,1,2,2>>)[step + 1]
  /\ count = (<<0,1,1,2,3,4>>)[step + 1]
  /\ id = (IF compare THEN (<<0,1,1,1,3,3>>)[step + 1] ELSE count)
====
