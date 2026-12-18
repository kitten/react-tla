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
  kept |-> <<>>, callbacks |-> <<>>, force |-> FALSE], classes |-> {}, cutoff |-> 0, joined |-> 0]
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
                    classes |-> classes, cutoff |-> Len(requests) + 1, joined |-> 0]
  /\ UNCHANGED <<qvars, base, retained, drained, layout, delivered>>

\* One same-lane submission by the first updater while the queue is draining.
SubmitDuringScan(arg, class, callback) ==
  /\ candidate.ready /\ Len(requests) = 1 /\ candidate.cutoff = 2
  /\ requests[1].call.kind = "append" /\ class \in requests[1].classes
  /\ class \in candidate.classes
  /\ LET call == [id |-> 2, kind |-> "merge", key |-> "y", arg |-> arg, callback |-> callback]
         added == Projected(Queue!Entry(call, <<>>, {class}), FALSE)
     IN /\ Queue!Submit(call, class, calculations)
        /\ candidate' = [candidate EXCEPT !.cutoff = 3, !.joined = 2,
             !.result = Scan(Append(Work, added), candidate.classes, base, base, <<>>, <<>>, FALSE)]
  /\ UNCHANGED <<base, retained, drained, layout, delivered>>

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
  \/ (Len(requests) < MaxCalls /\ "append" \in Kinds /\
       \E a \in Args, c \in {"sync", "defer"} : SubmitDuringScan(a, c, TRUE))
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

\* @ref LLP 0311#b4
PayloadSemantics == Init =>
  \A state \in {Initial, [x |-> 2, y |-> 3], ("y" :> 4)},
     kind \in Kinds, key \in {"x", "y"}, arg \in Args :
    LET result == ApplyAt(state, [kind |-> kind, key |-> key, arg |-> arg], Props)
        prior == IF "x" \in DOMAIN state THEN state["x"] ELSE 0
    IN CASE kind \in {"noop", "force"} -> result = state
         [] kind = "replace" -> DOMAIN result = {"x"} /\ result["x"] = arg
         [] kind = "replace-fn" -> DOMAIN result = {"x"} /\ result["x"] = 10 * prior + Props
         [] kind = "append" ->
              /\ DOMAIN result = DOMAIN state \cup {"x"} /\ result["x"] = 10 * prior + Props
              /\ \A other \in DOMAIN state \ {"x"} : result[other] = state[other]
         [] OTHER ->
              /\ DOMAIN result = DOMAIN state \cup {key} /\ result[key] = arg
              /\ \A other \in DOMAIN state \ {key} : result[other] = state[other]

\* @ref LLP 0311#b6
JoinedScan ==
  candidate.ready /\ candidate.joined = 2 =>
    /\ candidate.cutoff = 3
    /\ candidate.result.state["y"] = requests[2].call.arg
    /\ (requests[2].call.callback => 2 \in {candidate.result.callbacks[i] : i \in DOMAIN candidate.result.callbacks})
====
