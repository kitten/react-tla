---- MODULE LifetimeEnvironment ----
EXTENDS Naturals, Sequences, FiniteSets
C == INSTANCE ChildReconcileContract WITH Keys <- {}, Kinds <- {}, MaxChildren <- 0, observation <- 0
S == INSTANCE SuspenseContract WITH Identities <- {}, observation <- 0

\* @ref LLP 0452#b1
NoKey == [present |-> FALSE, value |-> ""]
Key(value) == [present |-> TRUE, value |-> value]
Child(key, kind, token) == [key |-> key, kind |-> kind, token |-> token]
Hole == Child(NoKey, "hole", 0)
Frame(parent, target, single, children) ==
  [parent |-> parent, target |-> target, single |-> single, children |-> children]
Rows(f) == SelectSeq(f.children, LAMBDA c : c.kind # "hole")
Live(frame) == {frame.children[i].token : i \in DOMAIN frame.children} \ {0}
Valid(f) ==
  /\ (f.single => Len(f.children) = 1 /\ f.children[1].kind # "hole")
  /\ Cardinality(Live(f)) = Len(Rows(f))
  /\ \A i \in DOMAIN f.children :
       LET child == f.children[i] IN
       IF child.kind = "hole" THEN child = Hole
       ELSE /\ child.token > 0 /\ (child.key.present \/ child.key = NoKey)
            /\ (child.key.present => \A j \in 1..(i-1) : f.children[j].key # child.key)
SameOwner(a,b) == a.parent = b.parent /\ a.target = b.target
Origin(a,b,i) ==
  LET next == b.children[i]
      matches == {j \in DOMAIN a.children : a.children[j].kind # "hole"
                    /\ a.children[j].key = next.key
                    /\ (next.key.present \/ b.single \/ i = j)}
  IN IF ~SameOwner(a,b) \/ matches = {} THEN Hole
     ELSE LET old == a.children[CHOOSE j \in matches : \A k \in matches : j <= k]
          IN IF old.kind = next.kind \/ (old.kind = "direct" /\ next.kind = "lazy")
             THEN old ELSE Hole
Mounted(a,b) ==
  [b EXCEPT !.children = [i \in DOMAIN b.children |->
    LET old == Origin(a,b,i) IN IF old = Hole THEN b.children[i] ELSE old]]

\* @ref LLP 0452#b2
Retirement(before, after, retired) == retired \cup (Live(before) \ Live(after))
Keyed(f) == \A i \in DOMAIN f.children : f.children[i].key.present
Named(f) == [i \in DOMAIN f.children |-> <<f.children[i].key, f.children[i].kind>>]
Observed(f) == [i \in DOMAIN f.children |-> <<Named(f)[i], f.children[i].token>>]
Lost(a,b) ==
  LET xs == SelectSeq(a.children, LAMBDA child : child.token \notin Live(b))
  IN [i \in DOMAIN xs |-> xs[i].token]

\* before carries the original mounted type. History computes this for
\* multi-step words, including direct -> lazy -> direct.
Step(before, after, retired) ==
  /\ Valid(before) /\ Valid(after)
  /\ (Live(before) \cup Live(after)) \cap retired = {}
  /\ \A i \in DOMAIN after.children :
       LET next == after.children[i]
           old == Origin(before,after,i)
       IN IF old = Hole THEN next.token \notin Live(before) ELSE next.token = old.token
  /\ IF SameOwner(before,after) /\ Keyed(before) /\ Keyed(after)
     THEN LET m == Mounted(before,after)
          IN C!Allows(C!Event(Observed(before), Named(m), Observed(m), Lost(m,before), Lost(before,m)))
     ELSE TRUE

RECURSIVE More(_,_,_)
More(before, frames, retired) ==
  IF frames = <<>> THEN TRUE
  ELSE LET after == Head(frames)
       IN /\ Step(before,after,retired)
          /\ More(Mounted(before,after),Tail(frames),Retirement(before,after,retired))
History(frames) ==
  IF frames = <<>> THEN FALSE ELSE Valid(Head(frames)) /\ More(Head(frames), Tail(frames), {})

\* @ref LLP 0452#b3
\* The caller supplies a previously registered wake or a strictly later
\* request number. The boundary owner is its birth request ordinal.
Boundary(before, after, retired, kind, origin) ==
  LET wake == kind = "wake"
      retained == before.owner # 0 /\ (wake \/ before.key = after.key)
      old == IF retained THEN before.screen ELSE S!Empty
      ready == wake \/ kind = "ready"
      defer == kind = "transition" /\ old.view = "content"
  IN /\ origin > 0
     /\ before.screen.identity \notin retired /\ after.screen.identity \notin retired
     /\ IF wake THEN before.owner > 0 /\ origin <= before.latest /\ after.key = before.key
        ELSE kind \in {"urgent","transition","ready"} /\ origin > before.latest
     /\ IF wake /\ origin # before.pending THEN after = before
        ELSE /\ after.owner = (IF retained THEN before.owner ELSE origin)
             /\ after.latest = origin
             /\ after.pending = (IF ready THEN 0 ELSE origin)
             /\ (~retained /\ before.screen.identity # 0 => after.screen.identity # before.screen.identity)
             /\ IF defer THEN after.screen = old
                ELSE IF ready THEN after.screen.identity > 0 /\ S!ShowContent(old,after.screen,TRUE,after.screen.identity)
                     ELSE S!ShowFallback(old,after.screen)
====
