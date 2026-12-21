----------------------- MODULE FlightOrdinaryIdentity -----------------------
EXTENDS Integers, FiniteSets

CONSTANTS Ancillary, Timing, Fault
VARIABLES nextID, task, private, attached, home, published, refs, content

vars == <<nextID, task, private, attached, home, published, refs, content>>
Tasks == {"p", "q"}
Root == "root"
Owners == Tasks \cup {Root}
RootSites == {"p1", "p2", "q1", "q2", "local1", "local2"}
Sites == RootSites \cup Tasks
Missing == <<>>
Handle(id) == <<"handle", id>>
Inline(id) == <<"inline", id>>

\* The author assigns occurrence roles before the physical schedule.
Role(s) == CASE s \in {"p1", "p2"} -> "p"
             [] s \in {"q1", "q2"} -> "q"
             [] s \in {"local1", "local2"} -> "local"
             [] OTHER -> "shared"
PayloadSites == {"local1", "local2"} \cup Tasks
ExpectedContent == [s \in PayloadSites |-> "equal contents"]
Visible == (IF Root \in published THEN RootSites ELSE {}) \cup (published \cap Tasks)

Init ==
  /\ nextID = 1 /\ private = {}
  /\ task = [p \in Tasks |-> 0]
  /\ attached = {} /\ published = {}
  /\ home = [k \in Tasks \cup {"local", "shared"} |-> Missing]
  /\ refs = [s \in Sites |-> Missing]
  /\ content = [s \in PayloadSites |-> "not published"]

ReservePrivate ==
  /\ Cardinality(private) < Ancillary
  /\ private' = private \cup {nextID}
  /\ nextID' = nextID + 1
  /\ UNCHANGED <<task, attached, home, published, refs, content>>

ReserveTask(p) ==
  /\ task[p] = 0
  /\ task' = [task EXCEPT ![p] = nextID]
  /\ nextID' = nextID + 1
  /\ UNCHANGED <<private, attached, home, published, refs, content>>

ChunkFor(p) == IF home[p] = Missing THEN Handle(task[p]) ELSE home[p]

Attach(p) ==
  /\ Timing /\ task[p] # 0
  /\ p \notin attached \cup published
  /\ attached' = attached \cup {p}
  /\ home' = [home EXCEPT ![p] = ChunkFor(p)]
  /\ UNCHANGED <<nextID, task, private, published, refs, content>>

PublishRoot ==
  /\ Root \notin published
  /\ \A p \in Tasks : task[p] # 0
  /\ published' = published \cup {Root}
  /\ home' = [home EXCEPT !["p"] = ChunkFor("p"),
                          !["q"] = ChunkFor("q"),
                          !["local"] = Inline(0)]
  /\ LET p == IF Fault = "rebind" THEN "q" ELSE "p"
         q == IF Fault = "rebind" THEN "p" ELSE "q"
     IN refs' = [refs EXCEPT !["p1"] = home'[p], !["p2"] = home'[p],
                            !["q1"] = home'[q], !["q2"] = home'[q],
                            !["local1"] = Inline(0), !["local2"] = Inline(0)]
  /\ content' = [content EXCEPT !["local1"] = "equal contents",
                                !["local2"] = "equal contents"]
  /\ UNCHANGED <<nextID, task, private, attached>>

PublishResult(p) ==
  /\ Root \in published /\ p \notin published
  /\ published' = published \cup {p}
  /\ LET first == home["shared"] = Missing
         fresh == Inline(task[p])
         target == IF first THEN
                     IF Fault = "merge" THEN home["local"] ELSE fresh
                   ELSE IF Fault = "split" THEN fresh ELSE home["shared"]
     IN /\ home' = IF first THEN [home EXCEPT !["shared"] = target] ELSE home
        /\ refs' = [refs EXCEPT ![p] = target]
  /\ content' = [content EXCEPT ![p] = "equal contents"]
  /\ UNCHANGED <<nextID, task, private, attached>>

Work == PublishRoot \/ \E p \in Tasks : ReserveTask(p) \/ PublishResult(p)
Next == Work \/ ReservePrivate \/ (\E p \in Tasks : Attach(p))
Spec == Init /\ [][Next]_vars

