---- MODULE ClassQueue ----
\* React f732f2ad70f3334c7631b4cf7da413b0471521ea.
\* ReactFiberClassUpdateQueue.js:386-466,487-693,719-769.
EXTENDS Naturals, Sequences, FiniteSets, ClassPayload
CONSTANTS MaxCalls, Kinds, Args, Props
VARIABLES requests, acknowledged, value, calculations,
          base, retained, drained, candidate, layout, delivered

qvars == <<requests, acknowledged, value, calculations>>
local == <<base, retained, drained, candidate, layout, delivered>>
vars == <<qvars, local>>

Initial == [k \in {"x", "y"} |-> 0]
ApplyRequest(state, call) == ApplyAt(state, call, Props)
Queue == INSTANCE UpdateQueueContract WITH InitialValue <- Initial, Apply <- ApplyRequest

NoCandidate == [ready |-> FALSE, result |-> [state |-> Initial, base |-> Initial,
  kept |-> <<>>, callbacks |-> <<>>, force |-> FALSE], classes |-> {}, cutoff |-> 0]
Init ==
  /\ Queue!Init
  /\ base = Initial /\ retained = <<>> /\ drained = 0
  /\ candidate = NoCandidate /\ layout = <<>> /\ delivered = <<>>

Submit(kind, key, arg, class, callback) ==
  /\ Queue!Submit([id |-> Len(requests) + 1, kind |-> kind, key |-> key,
                   arg |-> arg, callback |-> callback], class, calculations)
  /\ UNCHANGED local

Projected(entry, replay) == [call |-> entry.call, classes |-> entry.classes, replay |-> replay]
Work ==
  retained \o [i \in 1..(Len(requests) - drained) |->
                    Projected(requests[drained + i], FALSE)]
Included(item, classes) == item.replay \/ item.classes \cap classes # {}

RECURSIVE Scan(_, _, _, _, _, _, _)
Scan(items, classes, state, nextBase, kept, callbacks, force) ==
  IF Len(items) = 0 THEN
    [state |-> state, base |-> IF kept = <<>> THEN state ELSE nextBase,
     kept |-> kept, callbacks |-> callbacks, force |-> force]
  ELSE LET item == Head(items)
       IN IF Included(item, classes) THEN
            Scan(Tail(items), classes, ApplyRequest(state, item.call), nextBase,
                 IF kept = <<>> THEN kept ELSE Append(kept, [item EXCEPT !.replay = TRUE]),
                 IF item.call.callback /\ ~item.replay THEN Append(callbacks, item.call.id) ELSE callbacks,
                 force \/ item.call.kind = "force")
          ELSE Scan(Tail(items), classes, state, IF kept = <<>> THEN state ELSE nextBase,
                    Append(kept, item), callbacks, force)

Prepare(classes) ==
  /\ ~candidate.ready /\ layout = <<>>
  /\ Work # <<>>
  /\ \E item \in {Work[i] : i \in DOMAIN Work} : ~item.replay /\ Included(item, classes)
  /\ candidate' = [ready |-> TRUE, result |-> Scan(Work, classes, base, base, <<>>, <<>>, FALSE),
                    classes |-> classes, cutoff |-> Len(requests) + 1]
  /\ UNCHANGED <<qvars, base, retained, drained, layout, delivered>>

Discard ==
  /\ candidate.ready
  /\ candidate' = NoCandidate
  /\ UNCHANGED <<qvars, base, retained, drained, layout, delivered>>

Publish ==
  /\ candidate.ready
  /\ Queue!Publish(candidate.classes, candidate.cutoff, <<>>)
  /\ value' = candidate.result.state
  /\ base' = candidate.result.base
  /\ retained' = candidate.result.kept
  /\ drained' = candidate.cutoff - 1
  /\ layout' = candidate.result.callbacks
  /\ candidate' = NoCandidate
  /\ UNCHANGED delivered

Layout ==
  /\ layout # <<>>
  /\ delivered' = delivered \o layout
  /\ layout' = <<>>
  /\ UNCHANGED <<qvars, base, retained, drained, candidate>>

Next ==
  \/ /\ Len(requests) < MaxCalls
     /\ \E k \in Kinds, key \in {"x", "y"}, a \in Args,
           c \in {"sync", "defer"}, cb \in BOOLEAN :
          Submit(k, key, a, c, cb)
  \/ \E classes \in {{"sync"}, {"sync", "defer"}} : Prepare(classes)
  \/ Publish \/ Discard \/ Layout
Spec == Init /\ [][Next]_vars

Available == Queue!Through(requests, candidate.cutoff)
Selected ==
  SelectSeq(Available, LAMBDA entry:
     entry.id \in acknowledged \/ entry.classes \cap candidate.classes # {})
Due ==
  SelectSeq(Selected, LAMBDA entry: entry.call.callback /\ entry.id \notin acknowledged)
IdsOf(entries) == [i \in DOMAIN entries |-> entries[i].id]

\* @ref LLP 0311#b1 @invariant INV-UPDATES @invariant INV-RESUME
CandidateMatches ==
  candidate.ready => candidate.result.state = Queue!Result(Queue!Effects(Selected))

\* @ref LLP 0311#b2
ForceMatches ==
  candidate.ready =>
    candidate.result.force =
      (\E i \in DOMAIN Selected :
         Selected[i].id >= (IF retained = <<>> THEN drained + 1 ELSE Head(retained).call.id)
         /\ Selected[i].call.kind = "force")

\* @ref LLP 0311#b3
CallbackPlan == candidate.ready => candidate.result.callbacks = IdsOf(Due)

\* @ref LLP 0311#b3 @invariant INV-EFFECTS
CallbackDelivery ==
  LET log == delivered \o layout
  IN /\ Cardinality({log[i] : i \in DOMAIN log}) = Len(log)
     /\ {log[i] : i \in DOMAIN log} =
          {id \in acknowledged : requests[id].call.callback}

\* @ref LLP 0311#b4 @invariant INV-ATOMIC
PublicationMatches == value = Queue!Result(Queue!Effects(Queue!Choose(requests, acknowledged)))
====
