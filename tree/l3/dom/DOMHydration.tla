---- MODULE DOMHydration ----
EXTENDS Naturals, Sequences, TLC

StartMarkers == {"$", "$!", "$?", "$~", "&"}
EndMarkers == {"/$", "/&"}
FormMarkers == {"F!", "F"}
Singletons == {"html","head","body"}
IsScope(tag) == tag = "head"
Indices(tree) == 1..Len(tree)
Ids(tree) == {tree[i].id : i \in Indices(tree)}
Index(tree,id) == CHOOSE i \in Indices(tree) : tree[i].id = id
IsComment(n) == n.kind = "!"
IsElement(n) == n.kind \notin {"!","#"}
Start(n) == IsComment(n) /\ n.text \in StartMarkers
End(n) == IsComment(n) /\ n.text \in EndMarkers
Eligible(n) == ~IsComment(n) \/ n.text \in StartMarkers \cup EndMarkers \cup FormMarkers

RECURSIVE Find(_,_,_)
Find(tree,from,parent) ==
  IF from > Len(tree) THEN ""
  ELSE LET n == tree[from] IN
       IF n.parent # parent \/ ~Eligible(n) THEN Find(tree,from+1,parent)
       ELSE IF End(n) THEN "" ELSE n.id

Child(tree,id) == Find(tree,1,id)
Sibling(tree,id) ==
  LET i == Index(tree,id) IN Find(tree,i+1,tree[i].parent)

RECURSIVE EndIndex(_,_,_,_)
EndIndex(tree,i,parent,depth) ==
  IF i > Len(tree) THEN 0
  ELSE LET n == tree[i] IN
    IF n.parent # parent THEN EndIndex(tree,i+1,parent,depth)
    ELSE IF End(n) THEN IF depth = 0 THEN i ELSE EndIndex(tree,i+1,parent,depth-1)
    ELSE EndIndex(tree,i+1,parent,IF Start(n) THEN depth+1 ELSE depth)

EndOf(tree,id) ==
  LET i == Index(tree,id) IN EndIndex(tree,i+1,tree[i].parent,0)

MatchKind(n,a) ==
  CASE a.op = "canHydrateInstance" -> n.kind = a.arg
    [] a.op = "canHydrateTextInstance" -> n.kind = "#" /\ a.arg # ""
    [] a.op = "canHydrateActivityInstance" -> IsComment(n) /\ n.text = "&"
    [] a.op = "canHydrateSuspenseInstance" -> IsComment(n) /\ n.text \in StartMarkers \ {"&"}
    [] OTHER -> FALSE

MaySkip(n,a) ==
  IF a.op = "canHydrateInstance" THEN IsElement(n) /\ (n.hidden \/ a.scope)
  ELSE ~MatchKind(n,a) /\ (n.hidden \/ (a.scope /\ ~IsComment(n)))

RECURSIVE Candidate(_,_,_)
Candidate(tree,id,a) ==
  IF id = "" THEN ""
  ELSE LET n == tree[Index(tree,id)] IN
       IF MatchKind(n,a) THEN id
       ELSE IF MaySkip(n,a) THEN Candidate(tree,Sibling(tree,id),a) ELSE ""

Attempt(k) == [target |-> k, reached |-> {}, singletons |-> <<>>, bound |-> {}, children |-> {}, advanced |-> {}, deferred |-> {}]

InRange(tree,i,k) == i > Index(tree,k) /\ i < EndOf(tree,k)

\* The fixture's b and footer use direct text content. Their text has
\* no separate fiber. The hidden input and hoisted meta are skipped.
ContainerSkip(tree,n) ==
  \/ n.hidden \/ n.kind = "meta"
  \/ n.kind = "#" /\ n.parent # "root" /\ tree[Index(tree,n.parent)].kind \in {"b","footer"}

Covered(tree,attempt,k) ==
  LET container == k = "root"
      start == IF container THEN 0 ELSE Index(tree,k)
      stop == IF container THEN Len(tree)+1 ELSE EndOf(tree,k)
      nested == {j \in attempt.deferred \cap attempt.bound :
                   Index(tree,j) > start /\ EndOf(tree,j) \in (Index(tree,j)+1)..(stop-1)}
  IN /\ stop > start
     /\ \A i \in Indices(tree) :
          LET n == tree[i] IN
          (i > start /\ i < stop /\ Eligible(n) /\ ~End(n)) =>
            \/ \E j \in nested : InRange(tree,i,j)
            \/ n.id \in nested
            \/ container /\ ContainerSkip(tree,n)
            \/ /\ ~Start(n)
               /\ n.id \in attempt.bound
               /\ n.id \in attempt.advanced
               /\ (IsElement(n) /\ n.kind \notin Singletons => n.id \in attempt.children)

