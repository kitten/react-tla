---- MODULE CompositionContext ----
EXTENDS ContextPropagation, FiniteSets

VARIABLES rootFrame, memoValue, memoAttempt
pilotVars == <<vars, rootFrame, memoValue, memoAttempt>>

\* The fixed parent positions come from Arrange. Readers 5 and 6 are the
\* root spine. Compute their owner independently of ContextContract's oracle.
StackOwner(reader) == IF reader >= 5 /\ ctx[2] = "a" THEN 2 ELSE 1
SpineProvider == StackOwner(5)
StackRead(reader, values) == values[StackOwner(reader)]

Selected == IF work = B!NoWork THEN {} ELSE Selection
SelectedValues == Admitted(Selected)

RootRequests ==
  LET offers == SelectSeq(payloads, LAMBDA offer: offer.provider = SpineProvider)
  IN [i \in DOMAIN offers |-> [children |-> <<>>, context |-> offers[i].version]]

RootIndex(i) == Cardinality({j \in 1..i : payloads[j].provider = SpineProvider})
RootReceipts(ids) == {RootIndex(i) : i \in {j \in ids : payloads[j].provider = SpineProvider}}
RootPhase == IF window = "layout" THEN "layout" ELSE "settled"

Root == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0,
  requests <- RootRequests, visible <- rootFrame, phase <- RootPhase,
  attached <- {}, retired <- {}, callbacks <- <<>>
Memo == INSTANCE MemoContract

PilotInit ==
  /\ Init /\ Root!Init
  /\ memoValue = 0
  /\ memoAttempt = [hasWork |-> FALSE, rendered |-> FALSE, value |-> 0]

HasSelectedWork ==
  /\ \E i \in Selected \ receipts : payloads[i].provider = SpineProvider
  /\ SelectedValues[SpineProvider] # memoValue

MemoObservation ==
  LET rendered == screen.id = 0 \/ HasSelectedWork
  IN [hasWork |-> HasSelectedWork, rendered |-> rendered,
      value |-> IF rendered THEN StackRead(5, SelectedValues) ELSE memoValue]

OfferedFrame(observation) ==
  [id |-> screen.id + 1, providers |-> <<SelectedValues[1], SelectedValues[2]>>,
   owners |-> [slot \in 1..4 |-> StackOwner(slot + 2)],
   readings |-> <<StackRead(3, SelectedValues), StackRead(4, SelectedValues),
                  observation.value, StackRead(6, SelectedValues)>>]

