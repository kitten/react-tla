---- MODULE ClassReconciler ----
\* Class queue publication through the same public host and root frames.
EXTENDS ClassQueue
VARIABLES screen, ticket, window, events, painted,
          rootRequests, visible, attached, phase, callbacks, rootPainted, retired

Cycle == INSTANCE RenderCommitContract
Root == INSTANCE ReconcilerContract WITH Examples <- {}, MaxRequests <- 0,
                                         requests <- rootRequests, painted <- rootPainted
cycleVars == <<screen, ticket, window, events, painted>>
rootVars == <<rootRequests, visible, attached, phase, callbacks, rootPainted, retired>>
classVars == <<vars, cycleVars, rootVars>>
ComposeInit == Init /\ Cycle!Init /\ Root!Init

Children == <<<<"class", "item">>>>
ToHost(state) == <<state>>

OfferClass(kind, key, arg, class, callback) ==
  /\ Submit(kind, key, arg, class, callback)
  /\ Root!Request([children |-> Children, context |-> 0])
  /\ UNCHANGED cycleVars

OfferDuringScan(arg, class, callback) ==
  /\ window = "idle"
  /\ SubmitDuringScan(arg, class, callback)
  /\ Root!Request([children |-> Children, context |-> 0])
  /\ UNCHANGED cycleVars

PrepareClass(classes) ==
  /\ window = "idle"
  /\ Prepare(classes)
  /\ UNCHANGED <<cycleVars, rootVars>>

DiscardClass ==
  /\ window = "idle"
  /\ Discard
  /\ UNCHANGED <<cycleVars, rootVars>>

SealClass ==
  /\ candidate.ready
  /\ Cycle!Begin([id |-> screen.id + 1, values |-> ToHost(candidate.result.state)])
  /\ UNCHANGED <<vars, rootVars>>

MutateClass ==
  /\ window = "mutation"
  /\ Publish
  /\ Cycle!Mutation(<<>>)
  /\ Root!Publication([id |-> visible.id + 1, applied |-> acknowledged',
        children |-> <<<<Children[1], "class-identity">>>>, context |-> 0,
        contextReads |-> <<0, 0>>, storeReads |-> <<0, 0>>], <<>>)

FinishClass ==
  /\ window = "layout"
  /\ LET setup == [i \in DOMAIN layout |-> Cycle!Event(1, i, "layout-setup")]
     IN Cycle!Layout(setup, FALSE) /\ Root!Layout(setup, FALSE)
  /\ IF layout = <<>> THEN UNCHANGED vars ELSE Layout

ComposeNext ==
  \/ /\ Len(requests) < MaxCalls
     /\ \E k \in Kinds, a \in Args, c \in {"sync", "defer"} :
          OfferClass(k, "x", a, c, TRUE)
  \/ (Len(requests) < MaxCalls /\ "append" \in Kinds /\
       \E a \in Args, c \in {"sync", "defer"} : OfferDuringScan(a, c, TRUE))
  \/ \E classes \in {{"sync"}, {"sync", "defer"}} : PrepareClass(classes)
  \/ DiscardClass \/ SealClass \/ MutateClass \/ FinishClass

ComposeSpec == ComposeInit /\ [][ComposeNext]_classVars

\* @ref LLP 0314#b1 @invariant INV-UPDATES
AcknowledgedFrame ==
  /\ visible.applied = acknowledged
  /\ Len(rootRequests) = Len(requests)
  /\ PublicationMatches

\* @ref LLP 0314#b2 @invariant INV-RESUME
RepreparedFrame ==
  /\ CandidateMatches
  /\ (window = "mutation" => ticket.values = ToHost(candidate.result.state))

\* @ref LLP 0314#b3
PublicationEnabled ==
  /\ (window = "idle" /\ candidate.ready /\ Len(requests) < MaxCalls /\ "append" \in Kinds =>
       \A a \in Args, c \in {"sync", "defer"} :
         ENABLED SubmitDuringScan(a, c, TRUE) => ENABLED (OfferDuringScan(a, c, TRUE) /\ ComposeNext))
  /\ (window = "idle" /\ candidate.ready => ENABLED (DiscardClass /\ ComposeNext))
  /\ (window = "idle" /\ ~candidate.ready /\ layout = <<>> =>
       \A classes \in {{"sync"}, {"sync", "defer"}} :
         (\E i \in DOMAIN requests \ acknowledged : requests[i].classes \cap classes # {}) =>
           ENABLED (PrepareClass(classes) /\ ComposeNext))
  /\ (Len(requests) < MaxCalls =>
       \A k \in Kinds, a \in Args, c \in {"sync", "defer"} : ENABLED (OfferClass(k, "x", a, c, TRUE) /\ ComposeNext))
  /\ (window = "idle" /\ candidate.ready => ENABLED (ComposeNext /\ window' = "mutation"))
  /\ (window = "mutation" => ENABLED (ComposeNext /\ window' = "layout" /\ screen' = ticket))
  /\ (window = "layout" => ENABLED (ComposeNext /\ window' = "idle"))

\* @ref LLP 0314#b3 @invariant INV-ATOMIC
WholeFrame ==
  /\ screen.id = visible.id
  /\ (screen.id > 0 => screen.values = ToHost(value))

\* @ref LLP 0314#b4 @invariant INV-EFFECTS
ClassLayout ==
  /\ CallbackDelivery
  /\ callbacks = events
  /\ (window # "layout" => layout = <<>>)
====