Initial(tree) ==
  [phase |-> "search", live |-> Ids(tree) \cup {"root"}, claims |-> {},
   bound |-> {}, nested |-> [k \in Ids(tree) |-> {}], attempt |-> Attempt(""), traversed |-> {}, committed |-> {},
   closed |-> {}, cleared |-> {}, recovered |-> {}, saved |-> "", inHead |-> FALSE,
   rootDone |-> FALSE, replacing |-> FALSE, mismatch |-> FALSE]

Body(tree) ==
  IF \E i \in Indices(tree) : tree[i].kind = "body"
  THEN (CHOOSE n \in {tree[i] : i \in Indices(tree)} : n.kind = "body").id ELSE "root"

CanOps == {"canHydrateInstance","canHydrateTextInstance","canHydrateActivityInstance","canHydrateSuspenseInstance"}
EnterOps == {"getFirstHydratableChildWithinSuspenseInstance","getFirstHydratableChildWithinActivityInstance"}
AfterOps == {"getNextHydratableInstanceAfterSuspenseInstance","getNextHydratableInstanceAfterActivityInstance"}
ClearOps == {"clearSuspenseBoundaryFromContainer","clearActivityBoundaryFromContainer","clearSuspenseBoundary","clearActivityBoundary"}
FinishOps == {"commitHydratedSuspenseInstance","commitHydratedActivityInstance"}

BindKind(n,a) ==
  CASE a.op = "hydrateInstance" -> n.kind = a.arg
    [] a.op = "hydrateTextInstance" -> n.kind = "#"
    [] a.op = "hydrateActivityInstance" -> Start(n) /\ n.text = "&"
    [] a.op = "hydrateSuspenseInstance" -> Start(n) /\ n.text # "&"
    [] OTHER -> FALSE

