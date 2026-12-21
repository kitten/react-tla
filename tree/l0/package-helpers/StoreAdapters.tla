---- MODULE StoreAdapters ----
EXTENDS Naturals, Sequences
VARIABLES target, wrapper, step, value, entered, left, rendered
vars == <<target,wrapper,step,value,entered,left,rendered>>
Init ==
  /\ target \in {"server","client","native","modern"} /\ wrapper \in BOOLEAN
  /\ step = 0 /\ value = "" /\ entered = 0 /\ left = 0 /\ rendered = 0
Next ==
  /\ step < (IF target = "server" THEN 1 ELSE 4)
  /\ LET server == target = "server"
         n == step + 1
     IN /\ step' = n
        /\ value' = CASE server -> "0"
                      [] n <= 2 -> "1"
                      [] n = 3 -> "2"
                      [] OTHER -> ""
        /\ entered' = IF server THEN 0 ELSE 1
        /\ left' = IF n = 4 THEN 1 ELSE 0
        /\ rendered' = CASE server -> 1
                          [] n = 1 -> 2
                          [] n = 3 -> rendered + 1
                          [] OTHER -> rendered
  /\ UNCHANGED <<target,wrapper>>
Spec == Init /\ [][Next]_vars
Snapshot ==
  IF target = "server"
  THEN value = "0" /\ entered = 0 /\ left = 0 /\ rendered = 1
  ELSE /\ value = (<<"1","1","2","">>)[step]
       /\ entered = 1 /\ left = (IF step = 4 THEN 1 ELSE 0)
       /\ rendered = (<<2,2,3,3>>)[step]
AdapterTurn ==
  /\ target \in {"client","modern","native","server"} /\ wrapper \in BOOLEAN
  /\ (step = 0 => rendered = 0 /\ entered = 0 /\ left = 0 /\ value = "")
  /\ (ENABLED Next) = (step < (IF target = "server" THEN 1 ELSE 4))
  /\ ~ENABLED (Next /\ (step' # step + 1 \/ target' # target \/ wrapper' # wrapper))

\* @ref LLP 0431#b1
ShimFallback == ~wrapper => AdapterTurn /\ (step > 0 => Snapshot)
\* @ref LLP 0431#b2
SubscriptionBridge == wrapper => AdapterTurn /\ (step > 0 => Snapshot)
====
