---- MODULE FabricSurface ----
\* See react-native.sha and react.sha for the source pins.
\* ReactFiberConfigFabric.js and native UIManager.cpp, ShadowTree.cpp, MountingCoordinator.cpp.
EXTENDS FabricSurfaceContract
CONSTANT MaxRevisions
VARIABLES draft, revisions, submitted, offers, pending, pulled, queue, mounted, host, log
vars == <<draft, revisions, submitted, offers, pending, pulled, queue, mounted, host, log>>

Children == UNION {[1..n -> Tags] : n \in 0..Cardinality(Tags)}
NoDraft == [active |-> FALSE, children |-> <<>>]
Init ==
  /\ draft = NoDraft
  /\ revisions = <<>>
  /\ submitted = <<>>
  /\ offers = {}
  /\ pending = 0
  /\ pulled = 0
  /\ queue = <<>>
  /\ mounted = 0
  /\ host = <<>>
  /\ log = <<>>

PrepareChildren(children) ==
  /\ draft = NoDraft
  /\ Snapshot(children)
  /\ draft' = [active |-> TRUE, children |-> children]
  /\ UNCHANGED <<revisions, submitted, offers, pending, pulled, queue, mounted, host, log>>

Prepare ==
  /\ Len(revisions) < MaxRevisions
  /\ \E children \in Children : PrepareChildren(children)

Discard ==
  /\ draft # NoDraft
  /\ draft' = NoDraft
  /\ UNCHANGED <<revisions, submitted, offers, pending, pulled, queue, mounted, host, log>>

Publish ==
  /\ draft # NoDraft
  /\ draft' = NoDraft
  /\ Replace(revisions, draft.children, revisions')
  /\ submitted' = Append(submitted, draft.children)
  /\ offers' = offers \cup {Len(revisions) + 1}
  /\ UNCHANGED <<pending, pulled, queue, mounted, host, log>>

Offer ==
  \E revision \in offers :
    /\ pending' = Newest(pulled, pending, revision)
    /\ offers' = offers \ {revision}
    /\ UNCHANGED <<draft, revisions, submitted, pulled, queue, mounted, host, log>>

Pull ==
  /\ pending > pulled
  /\ pulled' = pending
  /\ pending' = 0
  /\ queue' = Append(queue, pending)
  /\ UNCHANGED <<draft, revisions, submitted, offers, mounted, host, log>>

Mount ==
  /\ Len(queue) > 0
  /\ mounted' = Head(queue)
  /\ queue' = Tail(queue)
  /\ host' = revisions[mounted']
  /\ log' = Append(log, mounted')
  /\ UNCHANGED <<draft, revisions, submitted, offers, pending, pulled>>

Next == Prepare \/ Discard \/ Publish \/ Offer \/ Pull \/ Mount
Spec == Init /\ [][Next]_vars

\* @ref LLP 0301#b1 @invariant INV-HOST
DraftWellFormed ==
  /\ draft = NoDraft \/ (draft.active /\ Snapshot(draft.children))
  /\ (draft # NoDraft => Len(revisions) < MaxRevisions)
  /\ (ENABLED Prepare) = (draft = NoDraft /\ Len(revisions) < MaxRevisions)
  /\ (draft = NoDraft /\ Len(revisions) < MaxRevisions =>
       \A children \in Children :
         /\ (ENABLED PrepareChildren(children)) = Snapshot(children)
         /\ ~ENABLED (PrepareChildren(children) /\
              (draft'.active # TRUE \/ draft'.children # children)))

\* @ref LLP 0301#b2 @invariant INV-ATOMIC
WholePublication ==
  /\ revisions = submitted
  /\ (ENABLED Publish) = (draft # NoDraft)
  /\ (ENABLED Discard) = (draft # NoDraft)
  /\ ~ENABLED (Discard /\ (draft' # NoDraft \/ revisions' # revisions \/ submitted' # submitted))
  /\ ~ENABLED (Publish /\ (draft' # NoDraft \/ revisions' # Append(revisions, draft.children)
                         \/ submitted' # Append(submitted, draft.children)))

\* @ref LLP 0302#b1
OfferedRevision ==
  pending # 0 => /\ pending > pulled
                 /\ pending \in 1..Len(revisions)
                 /\ \A r \in 1..Len(revisions) :
                      (r > pulled /\ r \notin offers) => r <= pending

\* @ref LLP 0302#b2
OrderedMount == MountOrder(log) /\ MountOrder(log \o queue)

\* @ref LLP 0302#b3 @invariant INV-HOST @invariant INV-ATOMIC
MountedSnapshot ==
  IF mounted = 0 THEN host = <<>> ELSE host = revisions[mounted]
====