Step(tree,s,a,t) ==
  LET k == a.a
      exists == k \in s.live \ {"root"}
      stack == s.attempt.singletons
      searching == s.phase = "search"
      writing == s.phase = "write"
      n == IF exists THEN tree[Index(tree,k)] ELSE [kind |-> "", text |-> ""]
      ending == IF exists THEN EndOf(tree,k) ELSE 0
      mutation == a.op \in {"appendChildToContainer","appendChild"}
  IN /\ CASE a.op = "getFirstHydratableChildWithinContainer" ->
          searching /\ k = "root" /\ ~s.rootDone /\ a.result = Child(tree,Body(tree))
          /\ t = [s EXCEPT !.attempt.reached = @ \cup {a.result}]
       [] a.op = "getFirstHydratableChild" ->
          searching /\ exists /\ k \in s.claims /\ a.result = Child(tree,k)
          /\ t = [s EXCEPT !.attempt.children = @ \cup {k}, !.attempt.reached = @ \cup {a.result}]
       [] a.op = "getNextHydratableSibling" ->
          searching /\ exists /\ ~Start(n) /\ n.kind \notin Singletons /\ a.result = Sibling(tree,k)
          /\ t = [s EXCEPT !.attempt.advanced = @ \cup {k}, !.attempt.reached = @ \cup {a.result}]
       [] a.op \in CanOps ->
          searching /\ exists /\ k \in s.attempt.reached /\ a.result = Candidate(tree,k,a)
          /\ (a.result # "" => a.result \in s.attempt.reached)
          /\ t = IF a.result = "" THEN [s EXCEPT !.mismatch = TRUE]
                  ELSE [s EXCEPT !.claims = @ \cup {a.result}]
       [] a.op = "getFirstHydratableChildWithinSingleton" ->
          searching /\ exists /\ n.kind = a.arg /\ a.arg \in Singletons /\ ~s.inHead
          /\ k \notin s.claims /\ n.parent = (IF stack = <<>> THEN "root" ELSE Head(stack))
          /\ a.resume = Child(tree,Body(tree))
          /\ a.result = (IF IsScope(a.arg) THEN Child(tree,k) ELSE a.resume)
          /\ t = [s EXCEPT !.claims = @ \cup {k},
                    !.attempt.reached = @ \cup {a.result}, !.attempt.singletons = <<k>> \o stack,
                    !.inHead = IsScope(a.arg), !.saved = IF IsScope(a.arg) THEN a.resume ELSE ""]
       [] a.op = "getNextHydratableSiblingAfterSingleton" ->
          searching /\ a.arg \in Singletons /\ s.inHead = IsScope(a.arg)
          /\ stack # <<>> /\ tree[Index(tree,Head(stack))].kind = a.arg
          /\ a.result = (IF s.inHead THEN s.saved ELSE a.resume)
          /\ t = [s EXCEPT !.inHead = FALSE, !.saved = "", !.attempt.singletons = Tail(stack),
                         !.attempt.advanced = @ \cup {Head(stack)}]
       [] a.op \in EnterOps ->
          searching /\ exists /\ Start(n) /\ s.rootDone
          /\ k \in s.bound \ (s.recovered \cup s.traversed \cup s.committed)
          /\ (\A i \in Indices(tree) :
               (Start(tree[i]) /\ InRange(tree,Index(tree,k),tree[i].id)) => tree[i].id \in s.closed)
          /\ s.attempt.target = ""
          /\ (n.text = "&") = (a.op = "getFirstHydratableChildWithinActivityInstance")
          /\ a.result = Sibling(tree,k)
          /\ t = [s EXCEPT !.attempt = [Attempt(k) EXCEPT !.reached = {a.result}], !.claims = {}]
       [] a.op \in AfterOps ->
          searching /\ exists /\ (k \in s.claims \/ k = s.attempt.target) /\ Start(n)
          /\ (n.text = "&") = (a.op = "getNextHydratableInstanceAfterActivityInstance")
          /\ (ending # 0 => tree[ending].id \in s.attempt.advanced)
          /\ a.result = (IF ending = 0 THEN "" ELSE Sibling(tree,tree[ending].id))
          /\ IF k = s.attempt.target
             THEN /\ ~s.mismatch /\ Covered(tree,s.attempt,k)
                  /\ t = [s EXCEPT !.traversed = @ \cup {k}, !.attempt = Attempt(""),
                                   !.nested[k] = s.attempt.deferred \cap s.attempt.bound]
             ELSE t = [s EXCEPT !.attempt.deferred = @ \cup {k}]
       [] a.op \in {"hydrateInstance","hydrateTextInstance","hydrateSuspenseInstance","hydrateActivityInstance"} ->
          searching /\ exists /\ k \in s.claims /\ a.bound /\ BindKind(n,a)
          /\ (IF Start(n) THEN k \in s.attempt.deferred ELSE k \in s.attempt.advanced)
          /\ (a.op = "hydrateTextInstance" => a.result = (IF n.text = a.arg THEN "" ELSE "false"))
          /\ t = [s EXCEPT !.attempt.bound = @ \cup {k}, !.mismatch = @ \/ a.result = "false"]
       [] a.op = "prepareForCommit" -> searching /\ t = [s EXCEPT !.phase = "write"]
       [] a.op = "resetAfterCommit" ->
          writing /\ ~s.replacing /\ t = [s EXCEPT !.phase = "search", !.mismatch = FALSE,
                           !.committed = IF s.mismatch THEN @ ELSE @ \cup s.traversed,
                           !.traversed = {}, !.claims = {}, !.attempt = Attempt(""),
                           !.recovered = @ \cup s.cleared, !.cleared = {}]
       [] a.op = "commitHydratedContainer" ->
          writing /\ k = "root" /\ ~s.rootDone /\ ~s.mismatch
          /\ Covered(tree,s.attempt,k) /\ t = [s EXCEPT !.rootDone = TRUE,
                                          !.bound = s.attempt.deferred \cap s.attempt.bound]
       [] a.op \in FinishOps ->
          searching /\ exists /\ k \in s.committed \ s.closed /\ Start(n)
          /\ (n.text = "&") = (a.op = "commitHydratedActivityInstance")
          /\ t = [s EXCEPT !.closed = @ \cup {k}, !.bound = @ \cup s.nested[k]]
       [] a.op = "clearContainer" ->
          writing /\ s.mismatch /\ k = "root"
          /\ t = [s EXCEPT !.replacing = TRUE, !.live = {"root"}, !.claims = {}, !.bound = {}, !.cleared = @ \cup {"root"}]
       [] a.op \in ClearOps ->
          writing /\ s.mismatch /\ exists /\ k = s.attempt.target /\ ending > 0
          /\ (n.text = "&") = (a.op \in {"clearActivityBoundary","clearActivityBoundaryFromContainer"})
          /\ (n.parent = "root") = (a.op \in {"clearActivityBoundaryFromContainer","clearSuspenseBoundaryFromContainer"})
          /\ LET removed == {tree[i].id : i \in Index(tree,k)..ending}
             IN t = [s EXCEPT !.live = @ \ removed, !.claims = @ \ removed, !.bound = @ \ removed,
                              !.cleared = @ \cup {k}]
       [] mutation -> writing /\ s.replacing /\ k = "root" /\ a.op = "appendChildToContainer"
          /\ t = [s EXCEPT !.replacing = FALSE]
       [] a.op \in {"layout","click","snapshot"} -> searching /\ ~s.inHead /\ t = s
       [] OTHER -> FALSE
     /\ t.live = {a.retained[i] : i \in 1..Len(a.retained)}
====