\* @ref LLP 0112#b6 @invariant INV-ORDINARY-OPAQUE-CONTENT
ContentOracle ==
  \A s \in Visible \cap PayloadSites : content[s] = ExpectedContent[s]

\* @ref LLP 0112#b6 @invariant INV-ORDINARY-OPAQUE-PARTITION
AliasPartition ==
  \A s, t \in Visible : (refs[s] = refs[t]) <=> (Role(s) = Role(t))

\* Task numbers can move across schedules, but a reservation is final
\* within a schedule. A timing attachment must refer to that same task.
Allocated == {task[p] : p \in Tasks} \ {0}
\* One schedule choice cannot silently perform a second eligible choice.
SingleChoice ==
  LET reserved == {p \in Tasks : task'[p] # task[p]}
  IN /\ private \subseteq private'
     /\ Cardinality(reserved) + Cardinality(private' \ private)
          + Cardinality(attached' \ attached) + Cardinality(published' \ published) = 1
     /\ (private' # private => nextID \in private' \ private)
     /\ \A p \in reserved : task'[p] = nextID

StableHomes ==
  /\ \A p \in Tasks: task[p] # 0 => task'[p] = task[p]
  /\ \A role \in DOMAIN home : home[role] # Missing => home'[role] = home[role]
  /\ \A s \in Visible : refs'[s] = refs[s]
  /\ SingleChoice
  /\ published \subseteq published'
  /\ attached \subseteq attached'

\* The occurrence table is fixed by the author, independent of the
\* decoder's root projection and its classification of visible roles.
Authored == [p1 |-> "p", p2 |-> "p", q1 |-> "q", q2 |-> "q",
             local1 |-> "local", local2 |-> "local", p |-> "shared", q |-> "shared"]

\* @ref LLP 0112#b6 @invariant INV-ORDINARY-OPAQUE-BINDING
RoleBinding ==
  /\ Tasks = {"p", "q"} /\ published \subseteq Owners /\ attached \subseteq Tasks
  /\ DOMAIN refs = DOMAIN Authored
  /\ DOMAIN content = {"local1", "local2", "p", "q"} /\ PayloadSites = DOMAIN content
  /\ \A s \in DOMAIN Authored:
       /\ Role(s) = Authored[s]
       /\ (s \in Visible) = (IF s \in Tasks THEN s \in published ELSE Root \in published)
       /\ (refs[s] # Missing) = (s \in Visible)
  /\ Allocated \cap private = {}
  /\ Allocated \cup private = 1..(nextID - 1)
  /\ Cardinality(Allocated) = Cardinality({p \in Tasks : task[p] # 0})
  /\ \A p \in Tasks :
       IF p \in attached \/ Root \in published
       THEN task[p] # 0 /\ home[p] = <<"handle", task[p]>>
       ELSE home[p] = Missing
  /\ home["local"] = (IF Root \in published THEN <<"inline", 0>> ELSE Missing)
  /\ IF Tasks \cap published = {} THEN home["shared"] = Missing
     ELSE home["shared"] \in {<<"inline", task[p]>> : p \in Tasks \cap published}
  /\ ~ENABLED (Next /\ ~StableHomes)
  /\ \A s \in Visible :
       /\ refs[s] # Missing
       /\ refs[s] = home[Role(s)]

\* @ref LLP 0112#b6 @invariant INV-ORDINARY-OPAQUE-READY
OrdinaryEnabled ==
  /\ (Init =>
       /\ nextID = 1 /\ private = {} /\ attached = {} /\ published = {}
       /\ task = [t \in {"p", "q"} |-> 0])
  /\ (published = Owners \/ ENABLED Work)
  /\ (ENABLED (Next /\ private' # private)) = (Cardinality(private) < Ancillary)
  /\ (ENABLED (Next /\ Root \in published' \ published)) =
       (Root \notin published /\ 0 \notin {task[t] : t \in Tasks})
  /\ \A t \in Tasks:
       /\ (ENABLED (Next /\ task'[t] # task[t])) = (task[t] = 0)
       /\ (ENABLED (Next /\ t \in published' \ published)) = (Root \in published /\ t \notin published)
       /\ (ENABLED (Next /\ t \in attached' \ attached)) =
            (Timing /\ task[t] # 0 /\ t \notin attached /\ t \notin published)

=============================================================================