ArmContext ==
  /\ placed /\ (screen.id = 0 \/ work # B!NoWork)
  /\ R!Begin([id |-> screen.id + 1, values |-> <<OfferedFrame(MemoObservation)>>])
  /\ memoAttempt' = MemoObservation
  /\ UNCHANGED <<bv, uv, cv, rootFrame, memoValue>>

RootSnapshot(frame) ==
  [id |-> frame.id, applied |-> RootReceipts(Selected), children |-> <<>>,
   context |-> SelectedValues[SpineProvider],
   contextReads |-> <<frame.readings[3], frame.readings[4]>>,
   storeReads |-> <<0, 0>>]

CommitContext ==
  /\ Publish
  /\ rootFrame' = RootSnapshot(Candidate)
  /\ memoValue' = memoAttempt.value
  /\ UNCHANGED memoAttempt

Other ==
  \/ \E topology \in Topologies : Arrange(topology)
  \/ Len(submitted) < MaxOffers /\
     \E p \in {1, 2}, v \in Versions, l \in {"sync", "deferred"} : Offer(p, v, l)
  \/ \E l \in {"sync", "deferred"} : Capture({l})
  \/ Abort \/ Layout

PilotNext ==
  \/ ArmContext \/ CommitContext
  \/ Other /\ UNCHANGED <<rootFrame, memoValue, memoAttempt>>

PilotSpec == PilotInit /\ [][PilotNext]_pilotVars

\* @ref LLP 0466#b1 @invariant INV-TEAR
NearestProjection ==
  screen.id = 0 \/
    /\ Visible.providers = <<shown[1], shown[2]>>
    /\ \A slot \in 1..4 :
         /\ Visible.owners[slot] = C!OracleNearest(slot + 2)
         /\ Visible.readings[slot] = reading[slot + 2]

\* @ref LLP 0466#b2 @invariant INV-ATOMIC
TicketPublication ==
  /\ P!Init /\ C!Init
  /\ [][IF screen' # screen
        THEN /\ R!Mutation(<<>>) /\ screen' = ticket
             /\ Visible'.id = screen'.id
             /\ P!Publish(Visible') /\ C!Publish(SelectedValues)
        ELSE /\ UNCHANGED Visible
             /\ (window = "mutation" => UNCHANGED <<window, ticket, memoAttempt, work>>)
             /\ (UNCHANGED cv \/ \E topology \in Topologies : Arrange(topology))]_pilotVars

\* @ref LLP 0466#b2
ArmedCanPublish ==
  /\ (~placed => \A t \in Topologies : ENABLED (Arrange(t) /\ PilotNext /\ placed' /\ ctx'[2] = (IF t = "shadow" THEN "a" ELSE "b")))
  /\ (screen.id > 0 /\ Len(submitted) < MaxOffers =>
       \A provider \in {1, 2}, v \in Versions, lane \in {"sync", "deferred"} :
         ENABLED (Offer(provider, v, lane) /\ PilotNext /\ payloads' = Append(payloads, [provider |-> provider, version |-> v]) /\
                                              Len(submitted') = Len(submitted) + 1 /\ submitted'[Len(submitted')].lane = lane))
  /\ (window = "idle" /\ work = B!NoWork =>
       \A i \in DOMAIN submitted \ receipts :
         ENABLED (Capture({submitted[i].lane}) /\ PilotNext /\ work'.cut = Len(submitted) + 1 /\ work'.lanes = {submitted[i].lane}))
  /\ (window = "idle" /\ work # B!NoWork => ENABLED (Abort /\ PilotNext /\ work' = B!NoWork))
  /\ (window = "idle" /\ placed /\ (screen.id = 0 \/ work # B!NoWork) =>
       ENABLED (ArmContext /\ PilotNext /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (CommitContext /\ PilotNext /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (Layout /\ PilotNext /\ window' = "idle"))

\* @ref LLP 0466#b3
RootProtocol ==
  Root!Behavior(
    \/ \E v \in Versions : Root!Request([children |-> <<>>, context |-> v])
    \/ Root!Publication(rootFrame', <<>>)
    \/ Root!Layout(<<>>, FALSE))

\* @ref LLP 0466#b3
RootReads ==
  /\ rootFrame.id = screen.id
  /\ rootFrame.applied = RootReceipts(receipts)
  /\ screen.id # 0 =>
       /\ rootFrame.context = Visible.providers[SpineProvider]
       /\ rootFrame.contextReads = <<Visible.readings[3], Visible.readings[4]>>
       /\ rootFrame.context = shown[C!OracleNearest(5)]
       /\ rootFrame.contextReads = <<reading[5], reading[6]>>

\* @ref LLP 0466#b4
SelectedMemoWork ==
  [][IF screen' = screen THEN UNCHANGED memoValue
     ELSE /\ UNCHANGED memoAttempt
          /\ memoValue' = reading'[5] /\ memoAttempt.value = reading'[5]
          /\ IF screen.id = 0
             THEN memoAttempt.rendered /\ ~memoAttempt.hasWork
             ELSE LET props == [stable |-> "same"]
                  IN /\ memoAttempt.hasWork = revised'[5]
                     /\ memoAttempt.rendered = revised'[5]
                     /\ Memo!Props(props, props, "ref", "ref", memoAttempt.hasWork,
                                   memoAttempt.rendered, props)]_pilotVars
====
