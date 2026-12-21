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

OfferRevision(revision) ==
    /\ revision \in offers
    /\ pending' = Newest(pulled, pending, revision)
    /\ offers' = offers \ {revision}
    /\ UNCHANGED <<draft, revisions, submitted, pulled, queue, mounted, host, log>>

Offer == \E revision \in offers : OfferRevision(revision)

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
  /\ (Init =>
       /\ draft = [active |-> FALSE, children |-> <<>>]
       /\ revisions = <<>> /\ submitted = <<>> /\ offers = {}
       /\ pending = 0 /\ pulled = 0 /\ queue = <<>>
       /\ mounted = 0 /\ host = <<>> /\ log = <<>>)
  /\ draft = NoDraft \/ (draft.active /\ Snapshot(draft.children))
  /\ (draft # NoDraft => Len(revisions) < MaxRevisions)
  /\ (ENABLED Prepare) = (draft = NoDraft /\ Len(revisions) < MaxRevisions)
  /\ (draft = NoDraft /\ Len(revisions) < MaxRevisions =>
       \A children \in UNION {[1..n -> Tags] : n \in 0..Cardinality(Tags)} :
         /\ (Cardinality({children[i] : i \in DOMAIN children}) = Len(children)) = Snapshot(children)
         /\ (ENABLED PrepareChildren(children)) = Snapshot(children)
         /\ (Snapshot(children) =>
              ENABLED (Next /\ draft'.active /\ draft'.children = children))
         /\ ~ENABLED (PrepareChildren(children) /\
              (draft'.active # TRUE \/ draft'.children # children)))

\* @ref LLP 0301#b2 @invariant INV-ATOMIC
WholePublication ==
  /\ revisions = submitted
  /\ ~ENABLED ((Prepare \/ Discard) /\ ~UNCHANGED
       <<revisions, submitted, offers, pending, pulled, queue, mounted, host, log>>)
  /\ ~ENABLED (Publish /\ ~UNCHANGED <<pending, pulled, queue, mounted, host, log>>)
  /\ ~ENABLED ((Offer \/ Pull \/ Mount) /\ ~UNCHANGED <<draft, revisions, submitted>>)
  /\ ~ENABLED (Offer /\ ~UNCHANGED <<pulled, queue, mounted, host, log>>)
  /\ ~ENABLED (Pull /\ ~UNCHANGED <<offers, mounted, host, log>>)
  /\ ~ENABLED (Mount /\ ~UNCHANGED <<offers, pending, pulled>>)
  /\ (ENABLED Publish) = (draft # NoDraft)
  /\ (ENABLED Discard) = (draft # NoDraft)
  /\ (draft # NoDraft =>
        /\ ENABLED (Next /\ Len(revisions') = Len(revisions) + 1)
        /\ ENABLED (Next /\ draft' = NoDraft /\ revisions' = revisions))
  /\ ~ENABLED (Discard /\ (draft' # NoDraft \/ revisions' # revisions \/ submitted' # submitted))
  /\ ~ENABLED (Publish /\ (draft' # NoDraft \/ revisions' # Append(revisions, draft.children)
                         \/ submitted' # Append(submitted, draft.children)))

\* @ref LLP 0302#b1
OfferedRevision ==
  LET arrived == (1..Len(revisions)) \ offers
      eligible == {r \in arrived : r > pulled}
  IN /\ offers \subseteq 1..Len(revisions)
     /\ IF eligible = {} THEN pending = 0
        ELSE pending \in eligible /\ \A r \in eligible : r <= pending
     /\ ~ENABLED (Publish /\ offers' # offers \cup {Len(submitted) + 1})
     /\ (ENABLED Offer) = (offers # {})
     /\ \A r \in offers :
          /\ ENABLED OfferRevision(r)
          /\ ENABLED (Next /\ offers' = offers \ {r})
          /\ ~ENABLED (OfferRevision(r) /\ offers' # offers \ {r})

\* @ref LLP 0302#b2
OrderedMount ==
  LET all == log \o queue
  IN /\ MountOrder(log) /\ MountOrder(all)
     /\ \A i \in DOMAIN all : all[i] \in (1..Len(revisions)) \ offers
     /\ pulled = (IF all = <<>> THEN 0 ELSE all[Len(all)])
     /\ mounted = (IF log = <<>> THEN 0 ELSE log[Len(log)])
     /\ (ENABLED Pull) = (pending # 0)
     /\ (ENABLED Mount) = (queue # <<>>)
     /\ (pending # 0 => ENABLED (Next /\ pulled' = pending))
     /\ (queue # <<>> => ENABLED (Next /\ mounted' = queue[1]))
     /\ ~ENABLED (Pull /\ (pulled' # pending \/ pending' # 0
                            \/ queue' # Append(queue, pulled') \/ log' # log))
     /\ ~ENABLED (Mount /\ (log' # Append(log, queue[1]) \/ queue' # SubSeq(queue, 2, Len(queue))
                             \/ pulled' # pulled))

\* @ref LLP 0302#b3 @invariant INV-HOST @invariant INV-ATOMIC
MountedSnapshot ==
  IF mounted = 0 THEN host = <<>> ELSE host = revisions[mounted]
====
